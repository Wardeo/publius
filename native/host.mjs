import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const fail = error => ({error});
const env = {HOME:os.homedir(),PATH:[path.dirname(process.execPath),'/opt/homebrew/bin','/opt/codex/bin',
  '/usr/local/bin','/usr/bin','/bin',path.join(os.homedir(),'.local/bin')].join(':')};
const LIMIT = 6000, OUTPUT = 2_000_000;

// Control, bidirectional and invisible characters can disguise text. Joiners stay for scripts that need them.
export const plain = text => String(text).replace(
  /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]|[\u{e0000}-\u{e007f}]/gu,'');

// The CLI may start its own children. Run it as a group leader so stopping it stops them too.
const running = new Set();
function stop(child) {
  try {process.kill(-child.pid,'SIGKILL');} catch {}
}
export function run(file,args,{cwd,input='',timeout,onLine}) {
  return new Promise((resolve,reject)=>{
    const child=spawn(file,args,{cwd,env,stdio:'pipe',detached:true});
    running.add(child);
    let stdout='',stderr='',line='',problem;
    const abort=reason=>{problem ??= Error(reason); stop(child);};
    const timer=setTimeout(()=>abort('timeout'),timeout);
    child.stdout.setEncoding('utf8').on('data',data=>{
      stdout+=data;
      if (stdout.length>OUTPUT) return abort('output limit');
      if (!onLine) return;
      const lines=(line+data).split('\n');
      line=lines.pop();
      try {lines.forEach(onLine);} catch (e) {abort(e.message);}
    });
    child.stderr.setEncoding('utf8').on('data',data=>{
      if (stderr.length<OUTPUT) stderr+=data;
    });
    child.stdin.on('error',()=>{});
    child.on('error',e=>{problem ??= e;});
    child.on('close',status=>{
      clearTimeout(timer);
      running.delete(child);
      if (problem) reject(problem);
      else resolve({status,stdout,stderr});
    });
    child.stdin.end(input);
  });
}

// Everything the CLI can switch off is switched off, including features added after this was written.
// These few affect only transport or credential storage and give the model nothing.
const KEEP = new Set(['respect_system_proxy','system_proxy_fallback','enable_request_compression','secret_auth_storage']);
export function lockdown(listing) {
  const names=listing.split('\n').map(l=>l.trim().match(/^([\w.]+)\s{2,}(.+?)\s{2,}(?:true|false)$/))
    .filter(m=>m && m[2]!=='removed' && !KEEP.has(m[1])).map(m=>m[1]);
  // An unreadable listing must not silently leave tools enabled.
  if (!names.includes('shell_tool')) throw Error('Unrecognized feature list.');
  return names.flatMap(name=>['--disable',name]);
}
const INSTRUCTIONS = fileURLToPath(new URL('./instructions.txt',import.meta.url));
export const reviewArgs = features => ['exec','--ephemeral','--ignore-user-config','--strict-config',
  '--skip-git-repo-check','--sandbox','read-only',...features,
  ...['approval_policy="never"','web_search="disabled"','agents.enabled=false','project_doc_max_bytes=0',
    'skills.include_instructions=false','skills.bundled.enabled=false','include_environment_context=false',
    'include_permissions_instructions=false','include_apps_instructions=false',
    'include_collaboration_mode_instructions=false','model_instructions_file='+JSON.stringify(INSTRUCTIONS)
  ].flatMap(value=>['-c',value]),'--json','-'];

// A review only ever produces text. Any other activity means the lockdown failed.
const HARMLESS = new Set(['agent_message','reasoning','error']);
export function reader() {
  let answer;
  return {
    line(text) {
      if (!text.trim()) return;
      const event=JSON.parse(text);
      if (event.type==='turn.failed') throw Error('turn failed');
      if (!event.item) return;
      if (!HARMLESS.has(event.item.type)) throw Error('unexpected tool activity');
      if (event.type==='item.completed' && event.item.type==='agent_message') answer=event.item.text;
    },
    get answer() {return answer;}
  };
}

export async function codex(req,cwd,exec=run) {
  try {
    const login=await exec('codex',['login','status'],{cwd,timeout:10000});
    if (login.status!==0 || !/^Logged in using ChatGPT$/im.test(login.stderr+'\n'+login.stdout))
      return fail('Requires ChatGPT sign-in through codex login.');
  } catch {return fail('Install Codex CLI and sign in with ChatGPT.');}
  let features;
  try {
    const listing=await exec('codex',['features','list'],{cwd,timeout:10000});
    if (listing.status!==0) throw Error();
    features=lockdown(listing.stdout);
  } catch {return fail('This Codex version cannot be restricted safely. Update Codex CLI.');}
  if (req.action==='status') return {text:'Codex reports ChatGPT sign-in. Plan limits apply.'};
  try {
    const events=reader();
    const output=await exec('codex',reviewArgs(features),{cwd,input:req.prompt,timeout:90000,onLine:events.line});
    if (output.status!==0) throw Error();
    return events.answer ? {text:plain(events.answer).slice(0,LIMIT)} : fail('No review returned.');
  } catch (e) {
    if (e.message==='unexpected tool activity') return fail('Stopped. Codex tried to use a tool during a text review.');
    return fail('Codex failed. Check CLI version, access and plan limits.');
  }
}

const within=(promise,ms)=>{
  let timer;
  return Promise.race([promise,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('timeout')),ms);})])
    .finally(()=>clearTimeout(timer));
};
// Set while a provider holds something that must be cleaned up before the helper exits.
let release=async()=>{};
async function copilot(req) {
  const {CopilotClient,RuntimeConnection} = await import('@microsoft/copilot-sdk');
  const client = new CopilotClient({mode:'empty',github:{useLoggedInUser:true},
    runtime:RuntimeConnection.forInProcess({baseDirectory:path.join(os.homedir(),'.copilot')})});
  let session;
  release = async () => {
    release = async () => {};
    // Cleanup problems must not replace a finished review.
    try { if (session) await within(client.deleteSession(session.sessionId),5000); } catch {}
    try { await within(client.stop(),5000); } catch {}
  };
  try {
    await within(client.start(),20000);
    if (!(await within(client.getAuthStatus(),10000)).isAuthenticated) return fail('Use copilot login first.');
    if (req.action==='status') return {text:'GitHub sign-in detected. Copilot entitlement and limits apply.'};
    session = await within(client.createSession({tools:{availableTools:[]},
      permissions:{onRequest:()=>({kind:'denied-by-rules'})},
      hooks:{enableRepositoryHooks:false,enableHostHooks:false},
      state:{infiniteSessions:{enabled:false},enableCrossSessionStore:false,skipEmbeddingRetrieval:true}}),20000);
    await within(session.rpc.tools.initializeAndValidate(),10000);
    const {tools} = await within(session.rpc.tools.getCurrentMetadata(),10000);
    if (!Array.isArray(tools) || tools.length) return fail('Copilot could not be limited to text. Nothing was sent.');
    let breach;
    const broken = new Promise((_,no)=>{breach=no;});
    broken.catch(()=>{});
    session.on(event=>{
      if (/^(?:tool|external_tool|permission|subagent|skill|mcp_app)\./.test(event.type)) breach(Error('unexpected tool activity'));
    });
    const answer = await Promise.race([session.sendAndWait(req.prompt,90000),broken]);
    return answer?.data.content ? {text:plain(answer.data.content).slice(0,LIMIT)} : fail('No review returned.');
  } catch (e) {
    if (e.message==='unexpected tool activity') return fail('Stopped. Copilot tried to use a tool during a text review.');
    throw e;
  } finally { await release(); }
}

export async function handle(req) {
  if (!['status','review'].includes(req?.action) || !['codex','copilot'].includes(req.provider))
    return fail('Unsupported request.');
  if (req.action==='review' && (typeof req.prompt!=='string' || !req.prompt || req.prompt.length>12000))
    return fail('Invalid prompt.');
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'publius-'));
  const previous = process.cwd();
  const cleanup = () => fs.rmSync(cwd,{recursive:true,force:true});
  process.once('exit',cleanup);
  try {
    process.chdir(cwd);
    return req.provider==='codex' ? await codex(req,cwd) : await copilot(req);
  } finally {
    process.chdir(previous);
    cleanup();
    process.off('exit',cleanup);
  }
}
function read(size) {
  const data=Buffer.alloc(size);
  for (let i=0;i<size;) {
    const n=fs.readSync(0,data,i,size-i);
    if (!n) throw Error();
    i+=n;
  }
  return data;
}
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  for (const key of Object.keys(process.env)) if (!(key in env)) delete process.env[key];
  Object.assign(process.env,env);
  let result;
  try {
    const size=read(4).readUInt32LE();
    if (!size || size>64000) throw Error();
    const request=JSON.parse(read(size).toString());
    // Chrome holds this pipe open while it wants an answer. Stop work when the caller goes away.
    const cancel=()=>{running.forEach(stop);release().finally(()=>process.exit(0));};
    process.stdin.on('end',cancel).on('error',cancel).resume();
    for (const signal of ['SIGTERM','SIGINT','SIGHUP']) process.on(signal,cancel);
    result=await handle(request);
  } catch { result=fail('Helper unavailable. Check local provider setup.'); }
  const data=Buffer.from(JSON.stringify(result));
  const header=Buffer.alloc(4);
  header.writeUInt32LE(data.length);
  fs.writeFileSync(1,Buffer.concat([header,data]));
  process.exit(0);
}

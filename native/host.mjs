import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const fail = error => ({error});
const env = {HOME:os.homedir(),PATH:[path.dirname(process.execPath),'/opt/homebrew/bin','/opt/codex/bin',
  '/usr/local/bin','/usr/bin','/bin',path.join(os.homedir(),'.local/bin')].join(':')};
export function codex(req,cwd,exec=spawnSync) {
  const options = {cwd,env,timeout:10000,encoding:'utf8',stdio:'pipe'};
  try {
    const login = exec('codex',['login','status'],options);
    if (login.status !== 0 || !/^Logged in using ChatGPT$/im.test(login.stderr+'\n'+login.stdout))
      return fail('Requires ChatGPT sign-in through codex login.');
  } catch { return fail('Install Codex CLI and sign in with ChatGPT.'); }
  if (req.action === 'status') return {text:'Codex reports ChatGPT sign-in. Plan limits apply.'};
  try {
    const output = exec('codex',['exec','--ephemeral','--ignore-user-config',
      '--skip-git-repo-check','--sandbox','read-only','--disable','shell_tool',
      '--disable','apps','--disable','plugins','--disable','hooks','--disable','computer_use',
      '-c','web_search="disabled"','-c','approval_policy="never"','--json','-'],
      {...options,input:req.prompt,timeout:90000,killSignal:'SIGKILL'});
    if (output.status !== 0) throw Error();
    const answer = output.stdout.trim().split('\n').map(JSON.parse).filter(e=>
      e.type==='item.completed' && e.item.type==='agent_message').at(-1)?.item.text;
    return answer ? {text:answer.slice(0,6000)} : fail('No review returned.');
  } catch { return fail('Codex failed. Check CLI version, access and plan limits.'); }
}

async function copilot(req) {
  const {CopilotClient,RuntimeConnection} = await import('@microsoft/copilot-sdk');
  const client = new CopilotClient({mode:'empty',github:{useLoggedInUser:true},
    runtime:RuntimeConnection.forInProcess({baseDirectory:path.join(os.homedir(),'.copilot')})});
  await client.start();
  let session;
  try {
    if (!(await client.getAuthStatus()).isAuthenticated) return fail('Use copilot login first.');
    if (req.action==='status') return {text:'GitHub sign-in detected. Copilot entitlement and limits apply.'};
    session = await client.createSession({tools:{availableTools:[]},
      permissions:{onRequest:()=>({kind:'denied-by-rules'})},
      hooks:{enableRepositoryHooks:false,enableHostHooks:false},
      state:{infiniteSessions:{enabled:false},enableCrossSessionStore:false,skipEmbeddingRetrieval:true}});
    const answer = await session.sendAndWait(req.prompt,90000);
    return answer?.data.content ? {text:answer.data.content.slice(0,6000)} : fail('No review returned.');
  } finally {
    try { if (session) await client.deleteSession(session.sessionId); }
    finally { await client.stop(); }
  }
}

export async function handle(req) {
  if (!['status','review'].includes(req.action) || !['codex','copilot'].includes(req.provider))
    return fail('Unsupported request.');
  if (req.action==='review' && (typeof req.prompt!=='string' || !req.prompt || req.prompt.length>12000))
    return fail('Invalid prompt.');
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'publius-'));
  const previous = process.cwd();
  try {
    process.chdir(cwd);
    return req.provider==='codex' ? codex(req,cwd) : await copilot(req);
  } finally {
    process.chdir(previous);
    fs.rmSync(cwd,{recursive:true,force:true});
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
    result=await handle(JSON.parse(read(size).toString()));
  } catch { result=fail('Helper unavailable. Check local provider setup.'); }
  const data=Buffer.from(JSON.stringify(result));
  const header=Buffer.alloc(4);
  header.writeUInt32LE(data.length);
  fs.writeFileSync(1,Buffer.concat([header,data]));
}

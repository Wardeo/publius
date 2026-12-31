// Runs the installed Codex CLI against a loopback stand-in for the model service.
// Shows what a real review would expose. No account data or plan usage is involved.
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {lockdown,reader,reviewArgs,run} from '../native/host.mjs';

if (spawnSync('codex',['--version']).status!==0) {
  console.log('NOT RUN · Codex CLI is not installed');
  process.exit(0);
}
let output;
const bodies=[];
const server=http.createServer((request,response)=>{
  let body='';
  request.on('data',data=>body+=data).on('end',()=>{
    if (!request.url.endsWith('/responses')) {response.writeHead(404).end();return;}
    assert.equal(request.headers.authorization,undefined);
    bodies.push(body);
    response.writeHead(200,{'content-type':'text/event-stream'});
    const items=[].concat(output);
    const send=event=>response.write('event: '+event.type+'\ndata: '+JSON.stringify(event)+'\n\n');
    send({type:'response.created',response:{id:'r'}});
    send({type:'response.output_item.done',output_index:0,item:bodies.length===1?items[0]:items.at(-1)});
    send({type:'response.completed',response:{id:'r',usage:{input_tokens:1,output_tokens:1,total_tokens:2}}});
    response.end();
  });
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const message={type:'message',role:'assistant',id:'m',content:[{type:'output_text',text:'stand-in review'}]};
async function review(reply) {
  output=reply; bodies.length=0;
  const args=reviewArgs(lockdown((await run('codex',['features','list'],{cwd:os.tmpdir(),timeout:10000})).stdout));
  args.splice(-2,0,'-c','model_provider="standin"','-c',
    `model_providers.standin={name="standin",base_url="http://127.0.0.1:${server.address().port}/v1",wire_api="responses"}`);
  const events=reader();
  const result=await run('codex',args,{cwd:os.tmpdir(),input:'PUBLIUS-PROBE',timeout:45000,onLine:events.line});
  assert.equal(result.status,0,result.stderr);
  return events.answer;
}
try {
  assert.equal(await review(message),'stand-in review');
  const sent=JSON.parse(bodies[0]), text=bodies[0];
  assert(text.includes('PUBLIUS-PROBE') && text.includes('You review short text excerpts'));
  assert(!text.includes(os.homedir()),'home path exposed');
  assert(!/<skills_instructions>|<environment_context>|AGENTS\.md/.test(text),'personal context exposed');
  const tools=[...(sent.tools||[]),...sent.input.flatMap(item=>item.tools||[])]
    .flatMap(tool=>(tool.tools||[tool]).map(t=>t.name||t.type));
  const known=['exec','wait','request_user_input','request_user_input_async'];
  assert.deepEqual(tools.filter(t=>!known.includes(t)),[],'new tools offered to the model');
  assert(!/view_image|exec_command\(|spawn_agent/.test(text.replace(/`await tools\.[^`]*`/g,'')),'file or agent tools described');
  // If the model calls the remaining code tool anyway, nothing runs.
  if (tools.includes('exec')) {
    await review([{type:'custom_tool_call',id:'c',call_id:'c',name:'exec',namespace:'functions',input:'text("EXECUTED-"+(6*7))'},message]).catch(()=>{});
    assert(bodies.length>1,'expected the CLI to report the tool result');
    assert(!bodies.some(b=>b.includes('EXECUTED-42')),'code tool ran');
    console.log('Code tool refused:',JSON.stringify(JSON.parse(bodies[1]).input.find(i=>/output/.test(i.type))?.output)?.slice(0,160));
  }
  console.log('Tools offered:',tools.join(', ')||'none','· request',text.length,'bytes');
} finally {server.close();server.closeAllConnections();}

const assert=require('node:assert/strict');
const listeners=[],calls=[];
const origin='https://news.example';
const local={enabled:true,sites:{[origin]:'codex'}};
let session={};
global.fetch=async url=>{assert(new URL(url).searchParams.get("srsearch").split(" ").length<=7);return {ok:true,json:async()=>({query:{search:[{title:"Related article",pageid:1,snippet:"Excerpt"}]}})}};
global.chrome={
  runtime:{onMessage:{addListener:f=>listeners.push(f)},sendNativeMessage:async(host,r)=>{
    calls.push(r);
    return {text:'test'};
  }},
  tabs:{onRemoved:{addListener(){}}},
  storage:{local:{get:async()=>local},session:{get:async()=>session,set:async s=>session=s}}
};
require('../extension/worker.js');
const sender={tab:{active:true},url:origin+'/story',frameId:0};
const msg='The U.S. Constitution was signed in 1788.';
const send=(excerpt,override={})=>new Promise(resolve=>listeners.at(-1)({auto:true,excerpt},{...sender,...override},resolve));
(async()=>{
  for (const guard of [{tab:{active:false}},{tab:{active:true,incognito:true}},{url:'https://other.example'},{frameId:1}])
    assert.equal(await send(msg,guard),null);
  assert.equal(await send(msg+' patient 123456789'),null);
  assert.equal(calls.length,0);
  assert.equal((await send(msg)).provider,'Codex');
  await send(msg);
  assert.equal(calls.length,1);
  assert(!calls[0].prompt.includes(origin));
  local.sites[origin]='copilot';
  assert.equal((await send(msg)).provider,'Copilot');
  await send(msg+' another');
  assert((await send(msg+' last')).error);
  assert.equal(calls.length,3);
  session={}; local.research={[origin]:true};
  assert.equal((await send(msg)).source.pageid,1);
  assert(calls.at(-1).prompt.includes("Related article"));
  local.enabled=false;
  assert.equal(await send(msg),null);
  console.log('Origin, frame, privacy, deduplication, provider and rate tests passed');
})();

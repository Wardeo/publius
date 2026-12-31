const assert=require('node:assert/strict');
const calls=[],asked=[];
const origin='https://news.example';
const local={enabled:true,sites:{[origin]:'codex'},research:{}};
let listener,changed,revoked,session={},reading=()=>true,objection=()=>undefined,answer=async()=>({text:'test',source:'forged',provider:'forged'});
let lookup=async()=>{};
global.fetch=async url=>{
  assert(new URL(url).searchParams.get('srsearch').split(' ').length<=7);
  await lookup();
  return {ok:true,json:async()=>({query:{search:[{title:'Related article',pageid:1,snippet:'Excerpt'}]}})};
};
global.chrome={
  runtime:{id:'publius',getURL:p=>'chrome-extension://publius/'+p,onMessage:{addListener:f=>listener=f},
    sendNativeMessage:async(host,request)=>{calls.push(request);return answer();}},
  permissions:{onRemoved:{addListener:f=>revoked=f}},
  tabs:{onRemoved:{addListener(){}},query:async()=>[],sendMessage:async(id,message,target)=>{
    if (message.anyPrivate) return objection();
    asked.push({message,target});
    return reading();
  }},
  storage:{onChanged:{addListener:f=>changed=f},
    local:{setAccessLevel:async()=>{},get:async()=>structuredClone(local),set:async value=>{Object.assign(local,value);await changed({sites:{}},'local');}},
    session:{get:async()=>session,set:async s=>session=s}}
};
require('../extension/worker.js');
const sender={id:'publius',tab:{id:1,active:true},url:origin+'/story',frameId:0,documentId:'doc-1',documentLifecycle:'active'};
const msg='The U.S. Constitution was signed in 1788.';
const send=(excerpt,override={})=>new Promise(resolve=>{
  if (listener({auto:'request-1',excerpt},{...sender,...override},resolve)!==true) resolve(null);
});
const reset=()=>{calls.length=asked.length=0;session={};changed({enabled:{}},'local');};
(async()=>{
  for (const guard of [{tab:{id:1,active:false}},{tab:{id:1,active:true,incognito:true}},{url:'https://other.example'},
    {url:'http://news.example/'},{frameId:1},{documentId:undefined},{documentLifecycle:'prerender'},{id:'other'}])
    assert.equal(await send(msg,guard),null);
  for (const extra of [' patient 123456789',' SSN 123-45-6789',' my passcode',' a@b.c',' account balance',' call (555) 123-4567',' call 555.123.4567',' the secret'])
    assert.equal(await send(msg+extra),null);
  assert.equal(calls.length,0);

  const first=await send(msg);
  assert.equal(first.provider,'Codex');
  assert.equal(first.source,undefined);
  assert.deepEqual(asked[0],{message:{stillReading:'request-1'},target:{documentId:'doc-1'}});
  await send(msg);
  assert.equal(calls.length,1);
  assert(!calls[0].prompt.includes(origin));
  local.sites[origin]='copilot';
  assert.equal((await send(msg)).provider,'Copilot');
  await send(msg+' another');
  assert((await send(msg+' last')).error);
  assert.equal(calls.length,3);
  reset(); local.research={[origin]:true};
  assert.equal((await send(msg)).source.pageid,1);
  assert(calls.at(-1).prompt.includes('Related article'));

  // The document navigated or changed before sharing.
  reset(); reading=()=>false;
  assert.equal(await send(msg),null);
  reading=()=>Promise.reject(Error('No such document'));
  assert.equal(await send(msg),null);
  assert.equal(calls.length,0);
  assert.deepEqual(session,{},'an unshared passage must not use quota');
  // An embedded sign-in or card frame objects. A stalled page cannot hold the only slot.
  reading=()=>true; objection=()=>true;
  assert.equal(await send(msg),null);
  objection=()=>undefined; reading=()=>new Promise(()=>{});
  assert.equal(await send(msg),null);
  assert.equal(calls.length,0);
  reading=()=>true;
  for (const ordinary of ['The Secretary of State reported exports grew in 2019-2020.','The treaty was signed on 1987-12-08 according to the archive.'])
    assert((await send(ordinary)).text,ordinary);
  reset();
  // It went away during the Wikipedia lookup.
  let checks=0; reading=()=>++checks===1;
  assert.equal(await send(msg),null);
  assert.equal(calls.length,0);
  reading=()=>true;

  // Consent withdrawn and restored during the lookup still ends the request.
  reset(); lookup=async()=>{changed({sites:{}},'local');};
  assert.equal(await send(msg),null);
  assert.equal(calls.length,0);
  lookup=async()=>{};

  // Consent withdrawn while the provider works suppresses the answer and is not cached.
  reset(); answer=async()=>{changed({enabled:{}},'local');return {text:'late'};};
  assert.equal(await send(msg),null);
  answer=async()=>({text:'fresh'});
  assert.equal((await send(msg)).text,'fresh');

  // Only one request at a time.
  reset(); let release; answer=()=>new Promise(r=>release=()=>r({text:'slow'}));
  const slow=send(msg);
  while (!release) await new Promise(r=>setImmediate(r));
  assert.equal(await send(msg+' second'),null);
  release(); assert.equal((await slow).text,'slow');
  answer=async()=>({text:42});
  assert((await send(msg+' malformed')).error);

  revoked({permissions:['cookies']});
  assert(local.sites[origin]);
  revoked({permissions:['nativeMessaging']});
  assert.deepEqual(local.sites,{});
  local.sites={[origin]:'codex'}; local.enabled=false;
  assert.equal(await send(msg),null);
  console.log('Consent, document, privacy, deduplication, provider, revocation and rate tests passed');
})().catch(e=>{console.error(e);process.exit(1);});

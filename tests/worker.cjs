const assert=require('node:assert/strict');
let listener,tab,opened=0;
const none={addListener(){}};
global.chrome={
  runtime:{id:'publius',getURL:p=>'chrome-extension://publius/'+p,onMessage:{addListener:f=>listener=f}},
  permissions:{onRemoved:none},
  storage:{onChanged:none,local:{get:async()=>({enabled:true,sites:{'https://news.example':'codex'}}),
    setAccessLevel:async level=>assert.equal(level.accessLevel,'TRUSTED_CONTEXTS')}},
  tabs:{create:async({url})=>{opened++;tab=url;return {id:8};},update:async(id,{url})=>{tab=url;},onRemoved:none}
};
require('../extension/worker.js');
const page={id:'publius',tab:{id:3},frameId:0,url:'https://news.example/a'};
const send=(message,sender=page)=>new Promise(resolve=>{
  if (listener(message,{...sender},resolve)!==true) resolve('ignored');
});
(async()=>{
  await send({compare:'https://example.org/abc',text:'local quote'});
  assert.equal(tab,'https://example.org/abc');
  const target={...page,tab:{id:8},url:tab};
  assert.equal(await send({check:true},{...target,frameId:2}),null);
  assert.deepEqual(await send({check:true},target),{text:'local quote'});
  assert.equal(await send({check:true},target),null);
  await send({compare:tab,text:'secret'});
  assert.equal(await send({check:true},{...target,url:'https://other.org'}),null);
  for (const bad of ['javascript:alert(1)','file:///etc/hosts','https://user:pw@example.org/',7]) {
    const before=opened;
    await send({compare:bad,text:'x'});
    assert.equal(opened,before);
  }

  // Each message is accepted from one kind of sender only.
  const popup={id:'publius',url:'chrome-extension://publius/popup.html'};
  assert.equal(await send({frame:['x']}),'ignored');
  assert.equal(await send({takeDraft:'x'}),'ignored');
  assert.equal(await send({lookup:'x'},popup),'ignored');
  assert.equal(await send({settings:true},{...page,id:'another-extension'}),'ignored');
  assert.equal(await send(null),'ignored');

  // A page learns its own state and nothing about other approved sites.
  assert.deepEqual(await send({settings:true}),{enabled:true,psychology:false,guide:false,automatic:true});
  for (const change of [{url:'https://other.example/'},{frameId:1},{url:'http://news.example/'},{url:'https://constructor/'},{tab:{id:3,incognito:true}}])
    assert.equal((await send({settings:true},{...page,...change})).automatic,false);

  await send({review:'visible\u202E \u{e0049}text'});
  const id=tab.split('#')[1], review={id:'publius',tab:{id:9},url:tab};
  assert.equal(await send({takeDraft:id},{...review,url:review.url+'x'}),'');
  assert.equal(await send({takeDraft:id},review),'visible text');
  assert.equal(await send({takeDraft:id},review),'');

  if (!process.env.LIVE) global.fetch=async (url,opts)=>{
    assert.equal(opts.credentials,'omit');
    assert.equal(new URL(url).searchParams.get('srsearch'),'Madison');
    return {ok:true,json:async()=>({query:{search:[{title:'Madison',pageid:1,snippet:'<b>Madison</b>'}]}})};
  };
  const rows=await send({lookup:'Madison'});
  assert(rows?.length && !rows[0].snippet.includes('<b>'));
  for (let i=0;i<30;i++) await send({review:'spam'});
  assert(opened<=12,'a page process must not open unlimited tabs');
  // A browser that cannot isolate storage gets no automatic review.
  chrome.storage.local.setAccessLevel=undefined;
  delete require.cache[require.resolve('../extension/worker.js')];
  require('../extension/worker.js');
  assert.equal((await send({settings:true})).automatic,false);
  console.log('Routing, sender checks, settings isolation, drafts and action limits passed');
  process.exit(0);
})();

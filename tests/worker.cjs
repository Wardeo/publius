const assert = require('node:assert/strict');
const listeners = [];
let tab;
global.chrome = {
  runtime:{onMessage:{addListener:f=>listeners.push(f)}},
  tabs:{create:async()=>({id:8}), update:(id,{url})=>{tab=url}, onRemoved:{addListener(){}}}
};
require('../extension/worker.js');
const [compare,lookup] = listeners;
(async()=>{
  compare({compare:'https://example.org/abc', text:'local quote'});
  await Promise.resolve();
  assert.equal(tab,'https://example.org/abc');
  const sender = {tab:{id:8},frameId:0,url:tab};
  compare({check:true},sender,item=>assert.equal(item.text,'local quote'));
  compare({check:true},sender,assert.fail);
  compare({compare:tab,text:'secret'});
  await Promise.resolve();
  compare({check:true},{...sender,url:'https://other.org'},assert.fail);
  if (!process.env.LIVE) global.fetch=async (url,opts)=>{
    assert.equal(opts.credentials,'omit');
    assert.equal(new URL(url).searchParams.get('srsearch'),'Madison');
    return {ok:true,json:async()=>({query:{search:[{title:'Madison',snippet:'<b>Madison</b>'}]}})};
  };
  const rows=await new Promise(resolve=>lookup({lookup:'Madison'},sender,resolve));
  assert(rows?.length && !rows[0].snippet.includes('<b>'));
  console.log(rows.map(r=>r.title));
})();

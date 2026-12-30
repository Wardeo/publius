const toggle = document.querySelector('input');
chrome.storage.local.get({enabled:true}).then(({enabled})=>{
  toggle.checked = enabled;
  toggle.disabled = false;
});
toggle.onchange = () => chrome.storage.local.set({enabled:toggle.checked});
const route=document.querySelector('#route');
const state=document.querySelector('#state');
route.disabled=true;
chrome.tabs.query({active:true,currentWindow:true}).then(async ([tab])=>{
  if (!tab.url?.startsWith('https://') || tab.incognito) {
    state.textContent='Available on regular HTTPS pages only.';
    return;
  }
  const origin=new URL(tab.url).origin;
  document.querySelector('#origin').textContent=origin;
  const load=async()=> (await chrome.storage.local.get({sites:{}})).sites;
  route.value=(await load())[origin] || '';
  route.disabled=false;
  route.onchange=async()=>{
    const provider=route.value;
    route.disabled=true;
    try {
      if (provider) {
        if (!await chrome.permissions.request({permissions:['nativeMessaging']})) throw Error('Permission declined.');
        state.textContent='Checking local connection…';
        const status=await chrome.runtime.sendNativeMessage('org.wardeo.publius',{action:'status',provider});
        if (!status.text) throw Error(status.error);
      }
      const sites=await load();
      if (provider) sites[origin]=provider;
      else delete sites[origin];
      await chrome.storage.local.set({sites});
      state.textContent=provider?'Enabled for this site. Plan limits apply.':'Automatic review off.';
    } catch (e) {
      route.value=(await load())[origin] || '';
      state.textContent=e.message+' See AI setup.';
    } finally {route.disabled=false;}
  };
});
const capture=document.querySelector('#capture');
capture.onclick=async()=>{
  capture.disabled=true;
  try {
    const active=async()=> (await chrome.tabs.query({active:true,currentWindow:true}))[0];
    const tab=await active();
    if (!/^https?:/.test(tab.url)) throw Error();
    const frames=[];
    for (let i=0;i<3;i++) {
      if (i) await new Promise(r=>setTimeout(r,1000));
      const current=await active();
      if (current.id!==tab.id || current.url!==tab.url) throw Error();
      capture.textContent='Capturing '+(i+1)+' of 3…';
      const data=await chrome.tabs.captureVisibleTab(tab.windowId,{format:'jpeg',quality:85});
      const image=new Image();
      image.src=data;
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=Math.min(image.width,1200);
      canvas.height=Math.round(canvas.width*image.height/image.width);
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      frames.push(canvas.toDataURL('image/jpeg',0.84));
    }
    await chrome.runtime.sendMessage({frame:frames});
  } catch {capture.textContent='Capture unavailable · retry';}
  finally {capture.disabled=false;}
};
const research=document.querySelector('#research');
chrome.tabs.query({active:true,currentWindow:true}).then(async ([tab])=>{
  if (!tab.url?.startsWith('https://') || tab.incognito) return;
  const origin=new URL(tab.url).origin;
  const read=async()=> (await chrome.storage.local.get({research:{}})).research;
  research.checked=!!(await read())[origin];
  research.disabled=false;
  research.onchange=async()=>{
    const prefs=await read();
    if (research.checked) prefs[origin]=true;
    else delete prefs[origin];
    await chrome.storage.local.set({research:prefs});
  };
});
const guideToggle=document.querySelector('#guide');
chrome.storage.local.get({guide:false}).then(({guide})=>{
  guideToggle.checked=guide;
  guideToggle.disabled=false;
});
guideToggle.onchange=()=>chrome.storage.local.set({guide:guideToggle.checked});

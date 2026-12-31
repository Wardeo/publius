// Only the worker can authorize a site and reserve a request. This side can only withdraw one.
const automatic = (() => {
  const results = new WeakMap(), requests = new Map();
  let source='', ready=()=>{};
  let enabled=false, timer, current, caption='', prior=0, start=0, lastLine='';
  const likely = s => /\b(\d{1,4}|is|was|were|has|have|increased|decreased|reported|according|first|largest|banned|proves|causes)\b/i.test(s);
  function reset() {
    clearTimeout(timer);
    caption='';
    current=null;
    prior=0;
  }
  if (window===top && location.protocol==='https:') {
    settings.subscribe(value=>{
      // Any change withdraws requests in progress. The reader can pause over the text again.
      requests.clear();
      enabled=value.automatic;
      reset();
    });
    chrome.runtime.onMessage.addListener((message,sender,reply)=>{
      if (!message?.stillReading || sender.tab) return;
      const request=[...requests.values()].find(r=>r.id===message.stillReading);
      reply(!!request && valid(request));
    });
  }
  // The same passage, still on screen, in the same place, with nothing private around it.
  function valid({el,text,url,media,captions}) {
    return enabled && !document.hidden && el.isConnected && location.href===url && el.currentSrc===media &&
      !editable(el) && !privateField() && (captions || clean(el.innerText).includes(text));
  }
  async function send(el,excerpt,stamp='') {
    const text=clean(excerpt);
    const url=location.href, media=el.currentSrc;
    const request={id:crypto.randomUUID(),el,text,url,media,captions:!!stamp};
    if (requests.has(el) || !likely(text) || text.length<35 || !valid(request)) return;
    const before=results.get(el);
    requests.set(el,request);
    let data;
    try {
      data=await chrome.runtime.sendMessage({auto:request.id,excerpt:text});
    } catch {}
    // A withdrawn request may have been replaced by a newer one. Never let the old answer through.
    if (requests.get(el)!==request) return;
    requests.delete(el);
    if (!data || !valid(request) || (before?.text && data.error)) return;
    results.set(el,{...data,stamp,excerpt:text,url,media});
    ready();
  }
  function dwell(el) {
    clearTimeout(timer);
    if (!enabled || !el.matches('p,li,h1,h2,h3,blockquote,figcaption,td') ||
        editable(el) || el.closest('[role=dialog],[aria-live]')) return;
    timer=setTimeout(()=>{
      const text=clean(el.innerText);
      const sentence=sentences(text).find(s=>s.length>=35 && s.length<=420 && likely(s));
      if (sentence) send(el,sentence);
    },950);
  }
  // Accumulate only visible, enabled subtitle tracks of the playing video.
  document.addEventListener('timeupdate',event=>{
    const v=event.target;
    if (!enabled || document.hidden || !(v instanceof HTMLVideoElement) || v.paused) return;
    const rect=v.getBoundingClientRect();
    if (rect.width<180 || rect.bottom<=0 || rect.top>=innerHeight || rect.right<=0 || rect.left>=innerWidth) return;
    const track=Array.from(v.textTracks).find(t=>t.mode==='showing' && /^(captions|subtitles)$/.test(t.kind));
    const overlay=!track && /(^|\.)youtube\.com$/.test(location.hostname)
      ? v.closest('.html5-video-player')?.querySelector('.ytp-caption-window-container') : null;
    if (!track && (!overlay || !overlay.getClientRects().length)) return;
    if (source!==location.href+v.currentSrc || current!==v || Math.abs(v.currentTime-prior)>3) {
      source=location.href+v.currentSrc; caption=''; lastLine=''; current=v; start=v.currentTime;
    }
    prior=v.currentTime;
    const line=overlay ? clean(overlay.innerText) : clean(Array.from(track.activeCues||[],c=>c.getCueAsHTML?.().textContent || '').join(' '));
    if (line && lastLine!==line) {
      const delta=lastLine && line.startsWith(lastLine) ? line.slice(lastLine.length) : line;
      caption=clean(caption+' '+delta);
    }
    lastLine=line;
    if (caption.length>=300 || (caption.length>=45 && /[.!?]$/.test(caption)) || v.currentTime-start>=20) {
      const stamp=Math.floor(start)+'–'+Math.floor(v.currentTime)+'s · captions';
      send(v,caption.slice(0,420),stamp);
      caption=''; start=v.currentTime;
    }
  },true);
  function result(el) {
    const item=results.get(el);
    if (!enabled || !item || item.url!==location.href || item.media!==el.currentSrc) return;
    if (!item.stamp && !clean(el.innerText).includes(item.excerpt)) return;
    return item;
  }
  return {result,dwell,cancel:()=>clearTimeout(timer),onReady:f=>{ready=f;}};
})();

// Summarize the browser's existing resource buffer only when the popup asks.
if (window===top) chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if (!msg?.resourceSummary || sender.url!==chrome.runtime.getURL('popup.html') ||
      msg.origin!==location.origin) return;
  const counts=new Map();
  for (const entry of performance.getEntriesByType('resource')) {
    let url;
    try {url=new URL(entry.name);} catch {continue;}
    if (!/^https?:$/.test(url.protocol) || url.hostname===location.hostname) continue;
    counts.set(url.hostname,(counts.get(url.hostname)||0)+1);
  }
  reply({seconds:Math.floor(performance.now()/1000),rows:[...counts].sort((a,b)=>b[1]-a[1])});
});

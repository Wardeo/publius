// Pages never read extension storage. The worker returns only what this document needs.
const settings = (() => {
  const listeners=[];
  let request=0, latest;
  async function refresh() {
    const id=++request;
    let value;
    try {value=await chrome.runtime.sendMessage({settings:true});} catch {}
    if (id!==request) return;
    value={enabled:false,psychology:false,guide:false,automatic:false,...value};
    latest=value;
    for (const listener of listeners) listener(value);
  }
  chrome.runtime.onMessage.addListener((message,sender)=>{
    if (message?.settingsChanged && !sender.tab) refresh();
  });
  refresh();
  return {subscribe(listener) {
    listeners.push(listener);
    if (latest) listener(latest);
  }};
})();

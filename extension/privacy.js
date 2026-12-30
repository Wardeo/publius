(() => {
  const el=id=>document.getElementById(id);
  const toggle=el('psychology');
  chrome.storage.local.get({psychology:false}).then(prefs=>{
    toggle.checked=prefs.psychology;
    toggle.disabled=false;
  });
  toggle.onchange=()=>chrome.storage.local.set({psychology:toggle.checked});

  const meta='https://www.facebook.com/privacy/policies/cookies/';
  const analytics='https://developers.google.com/analytics/devguides/collection/ga4/cookie-usage';
  const cloudflare='https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/';
  const uses=[
    [/^_ga$/,'Google Analytics typically distinguishes returning browsers.',analytics],
    [/^_ga_[A-Z0-9]+$/i,'Google Analytics typically maintains session state.',analytics],
    [/^_fbp$/,'Meta Pixel commonly identifies a browser for advertising measurement.',meta],
    [/^_fbc$/,'Meta Pixel commonly links a visit to an ad click.',meta],
    [/^__cf_bm$/,'Cloudflare commonly uses this for bot detection.',cloudflare],
    [/^cf_clearance$/,'Cloudflare commonly remembers a passed security challenge.',cloudflare],
    [/^(?:PHPSESSID|JSESSIONID|ASP\.NET_SessionId)$/,'Often keeps a session together, such as a login or cart.']
  ];
  function explain(name,domain) {
    if (/(^|\.)facebook\.com$/i.test(domain)) {
      if (['xs','c_user'].includes(name)) return ['Meta commonly uses this to maintain sign-in.',meta];
      if (name==='fr') return ['Meta commonly uses this for ad delivery and measurement.',meta];
      if (name==='datr') return ['Meta commonly uses this for browser recognition and security.',meta];
    }
    return uses.find(([pattern])=>pattern.test(name))?.slice(1) || ['Unknown. The cookie name does not establish a purpose.'];
  }
  function add(parent,tag,text) {
    const n=document.createElement(tag);
    n.textContent=text;
    parent.append(n);
    return n;
  }
  function showCookies(rows) {
    el('cookies').replaceChildren();
    const persistent=rows.filter(row=>!row.session).length;
    el('count').textContent=rows.length+' matching cookies · '+persistent+' with an expiry date. Common uses below are inferred from names. A stored cookie may predate this visit. Some partitioned or embedded cookies may be missing.';
    for (const {name,domain,session,expirationDate,httpOnly,secure} of rows) {
      const article=add(el('cookies'),'article','');
      add(article,'strong',name || '(unnamed cookie)');
      const end=session?'Session':expirationDate?'Expires '+new Date(expirationDate*1000).toLocaleDateString():'Expiry unknown';
      add(article,'small',[domain,end,httpOnly?'Hidden from page scripts':'',secure?'HTTPS only':''].filter(Boolean).join(' · '));
      const [use,href]=explain(name,domain);
      add(article,'p',use);
      if (href) {
        const a=add(article,'a','Provider documentation ↗');
        a.href=href; a.target='_blank'; a.rel='noopener noreferrer';
      }
    }
  }
  async function inspect(tab) {
    if (!/^https?:/.test(tab?.url) || tab.incognito) {
      el('site').textContent='Use a regular web tab to inspect this site.';
      return;
    }
    const url=new URL(tab.url);
    el('site').textContent=url.hostname;
    const grant={permissions:['cookies'],origins:[url.protocol+'//'+url.hostname+'/*']};
    const btn=el('inspect'), forget=el('forget');
    async function read() {
      try {
        if (!await chrome.permissions.contains(grant)) return;
        forget.hidden=false;
        const stores=await chrome.cookies.getAllCookieStores();
        const store=stores.find(s=>s.tabIds.includes(tab.id));
        if (!store) throw Error();
        const cookies=await chrome.cookies.getAll({url:url.origin+url.pathname,storeId:store.id});
        showCookies(cookies);
        btn.textContent='Refresh cookie list';
      } catch {el('count').textContent='Cookie access unavailable for this page.';}
    }
    btn.disabled=false;
    btn.onclick=async()=>{
      try {
        if (!await chrome.permissions.request(grant)) throw Error();
        await read();
      } catch {el('count').textContent='No permission granted. Nothing was read.';}
    };
    forget.onclick=async()=>{
      try {
        if (!await chrome.permissions.remove({permissions:['cookies']})) throw Error();
        el('cookies').replaceChildren();
        el('count').textContent='Cookie permission removed across all sites. Stored cookies are unchanged.';
        forget.hidden=true;
        btn.textContent='Inspect cookies for this site';
        if (url.origin!=='https://en.wikipedia.org') await chrome.permissions.remove({origins:grant.origins});
      } catch {el('count').textContent='Check extension permissions in Chrome settings.';}
    };
    await read();
    try {
      const {rows,seconds}=await chrome.tabs.sendMessage(tab.id,{resourceSummary:true,origin:url.origin},{frameId:0});
      const block=el('activity');
      block.replaceChildren();
      add(block,'strong',rows.reduce((sum,[,n])=>sum+n,0)+' resource entries · '+rows.length+' other hosts');
      add(block,'small','Page age '+seconds+'s. Partial browser log, including cached files and related subdomains. It cannot show what was shared or why.');
      for (const [host,count] of rows) add(block,'div',host+' × '+count);
    } catch {el('activity').textContent='Reload this tab to enable the resource snapshot.';}
  }
  el('privacy').ontoggle=async()=>{
    if (el('privacy').open) {
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
      await inspect(tab);
    }
  };
})();

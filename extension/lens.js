(() => {
  const host = document.createElement('div');
  const root = host.attachShadow({mode:'closed'});
  const css = document.createElement('style');
  css.textContent = `
    :host{all:initial;position:fixed!important;z-index:2147483647!important}
    *{box-sizing:border-box}
    section{background:#fffdf7;color:#193934;box-shadow:0 5px 26px #10252138;border:1px solid #cbd4ca;
      font:14px/1.43 system-ui;text-align:left;border-radius:16px;width:min(355px,96vw);
      max-height:90vh;overflow:auto;padding:17px;overflow-wrap:anywhere;color-scheme:light}
    header{letter-spacing:3px;font:bold 16px Georgia;display:flex;align-items:center;gap:9px}
    b{display:block;font:600 11px system-ui;text-transform:uppercase;letter-spacing:1.3px;color:#586a61;margin:14px 0 4px}
    p{margin:4px 0} a{color:#006a5d;display:block;text-underline-offset:3px;padding:4px 0}
    button,input{font:inherit;border:0;border-radius:9px;padding:8px 10px}
    button{background:#13463f;color:white;cursor:pointer;margin-top:5px}
    button:hover{background:#226257}
    button.seal{margin:0;border:2px solid #eed7a6;border-radius:50%;width:34px;height:34px;
      color:#ffe2ac;padding:0;font:bold 21px Georgia;box-shadow:0 2px 9px #0003}
    header button{margin:0 0 0 auto;padding:0 7px;background:none;color:#25433e;font-size:20px}
    header button:hover{background:#eee}
    input{width:100%;border:1px solid #acbcb4;background:white;color:#143c35}
    small{display:block;color:#52655f;font-size:12px;margin-top:6px}
    article{border-top:1px solid #d8dfd9;margin-top:10px;padding-top:6px}
  `;
  root.append(css);
  let psychology=false, enabled = false, target, timer, pinned, last, original;
  function node(tag, text, parent=root) {
    const n = document.createElement(tag);
    n.textContent = text;
    parent.append(n);
    return n;
  }
  function button(parent, text, click) {
    const n = node('button',text,parent);
    n.onclick = click;
    return n;
  }
  function link(parent, text, url) {
    const a = node('a',text,parent);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }
  let insight;
  function displayReview() {
    const result = automatic.result(target);
    if (!result || !target) return;
    const seal=root.querySelector('.seal');
    if (seal) seal.textContent='P•';
    if (!insight) return;
    insight.replaceChildren();
    node('b',result.error ? 'Automatic review' : result.provider+' · unverified analysis',insight);
    if (result.source) link(insight,'Related excerpt · '+result.source.title,'https://en.wikipedia.org/?curid='+Number(result.source.pageid));
    if (result.stamp) node('small',result.stamp,insight);
    node('p',result.excerpt,insight);
    node('p',result.error || result.text,insight);
    const box=host.getBoundingClientRect();
    place(box.left,box.top);
  }
  document.addEventListener('publius-review-ready',displayReview);
  function close() {
    automatic.cancel();
    insight=null;
    clearTimeout(timer);
    if (target && original) {
      for (const [key,value,priority] of original) {
        target.style.setProperty(key,value,priority);
      }
    }
    original = target = last = pinned = null;
    host.remove();
    root.replaceChildren(css);
  }
  function place(x,y) {
    document.documentElement.append(host);
    const box = host.getBoundingClientRect();
    host.style.setProperty('left',Math.max(2,Math.min(innerWidth-box.width-5,x))+'px','important');
    host.style.setProperty('top',Math.max(2,Math.min(innerHeight-box.height-5,y))+'px','important');
  }
  function panel(x,y) {
    pinned = true;
    root.replaceChildren(css);
    const card = node('section','');
    const head = node('header','PUBLIUS',card);
    button(head,'×',close).ariaLabel = 'Close';
    place(x,y);
    return card;
  }
  function show(x,y) {
    if (!target?.isConnected || pinned) return;
    const d = inspect(target);
    const card = panel(x,y);
    const label = t => node('b',t,card);
    const line = t => node('p',t,card);
    insight=node('div','',card);
    displayReview();
    if (psychology) {
      const cues=languageClues(d.text);
      if (cues.length) {
        label('How the wording works');
        for (const cue of cues) {
          node('strong',cue.label+' · “'+cue.quote+'”',card);
          line(cue.question);
        }
        node('small','These phrases can also appear in quotations, warnings or satire. They do not establish intent or accuracy.',card);
      }
    }
    label('Page origin');
    line(location.hostname);
    if (d.author || d.date) line('Page lists '+[d.author.slice(0,90),d.date.slice(0,32)].filter(Boolean).join(' · '));
    else line('No page byline or publication date found.');
    if (d.canonical) link(card,'Declared canonical · '+d.canonical.host,d.canonical);
    if (d.asset) link(card,'Media served by '+d.asset.host,d.asset);
    label('Authenticity');
    line(d.disclosure ? 'Page wording includes “'+d.disclosure[0]+'”. Check its context. Origin unverified.' :
      'Unknown · No creator or AI origin verified.');
    label('Evidence');
    if (d.text) line('“'+d.text.slice(0,140)+(d.text.length>140?'…':'')+'”');
    if (d.canonical && d.canonical.hostname !== location.hostname)
      line('This page names another host as canonical. Check which copy came first.');
    if (d.links.length && d.links.every(u=>u.hostname===location.hostname))
      line('These links stay on the same host. Independent support is unresolved.');
    const ref = reference(d.text);
    if (ref) link(card,(ref.agrees?'Date matches':'Date differs from')+' US National Archives · '+ref.date,ref.url);
    if (!d.links.length && !ref) line('No nearby source link found. Accuracy unresolved.');
    for (const url of d.links) {
      link(card,'Nearby link · '+url.host,url).title = url.href;
      if (d.text.length >= 18) button(card,'Compare wording ↗',() =>
        chrome.runtime.sendMessage({compare:url.href,text:d.text}));
    }
    if (d.links.length) node('small','Links alone do not establish support. Compare opens the link and checks its visible text locally.',card);
    if (d.media) link(card,'Inspect a file in Content Credentials ↗','https://contentcredentials.org/verify');
    if (d.text) {
      label('Investigate');
      button(card,'Review with AI ↗',() => chrome.runtime.sendMessage({review:d.text}));
      node('small','Preview and edit in a separate extension tab before sharing.',card);
      const input = node('input','',card);
      input.value = d.text.slice(0,160);
      input.maxLength = 160;
      input.ariaLabel = 'Edit search terms';
      node('small','Only these terms go to the service you choose.',card);
      const results = document.createElement('article');
      const lookup = button(card,'Search Wikipedia',async () => {
        if (!input.value.trim()) return;
        const query = input.value.trim();
        input.disabled = lookup.disabled = true;
        results.textContent = 'Looking up sources…';
        try {
          const rows = await chrome.runtime.sendMessage({lookup:query});
          if (!rows) throw Error();
          results.textContent = rows.length ? 'Related reading · relevance is not confirmation.' : 'No matches. Try fewer words.';
          for (const row of rows) {
            link(results,row.title,'https://en.wikipedia.org/?curid='+Number(row.pageid));
            node('small',row.snippet,results);
            if (query.length >= 20 && normalize(row.snippet).includes(normalize(query)))
              node('small','Matching wording in excerpt · check the article’s citations.',results);
          }
        } catch { results.textContent = 'Lookup unavailable. Try again later.'; }
        input.disabled = lookup.disabled = false;
        place(x,y);
        results.scrollIntoView({block:'nearest'});
      });
      const facts = link(card,'Search Google Fact Check Explorer ↗','https://toolbox.google.com/factcheck/explorer');
      const update = () => facts.href = 'https://toolbox.google.com/factcheck/explorer/search/'+encodeURIComponent(input.value);
      input.oninput = () => { update(); results.replaceChildren(); };
      update();
      card.append(results);
    }
    place(x,y);
  }
  function focus(el,x,y) {
    target = el;
    automatic.dwell(el);
    original = ['outline','outline-offset'].map(k=>[k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);
    el.style.setProperty('outline','2px solid #168572','important');
    el.style.setProperty('outline-offset','3px','important');
    const seal = button(root,'P',()=>show(x,y));
    seal.className = 'seal';
    displayReview();
    seal.ariaLabel = 'Inspect with PUBLIUS';
    seal.onmouseenter = () => show(x,y);
    place(x+40>innerWidth ? x-43 : x+8,y-15);
  }
  document.addEventListener('pointermove',e=>{
    if (!enabled || pinned || e.pointerType === "touch" || !e.isTrusted || e.target===host || e.buttons) return;
    let el = e.target.closest?.('img,video,audio,canvas,svg,p,li,blockquote,figcaption,h1,h2,h3,h4,h5,h6,td,pre,a,span,div');
    if (el?.closest('.ytp-caption-window-container')) el=el.closest('.html5-video-player')?.querySelector('video') || el;
    if (el?.matches("span,a")) el = el.closest("p,li,blockquote,figcaption,h1,h2,h3,td") || el;
    if (!el || el.isContentEditable || el.closest('form,input,textarea,button,[role=textbox],[contenteditable]') ||
        (!el.matches('img,video,audio,canvas,svg') && (el.childElementCount>24 || el.textContent.length>5000 || !clean(el.textContent)))) {
      close(); return;
    }
    if (target === el && Math.hypot(e.clientX-last[1],e.clientY-last[2]) < 70) return;
    close();
    last = [el,e.clientX,e.clientY];
    timer = setTimeout(()=>focus(...last),430);
  },true);
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') close();
    if (enabled && e.altKey && e.shiftKey && e.code==='KeyP' && last && !pinned) {
      clearTimeout(timer);
      if (!target) focus(...last);
      show(last[1],last[2]);
    }
  },true);
  document.addEventListener('pointerdown',e=>{if(e.target!==host) close()},true);
  window.addEventListener('scroll',()=>{if(!pinned) close()},{passive:true});
  chrome.storage.onChanged.addListener(changes=>{
    if (changes.psychology) { psychology=!!changes.psychology.newValue; close(); }
    if (changes.enabled) { enabled = changes.enabled.newValue; close(); }
  });
  chrome.storage.local.get({enabled:true,psychology:false}).then(async settings=>{
    enabled = settings.enabled;
    psychology = settings.psychology;
    if (!enabled || window !== top) return;
    const item = await chrome.runtime.sendMessage({check:true});
    if (!item) return;
    const found = normalize(document.body.innerText).includes(normalize(item.text));
    close();
    const card = panel(innerWidth-370,16);
    node('b',found?'Wording found':'No exact match on load',card);
    node('p',item.text,card);
    node('small','Compared visible text ignoring case, whitespace and curly quotes. A match does not prove accuracy. Dynamic or paraphrased text can be missed.',card);
  });
})();

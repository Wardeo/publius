const clean = s => (s || '').replace(/\s+/g,' ').trim();
const normalize = s => clean(s).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'");
function web(value) {
  try {
    if (!value) return;
    const u = new URL(value, document.baseURI);
    if (/^https?:$/.test(u.protocol) && !u.username && !u.password) return u;
  } catch {}
}
function inspect(el) {
  const meta = name => document.querySelector('meta[name="'+name+'"],meta[property="'+name+'"]')?.content;
  const media = el.matches('img,video,audio,canvas,svg');
  const block = el.closest('figure,blockquote,p,li,article,section') || el;
  const caption = el.closest('figure')?.querySelector('figcaption')?.innerText;
  const text = clean(media ? caption || el.alt || el.title : el.innerText || el.textContent).slice(0,500);
  const asset = media && web(el.currentSrc || el.getAttribute('src'));
  const author = clean(meta('author') || document.querySelector('[rel=author]')?.textContent);
  const date = clean(meta('article:published_time'));
  const canonical = web(document.querySelector('link[rel=canonical]')?.href);
  const links = new Map();
  const add = value => {
    const u = web(value);
    if (u && u.href.split('#')[0] !== location.href.split('#')[0]) links.set(u.href,u);
  };
  add(el.closest('a')?.href);
  add(block.getAttribute('cite'));
  for (const a of block.querySelectorAll('a[href]')) {
    add(a.href);
    if (links.size >= 3) break;
  }
  const disclosure = text.match(/\b(?:ai[- ]generated|generated (?:by|with|using) (?:ai|artificial intelligence|chatgpt|midjourney|dall.e)|deepfake|digitally altered|synthetic media)\b/i);
  return {media,text,asset,author,date,canonical,links:[...links.values()].slice(0,3),disclosure};
}

// Narrow, whole-statement checks. A shared keyword cannot establish agreement.
function reference(text) {
  const s = normalize(text).replace(/[.!]$/,'');
  const cases = [
    [/^(?:the )?(?:u\.s\. |united states )?constitution (?:of the united states )?was signed (?:on |in )?(.+)$/, 'September 17, 1787', 'https://www.archives.gov/founding-docs/constitution'],
    [/^(?:the )?declaration of independence was adopted (?:on |in )?(.+)$/, 'July 4, 1776', 'https://www.archives.gov/founding-docs/declaration'],
    [/^(?:the )?bill of rights was ratified (?:on |in )?(.+)$/, 'December 15, 1791', 'https://www.archives.gov/founding-docs/bill-of-rights']
  ];
  for (const [pattern,date,url] of cases) {
    const match = s.match(pattern);
    if (!match || !/^(?:(?:january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2}, )?\d{4}$/.test(match[1])) continue;
    if (s.includes('constitution') && !/u\.s\.|united states/.test(s)) continue;
    return {date,url,agrees:normalize(date).endsWith(match[1])};
  }
}

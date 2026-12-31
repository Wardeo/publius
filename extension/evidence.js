const clean = s => (s || '').replace(/\s+/g,' ').trim();
const normalize = s => clean(s).toLowerCase().replace(/[“”]/g,'"').replace(/[‘’]/g,"'");
// Initials and common abbreviations do not end a sentence.
const sentences = text => text.split(
  /(?<=[.!?]["”’)]?)(?<!\b(?:[A-Z]|Mr|Mrs|Ms|Dr|Prof|Sen|Rep|Gov|Gen|Lt|Col|Sgt|St|Jr|Sr|No|vs|Inc|Corp|Co|Ltd|Jan|Feb|Mar|Apr|Aug|Sept|Oct|Nov|Dec)\.)\s+/);
// Text someone is writing, and controls they are using, are never evidence.
const EDITABLE='label,legend,fieldset,input,textarea,select,button,[contenteditable],[role=textbox],[role=searchbox],[role=combobox],[role=spinbutton]';
const PRIVATE_FIELD='input[type=password],input[autocomplete*="cc-" i],input[autocomplete*="one-time-code" i],input[autocomplete*="password" i]';
function editable(el,path=[]) {
  return document.designMode==='on' || el.isContentEditable || !!el.closest(EDITABLE) ||
    path.some(node=>node instanceof Element && node.matches(EDITABLE)) ||
    !!el.querySelector('[contenteditable],[role=textbox],textarea');
}
// A visible sign-in or payment field suggests the whole page is private right now.
function privateField(scope=document) {
  // Helper frames are often tiny or hidden.
  if (window!==top && (innerWidth<40 || innerHeight<12)) return false;
  if (Array.from(scope.querySelectorAll(PRIVATE_FIELD)).some(field=>
    field.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))) return true;
  // Components can hide their fields from the page's own selectors.
  for (const el of scope.querySelectorAll('*')) {
    const inner=el.shadowRoot || (el.localName.includes('-') && globalThis.chrome?.dom?.openOrClosedShadowRoot?.(el));
    if (inner && privateField(inner)) return true;
  }
  return false;
}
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

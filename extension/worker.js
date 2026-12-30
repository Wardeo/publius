// Only the new tab receives the excerpt. Keep pending comparisons in memory.
const pending = new Map();
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.check) {
    const item = pending.get(sender.tab.id);
    if (!item || sender.frameId !== 0 || item.expires < Date.now()) return;
    pending.delete(sender.tab.id);
    if (new URL(sender.url).origin === item.origin) reply(item);
    return;
  }
  if (!message.compare) return;
  const url = new URL(message.compare);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
  chrome.tabs.create({url:'about:blank'}).then(tab => {
    pending.set(tab.id, {origin:url.origin, text:message.text.slice(0,500), expires:Date.now()+30000});
    return chrome.tabs.update(tab.id,{url:url.href});
  });
});
chrome.tabs.onRemoved.addListener(id => pending.delete(id));

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (typeof message.lookup !== 'string') return;
  const params = new URLSearchParams({
    action:'query', list:'search', srsearch:message.lookup.slice(0,160),
    srlimit:'3',format:'json',utf8:'1'
  });
  fetch('https://en.wikipedia.org/w/api.php?'+params, {
    credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
    headers:{'Api-User-Agent':'Publius/0.1 (https://github.com/Wardeo/publius)'},
    signal:AbortSignal.timeout(9000)
  }).then(r => {
    if (!r.ok) throw Error();
    return r.json();
  }).then(data => reply(data.query.search.map(({title,pageid,snippet}) =>
    ({title,pageid,snippet:snippet.replace(/<[^>]*>/g,'')}))))
    .catch(() => reply(null));
  return true;
});

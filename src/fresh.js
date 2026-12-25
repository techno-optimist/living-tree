// A page saved with the browser's own "Save page as" holds what was on the screen that day. That is cleared here, so the page starts new.
// This must run before anything else: the copies a page saves of itself are made from what is here now.
const HOSTS = ['stage', 'journeys', 'ui', 'film', 'intro'], find = i => document.getElementById(i);
if (!find('boot') || HOSTS.some(i => find(i)?.firstChild)) {
  const html = document.documentElement, keep = [...HOSTS, 'boot'];
  html.removeAttribute('style'); html.dataset.mode = 'intro';
  [...document.head.querySelectorAll('style')].slice(1).forEach(e => e.remove()); // the page is sent with one, the rest were added while it ran
  for (const e of [...document.body.children]) if (!keep.includes(e.id) && !/^(SCRIPT|NOSCRIPT)$/.test(e.tagName)) e.remove();
  for (const i of HOSTS) { const e = find(i); if (!e) continue; e.replaceChildren(); for (const a of ['style', 'inert', 'aria-hidden']) e.removeAttribute(a); }
  let boot = find('boot'); if (!boot) { boot = document.createElement('div'); boot.id = 'boot'; boot.setAttribute('role', 'status'); find('intro').after(boot); } boot.removeAttribute('style'); boot.removeAttribute('inert');
}

// "Make your family's tree": five calm steps from a family file to one page of light. Everything happens on this device.
import {CONFIG, PEOPLE} from './data.js';
import {CSS} from './maker/style.js';
import {h, btn, box, plural, names} from './maker/parts.js';
import {createWork} from './maker/work.js';
import {createSapling} from './maker/sapling.js';
import {bring, brings, heart, living, yours, save, counts, problem} from './maker/steps.js';
import {openFile, readTree} from './import/open.js';
import * as store from './ui/store.js';
import {isApplePhone} from './silent.js';

const STEPS = [['Your family', bring], ['The heart', heart], ['The living', living], ['Make it yours', yours], ['Save it', save]];
let open = null, held = null; // work is held while the page is open, so closing the maker by mistake loses nothing
const guard = e => { if (held?.unsaved) { e.preventDefault(); e.returnValue = ''; } }; // the browser asks before the page goes, also after Close for now

// The family already in this page, when it is a real one and not the example
function ownTree() {
  if (CONFIG.sample || !PEOPLE.length) return null; let raw; try { raw = JSON.parse(document.getElementById('tree-data').textContent); } catch { return null; }
  return {title: CONFIG.title, id: CONFIG.id, notes: store.notes().length, read: () => { const t = readTree(raw, store.added(), store.notes()); return {...t, kind: 'own', gone: store.gone(), trust: true, config: {...t.config, heart: t.config.heart.length ? t.config.heart : CONFIG.heart}}; }};
}

export function openMaker(app = {}) {
  if (open) return open.focus(); const calm = !!app.bus?.state.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches, from = document.activeElement, own = ownTree();
  if (!document.getElementById('mk-style')) document.head.append(h('style', {id: 'mk-style'}, CSS));
  const work = held ||= createWork(), page = h('div', {class: 'mk-page'}), canvas = h('canvas', {'aria-hidden': 'true'}), count = h('div', {class: 'mk-count', 'aria-live': 'polite'}), foot = h('footer', {class: 'mk-foot'}), nav = h('ol', {class: 'mk-steps'}), toastBox = h('div', {role: 'status'}), undo = btn('Undo', () => { const l = work.undo(); if (l) ctx.toast('Undone: ' + l + '.'); }, {icon: 'undo', class: 'mk-undo'});
  const mid = h('div', {class: 'mk-mid'}, page, h('div', {class: 'mk-side'}, canvas, count)), root = h('div', {class: 'mk', role: 'dialog', 'aria-modal': 'true', 'aria-label': own ? 'Change this tree' : 'Make your family’s tree', tabindex: '-1'}, h('header', {class: 'mk-top'}, h('h1', null, own ? 'Change this tree' : 'Make a tree'), h('nav', {'aria-label': 'Steps', style: 'display:contents'}, nav), undo, btn('Close', close, {icon: 'close'})), mid, foot, toastBox);
  const others = [...document.body.children].filter(e => e.tagName !== 'SCRIPT' && !e.inert); others.forEach(e => { e.inert = true; }); document.body.append(root); app.engine?.pause?.();
  const sapling = createSapling(canvas, calm); let timer = 0;

  const ctx = {work, root, calm, step: 1, own: own && {...own, open: () => { ctx.oops = ''; ctx.ask = null; work.begin(own.read(), 'opening this tree'); ctx.go(4); }}, reading: null, oops: '', ask: null, photos: null,
    go(n) { if (n > 1 && !work.s.people.length) return; ctx.step = n; ctx.oops = ''; draw(true); },
    redraw: () => draw(true), show(el) { page.replaceChildren(el); foot.hidden = true; top(); },
    toast(t, ms = 5000) { clearTimeout(timer); toastBox.replaceChildren(...(t ? [h('div', {class: 'mk-toast'}, t)] : [])); if (t) timer = setTimeout(() => toastBox.replaceChildren(), ms); },
    typed(base, n) { ctx.ask = null; work.begin(base, 'typing the first names', {n}); ctx.go(2); },
    async load(file) {
      if (ctx.reading) return; ctx.oops = ''; ctx.ask = null; ctx.step = 1; const me = ctx.reading = {stop: new AbortController()}; draw(true);
      try { const t = await openFile(file, {signal: me.stop.signal, onProgress: p => { if (me.bar) { me.bar.style.transform = 'scaleX(' + p.part.toFixed(3) + ')'; me.text.textContent = p.people ? p.people.toLocaleString('en-US') + ' people so far' : 'Opening the file'; } sapling.sparks(p.people); }}); if (open !== me_) return; ctx.reading = null; ctx.ask = question(t); if (!ctx.ask) work.begin(t); draw(true); }
      catch (e) { if (!e?.code) console.error(e); ctx.reading = null; ctx.oops = problem(e); if (open === me_) draw(true); } finally { sapling.sparks(0); }
    }};
  // A file may be a newer one of the family that is open, or a second copy of the same tree. When only the family can tell, the page asks, and changes nothing until then.
  function question(t) {
    const s = work.s, held = !!s.base, mine = held ? null : own?.read(), people = held ? s.people : mine?.people, title = held ? (s.title || '').trim() || work.auto.title : own?.title; if (!people) return null;
    const start = () => { if (mine) work.begin(mine, 'opening this tree'); }, act = (label, go, gold) => ({label, gold, go: () => { ctx.ask = null; go?.(); draw(true); }}), plain = label => act(label, () => work.begin(t));
    if (t.kind === 'gedcom') { const {sure, both} = work.judge(t, people); if (sure === 'other' || (held && sure === 'same')) return null;
      return {title: 'Is this a newer file of the same family?', text: [(both ? plural(both, 'person is', 'people are') + ' in this file and in ' : 'We could not find the same people in this file and in ') + title + '.', 'If it is the same family, we keep your words, photos and book, and the people your family added.'], acts: [act('Yes, the same family', () => { start(); work.begin(t, 'opening a newer file', {}, {same: true}); }, true), plain('No, another family'), act('Stop, change nothing')]}; }
    if (t.kind !== 'tree' || !t.config.id || t.config.id !== (held ? s.base.id : own.id)) return null; const probe = held ? work : Object.assign(createWork(), {changed() {}}); if (mine) probe.begin(mine); const r = probe.look(t), some = r.joined.length + r.notes.length + r.more.any, b = brings(r.brings);
    return {title: 'This is another copy of ' + title, text: [r.joined.length > 0 && 'It has ' + plural(r.joined.length, 'person', 'people') + ' that your tree does not have: ' + names(r.joined.map(p => p.name)) + '.', r.notes.length > 0 && 'It has ' + plural(r.notes.length, 'new note', 'new notes') + ' for the time capsule.', ...b.come, r.rest.length > 0 && 'We cannot see where these belong in your tree, so they stay in the copy: ' + names(r.rest.map(p => p.name)) + '.', r.left.length > 0 && 'You took these out before, so they stay out: ' + names(r.left.map(p => p.name)) + '.', r.shut > 0 && plural(r.shut, 'note was', 'notes were') + ' left out of the time capsule before, so ' + (r.shut === 1 ? 'it stays' : 'they stay') + ' out.', ...b.stay, !some && (b.stay.length ? 'There is nothing else in it that we can add.' : 'We found nothing new in it.')].filter(Boolean),
      acts: [some > 0 && act('Add them to my tree', () => { start(); work.join(t); }, true), act(some ? 'Open this copy instead' : 'Open this copy', () => work.begin(t), !some), act('Stop, change nothing')].filter(Boolean)};
  }
  if (own && work.s.own) work.forget(store.gone()); // and a note may have been removed
  // somebody may have used Add yourself since the maker was last open
  if (own && work.s.own && (r => r.joined.length || r.notes.length)(work.look(own.read(), true))) work.join(own.read(), 'adding who joined the tree', true);
  function top() { page.scrollTop = 0; mid.scrollTop = 0; page.querySelector('h2')?.focus({preventScroll: true}); }
  function side() { const s = work.s; root.dataset.step = ctx.step; undo.disabled = !work.canUndo; undo.title = work.canUndo ? 'Undo: ' + work.canUndo : ''; sapling.show(work.x, s.heart, ctx.step === 3 ? work.living : null); count.replaceChildren(...[counts(ctx)].flat().filter(Boolean)); }
  function draw(fresh) {
    if (!STEPS[ctx.step - 1] || (!work.s.people.length && ctx.step > 1)) ctx.step = 1; const was = [page.scrollTop, mid.scrollTop], a = document.activeElement, key = !fresh && page.contains(a) && (a.getAttribute('aria-label') || a.textContent || a.value); // opened guides and the place on the page are kept
    const opened = fresh ? [] : [...page.querySelectorAll('details[open]>summary')].map(e => e.textContent.replace(/\d+/g, '')), have = work.s.people.length > 0; page.replaceChildren(STEPS[ctx.step - 1][1](ctx)); if (isApplePhone() && ctx.step < 5) page.firstChild.querySelector('h2')?.after(h('p', {class: 'mk-hint'}, 'Save your tree before you reload or leave this page. An iPhone or iPad does not ask first.')); // it ignores beforeunload
   
    nav.replaceChildren(...STEPS.map(([t], i) => h('li', null, h('button', {type: 'button', class: i + 1 < ctx.step || (have && i < 1) ? 'mk-lit' : '', disabled: !have && i > 0, 'aria-current': i + 1 === ctx.step ? 'step' : null, onclick: () => ctx.go(i + 1)}, h('i'), h('span', null, t)))));
    foot.hidden = !!ctx.reading || !have || ctx.step === 1; foot.replaceChildren(...[ctx.step > 1 && btn('Back', () => ctx.go(ctx.step - 1), {icon: 'back'}), ctx.step < 5 && btn('Next: ' + STEPS[ctx.step][0].toLowerCase(), () => ctx.go(ctx.step + 1), {gold: true})].filter(Boolean)); side();
    if (fresh) return top(); page.firstChild.style.animation = 'none'; for (const e of page.querySelectorAll('details>summary')) if (opened.includes(e.textContent.replace(/\d+/g, ''))) e.parentElement.open = true; page.scrollTop = was[0]; mid.scrollTop = was[1];
    if (key && !page.contains(document.activeElement)) { const e = [...page.querySelectorAll('button,input,textarea')].find(e => (e.type === 'radio' || e.type === 'checkbox' ? e.parentElement.textContent : e.getAttribute('aria-label') || e.textContent || e.value) === key && !e.disabled) || page.querySelector('input:checked'); (e || page.querySelector('h2'))?.focus({preventScroll: true}); }
  }
  work.changed = quiet => quiet ? side() : draw(false);
  function leave() { open = null; clearTimeout(timer); sapling.stop(); if (!work.unsaved) removeEventListener('beforeunload', guard); root.remove(); others.forEach(e => { e.inert = false; }); if (app.bus?.state.mode !== 'journeys') app.engine?.resume?.(); if (location.hash === '#make') try { history.replaceState(null, '', location.pathname + location.search); } catch { /* fine */ } if (from?.isConnected) from.focus({preventScroll: true}); }
  function close() { if (!work.unsaved) return leave(); const shut = box(root, 'Close without saving?', [h('p', null, 'Your work is kept while this page stays open. It is gone if you close the page or the browser.'), h('div', {class: 'mk-acts'}, btn('Keep working', () => shut(), {gold: true}), btn('Close for now', leave, {line: true}))]); }
  addEventListener('beforeunload', guard);
  root.addEventListener('keydown', e => { const typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !/radio|checkbox|range/.test(e.target.type); if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo.click(); } else if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); close(); } e.stopPropagation(); });
  // a file can be dropped anywhere
  const over = v => root.classList.toggle('mk-over', v); let depth = 0;
  root.addEventListener('dragenter', e => { e.preventDefault(); depth++; over(true); }); root.addEventListener('dragover', e => e.preventDefault()); root.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; over(false); } });
  root.addEventListener('drop', e => { e.preventDefault(); depth = 0; over(false); const f = [...e.dataTransfer.files]; if (!f.length || root.querySelector('.mk-shade')) return; if (ctx.step === 4 && f.every(x => /^image\//.test(x.type))) return ctx.photos(f); ctx.load(f[0]); });
  const me_ = open = {focus: () => root.focus()}; draw(true); return me_;
}

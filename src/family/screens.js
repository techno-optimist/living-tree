// What the family adds, on screen: the part of a person's card, the three forms, and the list of everything. Used by the tree (ui.js) and by the plain page (ui/plain.js).
import {BY_ID, spousesOf, parentsOf} from '../data.js';
import {h, btn} from '../ui/dom.js';
import {makeSearch, find, stale} from '../ui/search.js';
import {pretty, firstName, years, toHeart, cap, forgetKin, diedYoung} from '../ui/facts.js';
import {newId} from '../ui/store.js';
import {MOST, goodName, hiddenSince} from './rules.js';
import {ready} from './picture.js';
import {family, canJoin, SHOWS, items, addedTo, isMine, alsoGoes, setName, showName, addMemory, addPhoto, addSomeone, takeBack, deleteForGood, deleteMany, unread, putBack, look, photoUrl, setUnsent} from './state.js';

export const canTell = id => family.canAdd && BY_ID.get(id)?.living === false; // words and photos are only for people who have died
const called = p => firstName(p) || pretty(p.name);
const FAILED = 'That did not save.', KEPT = 'Your words are still here.', EVERYONE = 'Everyone with a link to this tree can read this and copy it. Please leave out phone numbers, addresses and private things about living people.', NAMES = 'Everyone with a link to this tree will see this name. Please ask before adding someone else. For a child, ask their parent first. A first name is enough.', NO_LIVING = 'This tree leaves out photos of living people.', LIVES = 'New people count as living, so only their name is shown. ' + (family.owner ? 'To add memories of someone who has died, add them when you change the tree.' : 'To add memories of someone who has died, ask the person who made the tree to add them.');
const said = e => { const m = String(e?.message || '').trim(); return m && m.length < 200 && !(e instanceof TypeError || e instanceof RangeError) ? ' ' + m : ''; }, mute = (t, more) => h('p', {class: 'ui-mute', ...more}, t), and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];
const day = at => at ? new Date(at).toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'}) : '', from = i => [i.by ? 'From ' + i.by : 'From the family', day(i.at)].filter(Boolean).join(', ');
const field = (label, input, hint) => h('label', {class: 'ui-field'}, h('span', null, label), hint && h('small', null, hint), input);
function pick(label, list, now, go) { // one answer out of a few, as big buttons
  const set = h('div', {class: 'ui-chips', role: 'radiogroup', 'aria-label': label}, list.map(([v, t]) => h('button', {type: 'button', role: 'radio', class: 'ui-chip', 'aria-checked': String(v === now), onclick: e => { for (const b of set.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); go(v); }}, t)));
  set.addEventListener('keydown', e => { const k = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!k) return; e.preventDefault(); const b = [...set.children], n = b[(b.indexOf(document.activeElement) + k + b.length) % b.length]; n.focus(); }); // Enter or the space bar chooses: some answers open a search
  return h('div', null, h('p', {class: 'ui-ask'}, label), set);
}
// Typed words are kept here until they are on the tree, whatever happens to the panel. Only leaving the page loses them.
const drafts = new Map(), draft = key => drafts.get(key) || drafts.set(key, {key: newId()}).get(key);
// Is something here that would be lost with the page? Not after Cancel, and not a photo that may not be added
const unsent = d => !d.aside && !!(d.text?.trim() || d.name?.trim() || d.photo && !['yes', 'unsure'].includes(d.living)), tellUnsent = d => { if (d) d.aside = false; setUnsent([...drafts.values()].some(unsent)); }, finished = key => { drafts.delete(key); tellUnsent(); };

/** panel: from createPanel. go(id): opens somebody's card. zoom(pics, at): the lightbox. changed({came, left}): people came or went. */
export function createFamily({panel, go, zoom, changed}) {
  const settle = r => { if (r.came.length || r.left.length) { stale(); forgetKin(); changed(r); } return r; };
  let form = ''; const open = (label, build, name = 'give', key = '') => { form = key; panel.open(name, {label, build, tall: true}); }, leave = (id, item) => { panel.close(true); if (!BY_ID.has(id)) return openAll(); go(id); reveal(item); };
  // A card may hold many things, and the newest is at its end
  const reveal = item => { const el = item && item.note.kind !== 'person' && panel.el.querySelector('[data-note="' + item.id + '"]'); if (!el) return; panel.show(el); el.focus({preventScroll: true}); };

  // An answer that comes after the form was closed: a short word at the bottom, and never over what somebody is doing now
  let word = null; const drop = () => { word?.remove(); word = null; panel.el.style.removeProperty('--later'); };
  function later(text, label, act, ms) {
    drop(); let from = document.activeElement; const root = panel.el.parentElement, shut = () => { drop(); (from?.isConnected && from !== document.body ? from : panel.name ? panel.el.querySelector('.ui-scroll') : [...root.querySelectorAll('button')].find(b => b.checkVisibility()))?.focus({preventScroll: true}); };
    const mine = word = h('div', {class: 'ui-oops ui-later', role: 'status', onfocusin: e => { if (e.relatedTarget && !mine.contains(e.relatedTarget)) from = e.relatedTarget; }}, h('span', null, text), btn(label, () => { drop(); act(); }, {class: 'ui-line'}), btn('Close', shut, {icon: 'close', hideLabel: true, aria: 'Close this message'}));
    root.append(mine); panel.el.style.setProperty('--later', mine.offsetHeight + 24 + 'px'); if (ms) setTimeout(() => mine === word && (mine.contains(document.activeElement) ? shut() : drop()), ms); // room at the end of the panel, so nothing there stays under the message
  }
  const reopen = key => { const [what, id] = key.split(/ (.*)/s); if (what === 'person') openJoin(); else if (canTell(id)) (what === 'memory' ? openMemory : openPhoto)(id); };
  /** Somebody else is chosen while a form is open. Gives what to say once their card is there: the words are kept. */
  function aside() { const key = form, d = drafts.get(key); if (panel.name !== 'give' || !d || d.busy || !unsent(d)) return () => {}; const [what, id] = key.split(/ (.*)/s); return () => later((what === 'person' ? 'The person you were adding' : 'Your ' + what + ' of ' + (BY_ID.has(id) ? called(BY_ID.get(id)) : 'someone')) + ' is not added yet.', 'Open it again', () => reopen(key)); }

  // The end of every form: the name, what others will see, the warnings and the buttons
  function finish(box, key, d, {check, words = () => '', notice, act, done, cancel}) {
    const named = SHOWS !== 'living', warn = h('div', {class: 'ui-care', role: 'alert', hidden: true}), wait = h('p', {role: 'status', class: 'ui-mute'}), who = h('input', {type: 'text', class: 'ui-input', maxlength: String(MOST.by), autocomplete: 'name', autocapitalize: 'words', enterkeyhint: 'done', value: d.by ?? family.name, oninput: () => { d.by = who.value; }, onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } }});
    const tell = (...kids) => { warn.replaceChildren(...kids.filter(Boolean)); warn.hidden = !kids.length; if (kids.length) panel.show(warn); };
    const copy = () => { const t = box.querySelector('textarea'); t.focus({preventScroll: true}); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* then they are selected at least */ } wait.textContent = ok ? 'Copied. You can paste your words somewhere safe.' : 'Your words are selected now. Copy them from there.'; };
    const add = btn('Add to the tree', () => send(), {icon: 'plus', class: 'ui-main'}), stop = btn('Cancel', () => { if (!d.busy) { d.aside = true; setUnsent([...drafts.values()].some(unsent)); } cancel(); }, {class: 'ui-line'});
    const paint = () => { for (const e of box.querySelectorAll('input,textarea,button')) if (e !== stop) e.disabled = !!d.busy; stop.lastChild.textContent = d.busy ? 'Close' : 'Cancel'; wait.textContent = d.busy ? 'Adding it to the tree. Please keep this page open.' : ''; if (d.busy) tell(); else if (d.fail) tell(h('p', null, d.fail), words().trim() && h('div', {class: 'ui-acts'}, btn('Copy my words', copy, {class: 'ui-line'}))); };
    const step = part => { if (part > 0 && part < 1) wait.textContent = 'Adding it to the tree: ' + Math.round(part * 100) + '%. Please keep this page open.'; };
    const seen = () => warn.isConnected && panel.name === 'give'; Object.assign(d, {paint, step, seen, done: r => seen() ? done(r) : later('Added.', 'See it', () => { if (r.item?.state !== 'shown') return openAll(); go(r.item.person); reveal(r.item); }, 15000)}); // the form may have been closed and opened again before an answer came
    async function send(sure = false) {
      if (d.busy) return; d.fail = ''; const m = check() || (named && !who.value.trim() && ['Please add your name, so the family knows who it is from.', who]);
      if (m) { tell(h('p', null, m[0])); m[1]?.focus(); return; }
      const l = !sure && words().trim() && look(words()); if (l && (l.contact || l.living)) {
        tell(h('p', null, h('b', null, 'This may have private things in it.')), h('p', null, [l.contact && 'There may be a phone number or an address in it.', l.living && 'It may name someone who is living.'].filter(Boolean).join(' ')), h('div', {class: 'ui-acts'}, btn('Change it', () => { tell(); box.querySelector('textarea')?.focus(); }, {class: 'ui-main'}), btn('Add it anyway', () => send(true), {class: 'ui-line'}))); warn.querySelector('button').focus({preventScroll: true}); return;
      }
      if (named && who.value.trim() !== family.name) setName(who.value); d.busy = true; d.paint();
      try { const r = settle(await act(p => d.step(p))); d.busy = false; finished(key); d.done(r); }
      catch (e) { d.busy = false; d.fail = FAILED + (words().trim() ? ' ' + KEPT : '') + said(e); d.paint(); if (!d.seen()) later(d.fail, 'Open it again', () => reopen(key)); else if (add.isConnected) add.focus({preventScroll: true}); }
    }
    box.append(named ? field('Your name', who, 'Everyone with a link to this tree will see ' + (SHOWS === 'first' ? 'your first name.' : 'this. A first name is enough.')) : mute('This tree leaves out the names of living people, so it will not say who this is from.', {style: 'margin-top:18px'}), h('p', {class: 'ui-note'}, notice), warn, wait, h('div', {class: 'ui-acts'}, add, stop)); paint(); if (!d.busy) tellUnsent(d);
  }
  // "Added.", and a way back
  function thanks(item, id, more) {
    open('Added', box => { const undo = h('div'); box.append(h('h2', {class: 'ui-h', tabindex: '-1'}, 'Added.'), h('p', {class: 'ui-lead'}, 'Everyone with a link to this tree will see it when they open the tree.' + (family.owner ? '' : ' You can take it back while this page is open. After that, ask the person who made the tree.')),
      h('div', {class: 'ui-acts'}, btn(item.note.kind === 'person' ? 'See ' + called(BY_ID.get(id)) : 'See it', () => leave(id, item), {class: 'ui-main'}), more, btn('Take it back', e => askBack(item, undo, () => { box.replaceChildren(h('h2', {class: 'ui-h', tabindex: '-1'}, 'Taken back.'), h('p', {class: 'ui-lead'}, 'It is hidden now.'), h('div', {class: 'ui-acts'}, btn('Back to the tree', () => panel.close(), {class: 'ui-main'}))); box.firstChild.focus(); }, e.currentTarget), {class: 'ui-line'})), undo); }, 'gave'); // nothing is left to finish here, so touching somebody else on the tree goes on to them
    panel.el.querySelector('.ui-h')?.focus({preventScroll: true}); if (item.note.kind === 'person') panel.half();
  }

  // ---- the forms ----
  function openMemory(id) {
    const p = BY_ID.get(id), key = 'memory ' + id, d = draft(key), title = 'A memory of ' + called(p);
    open(title, box => {
      const text = h('textarea', {class: 'ui-input ui-words', rows: '7', maxlength: String(MOST.text), autocapitalize: 'sentences', oninput: () => { d.text = text.value; tellUnsent(d); left(); }}), room = h('p', {class: 'ui-mute', 'aria-live': 'polite'}), left = () => { const n = MOST.text - text.value.length; room.textContent = n < 300 ? 'Room for ' + n + ' more letters.' : ''; room.hidden = n >= 300; };
      text.value = d.text || ''; box.append(h('h2', {class: 'ui-h'}, title), field('Your memory', text, family.hint), room); left();
      finish(box, key, d, {notice: EVERYONE, words: () => text.value, check: () => !text.value.trim() && ['Please write something first.', text], act: () => addMemory(p, text.value, d.key), done: r => thanks(r.item, id, btn('Add another memory', () => openMemory(id), {class: 'ui-line'})), cancel: () => leave(id)});
      if (!d.busy) text.focus({preventScroll: true});
    }, 'give', key);
  }
  function openPhoto(id) {
    const p = BY_ID.get(id), key = 'photo ' + id, d = draft(key), title = 'A photo of ' + called(p);
    open(title, box => {
      const oops = h('p', {class: 'ui-care', role: 'alert', hidden: !d.oops}, d.oops), input = h('input', {type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const f = input.files[0]; if (!f) return; const say = choose.lastChild; choose.disabled = true; say.textContent = 'Opening the photo'; d.oops = ''; let got = null; try { got = await ready(f); } catch (e) { d.oops = said(e).trim() || 'That photo could not be opened. Please try another one.'; } if (got) { drop(); d.photo = got; d.url = URL.createObjectURL(got.blob); d.living = ''; tellUnsent(d); } if (panel.name === 'give' && box.contains(input)) openPhoto(id); }}); // the form may have been closed while the photo was opening
      const drop = () => { if (d.url) URL.revokeObjectURL(d.url); d.photo = d.url = null; }, choose = btn(d.photo ? 'Choose another photo' : 'Choose a photo', () => input.click(), {icon: 'plus', class: d.photo ? 'ui-line' : 'ui-main'});
      box.append(h('h2', {class: 'ui-h'}, title), d.url ? h('img', {class: 'ui-print', src: d.url, alt: 'The photo you chose'}) : mute('Choose a photo from this device. If it is a printed photo, take a picture of it first.', {style: 'margin-top:12px'}), oops, input, h('div', {class: 'ui-acts'}, choose, !d.photo && btn('Cancel', () => leave(id), {class: 'ui-line'})));
      if (!d.photo) return choose.focus({preventScroll: true});
      const rest = h('div', {class: 'ui-rest'}), draw = () => {
        rest.replaceChildren(); if (!d.living) return;
        if (d.living !== 'no') { rest.append(h('p', {class: 'ui-care', role: 'alert'}, NO_LIVING), h('div', {class: 'ui-acts'}, btn('Back to ' + called(p), () => { drop(); finished(key); leave(id); }, {class: 'ui-line'}))); return; }
        const words = h('textarea', {class: 'ui-input ui-words', rows: '3', maxlength: String(MOST.caption), oninput: () => { d.text = words.value; tellUnsent(d); }}); words.value = d.text || ''; rest.append(field('What is in the photo?', words, 'You can leave this empty. Say who, where and when, if you know.'));
        finish(rest, key, d, {notice: EVERYONE.replace('read this', 'see this'), words: () => words.value, check: () => null, act: s => addPhoto(p, d.photo, words.value, s, d.key), done: r => { drop(); thanks(r.item, id, btn('Add another photo', () => openPhoto(id), {class: 'ui-line'})); }, cancel: () => leave(id)});
      };
      box.append(pick('Is anyone in it still living?', [['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']], d.living, v => { if (d.busy) return; d.living = v; tellUnsent(d); draw(); panel.show(rest); }), rest); draw(); if (d.busy) choose.disabled = true;
    }, 'give', key);
  }
  function openJoin(near) { // near: whose card it was opened from
    const key = 'person', d = draft(key); if (near && !d.busy && near !== d.near) Object.assign(d, {near, way: '', other: undefined, also: []}); d.also = (d.also || []).filter(i => BY_ID.has(i)); if (d.other && !BY_ID.has(d.other)) d.other = undefined; if (d.near && !BY_ID.has(d.near)) d.near = d.way = ''; if (!d.busy) d.seek = false;
    open('Add a person', box => {
      const back = () => near && BY_ID.has(near) ? leave(near) : panel.close(), top = [h('h2', {class: 'ui-h'}, 'Add a person')];
      if (!d.near) {
        const s = makeSearch({label: 'Search for someone in the tree', placeholder: 'Type a name', onPick: i => { Object.assign(d, {near: i, way: '', other: undefined, also: []}); openJoin(near); }});
        box.append(...top, h('p', {class: 'ui-lead ui-mute'}, 'Who in the tree is their mother, father, husband, wife or partner?'), h('div', {class: 'ui-form'}, s.el), h('div', {class: 'ui-acts'}, btn('Cancel', back, {class: 'ui-line'}))); s.input.focus({preventScroll: true}); return;
      }
      const k = BY_ID.get(d.near), nm = called(k), seen = h('div', {'aria-live': 'polite'}), short = mute('', {hidden: true}), name = h('input', {type: 'text', class: 'ui-input', maxlength: String(MOST.name), autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', value: d.name || '', oninput: () => { d.name = name.value; tellUnsent(d); match(); }});
      const match = () => { const q = name.value.trim(), ids = q.length > 2 ? find(q, 3, p => diedYoung(p)).filter(i => q.includes(' ') || BY_ID.get(i).living) : [], shown = SHOWS === 'first' && q && showName(q); short.hidden = !shown || shown === q || shown === 'Living'; short.textContent = 'This tree shows only first names of living people, so it will say “' + shown + '”.';
        seen.replaceChildren(...(ids.length ? [mute('Are they already here? Touch the name to see.', {style: 'margin-bottom:8px'}), h('div', {class: 'ui-chips'}, ids.map(i => h('button', {type: 'button', class: 'ui-chip', onclick: () => leave(i)}, h('span', null, pretty(BY_ID.get(i).name), ' ', h('small', null, cap(toHeart(i)) || years(i))))))] : [])); };
      const mates = spousesOf(d.near), ups = parentsOf(d.near).slice(0, 2), others = h('div', {class: 'ui-rest'}); if (d.way === 'sibling' && !ups.length) d.way = '';
      const draw = turn => { // turn: 'pick' or 'seek', where the keyboard goes on after an answer
        others.replaceChildren(); if (d.way === 'partner') others.append(besides('Is their mother or father in the tree too?', 'Add their mother or father', 'Search for their mother or father', 2));
        if (d.way === 'sibling') others.append(mute((ups.length > 1 ? 'Their parents in the tree: ' : 'Their parent in the tree: ') + and(ups.map(i => pretty(BY_ID.get(i).name))) + '.'), besides('Is their husband, wife or partner in the tree too?', 'Add their partner', 'Search for their partner', 1));
        if (d.way !== 'child') return; if (d.other === undefined && !d.seek && !mates.length) d.other = '';
        const known = [...new Set([...mates, d.other].filter(Boolean))], other = v => { d.other = v; d.seek = false; d.also = d.also.filter(i => i !== v); draw('pick'); };
        const set = pick('Who is their other parent?', [...known.map(i => [i, pretty(BY_ID.get(i).name)]), ['find', 'Someone else in the tree'], ['', 'Leave this out']], d.seek ? 'find' : d.other ?? null, v => { if (v !== 'find') return other(v); d.seek = true; d.other = undefined; draw('seek'); }); others.append(set);
        if (d.seek) { const s = makeSearch({label: 'Search for their other parent', placeholder: 'Type a name', skip: p => p.id === d.near, onPick: other}); others.append(s.el); if (turn) s.input.focus(); } else if (turn) set.querySelector('[aria-checked=true]')?.focus({preventScroll: true});
        others.append(besides('Is their husband, wife or partner in the tree too?', 'Add their partner', 'Search for their partner', 1));
      };
      // the other way they belong: a partner for a child, a mother or father for a partner. Most people can pass it by
      const besides = (ask, add, find, most) => {
        const box = h('div'), paint = turn => {
          const s = turn === 'seek' && makeSearch({label: find, placeholder: 'Type a name', skip: p => p.id === d.near || p.id === d.other || d.also.includes(p.id) || (d.way === 'sibling' && ups.includes(p.id)), onPick: i => { d.also = [...d.also, i]; paint('out'); }});
          const out = d.also.map(i => btn('Take out', () => { d.also = d.also.filter(j => j !== i); paint('more'); }, {class: 'ui-soft', aria: 'Take out ' + pretty(BY_ID.get(i).name)})), more = !s && d.also.length < most && btn(add, () => paint('seek'), {icon: 'plus', class: 'ui-line'});
          box.replaceChildren(h('p', {class: 'ui-ask'}, ask), ...d.also.map((i, k) => h('p', null, pretty(BY_ID.get(i).name) + ' ', out[k])), s ? s.el : more ? h('div', {class: 'ui-acts', style: 'margin-top:0'}, more) : ''); (s ? s.input : turn === 'out' ? out.at(-1) : turn === 'more' && more)?.focus?.();
        }; paint(); return box;
      };
      const way = pick('How do they belong?', [['child', 'Child of ' + nm], ['partner', 'Husband, wife or partner of ' + nm], ups.length && ['sibling', 'Brother or sister of ' + nm]].filter(Boolean), d.way, v => { if (d.way !== v) { d.also = []; d.other = undefined; } d.way = v; d.seek = false; draw(); }), say = pick('What should the tree call them?', [['F', 'She'], ['M', 'He'], ['U', 'They']], d.sex, v => { d.sex = v; });
      box.append(...top, h('p', {class: 'ui-lead'}, 'Beside ' + pretty(k.name) + '. ', btn('Choose someone else', () => { d.near = ''; openJoin(near); }, {class: 'ui-soft'})), mute(LIVES), field('Their name', name), seen, short, say, way, !ups.length ? h('p', {class: 'ui-mute', style: 'margin-top:12px'}, 'For a brother or sister, choose their mother or father first. ', btn('Choose their mother or father', () => { d.near = ''; openJoin(near); }, {class: 'ui-soft'})) : '', others, mute('To add a mother or father for someone who is already here, ask the person who made the tree.', {style: 'margin-top:18px'})); match(); draw();
      finish(box, key, d, {notice: NAMES, cancel: back, words: () => '', check: () => { const n = name.value.trim(); return !n ? ['Please type a name first.', name] : !goodName(n) ? ['Please type only a name.', name] : showName(n) === 'Living' ? ['Please type a first name.', name] : !d.sex ? ['Please choose She, He or They.', say.querySelector('button')] : !d.way ? ['Please choose how they belong.', way.querySelector('button')] : d.way === 'child' && d.other === undefined ? ['Please choose their other parent, or “Leave this out”.', others.querySelector('.ui-find input') || others.querySelector('button')] : null; },
        act: () => addSomeone({id: d.id ||= newId(), name: name.value, sex: d.sex, parents: d.way === 'child' ? [d.near, d.other].filter(Boolean) : d.way === 'sibling' ? ups : d.also, partner: d.way === 'partner' ? d.near : d.also[0] || ''}, d.key), done: r => r.item.state === 'shown' ? thanks(r.item, r.item.person, btn('Add another person', () => openJoin(near), {class: 'ui-line'})) : openAll()});
      if (!d.busy) name.focus({preventScroll: true});
    }, 'give', key);
  }

  // ---- taking back, showing again, deleting ----
  function ask(where, words, yes, act, done, from, no = 'Keep it') { // from: the button that asked, where the keyboard goes back to
    const say = h('p', {role: 'status', class: 'ui-mute'}), row = h('div', {class: 'ui-care'}, words.filter(Boolean).map(t => h('p', null, t)), h('div', {class: 'ui-acts'}, btn(yes, async () => { const all = row.querySelectorAll('button'); for (const b of all) b.disabled = true; say.textContent = 'One moment.'; let r; try { r = await act(); } catch (e) { say.textContent = 'That did not work.' + (said(e) || ' Please try again.'); for (const b of all) b.disabled = false; return; } settle(r); if (row.isConnected) done(); }, {class: 'ui-line'}), btn(no, () => { row.remove(); from?.focus({preventScroll: true}); })), say); where.replaceChildren(row); row.querySelector('button').focus({preventScroll: true}); panel.show(row);
  }
  const also = i => { const l = i.note.kind === 'person' && i.state === 'shown' ? alsoGoes(i) : []; return l.length > 0 && and(l) + ' will go too, because ' + (i.name || 'this person') + ' joins them to the tree.'; };
  const askBack = (i, where, done, from) => ask(where, ['Take it back?', also(i), family.owner ? 'The page stops showing it. You can show it again. If nobody should have it, delete it for good.' : 'This hides it. The person who made the tree can delete it for good.'], 'Yes, take it back', () => takeBack(i), done, from);
  const askDelete = (i, where, done, from) => ask(where, ['Delete this for good? It cannot be brought back.', also(i)], 'Yes, delete it', () => deleteForGood(i), done, from);
  const nameOf = i => i.person && BY_ID.has(i.person) ? pretty(BY_ID.get(i.person).name) : i.note.kind === 'person' ? i.name : i.note.called || 'someone';
  function tools(i, done) { // what may be done with one thing, and room for the question
    const where = h('div'), off = i.state === 'off', which = ': ' + ({memory: 'a memory of ', photo: 'a photo of '}[i.note.kind] || '') + nameOf(i) + (i.by ? ', from ' + i.by : ''), b = [off && family.owner && btn('Show it again', e => ask(where, ['Show it to everyone again?'], 'Yes, show it', () => putBack(i), done, e.currentTarget, 'Leave it hidden'), {class: 'ui-soft', aria: 'Show it again' + which}), !off && family.canAdd && (family.owner || isMine(i)) && btn('Take it back', e => askBack(i, where, done, e.currentTarget), {class: 'ui-soft', aria: 'Take it back' + which}), family.owner && btn('Delete for good', e => askDelete(i, where, done, e.currentTarget), {class: 'ui-soft', aria: 'Delete for good' + which})].filter(Boolean);
    return b.length > 0 && [h('div', {class: 'ui-tools'}, b), where];
  }

  // ---- showing ----
  const near = (el, go) => { if (!globalThis.IntersectionObserver) return go(); const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { o.disconnect(); go(); } }, {root: panel.el.querySelector('.ui-scroll'), rootMargin: '800px 0px'}); o.observe(el); };
  function photo(i, pics, at) { // fetched when it comes near the screen, never before
    const img = h('img', {alt: ''}), b = h('button', {type: 'button', class: 'ui-print', disabled: true, 'aria-label': 'See larger: ' + (i.note.caption || 'photo'), style: 'aspect-ratio:' + i.note.w + '/' + i.note.h + ';width:min(100%,' + (44 * i.note.w / i.note.h).toFixed(1) + 'vh)', onclick: () => { const l = pics.filter(p => p.src); zoom(l, l.indexOf(pics[at])); }}, h('span', {role: 'status'}, 'Loading the photo')), box = h('div', null, b);
    const get = () => photoUrl(i.note.media).then(u => { pics[at].src = img.src = u; b.disabled = false; b.replaceChildren(img); }, () => { box.replaceChildren(mute('This photo did not load. '), btn('Try again', () => { box.replaceChildren(b); get(); }, {class: 'ui-soft'})); }); near(b, get); return box;
  }
  const words = i => i.note.kind === 'memory' ? h('p', {class: 'ui-told', dir: 'auto'}, i.note.text) : i.note.caption ? h('p', {class: 'ui-told', dir: 'auto'}, i.note.caption) : '';
  /** The family's part of a card, to go under the story. */
  function card(id) {
    const p = BY_ID.get(id), all = addedTo(id), again = () => BY_ID.has(id) ? go(id) : openAll(), pics = all.filter(i => i.note.kind === 'photo').map(i => ({i, src: '', caption: i.note.caption, people: [id]}));
    const acts = [canTell(id) && btn('Add a memory', () => openMemory(id), {icon: 'plus', class: 'ui-line'}), canTell(id) && family.photos && btn('Add a photo', () => openPhoto(id), {icon: 'plus', class: 'ui-line'}), canJoin && btn('Add a person', () => openJoin(id), {icon: 'plus', class: 'ui-line'})].filter(Boolean);
    const line = i => h('p', {class: 'ui-mute'}, i.note.kind === 'person' ? (i.by ? 'Added by ' + i.by : 'Added') + (i.at ? ', ' + day(i.at) : '') : from(i));
    const add = acts.length > 0 ? h('div', {class: 'ui-acts'}, acts) : !p.living && lookOnly(), first = acts.length > 0 && all.length > 2; // nobody has to read past everything to find the buttons
    return [first && add, all.length > 0 && h('section', {class: 'ui-sec ui-gifts'}, h('h3', null, 'From the family'), all.map(i => h('article', {'data-note': i.id, tabindex: '-1'}, i.note.kind === 'photo' && photo(i, pics, pics.findIndex(x => x.i === i)), words(i), line(i), tools(i, again)))),
      !first && add, p.family && family.canAdd && mute(LIVES, {style: 'margin-top:12px'})].filter(Boolean);
  }
  const lookOnly = () => !family.canAdd && family.adding && mute(family.failed ? 'What the family added did not load, so nothing can be added just now. Please open the tree again.' : family.owner ? 'With the editing link, your family can add memories and photos here.' : 'Want to add something? Ask the family for the editing link.', {style: 'margin-top:22px'});
  /** Everything the family added, newest first. */
  function openAll() {
    panel.open('gifts', {label: 'What the family added', tall: true, build: box => {
      const all = items().slice().sort((a, b) => b.at - a.at), draw = l => h('ul', {class: 'ui-gifts'}, l.map(one)), name = nameOf, WHAT = {memory: 'A memory of ', photo: 'A photo of ', person: ''};
      const one = i => { const full = i.state !== 'shown', t = i.note.text || i.note.caption || '', cut = !full && t.length > 220; return h('li', null, h('h4', {dir: 'auto'}, WHAT[i.note.kind] + name(i)), i.note.kind === 'photo' && full && photo(i, [{src: '', caption: i.note.caption, people: []}], 0), t && h('p', {class: 'ui-told', dir: 'auto'}, cut ? t.slice(0, 200).replace(/\s+\S*$/, '') + '…' : t), i.note.kind === 'person' && mute('A new person on the tree'), i.state === 'living' && mute('Not shown, because ' + name(i) + ' counts as living.'), mute(from(i)), i.state === 'shown' && BY_ID.has(i.person) && h('div', {class: 'ui-acts'}, btn(i.note.kind === 'person' ? 'See them' : 'See it', () => { go(i.person); reveal(i); }, {class: 'ui-line', aria: 'See ' + name(i)})), tools(i, openAll)); };
      const on = all.filter(i => i.state === 'shown'), lost = all.filter(i => i.state === 'lost' || i.state === 'living'), off = all.filter(i => i.state === 'off');
      box.append(h('h2', {class: 'ui-h'}, 'What the family added'));
      if (family.failed) box.append(h('p', {class: 'ui-care'}, 'What the family added did not load.')); else if (!on.length) box.append(h('p', {class: 'ui-lead'}, 'Nothing yet.'));
      if (canJoin) box.append(h('p', {class: 'ui-mute', style: 'margin-top:12px'}, 'To add a memory or a photo, open the card of someone who has died.'), h('div', {class: 'ui-acts'}, btn('Add a person', () => openJoin(), {icon: 'plus', class: 'ui-line'}))); else { const l = lookOnly(); if (l) box.append(l); }
      if (on.length) box.append(draw(on));
      if (family.owner && lost.length) box.append(h('section', {class: 'ui-sec'}, h('h3', null, 'No place on the tree now'), mute('The page shows these only to you. Delete them for good if nobody should have them.'), draw(lost)));
      if (family.owner && off.length) box.append(h('section', {class: 'ui-sec'}, h('h3', null, 'Taken back'), mute('These are hidden. The page shows them only to you. Delete them for good if nobody should have them.'), draw(off)));
      if (family.owner && !family.failed) many(box, all, unread());
    }});
  }
  /** For the owner, when somebody misused the link: what cannot be read, and everything since a day, each with one answer. */
  function many(box, all, bad) {
    const things = n => n.toLocaleString('en-US') + (n === 1 ? ' thing' : ' things');
    if (bad.length) { const where = h('div'); box.append(h('section', {class: 'ui-sec'}, h('h3', null, 'Could not be read'), mute(things(bad.length) + (bad.length === 1 ? ' that was added cannot be read. It is shown to nobody, but it takes' : ' that were added cannot be read. They are shown to nobody, but they take') + ' up room on the tree.'), h('div', {class: 'ui-acts'}, btn('Delete what cannot be read', e => ask(where, ['Delete ' + things(bad.length) + ' for good?'], 'Yes, delete', () => deleteMany([], bad), openAll, e.currentTarget), {class: 'ui-line'})), where)); }
    if (all.length < 2) return; const from = at => { const d = new Date(at); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }, days = [...new Set(all.flatMap(i => [i.at, i.hid]).filter(Boolean).map(from))].sort((a, b) => b - a), since = t => all.filter(i => !t || i.at >= t), hidden = t => t ? hiddenSince(all, t) : [], where = h('div'), acts = h('div', {class: 'ui-acts'});
    const pickDay = h('select', {class: 'ui-input', 'aria-label': 'Since which day?', onchange: () => paint()}, days.map(t => { const n = since(t).length, k = hidden(t).length; return h('option', {value: String(t)}, 'Since ' + day(t) + ': ' + [(n || !k) && things(n), k && k.toLocaleString('en-US') + ' older hidden'].filter(Boolean).join(', ')); }), h('option', {value: '0'}, 'Everything: ' + things(all.length)));
    box.append(h('section', {class: 'ui-sec'}, h('h3', null, 'Delete many at once'), mute('If someone misused your link, delete everything that was added since a day, and show again what was hidden. Then make a new link.', {style: 'margin-bottom:12px'}), pickDay, acts, where));
    // Older things may also have been hidden by the owner, so showing them again is a choice of its own
    const paint = () => { const t = +pickDay.value, l = since(t), old = hidden(t); where.replaceChildren(); acts.replaceChildren(...[
      l.length > 0 && btn('Delete these', e => ask(where, ['Delete ' + things(l.length) + ' for good? ' + (t ? 'This is everything that was added since ' + day(t) + ', from everyone.' : 'This is everything that was ever added.') + ' It cannot be brought back.'], 'Yes, delete', () => deleteMany(l), openAll, e.currentTarget), {class: 'ui-line'}),
      old.length > 0 && btn('Show what was hidden', e => ask(where, ['Show ' + things(old.length) + ' to everyone again? ' + (old.length === 1 ? 'It is older, and was hidden' : 'They are older, and were hidden') + ' since ' + day(t) + '. That may be something you took back yourself, so look under “Taken back” first.'], 'Yes, show', () => deleteMany([], old.flatMap(i => i.undos)), openAll, e.currentTarget, old.length === 1 ? 'Leave it hidden' : 'Leave them hidden'), {class: 'ui-line'})].filter(Boolean)); }; paint();
  }
  return {card, aside, openAll, openJoin, openMemory, openPhoto, button: () => btn('What the family added', openAll, {icon: 'star', class: 'ui-line'})};
}

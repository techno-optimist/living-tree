// "Add yourself": one warm question at a time, up to someone the tree already knows.
import {BY_ID, NOW, spousesOf} from '../data.js';
import * as bus from '../bus.js';
import {h, btn} from './dom.js';
import {makeSearch, find, stale} from './search.js';
import {years, toHeart, cap, diedYoung, firstName, forgetKin, pretty} from './facts.js';
import * as store from './store.js';

const words = (sex, m, f, u) => sex === 'M' ? m : sex === 'F' ? f : u;
export function createAdd({panel, go, welcome, changed}) {
  let me, chain, known, other, married, mate, box;
  const reset = () => { me = null; chain = []; known = null; other = null; married = false; mate = null; };
  const last = () => chain.at(-1) || me, whose = p => p === me ? 'your' : firstName(p) + '’s';
  const show = (...kids) => { box.replaceChildren(lamps(), ...kids.filter(Boolean)); box.scrollTop = 0; box.querySelector('.ui-input')?.focus({preventScroll: true}); };
  function lamps() {
    if (!me) return ''; const li = (t, w) => h('li', {class: w ? 'ui-wait' : ''}, t);
    return h('ol', {class: 'ui-lamps', 'aria-label': 'So far'}, li(me.name), chain.map(c => li(c.name)), known ? li(pretty(BY_ID.get(known).name)) : li('the tree', true));
  }
  // A name, and how we should speak of them.
  function nameForm({title, lead, options, ask, go: next, label, here, back, skip, start}) {
    let sex = start?.sex || null; const input = h('input', {type: 'text', class: 'ui-input', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', maxlength: '80', 'aria-label': label, placeholder: 'First and last name'}); if (start) input.value = start.name;
    const seen = h('div', {'aria-live': 'polite'}), warn = h('p', {class: 'ui-warn', role: 'alert', hidden: true});
    const look = () => { const q = input.value.trim(), ids = here && q.length > 2 ? find(q, 3, p => diedYoung(p)).filter(i => q.includes(' ') || BY_ID.get(i).living) : []; seen.replaceChildren(...(ids.length ? [h('p', {class: 'ui-mute', style: 'margin-bottom:8px'}, here.ask), h('div', {class: 'ui-chips'}, ids.map(i => h('button', {type: 'button', class: 'ui-chip', onclick: () => here.pick(i)}, h('span', null, pretty(BY_ID.get(i).name), ' ', h('small', null, cap(toHeart(i)) || years(i))))))] : [])); };
    input.addEventListener('input', look);
    const set = h('div', {class: 'ui-chips', role: 'radiogroup', 'aria-label': ask}, options.map(([v, t], i) => h('button', {type: 'button', role: 'radio', class: 'ui-chip', 'aria-checked': String(sex === v), onclick: e => { sex = v; for (const b of set.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); warn.hidden = true; }}, t)));
    set.addEventListener('keydown', e => { const k = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!k) return; e.preventDefault(); const b = [...set.children], n = b[(b.indexOf(document.activeElement) + k + b.length) % b.length]; n.focus(); n.click(); });
    const ok = () => { const name = input.value.replace(/\s+/g, ' ').trim(); const m = !name ? 'Please type a name first.' : !sex ? 'Please pick one of these: ' + options.map(o => o[1]).join(', ') + '.' : ''; if (m) { warn.textContent = m; warn.hidden = false; (!name ? input : set.firstChild).focus(); return; } next({name, sex}); };
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok(); } }); // a website may show this page in a frame where forms cannot be sent, so this is not one
    const f = h('div', {class: 'ui-form'}, input, seen, h('div', null, h('p', {class: 'ui-mute', style: 'margin-bottom:8px'}, ask), set), warn, h('div', {class: 'ui-acts', style: 'margin-top:4px'}, btn('Next', ok, {class: 'ui-main'}), skip && btn(skip[0], skip[1], {class: 'ui-line'}), back && btn('Back', back)));
    show(h('h2', {class: 'ui-h'}, title), lead && h('p', {class: 'ui-lead ui-mute'}, lead), f); look();
  }
  const home = () => { reset(); nameForm({title: 'Add yourself', lead: 'Your name becomes a new light on the tree. It takes about a minute.', label: 'Your name', ask: 'What should the tree call you?', options: [['F', 'She'], ['M', 'He'], ['U', 'They']], here: {ask: 'Are you already here? Touch your name.', pick: found}, go: p => { me = p; askParent(); }}); const m = manage(); if (m) box.append(m); };
  function found(id) { panel.close(true); go(id); }
  function askParent() {
    const p = last(); known = null; other = null; married = false; const deep = 1 + chain.length, slot = h('div');
    const s = makeSearch({label: 'Search for ' + whose(p) + ' mother or father', placeholder: 'Type their name', skip: x => diedYoung(x), onPick: id => { const k = BY_ID.get(id), gap = NOW - k.year; (k.living || k.added || gap < 85 + 35 * deep) ? took(id) : slot.replaceChildren(h('p', {class: 'ui-warn'}, pretty(k.name) + ' was born ' + (k.yearIsGuess ? 'about ' : 'in ') + k.year + '. Is that really ' + whose(p) + ' ' + words(k.sex, 'father', 'mother', 'parent') + '?'), h('div', {class: 'ui-acts', style: 'margin:12px 0 6px'}, btn('Yes, that is right', () => took(id), {class: 'ui-line'}), btn('No, look again', askParent))); }});
    show(h('h2', {class: 'ui-h'}, 'Who is ' + whose(p) + ' mother or father?'), h('p', {class: 'ui-lead ui-mute'}, chain.length ? 'Keep going up. Soon we will reach someone the tree knows.' : 'Pick the one who joins you to this family.'), h('div', {class: 'ui-form'}, s.el, slot),
      h('div', {class: 'ui-acts'}, btn('They are not here yet. Add them', askNew, {icon: 'plus', class: 'ui-line'}), p === me && btn('I am someone’s husband, wife or partner', askSpouse, {icon: 'link', class: 'ui-line'}), btn('Back', () => { if (chain.length) { chain.pop(); askParent(); } else home(); })));
  }
  function took(id) { known = id; const sp = spousesOf(id).filter(i => !diedYoung(BY_ID.get(i))); sp.length ? askOther(sp) : askMate(); }
  function askNew() { const p = last(); nameForm({title: 'Add ' + whose(p) + ' mother or father', lead: 'What is their name?', label: 'Their name', ask: 'Are they ' + whose(p) + '…', options: [['F', 'Mother'], ['M', 'Father'], ['U', 'Parent']], here: {ask: 'Do you mean one of these? They are already here.', pick: took}, back: askParent, go: q => { chain.push(q); askParent(); }}); }
  function askOther(sp) {
    const p = last(), k = BY_ID.get(known), back = askParent, w = 'other parent';
    show(h('h2', {class: 'ui-h'}, 'And ' + whose(p) + ' ' + w + '?'), h('p', {class: 'ui-lead ui-mute'}, (sp.length > 1 ? 'These people stand' : 'This person stands') + ' beside ' + firstName(k) + ' in the tree.'), h('div', {class: 'ui-form'}, h('div', {class: 'ui-chips'}, sp.map(i => h('button', {type: 'button', class: 'ui-chip', onclick: () => { other = i; askMate(); }}, h('span', null, 'Yes, ' + pretty(BY_ID.get(i).name)))))),
      h('div', {class: 'ui-acts'}, btn('Someone else', () => nameForm({title: 'What is their name?', lead: 'Skip this if you would rather.', label: 'Name of ' + whose(p) + ' ' + w, ask: 'Are they ' + whose(p) + '…', options: [['F', 'Mother'], ['M', 'Father'], ['U', 'Parent']], skip: ['Skip', () => { other = null; askMate(); }], back: () => askOther(sp), go: q => { other = q; askMate(); }}), {class: 'ui-line'}), btn('Back', back)));
  }
  function askSpouse() {
    const s = makeSearch({label: 'Search for your husband, wife or partner', placeholder: 'Type their name', skip: x => diedYoung(x), onPick: id => { known = id; married = true; confirm(); }});
    show(h('h2', {class: 'ui-h'}, 'Who is your husband, wife or partner?'), h('p', {class: 'ui-lead ui-mute'}, 'Pick their name. If they are not here yet, add them first.'), h('div', {class: 'ui-form'}, s.el), h('div', {class: 'ui-acts'}, btn('Back', askParent)));
  }
  function askMate() { nameForm({title: 'Do you have a husband, wife or partner?', lead: 'Add them beside you, or skip this.', label: 'Their name', ask: 'They are my…', options: [['M', 'Husband'], ['F', 'Wife'], ['U', 'Partner']], here: {ask: 'Do you mean one of these? They are already here.', pick: id => { mate = id; confirm(); }}, skip: ['Skip', () => { mate = null; confirm(); }], back: askParent, go: q => { mate = q; confirm(); }}); }
  function confirm() {
    const k = BY_ID.get(known), nm = x => typeof x === 'string' ? pretty(BY_ID.get(x).name) : x.name, line = [];
    if (married) line.push(me.name + ', ' + words(me.sex, 'husband or partner', 'wife or partner', 'husband, wife or partner') + ' of ' + nm(known) + '.');
    else { const up = [me, ...chain]; up.forEach((p, i) => line.push(p.name + ', ' + words(p.sex, 'son', 'daughter', 'child') + ' of ' + (up[i + 1]?.name || nm(known) + (other ? ' and ' + nm(other) : '')) + '.')); if (mate) line.push('Beside you: ' + nm(mate) + '.'); }
    show(h('h2', {class: 'ui-h'}, 'Does this look right?'), h('ul', {class: 'ui-story ui-src'}, line.map(t => h('li', null, t))), h('div', {class: 'ui-acts'}, btn('Light my place on the tree', make, {class: 'ui-main'}), btn('Back', married ? askSpouse : askMate)), note());
    box.querySelector('.ui-main').focus({preventScroll: true});
  }
  const note = () => h('p', {class: 'ui-mute', style: 'margin-top:22px'}, 'New people stay on this device only, until you save a copy for the family. Please ask before adding someone else’s name.');
  function make() {
    const recs = [], rec = (p, parents, spouses = []) => { const r = {id: store.newId(), name: p.name, sex: p.sex, parents, spouses: spouses.map(id => ({id}))}; recs.push(r); return r.id; };
    let mine;
    if (married) mine = rec(me, [], [known]);
    else {
      const extra = other && typeof other === 'object' ? rec(other, [], [known]) : other; let above = [known, extra].filter(Boolean);
      for (const p of [...chain].reverse()) above = [rec(p, above)];
      mine = rec(me, above, typeof mate === 'string' ? [mate] : []); if (mate && typeof mate === 'object') rec(mate, [], [mine]);
    }
    const people = store.create(recs); stale(); forgetKin(); changed();
    panel.close(true); welcome(mine, people);
  }
  function manage() {
    const list = store.added(), wait = store.waiting(), gap = wait.length > 0 && h('p', {class: 'ui-mute', style: 'margin-top:14px'}, 'Not shown in this copy of the tree, because the people they stand beside are not in it: ' + wait.map(r => r.name).join(', ') + '. They are still kept on this device.'); if (!list.length) return gap && h('section', {class: 'ui-sec ui-mine'}, gap);
    return h('section', {class: 'ui-sec ui-mine'}, h('h3', null, list.length === 1 ? 'You have added 1 person' : 'You have added ' + list.length + ' people'),
      h('ul', null, list.map(r => { const li = h('li', null, btn(r.name, () => found(r.id)), btn('Remove', () => ask(r.id, li), {class: 'ui-mute', aria: 'Remove ' + r.name})); return li; })),
      h('div', {class: 'ui-acts'}, saveBtn('ui-line')), h('p', {class: 'ui-mute', style: 'margin-top:14px'}, store.remembers ? 'They stay on this device only, until you save a copy for the family.' : 'This browser cannot remember them. Save a copy now to keep them.'), gap);
  }
  function ask(id, where) {
    const more = store.alsoGoes(id).map(i => BY_ID.get(i)?.name).filter(Boolean), n = BY_ID.get(id).name;
    const row = h('div', {style: 'width:100%'}, h('p', {class: 'ui-warn'}, 'Remove ' + n + '?' + (more.length ? ' ' + more.join(' and ') + ' will go too, because ' + n + ' joins them to the tree.' : '') + ' The page will open again.'), h('div', {class: 'ui-acts', style: 'margin:12px 0'}, btn('Yes, remove', () => { if (!store.remove(id)) { row.replaceChildren(h('p', {class: 'ui-warn'}, n + ' is off the list, but this browser cannot remember changes. Save a copy now to keep the tree without ' + n + '.'), h('div', {class: 'ui-acts'}, saveBtn('ui-line'))); return; } location.hash = 'explore'; location.reload(); }, {class: 'ui-line'}), btn('Keep', () => row.remove())));
    where.querySelector('.ui-warn')?.parentElement.remove(); where.append(row); row.querySelector('button').focus();
  }
  const saveBtn = cls => { const b = btn('Save a copy for the family', () => { const ok = store.saveCopy(); b.lastChild.textContent = ok ? 'Saved. Look in your downloads' : 'This page could not be saved'; setTimeout(() => b.lastChild.textContent = 'Save a copy for the family', 5000); }, {icon: 'save', class: cls}); return b; };
  return {build: el => { box = el; home(); }, ask, saveBtn};
}

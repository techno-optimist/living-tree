// Typing a family by hand, and putting right what the file got wrong.
import {h, btn, field, chips, finder, box, about, icon} from './parts.js';
import {typedDate} from '../import/open.js';
import {reach} from '../import/family.js';

const SEX = [['F', 'She'], ['M', 'He'], ['U', 'They']], clean = s => String(s || '').replace(/\s+/g, ' ').trim();
export const blank = (id, name = '', sex = 'U') => ({id, name, sex, birth: '', birthPlace: '', death: '', deathPlace: '', burial: '', parents: [], spouses: [], bio: '', confidence: 'high', sources: [], conflicts: [], x: {}});

const call = (label, now, pick) => h('div', {class: 'mk-field'}, h('span', {'aria-hidden': 'true'}, label), chips(label, SEX, now, pick));

// ---- start from nothing: you, your parents, and theirs ----
const SLOTS = [['you', 'You'], ['a', 'One of your parents'], ['b', 'Your other parent'], ['aa', 0], ['ab', 1], ['ba', 0], ['bb', 1]];
export function startForm(ctx, done) {
  const d = Object.fromEntries(SLOTS.map(([k]) => [k, {sex: null}])), warn = h('p', {class: 'mk-warn', role: 'alert', hidden: true}), titles = new Map();
  const head = k => { const s = SLOTS.find(s => s[0] === k); if (typeof s[1] === 'string') return s[1]; const up = clean(d[k[0]].name).split(' ')[0] || (k[0] === 'a' ? 'the first parent' : 'the other parent'); return (s[1] ? 'Another parent of ' : 'A parent of ') + up; };
  const paint = () => titles.forEach((e, k) => { e.textContent = head(k); });
  const card = k => {
    const p = d[k], t = h('h3', null, head(k)), more = h('div', {class: 'mk-two', hidden: true}, field('Born', '', v => { p.birth = v; }, {placeholder: '12 Mar 1931, or about 1930'}), field('Where', '', v => { p.birthPlace = v; }, {placeholder: 'Town, country'}), field('Died', '', v => { p.death = v; }, {placeholder: '1998'}), field('Where', '', v => { p.deathPlace = v; }, {placeholder: 'Town, country'})); titles.set(k, t);
    return h('section', {class: 'mk-person'}, t, field('Full name', '', v => { p.name = v; warn.hidden = true; paint(); }, {placeholder: 'First and last name'}), call(k === 'you' ? 'What should the tree call you?' : 'What should the tree call them?', null, v => { p.sex = v; }), k !== 'you' && h('label', {class: 'mk-tick'}, h('input', {type: 'checkbox', onchange: e => { p.died = e.target.checked; more.hidden = !p.died; }}), 'They have died'), k !== 'you' && more);
  };
  const make = () => {
    const has = k => clean(d[k].name), n = SLOTS.map(s => s[0]).filter(has); if (!has('you')) { warn.textContent = 'Please type your own name first. Everyone else joins on to you.'; warn.hidden = false; warn.scrollIntoView({block: 'center'}); return; }
    const gap = ['a', 'b'].find(k => !has(k) && (has(k + 'a') || has(k + 'b'))); if (gap) { warn.textContent = 'You named a grandparent, but not the parent in between. Please type that parent’s name too.'; warn.hidden = false; warn.scrollIntoView({block: 'center'}); return; }
    const id = Object.fromEntries(n.map((k, i) => [k, 'new-' + (i + 1)])), people = n.map(k => { const q = d[k], p = blank(id[k], clean(q.name), q.sex || 'U'); if (q.died) Object.assign(p, {birth: typedDate(q.birth), birthPlace: clean(q.birthPlace), death: typedDate(q.death), deathPlace: clean(q.deathPlace), x: {dead: true}}); else p.living = true; return p; }), by = new Map(people.map(p => [p.id, p]));
    for (const [k, a, b] of [['you', 'a', 'b'], ['a', 'aa', 'ab'], ['b', 'ba', 'bb']]) { const u = [a, b].filter(has).map(i => id[i]); if (has(k)) by.get(id[k]).parents = u; if (u.length > 1) { by.get(u[0]).spouses.push({id: u[1]}); by.get(u[1]).spouses.push({id: u[0]}); } }
    done({kind: 'typed', people, first: id.you, title: '', families: 0, problems: [], config: {}}, n.length + 1);
  };
  return h('div', {class: 'mk-in'}, h('h2', {tabindex: '-1'}, 'Start with who you know'), h('p', {class: 'mk-lead'}, 'Leave out anyone you are not sure about. You can add brothers, sisters, children and everyone else in a moment.'), card('you'), h('div', {class: 'mk-two'}, card('a'), card('b')), h('div', {class: 'mk-two'}, card('aa'), card('ab')), h('div', {class: 'mk-two'}, card('ba'), card('bb')), warn, h('div', {class: 'mk-acts'}, btn('Plant these people', make, {gold: true, icon: 'sprout'}), btn('Back', ctx.redraw)));
}

// ---- fix or add one person ----
export function editor(ctx, start = null) {
  const {work, root} = ctx; let at = start, shut; const body = h('div', {style: 'display:grid;gap:18px'});
  const change = (id, patch, label, key) => work.set({people: work.s.people.map(p => p.id === id ? {...p, ...patch} : p)}, label, {key: key && key + id, quiet: true});
  const add = (name, links = {}) => { let n = work.s.n; while (work.person('new-' + n)) n++; const p = {...blank('new-' + n, name), ...links}; return [p, n + 1]; };
  const beside = (id, other, name) => { // a brother or sister: someone with the same parents
    let list = work.s.people, n = work.s.n; const up = work.x.up(id); if (!other) { const [p, next] = add(name, {parents: up}); list = [...list, p]; n = next; } else {
      const c = work.person(other), all = [...new Set([...work.x.up(other), ...up])]; if (up.some(i => i === other || reach([other], work.x.down).has(i))) return ctx.toast('That would make someone their own ancestor.'); if (all.length > 2) return ctx.toast((c.name || 'That person') + ' already has other parents here. Take one out first.'); list = list.map(p => p.id === other ? {...p, parents: all} : p); }
    work.set({people: list, n}, 'adding a brother or sister', {quiet: true}); paint();
  };
  const link = (id, kind, other, name) => { // kind: parents, spouses, children, siblings
    if (kind === 'siblings') return beside(id, other, name);
    let list = work.s.people, n = work.s.n; if (!other) { const [p, next] = add(name); list = [...list, p]; other = p.id; n = next; }
    const child = kind === 'children' ? other : id, parent = kind === 'children' ? id : other; if (kind !== 'spouses') { const c = list.find(p => p.id === child); if (reach([child], work.x.down).has(parent)) return ctx.toast('That would make someone their own ancestor.'); if (c.parents.length > 1 && !c.parents.includes(parent)) return ctx.toast((c.name || 'That person') + ' already has two parents here. Take one out first.'); }
    const both = kind === 'children' && work.x.mates(id).length === 1 ? work.x.mates(id) : []; // a new child belongs to both partners when there is only one
    list = list.map(p => kind !== 'spouses' && p.id === child ? {...p, parents: [...new Set([...p.parents, parent, ...both])].slice(0, 2)} : kind === 'spouses' && p.id === id ? {...p, spouses: [...p.spouses.filter(s => s.id !== other), {id: other}]} : kind === 'spouses' && p.id === other ? {...p, spouses: [...p.spouses.filter(s => s.id !== id), {id}]} : p); work.set({people: list, n}, 'adding a link', {quiet: true}); paint();
  };
  const unlink = (id, kind, other) => { if (kind === 'siblings') { const up = work.x.up(id); work.set({people: work.s.people.map(p => p.id === other ? {...p, parents: p.parents.filter(i => !up.includes(i))} : p)}, 'taking out a link', {quiet: true}); return paint(); } work.set({people: work.s.people.map(p => kind === 'spouses' ? (p.id === id ? {...p, spouses: p.spouses.filter(s => s.id !== other)} : p.id === other ? {...p, spouses: p.spouses.filter(s => s.id !== id)} : p) : p.id === (kind === 'children' ? other : id) ? {...p, parents: p.parents.filter(i => i !== (kind === 'children' ? id : other))} : p)}, 'taking out a link', {quiet: true}); paint(); };
  function paint() {
    const p = at && work.person(at); if (!p) { at = null; body.replaceChildren(finder({label: 'Who would you like to change?', people: () => work.s.people, pick: id => { at = id; paint(); }}), h('div', {class: 'mk-acts'}, btn('Add someone new', () => { const [q, n] = add('New person'); work.set({people: [...work.s.people, q], n}, 'adding a person', {quiet: true}); at = q.id; paint(); }, {line: true, icon: 'plus'}), btn('Done', end, {gold: true}))); return; }
    const died = !work.living.has(at), id = at, set = (k, f = v => v) => v => change(id, {[k]: f(v)}, 'a change to ' + p.name, k), date = k => v => change(id, {[k]: typedDate(v)}, 'a change to ' + p.name, k);
    const rel = (title, kind, ids) => h('div', {class: 'mk-field'}, h('span', null, title), ids.length ? h('div', {class: 'mk-chips'}, ids.map(i => h('span', {class: 'mk-chip mk-tag'}, h('button', {type: 'button', style: 'width:auto;text-align:left;padding:0', onclick: () => { at = i; paint(); }, 'aria-label': 'Open ' + work.nameOf(i)}, work.nameOf(i)), h('button', {type: 'button', 'aria-label': 'Take out the link to ' + work.nameOf(i), onclick: () => unlink(id, kind, i)}, icon('close'))))) : null, (kind !== 'parents' || ids.length < 2) && finder({label: 'Add ' + {parents: 'a parent', spouses: 'a partner', children: 'a child', siblings: 'a brother or sister'}[kind], people: () => work.s.people, skip: q => q.id === id || ids.includes(q.id), pick: i => link(id, kind, i), create: t => link(id, kind, null, clean(t))}));
    body.replaceChildren(...[field('Full name', p.name === 'New person' ? '' : p.name, v => change(id, {name: clean(v) || 'Unknown', x: {...work.person(id).x, given: '', surname: ''}}, 'a change to ' + p.name, 'name'), {placeholder: 'First and last name'}), call('What should the tree call them?', p.sex, set('sex')),
      h('label', {class: 'mk-tick'}, h('input', {type: 'checkbox', checked: died, onchange: e => { work.set({over: {...work.s.over, [id]: e.target.checked ? 'passed' : 'living'}}, 'a change to ' + p.name, {quiet: true}); paint(); }}), 'They have died'),
      died ? h('div', {class: 'mk-two'}, field('Born', p.birth, date('birth'), {placeholder: '12 Mar 1871, or about 1870'}), field('Where', p.birthPlace, set('birthPlace', clean), {placeholder: 'Town, country'}), field('Died', p.death, date('death'), {placeholder: 'before 1920'}), field('Where', p.deathPlace, set('deathPlace', clean), {placeholder: 'Town, country'})) : h('p', {class: 'mk-mute'}, 'Dates and places are only shown for people who have died.'), died && field('A few words about them', p.bio, set('bio'), {area: true, max: 4000, hint: 'Sentences about someone who may be living are left out of the finished tree.'}),
      rel('Parents', 'parents', work.x.up(id)), rel('Husbands, wives and partners', 'spouses', p.spouses.map(s => s.id).filter(i => work.person(i))), rel('Children', 'children', work.x.down(id)),
      work.x.up(id).length ? rel('Brothers and sisters', 'siblings', [...new Set(work.x.up(id).flatMap(work.x.down))].filter(i => i !== id)) : h('div', {class: 'mk-field'}, h('span', null, 'Brothers and sisters'), h('p', {class: 'mk-mute'}, 'To add a brother or sister, add a parent first.')),
      h('div', {class: 'mk-acts'}, btn('Done', end, {gold: true}), btn('Someone else', () => { at = null; paint(); }, {line: true}), work.s.people.length > 1 && btn('Take this person out', () => { const heart = work.s.heart.filter(i => i !== id); work.set({people: work.s.people.filter(q => q.id !== id).map(q => ({...q, parents: q.parents.filter(i => i !== id), spouses: q.spouses.filter(s => s.id !== id)})), heart}, 'taking out ' + p.name, {quiet: true}); at = null; if (!heart.length) work.set({heart: work.hints[0]?.ids || []}, 'taking out ' + p.name, {key: 'heart', quiet: true}); paint(); ctx.toast(p.name + ' was taken out. Undo brings them back.'); }))].filter(Boolean)); body.parentElement?.scrollTo?.(0, 0);
  }
  const end = () => { shut(); ctx.redraw(); }; paint(); shut = box(root, 'Fix or add a person', body, end); body.querySelector('input')?.focus({preventScroll: true});
}
export {about};

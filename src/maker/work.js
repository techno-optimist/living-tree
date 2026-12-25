// What the maker is holding: the family, the choices, and every step back. Nothing here is written to disk or sent anywhere.
import {findLiving, protect, livingName, plainName, storyKeeper, cutUp, viaIn, PLAIN_ID, YEARS} from '../import/privacy.js';
import {indexOf, joined, nearest, onlyThese, suggestHearts, tie, bondOf} from '../import/family.js';
import {match, judge, keepIds, rename, renameIn, bring, extra, flat, named} from '../import/same.js';
import {hash, addedId, personId, takenOut} from '../import/added.js';
import {leftOut, typed, besides} from './words.js';
import {yearSpan} from '../import/dates.js';

export {leftOut};
export const MOST = 5000; // more lights than this and most computers grow slow
export const PAGE = 1600; // letters on one page of the book, before it is worth a second one
// A long text in parts that fit a page. It breaks after a paragraph, else after a sentence, else between two words. Not a letter is lost
export function splitPages(text, most = PAGE) {
  const out = []; let t = String(text || '').trim(); while (t.length > most) { const a = t.slice(0, most), ok = i => i > most * .4, at = [a.lastIndexOf('\n\n'), a.lastIndexOf('\n'), a.length - cutUp(a).at(-1).length, Math.max(...[...'。！？।؟۔'].map(c => a.lastIndexOf(c))) + 1, a.lastIndexOf(' ')].find(ok) || (t.charCodeAt(most) >> 10 === 55 ? most - 1 : most); out.push(t.slice(0, at).trimEnd()); t = t.slice(at).trimStart(); }
  return [...out, t];
}
const filled = f => !!f && Object.values(f.d).some(p => ['name', 'birth', 'birthPlace', 'death', 'deathPlace'].some(k => String(p[k] || '').trim()));
// out: people taken out by hand. known: how others stood beside them. Both are only used to recognise names, and are never written.
// capsule: notes for the time capsule. settled: what became of people whom visitors added (see docs/data-format.md). report: what came along from the tree before
// shut: hashes of the notes that were left out or removed. left: ids of people who went when a link to a home was left out.
const fresh = () => ({base: null, people: [], heart: [], scope: 'joined', mode: 'names', over: {}, notes: false, noNote: {}, keepPhotos: false, title: null, family: null, to: '', line: '', dedPhoto: '', bookTitle: '', portraits: {}, gallery: [], book: [], n: 1, out: [], known: [], capsule: [], noCapsule: false, shut: [], settled: {}, left: [], own: false, had: {}, was: null, report: null});
const tidyFamily = t => { t = String(t || '').replace(/\s+tree$/i, '').trim(); return !t ? null : /^\S+ family$/i.test(t) && !/^(the|our|my) /i.test(t) ? 'The ' + t.replace(/family$/i, 'family') : t; };
const byHand = p => !/^p\d+$/.test(p.id); // a family file only makes ids like these. The others were added by somebody
// Was this title or family name worked out from the names at the heart, and not typed by anybody?
function worked(c, hearts) {
  const ends = new Set(hearts.flatMap(p => { const w = plainName(p.name).replace(/[,\s]+(jr|sr|i{2,3}|iv)\.?$/i, '').split(' '); return w.slice(1).flatMap((_, i) => [w.slice(i + 1).join(' '), w.slice(0, i + 1).join(' ')]); })), t = /^The (.+) Tree$/.exec(c.title || ''), f = /^The (.+) family$/.exec(c.family || '');
  return {title: c.title === 'Our Living Tree' || !!(t && ends.has(t[1])), family: c.family === 'Our family' || !!(f && f[1].split(' and ').every(x => ends.has(x)))};
}
const newId = () => { let s = ''; for (let i = 0; i < 12; i++) s += (Math.random() * 36 | 0).toString(36); return 'tree-' + s; };

// Somebody who leaves the tree keeps what was decided about them, so a photo or a story still knows
const mark = (p, alive) => alive ? {...p, living: true} : {...p, living: false, x: {...p.x, dead: true, says: ''}};
function without(s, id, living, x) {
  const p = x.by.get(id), mates = x.mates(id).filter(i => !p.spouses.some(m => m.id === i)).map(i => ({id: i})), near = [...x.down(id), ...x.mates(id)].map(i => x.by.get(i));
  return {people: s.people.filter(q => q.id !== id).map(q => q.parents.includes(id) || q.spouses.some(m => m.id === id) ? {...q, parents: q.parents.filter(i => i !== id), spouses: q.spouses.filter(m => m.id !== id)} : q), out: [...s.out, {...mark(p, living.has(id)), spouses: [...p.spouses, ...mates]}], known: [...s.known, ...near.map(q => living.has(q.id) ? {...q, living: true} : q)]};
}
// A newer file of the same family. Everyone who was there keeps their id, so words, photos and people added by relatives stay with the right person.
function renew(old, base, wasLiving, patch) {
  const before = [...old.people, ...old.out.filter(p => !old.people.some(q => q.id === p.id))], to = match(before, base.people), was = new Map(old.people.map(p => [p.id, p])), {ids, people: read} = keepIds(base.people, to), now = new Set(read.map(p => p.id)), names = l => l.map(p => p.name);
  // somebody typed by hand keeps what was typed, where the newer file says nothing
  const list = read.map(p => { const q = was.get(p.id); if (!q || !byHand(q) || wasLiving.has(p.id)) return p; const more = Object.fromEntries(['birth', 'birthPlace', 'death', 'deathPlace', 'burial'].filter(k => !p[k] && q[k]).map(k => [k, q[k]])); return p.x?.says ? p : {...p, ...more, x: {...p.x, dead: true}}; });
  for (const p of list) { const q = was.get(p.id); if (q && named(q) && flat(q.name) !== flat(p.name)) p.x = {...p.x, aka: [...(p.x?.aka || []), ...(q.x?.aka || []), q.name]}; } // a name that was put right is still recognised in the words of the family
  // whether a couple married, and when, may have been said by the family. It stays where the newer file says nothing about it. Many files never write a parting down, so a wedding alone does not undo one
  const X0 = indexOf(old.people), X1 = indexOf(list), here0 = i => was.has(i) && !wasLiving.has(i), parted = new Set(), wed = new Set(), said = list.map(p => p.spouses.map(s => { if (!here0(p.id) || !here0(s.id)) return s; const t = tie(X0, p.id, s.id), n = tie(X1, p.id, s.id), a = bondOf(t), b = bondOf(n), both = [p.id, s.id].sort().map(i => X1.by.get(i).name).join(' and '); if (a === 'ended' && b === 'wed') { parted.add(both); return {...n, ended: true}; } if (a === 'not' && /wed|ended/.test(b)) wed.add(both); return a && !b ? t : s; })); list.forEach((p, i) => { p.spouses = said[i]; });
  const missing = old.people.filter(p => !now.has(p.id)), r = bring(list, old.people, new Map([...now].map(i => [i, i])), missing.filter(byHand).map(p => mark(p, wasLiving.has(p.id)))); let {people} = r;
  // what was decided about the living stays, unless the newer file has a clear record. Never the other way round
  const over = Object.fromEntries(Object.entries(old.over).filter(([i]) => now.has(i) || r.people.some(p => p.id === i))), line = new Date().getFullYear() - YEARS, next = findLiving(people, {over}), died = [], alive = [], stories = [], lines = []; let noted = false;
  for (const p of people) { if (!was.has(p.id) || !now.has(p.id) || Object.hasOwn(over, p.id)) continue; const a = wasLiving.has(p.id), b = next.has(p.id); if (a && !b) { if (yearSpan(p.death)) died.push(p.name); else if (!(yearSpan(p.birth)?.max < line)) over[p.id] = 'living'; } else if (!a && b) alive.push(p.name); }
  people = people.map(p => { const q = now.has(p.id) && was.get(p.id); if (!q?.bio) return p; const t = typed(q.bio, p); noted ||= t.noted; if (t.old.length) lines.push({name: p.name, text: t.old.join(' ')}); if (!t.bio) return p; stories.push(p.name); return {...p, bio: t.bio, living: p.living}; });
  let s = {people, out: old.out.filter(p => !now.has(p.id)), known: [...old.known, ...old.out, ...missing.map(p => mark(p, wasLiving.has(p.id)))]}; const again = []; for (const p of old.out) if (now.has(p.id) && !again.includes(p.name)) { again.push(p.name); s = {...s, ...without(s, p.id, new Set([p.id, ...next]), indexOf(s.people))}; }
  const here = new Set(s.people.map(p => p.id)), heart = old.heart.filter(i => here.has(i)); for (const k of ['title', 'family', 'to', 'line', 'dedPhoto', 'bookTitle', 'book', 'mode', 'was', 'capsule', 'noCapsule', 'shut', 'settled', 'left', 'own', 'had', 'keepPhotos']) patch[k] = old[k];
  patch = {...patch, ...s, over, gallery: old.gallery, portraits: Object.fromEntries(Object.entries(old.portraits).filter(([i]) => here.has(i)))};
  const carried = p => { const l = [old.portraits[p.id] && 'a portrait', !wasLiving.has(p.id) && typed(p.bio).bio && 'a story'].filter(Boolean); return p.name + (l.length ? ' (with ' + l.join(' and ') + ')' : ''); }, X = indexOf(old.people), left = new Set(missing.filter(p => !byHand(p)).map(p => p.id)), loose = r.joined.map(p => [p, [...X.up(p.id), ...X.mates(p.id), ...X.down(p.id)].filter(i => left.has(i))]).filter(([, l]) => l.length).map(([p, l]) => p.name + ' (no link to ' + l.map(i => was.get(i).name).join(' and ') + ' now)');
  // Nobody's name is kept once they were taken out, so after a save only the family can see whether somebody came back
  const newcomers = s.people.filter(p => !was.has(p.id) && now.has(p.id)), earlier = old.report?.taken ? old.report.freshIds.filter(i => here.has(i)) : [], taken = !!old.report?.taken || Object.values(old.settled).includes('') || old.out.some(p => !now.has(p.id));
  patch.report = {same: true, homes: true, parted: [...parted], wed: [...wed], kept: names(r.joined), apart: names(r.rest), apartIds: r.rest.map(p => p.id), gone: missing.filter(p => !byHand(p)).map(carried), loose, lines, taken, freshIds: [...earlier, ...newcomers.map(p => p.id)], fresh: names(newcomers), again, died, alive, stories, noted, notes: old.capsule.length};
  return {patch, first: ids.get(base.first) || base.first, heart: heart.length === old.heart.length ? heart : []};
}

export function createWork() {
  const changed = quiet => work.changed(quiet);
  let s = fresh(), past = [], lastKey = '', lastAt = 0, dirty = false; const memo = {};
  const keep = (name, deps, make) => { const m = memo[name]; if (m && m.deps.length === deps.length && m.deps.every((d, i) => d === deps[i])) return m.value; const value = make(); memo[name] = {deps, value}; return value; };
  const work = {
    changed: () => {}, get s() { return s; }, get dirty() { return dirty; }, saved() { dirty = false; if (work.form?.planted) work.form = null; },
    // what stands in the first form: {d: the boxes, planted: true once they became a tree}. It is kept here, so Back, Close and Undo lose no names
    form: null, get typing() { return filled(work.form) && !(work.form.planted && s.base); }, get unsaved() { return dirty || work.typing; }, get canUndo() { return past.at(-1)?.label || ''; },
    // key: typing in one box counts as one step
    set(patch, label, {key = '', quiet = false} = {}) { const now = Date.now(); if (!key || key !== lastKey || now - lastAt > 5000) { past.push({s, label}); if (past.length > 80) past.shift(); } lastKey = key; lastAt = now; s = {...s, ...patch}; dirty = true; changed(quiet); },
    undo() { const p = past.pop(); if (!p) return ''; s = p.s; lastKey = ''; dirty = true; changed(false); return p.label; },
    get x() { return keep('x', [s.people], () => indexOf(s.people)); },
    get living() { return keep('living', [s.people, s.over, s.base], () => findLiving(s.people, {over: s.over, trust: s.base?.trust})); },
    get hints() { return keep('hints', [s.people, s.base], () => suggestHearts(s.people, {first: s.base?.first, living: work.living, x: work.x})); },
    get linked() { return keep('linked', [s.people, s.heart], () => joined(work.x, s.heart)); },
    get shown() { return keep('shown', [s.people, s.heart, s.scope], () => { const all = s.scope === 'joined' ? work.linked : new Set(s.people.map(p => p.id)); if (all.size <= MOST) return all; const near = nearest(work.x, s.heart, MOST); if (s.scope !== 'joined') for (const i of all) { if (near.size >= MOST) break; near.add(i); } return near; }); },
    get alive() { return keep('alive', [work.shown, work.living], () => [...work.shown].filter(i => work.living.has(i)).length); },
    get others() { return keep('others', [s.out, s.known], () => [...s.out, ...s.known]); },
    // who is in a photo: somebody in the tree, or somebody who was. Whoever is not in it any more still has a say
    who: id => work.person(id) || work.others.find(p => p.id === id), shy: id => work.person(id) ? work.living.has(id) : !work.who(id) || work.keeper.alive.has(id),
    get keeper() { return keep('keeper', [s.people, work.living, work.others], () => storyKeeper(s.people, work.living, {known: work.others})); }, // what may be told of somebody's notes
    // Which sentences of somebody's story will not be in the finished tree: typed by hand, and from the notes in the file
    lost(id) { const p = work.person(id), out = t => t ? leftOut(work.keeper.scrub(t), work.keeper.tell(id, t)) : []; return !p || work.living.has(id) ? {typed: [], note: []} : {typed: out(p.bio), note: s.notes && !s.noNote[id] ? out(p.x?.note) : []}; },
    // Counted as having died because of a grave or a bare mark in the file, with no date. Without that mark they would count as living, so the family is asked
    get unproven() {
      return keep('unproven', [work.shown, work.living, s.people, s.over, s.base], () => {
        if (!s.base || s.base.kind === 'typed') return []; const loss = p => !!p.x?.loss && work.shown.has(p.id) && work.living.has(p.id) && !Object.hasOwn(s.over, p.id), some = new Set(s.people.filter(p => work.shown.has(p.id) && !work.living.has(p.id) && !Object.hasOwn(s.over, p.id) && (s.base.kind === 'gedcom' ? !byHand(p) : p.living !== false) && !p.x?.still && !yearSpan(p.death)).map(p => p.id)); if (!some.size) return s.people.filter(loss);
        const alive = findLiving(s.people.map(p => some.has(p.id) ? {...p, death: '', burial: '', loved: false, x: {...p.x, dead: false}} : p), {over: s.over, trust: s.base.trust}); return s.people.filter(p => (some.has(p.id) && alive.has(p.id)) || loss(p));
      });
    },
    // A long page of the book becomes as many pages as it needs. What stands under the words goes to the last one
    spread(key) {
      const k = s.book.findIndex(b => b.key === key), {after, source, capsule, ...first} = s.book[k] || {}, parts = splitPages(first.text); if (k < 0 || parts.length < 2) return; const end = {...(after && {after}), ...(source && {source}), ...(capsule && {capsule})};
      const pages = parts.map((text, i) => ({...(i ? {key: 'k' + Math.random().toString(36).slice(2, 9), title: '', photo: ''} : first), text, ...(i === parts.length - 1 && end)})); work.set({book: [...s.book.slice(0, k), ...pages, ...s.book.slice(k + 1)]}, 'spreading a page');
    },
    person: id => work.x.by.get(id), nameOf: id => { const p = work.person(id); return !p ? '' : p.name; },
    get auto() { // a title and a family name to start from. Never the last name of a living person when names are being kept back.
      const same = s.was && s.was.heart.length === s.heart.length && s.heart.every(i => s.was.heart.includes(i)) && (s.mode === 'names' || !s.heart.some(i => work.living.has(i))), last = id => { const p = work.person(id); if (!p || p.name === 'Unknown' || (work.living.has(id) && s.mode !== 'names')) return ''; if (p.x?.surname) return p.x.surname; const w = plainName(p.name).replace(/[,\s]+(jr|sr|i{2,3}|iv)\.?$/i, '').split(' '); return w.length > 1 ? (p.familyFirst ? w[0] : w.at(-1)) : ''; };
      const names = [...new Set(s.heart.map(last).filter(Boolean))], file = tidyFamily(s.base?.title), told = file && (s.mode === 'names' || !(work.keeper.speaks(file) || work.keeper.calls(file) === 'sure')) ? file : ''; // some files are named after a person
      return {title: (same && s.was.title) || (names[0] ? 'The ' + names[0] + ' Tree' : 'Our Living Tree'), family: (same && s.was.family) || told || (names.length ? 'The ' + names.join(' and ') + ' family' : 'Our family')};
    },
    // Is this file a newer one of the family we have? 'same', 'other', or 'ask'
    judge: (base, people = s.people) => judge(people, base.people),
    // A new family. A newer file of the same family (same) keeps what was already made: the words, the photos, the notes and whoever was added by hand.
    // Nothing goes from one family to another. When it is not clear, only same: true brings it along, and the page asks first.
    begin(base, label = 'opening a file', extra = {}, {same = s.base && base.kind === 'gedcom' ? work.judge(base).sure === 'same' : false} = {}) {
      if (base.kind !== 'typed') work.form = null; // a second family never starts with the names of the first
      const c = base.config || {}, old = s, settled = {...c.settled}, ids = new Map(); for (const p of base.people) if (/^added-/.test(p.id) && !PLAIN_ID.test(p.id)) { ids.set(p.id, addedId()); settled[hash(p.id)] = ids.get(p.id); } // older pages made these from names
      for (const [k, v] of Object.entries(settled)) if (ids.has(v)) settled[k] = ids.get(v); for (const i of base.gone || []) if (/^added-/.test(i)) settled[hash(i)] = '';
      const at = i => ids.get(i) || i; if (ids.size) base = {...base, people: rename(base.people, ids), story: renameIn(base.story, ids), journeys: renameIn(base.journeys, ids), photos: {portraits: Object.fromEntries(Object.entries(base.photos?.portraits || {}).map(([i, v]) => [at(i), v])), gallery: (base.photos?.gallery || []).map(g => ({...g, people: g.people.map(at)}))}};
      let patch = {...fresh(), ...extra, people: base.people, scope: base.kind === 'gedcom' ? 'joined' : 'all', to: typeof c.dedication === 'string' ? c.dedication : c.dedication?.to || '', line: c.dedication?.line || '', dedPhoto: at(c.dedication?.photo || ''), mode: ['first', 'living'].includes(c.shows) ? c.shows : 'names', bookTitle: c.bookTitle || '', portraits: base.photos?.portraits || {}, gallery: base.photos?.gallery || [], book: (base.book || []).map((b, i) => ({...b, key: 'b' + i})), shut: (base.gone || []).filter(i => !/^added-/.test(i)), capsule: (base.notes || []).filter(n => !takenOut(base.gone || [])(n.id)), settled, own: base.kind === 'own', had: {film: !!(base.story || base.voice), journeys: !!base.journeys}};
      let heart = (c.heart || []).map(at), first = base.first, id = c.id || newId(); if (same && old.base) { const r = renew(old, base, work.living, patch); patch = r.patch; first = r.first; heart = r.heart; id = old.base.id; }
      const people = patch.people, by = new Map(people.map(p => [p.id, p])), auto = c.sample ? {title: true, family: true} : worked(c, heart.map(i => by.get(i)).filter(Boolean)); if (!same) { if (c.title && !auto.title) patch.title = c.title; if (c.family && !auto.family) patch.family = c.family; if (!c.sample && (auto.title || auto.family)) patch.was = {title: auto.title && c.title, family: auto.family && c.family, heart}; }
      patch.base = {...base, people, first, id, heart: same ? null : c.heart ? heart : null};
      const x = indexOf(people), living = findLiving(people, {over: patch.over, trust: base.trust}), hints = suggestHearts(people, {first, living, x}); patch.heart = heart.length ? heart : hints[0]?.ids || []; if (!same && old.base && base.kind === 'gedcom') patch.report = {other: true};
      memo.x = {deps: [people], value: x}; memo.living = {deps: [people, patch.over, patch.base], value: living}; memo.hints = {deps: [people, patch.base], value: hints}; work.set(patch, label); // counted once, used by every step
    },
    // Another copy of the tree we have, with what a relative added in it. look: who and what would come along, with nothing changed yet
    look(t, own = false) {
      const e = extra(s.people, t.people, {own, out: s.out, now: i => s.out.some(p => p.id === i) ? '' : Object.hasOwn(s.settled, hash(i)) ? s.settled[hash(i)] : undefined}), have = new Set(s.capsule.map(n => n.id)), out = takenOut(s.shut), r = bring(s.people, t.people, e.to, e.fresh, {strict: true}), notes = (t.notes || []).filter(n => !have.has(n.id));
      const to = new Map([...e.to, ...r.joined.map(p => [p.id, r.ids.get(p.id)])]), seen = new Set([...e.fresh, ...e.left].map(p => p.id)), apart = own ? [] : t.people.filter(p => named(p) && !to.has(p.id) && !seen.has(p.id) && !s.out.some(q => q.id === p.id) && s.settled[hash(p.id)] !== '');
      const more = own ? null : besides(s, t, to, work.living, {apart, title: (s.title || '').trim() || (s.base ? work.auto.title : '')}); // the very page this one was opened from has nothing else that is new
      return {...r, left: e.left, twin: e.twin, notes: notes.filter(n => !out(n.id)), shut: notes.filter(n => out(n.id)).length, more, brings: more && {stay: more.stay, any: more.any, photos: more.gallery.length, ...work.whose(r, more)}};
    },
    join(t, label = 'bringing two copies together', own = false) {
      const r = work.look(t, own), settled = {...s.settled}, ids = new Map(); for (const p of r.joined) if (/^added-/.test(p.id) && !PLAIN_ID.test(p.id)) { ids.set(p.id, addedId()); settled[hash(p.id)] = ids.get(p.id); } for (const [a, b] of r.twin) settled[hash(a)] = b;
      const names = l => l.map(p => p.name), m = r.more, tell = m?.stories || {}, was = {...(s.report?.homes && {homes: true}), ...(s.report?.taken && {taken: true, freshIds: s.report.freshIds})}, end = s.book.findIndex(b => b.kind === 'end'), at = end < 0 ? s.book.length : end;
      // the file that is open may be one that proves nothing by itself, so who has died is marked on each person who comes from a tree saved here
      const alive = findLiving(t.people, {trust: t.trust}), sure = new Set(t.trust ? t.people.filter(p => p.living === false && !alive.has(p.id)).map(p => r.ids.get(p.id)) : []), came = new Set(r.joined.map(p => p.id).filter(i => sure.has(i)));
      work.set({people: rename(r.people.map(p => came.has(p.id) ? mark(p, false) : p), ids).map(p => Object.hasOwn(tell, p.id) ? {...p, bio: tell[p.id]} : p), settled, capsule: [...s.capsule, ...r.notes], ...(m?.any && {gallery: [...s.gallery, ...m.gallery], portraits: {...s.portraits, ...m.portraits}, known: [...s.known, ...m.known], bookTitle: s.bookTitle || t.config?.bookTitle || '', book: [...s.book.slice(0, at), ...m.book.map(b => ({...b, key: 'k' + Math.random().toString(36).slice(2, 9)})), ...s.book.slice(at)]}), report: {...was, copy: true, own, kept: names(r.joined), apart: names(r.rest), left: names(r.left), notes: r.notes.length, shut: r.shut, brings: r.brings}}, label); return r;
    },
    // who the stories and portraits are for, by name
    whose: (r, m) => { const by = new Map(r.people.map(p => [p.id, p.name])), l = o => Object.keys(o).map(i => by.get(i)).filter(Boolean); return {stories: l(m.stories), faces: l(m.portraits), pages: m.book.map(b => String(b.title || '').trim())}; },
    // A note that was removed on the page while the maker was closed must not come back with the work that was kept, nor with Undo. gone: hashes of notes. (Removing a person opens the page again, so no work is kept then)
    forget(gone) {
      const out = takenOut(gone), clean = v => v.capsule.some(n => out(n.id)) || gone.some(i => !/^added-/.test(i) && !v.shut.includes(i)) ? {...v, capsule: v.capsule.filter(n => !out(n.id)), shut: [...new Set([...v.shut, ...gone.filter(i => !/^added-/.test(i))])]} : v; s = clean(s); for (const p of past) p.s = clean(p.s);
    },
    // Everyone who stands beside somebody: written down as a partner (tied), or the other parent of a child. A step, foster or guardian home says nothing about the two
    tied: (a, b) => [[a, b], [b, a]].some(([p, q]) => work.person(p)?.spouses.some(s => s.id === q)),
    partners: id => { const shared = i => work.x.down(id).some(k => { const c = work.person(k); return c.parents.includes(i) && ![id, i].some(q => /^(step|foster|guardian)$/.test(c.via?.[q])); }); return [...new Set([...work.person(id).spouses.map(s => s.id).filter(work.person), ...work.x.mates(id).filter(i => work.tied(id, i) || shared(i))])]; },
    // What is known of two partners: '' (nothing), 'wed', 'ended' or 'not'. A day and a place that were there wait in "was" (only here, never written), so a wrong touch loses nothing
    tie: (a, b) => tie(work.x, a, b), bond: (a, b) => bondOf(work.tie(a, b)),
    wed(a, b, how, married) {
      const t = work.tie(a, b), old = t.married || t.place ? {married: t.married, place: t.place} : t.was || {}, day = married ?? old.married, now = /wed|ended/.test(how) ? {...(day && {married: day}), ...(old.place && {place: old.place}), ...(how === 'ended' && {ended: true}), wed: true} : {...(how === 'not' && {wed: false}), ...((old.married || old.place) && {was: old})};
      const put = (p, id) => ({...p, spouses: [...p.spouses.filter(s => s.id !== id), {id, ...now}]}), at = (p, id) => { const i = p.spouses.findIndex(s => s.id === id), q = put(p, id); if (i >= 0) q.spouses.splice(i, 0, q.spouses.pop()); return q; }; // everyone keeps their place in the row
      work.set({people: s.people.map(p => p.id === a ? at(p, b) : p.id === b ? at(p, a) : p)}, 'a marriage', {quiet: true, key: married === undefined ? '' : 'wed' + a + b});
    },
    // Step, foster and guardian homes that the tree will not name, because the child or the parent may be living: [{id, via: {parent: kind}}]. Only the maker says it
    get homes() { return keep('homes', [s.people, work.shown, work.living], () => s.people.filter(p => p.via && work.shown.has(p.id)).map(p => ({id: p.id, ...viaIn(p, i => work.shown.has(i) && (work.living.has(p.id) || work.living.has(i)))})).filter(p => p.via)); },
    homeOf: (p, say = work.nameOf) => Object.entries({step: 'stepchild', foster: 'foster child', guardian: 'child in the care'}).map(([k, w]) => [w, Object.keys(p.via).filter(i => p.via[i] === k).map(say)]).filter(e => e[1].length).map(([w, l]) => w + ' of ' + l.join(' and ')).join(', '),
    // Takes those links out. Gives the names of the people who are not in the tree any more because of it
    leaveHome(id) {
      const h = work.homes.find(p => p.id === id), was = [...work.shown]; if (!h) return []; const known = work.remember(id, ...Object.keys(h.via));
      work.set({people: s.people.map(p => p.id === id ? {...p, parents: p.parents.filter(i => !h.via[i]), via: Object.fromEntries(Object.entries(p.via).filter(([i]) => !h.via[i]))} : p), known}, 'taking out a link'); const gone = was.filter(i => !work.shown.has(i)); s = {...s, left: [...s.left, ...gone]}; return gone.map(work.nameOf);
    },
    freshId: () => { let id; do id = personId('new-'); while (work.person(id)); return id; },
    remember: (...ids) => [...s.known, ...ids.map(work.person).filter(Boolean)], // how they stood together before a link is taken out, so names are still recognised in the notes
    takeOut(id) {
      const p = work.person(id), heart = s.heart.filter(i => i !== id); if (!p) return; const patch = without(s, id, work.living, work.x); work.set({...patch, heart}, 'taking out ' + p.name, {quiet: true}); if (!heart.length) { s = {...s, heart: work.hints[0]?.ids || []}; changed(true); }
    },
    showName: id => { const p = work.person(id); return work.living.has(id) ? livingName(p, s.mode) : p.name; },
    // The finished tree. Everything private has been taken out of what this gives.
    compose() {
      const {base} = s, was = base.config || {}, rest = {...was}, a = work.auto; for (const k of ['sample', 'settled', 'now', 'dedication', 'bookTitle', 'title', 'family', 'heart']) delete rest[k];
      const config = {...rest, title: (s.title || '').trim() || a.title, family: (s.family || '').trim() || a.family, heart: s.heart, made: 1, shows: s.mode, id: base.id};
      if (s.to.trim() || s.line.trim()) config.dedication = {to: s.to.trim(), line: s.line.trim(), ...(s.dedPhoto && {photo: s.dedPhoto})};
      const book = s.book.filter(b => b.kind || (b.title || '').trim() || (b.text || '').trim() || b.photo || b.quote).map(({key, ...b}) => b); if (book.length && s.bookTitle.trim()) config.bookTitle = s.bookTitle.trim();
      const sameHeart = base.heart?.length === s.heart.length && s.heart.every(i => base.heart.includes(i)) && s.mode === (was.shows || 'names') && !Object.values(s.over).includes('living'); // a film written for one couple does not fit another, and an old film may name people who are now to be left out
      const settled = {...s.settled}; for (const i of [...s.out.map(p => p.id), ...s.left.filter(i => !work.shown.has(i))]) if (/^(added-|(p|new-|living-)\d)/.test(i)) settled[hash(i)] = ''; if (Object.keys(settled).length) config.settled = settled;
      const out = protect({config, people: onlyThese(s.people, work.shown), photos: {portraits: s.portraits, gallery: s.gallery}, book, journeys: base.journeys, ...(sameHeart && {story: base.story, voice: base.voice})}, {living: work.living, mode: s.mode, notes: s.notes && (i => !s.noNote[i]), keepPhotos: s.keepPhotos, known: [...s.people.map(p => s.over[p.id] === 'passed' ? mark(p, false) : p), ...work.others]}), {raw} = out;
      for (const [a, b] of Object.entries(out.renamed)) { const h = hash(a); if (raw.config.settled?.[h] !== b) raw.config.settled = {...raw.config.settled, [h]: b}; } // so people added beside them still find them
      if (s.capsule.length && !s.noCapsule) raw.notes = s.capsule; const shut = [...new Set([...s.shut, ...(s.noCapsule ? s.capsule.map(n => hash(n.id)) : [])])]; if (shut.length) raw.gone = shut; // this browser may still hold them, and would put them back
      if (raw.notes && s.mode !== 'names' && s.capsule.some(n => Object.values(n).some(t => typeof t === 'string' && (work.keeper.speaks(t) || work.keeper.calls(t))))) out.named = true;
      const size = t => (t?.story?.chapters || []).reduce((a, c) => a + 1 + (c?.lines?.length || 0) + (c?.quote ? 1 : 0) + (c?.quotes?.length || 0), 0) + Object.keys(t?.voice || {}).length, left = size(raw); // a film or voice of the family's own never goes without a word
      return {...out, film: !s.had.film || left >= size(base.story || base.voice ? base : null) && left ? '' : left ? 'some' : 'all', trips: s.had.journeys && !raw.journeys};
    }
  };
  return work;
}

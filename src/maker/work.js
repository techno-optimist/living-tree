// What the maker is holding: the family, the choices, and every step back. Nothing here is written to disk or sent anywhere.
import {findLiving, protect, livingName, plainName, storyKeeper} from '../import/privacy.js';
import {indexOf, joined, nearest, onlyThese, suggestHearts} from '../import/family.js';

export const MOST = 5000; // more lights than this and most computers grow slow
const fresh = () => ({base: null, people: [], heart: [], scope: 'joined', mode: 'names', over: {}, notes: false, noNote: {}, keepPhotos: false, title: null, family: null, to: '', line: '', dedPhoto: '', bookTitle: '', portraits: {}, gallery: [], book: [], n: 1});
const tidyFamily = t => { t = String(t || '').replace(/\s+tree$/i, '').trim(); return !t ? null : /^\S+ family$/i.test(t) && !/^(the|our|my) /i.test(t) ? 'The ' + t.replace(/family$/i, 'family') : t; };
const newId = () => { let s = ''; for (let i = 0; i < 12; i++) s += (Math.random() * 36 | 0).toString(36); return 'tree-' + s; };

export function createWork() {
  const changed = quiet => work.changed(quiet);
  let s = fresh(), past = [], lastKey = '', lastAt = 0, dirty = false; const memo = {};
  const keep = (name, deps, make) => { const m = memo[name]; if (m && m.deps.length === deps.length && m.deps.every((d, i) => d === deps[i])) return m.value; const value = make(); memo[name] = {deps, value}; return value; };
  const work = {
    changed: () => {}, get s() { return s; }, get dirty() { return dirty; }, saved() { dirty = false; }, get canUndo() { return past.at(-1)?.label || ''; },
    // key: typing in one box counts as one step
    set(patch, label, {key = '', quiet = false} = {}) { const now = Date.now(); if (!key || key !== lastKey || now - lastAt > 5000) { past.push({s, label}); if (past.length > 80) past.shift(); } lastKey = key; lastAt = now; s = {...s, ...patch}; dirty = true; changed(quiet); },
    undo() { const p = past.pop(); if (!p) return ''; s = p.s; lastKey = ''; dirty = true; changed(false); return p.label; },
    get x() { return keep('x', [s.people], () => indexOf(s.people)); },
    get living() { return keep('living', [s.people, s.over, s.base], () => findLiving(s.people, {over: s.over, trust: s.base?.trust})); },
    get hints() { return keep('hints', [s.people, s.base], () => suggestHearts(s.people, {first: s.base?.first, living: work.living, x: work.x})); },
    get linked() { return keep('linked', [s.people, s.heart], () => joined(work.x, s.heart)); },
    get shown() { return keep('shown', [s.people, s.heart, s.scope], () => { const all = s.scope === 'joined' ? work.linked : new Set(s.people.map(p => p.id)); if (all.size <= MOST) return all; const near = nearest(work.x, s.heart, MOST); if (s.scope !== 'joined') for (const i of all) { if (near.size >= MOST) break; near.add(i); } return near; }); },
    get alive() { return keep('alive', [work.shown, work.living], () => [...work.shown].filter(i => work.living.has(i)).length); },
    get keeper() { return keep('keeper', [s.people, work.living], () => storyKeeper(s.people, work.living)); }, // what may be told of somebody's notes
    person: id => work.x.by.get(id), nameOf: id => { const p = work.person(id); return !p ? '' : p.name; },
    get auto() { // a title and a family name to start from. Never the last name of a living person when names are being kept back.
      const last = id => { const p = work.person(id); if (!p || p.name === 'Unknown' || (work.living.has(id) && s.mode !== 'names')) return ''; if (p.x?.surname) return p.x.surname; const w = plainName(p.name).replace(/[,\s]+(jr|sr|i{2,3}|iv)\.?$/i, '').split(' '); return w.length > 1 ? w.at(-1) : ''; };
      const names = [...new Set(s.heart.map(last).filter(Boolean))]; return {title: names[0] ? 'The ' + names[0] + ' Tree' : 'Our Living Tree', family: names.length ? 'The ' + names.join(' and ') + ' family' : 'Our family'};
    },
    begin(base, label = 'opening a file', extra = {}) { // a new family. What was already made (words, photos) comes along when the same people are in it
      const c = base.config || {}, old = s, list = base.people, x = indexOf(list), living = findLiving(list, {trust: base.trust}), hints = suggestHearts(list, {first: base.first, living, x}), patch = {...fresh(), ...extra, base, people: list, scope: base.kind === 'gedcom' ? 'joined' : 'all', title: c.title && !c.sample ? c.title : null, family: c.family && !c.sample ? c.family : tidyFamily(base.title), to: typeof c.dedication === 'string' ? c.dedication : c.dedication?.to || '', line: c.dedication?.line || '', dedPhoto: c.dedication?.photo || '', mode: ['first', 'living'].includes(c.shows) ? c.shows : 'names', bookTitle: c.bookTitle || '', portraits: base.photos?.portraits || {}, gallery: base.photos?.gallery || [], book: (base.book || []).map((b, i) => ({...b, key: 'b' + i}))};
      patch.heart = c.heart?.length ? c.heart : hints[0]?.ids || [];
      if (old.base && base.kind === 'gedcom') { const key = p => p.name + '|' + (p.birth || ''), count = new Map(); for (const p of list) count.set(key(p), count.has(key(p)) ? null : p.id); const names = new Map(); for (const p of list) names.set(p.name, names.has(p.name) ? null : p.id); const was = new Map(old.people.map(p => [p.id, p])), same = i => { const p = was.get(i); return p && (count.get(key(p)) || names.get(p.name)); };
        for (const k of ['title', 'to', 'line', 'dedPhoto', 'bookTitle', 'book', 'mode']) patch[k] = old[k]; if (old.family !== null) patch.family = old.family; patch.gallery = old.gallery.map(g => ({...g, people: g.people.map(same).filter(Boolean)})); patch.portraits = Object.fromEntries(Object.entries(old.portraits).map(([i, v]) => [same(i), v]).filter(e => e[0])); patch.over = Object.fromEntries(Object.entries(old.over).map(([i, v]) => [same(i), v]).filter(e => e[0])); const h = old.heart.map(same).filter(Boolean); if (h.length === old.heart.length && h.length) patch.heart = h; patch.n = old.n; }
      patch.base = {...base, id: (old.base && base.kind === 'gedcom' && old.base.id) || c.id || newId(), heart: c.heart || null}; memo.x = {deps: [list], value: x}; if (!Object.keys(patch.over).length) { memo.living = {deps: [list, patch.over, patch.base], value: living}; memo.hints = {deps: [list, patch.base], value: hints}; } work.set(patch, label); // counted once, used by every step
    },
    showName: id => { const p = work.person(id); return work.living.has(id) ? livingName(p, s.mode) : p.name; },
    // The finished tree. Everything private has been taken out of what this gives.
    compose() {
      const {base} = s, was = base.config || {}, rest = {...was}, a = work.auto; for (const k of ['sample', 'now', 'dedication', 'bookTitle', 'title', 'family', 'heart']) delete rest[k];
      const config = {...rest, title: (s.title || '').trim() || a.title, family: (s.family || '').trim() || a.family, heart: s.heart, made: 1, shows: s.mode, id: base.id};
      if (s.to.trim() || s.line.trim()) config.dedication = {to: s.to.trim(), line: s.line.trim(), ...(s.dedPhoto && {photo: s.dedPhoto})};
      const book = s.book.filter(b => b.kind || (b.title || '').trim() || (b.text || '').trim() || b.photo || b.quote).map(({key, ...b}) => b); if (book.length && s.bookTitle.trim()) config.bookTitle = s.bookTitle.trim();
      const sameHeart = base.heart?.length === s.heart.length && s.heart.every(i => base.heart.includes(i)) && s.mode === (was.shows || 'names') && !Object.values(s.over).includes('living'); // a film written for one couple does not fit another, and an old film may name people who are now to be left out
      return protect({config, people: onlyThese(s.people, work.shown), photos: {portraits: s.portraits, gallery: s.gallery}, book, journeys: base.journeys, ...(sameHeart && {story: base.story, voice: base.voice})}, {living: work.living, mode: s.mode, notes: s.notes && (i => !s.noNote[i]), keepPhotos: s.keepPhotos});
    }
  };
  return work;
}

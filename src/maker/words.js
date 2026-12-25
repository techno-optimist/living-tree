// The family's own words when a newer file or a second copy comes in: what is theirs, what a file wrote, and what a relative's copy has that this tree does not. Pure.
import {cutUp, plainName, livingName} from '../import/privacy.js';
import {flat, named} from '../import/same.js';
import {indexOf, tie} from '../import/family.js';
import {personId, hash} from '../import/added.js';

// The sentences that are in one text and no longer in the other
export function leftOut(before, after) { const cut = s => String(s || '').split(/\n+/).flatMap(cutUp).map(t => t.trim()).filter(Boolean), have = cut(after); return cut(before).filter(t => { const i = have.indexOf(t); if (i < 0) return true; have.splice(i, 1); return false; }); }

// ---- sentences the import writes from the records. A newer file brings its own ----
// Only the exact shapes count, down to the last word: "Arrived in 1891, Boston." comes from a file, and "Arrived in Boston with one suitcase." does not. When it is not sure, the words stay: a fact told twice does less harm than a lost story.
const D = '(?:\\d{1,2} )?(?:[A-Z][a-z]{2} (?:to [A-Z][a-z]{2} )?)?\\d{3,4}(?:/\\d{2,4})?(?: BC)?', DATE = '(?:on ' + D + '|in (?:about )?' + D + '|(?:before|after|from|until) ' + D + '|between ' + D + ' and ' + D + '|from ' + D + ' to ' + D + ')';
const BIG = '(?:(?:St|Ste|Mt|Ft)\\.|(?:\\p{Lu}\\.)+|[\\p{Lu}\\p{Lo}\\d(][^\\s.,;:!?]*)', TINY = '(?:of|the|and|upon|am|an|der|den|de|la|le|les|los|las|el|du|des|di|da|do|dos|das|del|della|van|von|op|aan|sur|sous|en|y|i|e|bei|im|ob|zu|zum)', PART = BIG + '(?: (?:' + BIG + '|' + TINY + '))*', PLACE = PART + '(?:, ' + PART + ')*';
const NAME = '["“‘]?(?:\\p{Lu}|\\p{Lo})[^\\s,;:!?]*(?: (?:["“‘(]?(?:\\p{Lu}|\\p{Lo})[^\\s,;:!?]*|' + TINY + '))*', WHOLE = (...a) => new RegExp('^(?:' + a.join('|') + ')\\.$', 'u');
const MADE = WHOLE('(?:Christened|Baptized|Left home|Arrived|Became a citizen) ' + DATE + '(?:, ' + PLACE + ')?', 'Also recorded as ' + NAME + '(?:, ' + NAME + ')*', 'The records also name [^!?;:]{1,600} as (?:a (?:parent|step-parent|foster parent|guardian)|parents|step-parents|foster parents|guardians)');
const WORK = /^Work in the records: ([^.!?;:]{1,330})\.$/, TOLD = /\b(he|she|they|his|her|their|him|them|who|whose|which|i|we|my|our|me|us|it|never|always|until|but|when|while)\b|, and /i;
// With no year in it, somebody may well have written it: "Arrived in Boston." Then it only goes when the newer file says something of the same kind
const BARE = new RegExp('^(Christened|Baptized|Left home|Arrived|Became a citizen|Left)(?: in)? (?!(?:January|February|March|April|May|June|July|August|September|October|November|December|Spring|Summer|Autumn|Winter)(?![\\p{L}]))' + PLACE + '\\.$', 'u'), KIND = {Left: /^Left /, 'Left home': /^Left /};
const made = (t, facts) => { if (MADE.test(t)) return true; const w = WORK.exec(t); if (w) return !TOLD.test(w[1]); const b = BARE.exec(t); return !!b && facts.some(f => KIND[b[1]] ? KIND[b[1]].test(f) : f.startsWith(b[1])); };
// The story somebody wrote by hand, without what the newer file says itself. noted: words from the notes in the file were left out. old: lines that looked like the older file's and are not in the new one
export function typed(story, now) {
  const note = String(now?.x?.note || ''), facts = now?.x?.facts || [], kept = [], old = []; let noted = false;
  for (let t of String(story || '').split(/\n{2,}/)) {
    for (const f of new Set(facts)) t = t.replace(f, () => ''); t = t.trim(); if (!t) continue; if (note.includes(t)) { noted = true; continue; }
    for (const s of cutUp(t).map(s => s.trim())) if (made(s, facts)) { old.push(s); t = t.replace(s, () => ''); }
    t = t.replace(/ {2,}/g, ' ').trim(); if (t) kept.push(t);
  } return {bio: kept.join('\n\n'), noted, old};
}

// ---- what a second copy of this tree has, besides people and notes ----
const KEYS = ['title', 'year', 'photo', 'photo2', 'caption', 'quote', 'quote2', 'text', 'after', 'source'], sure = s => !/^(about|before|after|between|from|until) /.test(s);
// s: what the maker holds. t: the copy. to: Map from ids in the copy to ids here, also of those who are about to join. living: who counts as living here. apart: people of the copy who cannot be joined. title: the title of this tree
// What cannot clash may come along: new pages of the book, new photos, and a portrait or a story for somebody who has none. Everything else stays in the copy, and is named, so nobody throws that file away.
// alive: living there and not here, died: the other way round, out: taken out there, less: some of their words are not there. Nothing is changed by itself, but a relative may have put something right.
// Gives {book, gallery, portraits: {id: src}, stories: {id: words}, known: people only used to recognise names, any, stay: {stories, faces, dates, alive, died, out, less: names; pages, photos, shy: numbers; first, title, film: true}}
export function besides(s, t, to, living, {apart = [], title = ''} = {}) {
  const M = new Map(s.people.map(p => [p.id, p])), T = new Map(t.people.map(p => [p.id, p])), stay = {stories: [], faces: [], dates: [], alive: [], died: [], out: [], less: [], pages: 0, photos: 0, shy: 0, apart: apart.map(p => p.name)}, out = {book: [], gallery: [], portraits: {}, stories: {}, known: [], stay}, X = indexOf(s.people), Y = indexOf(t.people), name = i => plainName(T.get(i)?.name || '') || 'someone';
  for (const [i, src] of Object.entries(t.photos?.portraits || {})) { const j = to.get(i), mine = s.portraits[j]; if (mine === src) continue; if (!j || mine || (M.has(j) && living.has(j))) stay.faces.push(name(i)); else out.portraits[j] = src; }
  for (const p of t.people) {
    const j = to.get(p.id), q = M.get(j); if (!q) continue; const mine = String(q.bio || '').trim(), theirs = String(p.bio || '').trim();
    const called = plainName(q.name) || 'someone'; if (p.living === true && !living.has(j)) stay.alive.push(called); if (p.living === false && living.has(j)) stay.died.push(called);
    // lines that only come from the records are nobody's story, so they stand in nobody's way
    const own = typed(mine, q).bio, facts = !!q.x?.facts?.length || !!q.x?.note, words = theirs && theirs !== mine ? mine || facts ? typed(theirs, q).bio : theirs : '', clash = words && (living.has(j) || (own && leftOut(words, mine).length));
    if (clash) stay.stories.push(name(p.id)); else if (words && !own) out.stories[j] = [words, mine].filter(Boolean).join('\n\n'); else if (p.living !== true && !living.has(j) && leftOut(own, theirs).length) stay.less.push(called);
    // a date, a name or a link that is not the same here
    const say = v => plainName(v.name), other = named(p) && named(q) && (t.config?.shows || 'names') === 'names' && flat(say(p)) !== flat(say(q)) && flat(livingName(p, 'names')) !== flat(livingName(q, 'names')), more = ['birth', 'birthPlace', 'death', 'deathPlace', 'burial'].some(k => p[k] && p[k] !== q[k] && !(sure(String(q[k] || '')) && String(q[k] || '').endsWith(p[k])));
    const link = (a, b) => a.some(i => to.has(i) && M.has(to.get(i)) && !b.includes(to.get(i))); const vows = Y.mates(p.id).some(i => { const a = tie(Y, p.id, i), k = to.get(i); if (!M.has(k)) return false; const b = tie(X, j, k); return ['married', 'place', 'ended', 'wed'].some(f => a[f] !== undefined && a[f] !== '' && a[f] !== b[f] && !(f === 'place' && String(b.place || '').endsWith(a.place))); }); // a marriage
    if (other || more || vows || link(Y.up(p.id), X.up(j)) || link(Y.mates(p.id), X.mates(j))) stay.dates.push(name(p.id));
  }
  const there = new Set(to.values()), off = t.config?.settled || {}; for (const q of s.people) if (!there.has(q.id) && off[hash(q.id)] === '') stay.out.push(plainName(q.name) || 'someone');
  const ids = new Map(), have = new Set([...s.gallery.map(g => g.id), ...M.keys()]);
  for (const g of t.photos?.gallery || []) {
    const tags = g.people || [], mine = s.gallery.find(m => m.src === g.src); if (mine) { ids.set(g.id, mine.id); if ((g.caption && g.caption !== mine.caption) || tags.some(i => to.has(i) && !mine.people.includes(to.get(i)))) stay.photos++; continue; }
    if (tags.some(i => to.has(i) && M.has(to.get(i)) ? living.has(to.get(i)) : T.get(i)?.living !== false)) { stay.shy++; continue; } // whoever is not known counts as living
    let id = g.id; while (have.has(id)) id = 'photo-' + personId('p'); have.add(id); ids.set(g.id, id); out.gallery.push({...g, id, people: tags.filter(i => to.has(i)).map(i => to.get(i))});
  }
  const pic = (tree, i) => tree.find(g => g.id === i)?.src || i, same = (b, tree) => JSON.stringify([b.kind || '', ...KEYS.map(k => String((/^photo/.test(k) ? pic(tree, b[k]) : b[k]) || '').trim())]), G = t.photos?.gallery || [], ours = s.book.map(b => same(b, s.gallery)), theirs = (t.book || []).map(b => same(b, G)), changed = s.book.filter((b, i) => !theirs.includes(ours[i]));
  // a page that shares its heading or a sentence with one that was changed here is that same page
  const twin = b => changed.some(m => (b.title && flat(m.title) === flat(b.title)) || (b.text && cutUp(b.text).length > leftOut(b.text, m.text).length));
  (t.book || []).forEach((b, i) => { if (ours.includes(theirs[i]) || !KEYS.some(k => String(b[k] || '').trim())) return; if (b.kind || twin(b)) { stay.pages++; return; } const c = {...b}; for (const k of ['photo', 'photo2']) if (c[k] && !/^data:/.test(c[k])) c[k] = ids.get(c[k]) || ''; out.book.push(c); });
  const d = t.config?.dedication, gift = typeof d === 'string' ? {to: d} : d || {}; if ((gift.to || gift.line) && ((gift.to || '') !== s.to || (gift.line || '') !== s.line)) stay.first = true;
  if (t.config?.title && t.config.title !== title && !/^(The .+ Tree|Our Living Tree)$/.test(t.config.title)) stay.title = true; if (t.story && JSON.stringify(t.story) !== JSON.stringify(s.base?.story || null)) stay.film = true;
  out.any = out.book.length + out.gallery.length + Object.keys(out.portraits).length + Object.keys(out.stories).length;
  // new words may name people who are only in the copy, or who have another name there. They are never written, only recognised
  if (out.any) { const used = new Set([...M.keys(), ...to.values()]), own = new Map(), at = i => to.get(i) || own.get(i), list = t.people.filter(p => p.living !== false && named(p) && (!to.has(p.id) || (M.has(to.get(p.id)) && flat(p.name) !== flat(M.get(to.get(p.id)).name)))); for (const p of list) if (!to.has(p.id)) { let id = p.id; while (used.has(id)) id = personId(); used.add(id); own.set(p.id, id); }
    out.known = list.map(p => ({...p, id: own.get(p.id) || personId(), living: true, bio: '', parents: p.parents.map(at).filter(Boolean), spouses: p.spouses.map(m => ({id: at(m.id)})).filter(m => m.id)})); }
  return out;
}

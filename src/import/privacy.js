// Living people. When we are not sure, we treat a person as living. What is private is taken out, never only hidden. Pure.
// This is the one rule for the whole project: the maker (findLiving and protect), the build and the page (guard) all ask here.
import {yearSpan} from './dates.js';

export const YEARS = 110; // someone born longer ago than this has surely died
const BLANK = {name: '', sex: 'U', birth: '', birthPlace: '', death: '', deathPlace: '', burial: '', parents: [], spouses: [], living: false, bio: '', confidence: 'high', sources: [], conflicts: []};
const list = v => Array.isArray(v) ? v : [], text = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
// Some files say in words, in the place for the death, that somebody is alive.
const ALIVE = /\b(living|alive|private|lives|still with us)\b|\bnot (yet )?(dead|deceased)\b/i, GONE = /\b(no longer|not|isn['’]t) (living|alive|with us)\b/i, EMPTY = /^(no|n|none|false|unknown|n\/?a|[-?.\s]*)$/i;
export const saysAlive = s => ALIVE.test(s || '') && !GONE.test(s || ''), saysNothing = s => EMPTY.test(text(s).trim());
const fact = s => !!s && !saysNothing(s) && !saysAlive(s), proof = p => !!(p.x?.dead || p.loved || fact(p.death) || fact(p.burial));

// people: the family. over: {id: 'living'|'passed'} is what the person at the keyboard told us, and it always wins.
// trust: the file was made here, so living:false in it was already decided.
export function findLiving(people, {now = new Date().getFullYear(), over = {}, trust = false} = {}) {
  const line = now - YEARS, by = new Map(people.map(p => [p.id, p])), kids = new Map(), mates = new Map(), own = new Map(), late = new Map(), living = new Set();
  const put = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); };
  for (const p of people) { for (const q of p.parents) if (by.has(q)) put(kids, q, p.id); for (const s of p.spouses) if (by.has(s.id)) { put(mates, p.id, s.id); put(mates, s.id, p.id); } }
  // the latest year each person can have been born: from their own dates, then from the people around them
  for (const p of people) {
    const b = yearSpan(p.birth); if (b) own.set(p.id, b); let y = b && b.max < Infinity ? b.max : Infinity;
    if (!b || b.open) { if (p.x?.seen) y = Math.min(y, p.x.seen); if (p.x?.wed) y = Math.min(y, p.x.wed - 12); for (const s of p.spouses) { const m = yearSpan(s.married); if (m && m.max < Infinity) y = Math.min(y, m.max - 12); } const d = yearSpan(p.death); if (d && d.max < Infinity) y = Math.min(y, d.max); }
    late.set(p.id, y);
  }
  const todo = people.map(p => p.id), turns = new Map();
  while (todo.length) {
    const id = todo.pop(), y = late.get(id); if (y === Infinity) continue; const n = (turns.get(id) || 0) + 1; turns.set(id, n); if (n > 40) continue;
    const tell = (i, max) => { const o = own.get(i); if (o && !o.open) return; if (max < late.get(i)) { late.set(i, max); todo.push(i); } };
    for (const i of by.get(id).parents) if (by.has(i)) tell(i, y - 12); for (const i of kids.get(id) || []) tell(i, y + 80); for (const i of mates.get(id) || []) tell(i, y + 50);
  }
  // an old date beside modern family is most likely a slip of the pen, so it proves nothing
  const odd = p => { const o = own.get(p.id); return (kids.get(p.id) || []).some(i => { const k = own.get(i); return k && k.max - 12 >= line && o.max < k.min - 95; }) || p.parents.some(i => { const k = own.get(i); return k && k.min > 0 && k.max + 80 >= line && o.max < k.min + 10; }); };
  for (const p of people) {
    const say = Object.hasOwn(over, p.id) && over[p.id], o = own.get(p.id), told = saysAlive(p.death); let alive;
    if (say) alive = say === 'living'; else if (p.living === true || p.x?.says) alive = true; else if (proof(p)) alive = false; else if (trust && p.living === false && !told) alive = false; else if (told && !/\d{4}/.test(p.death)) alive = true;
    else if (o && !o.open) alive = o.max >= line || odd(p); else alive = !(late.get(p.id) < line);
    if (alive) living.add(p.id);
  }
  return living;
}

// ---- taking private things out of words ----
const RULES = [
  [/(?<![\p{L}\d._%+-])[\p{L}\d._%+-]+\s?(@|\(at\)|\[at\])\s?[\p{L}\d-]+(\s?(\.|\(dot\)|\[dot\])\s?[\p{L}\d-]+)+/giu, ''],
  [/\b(?:tel|telephone|phone|ph|cell|mobile|fax|call|text|whatsapp|home|work)\b\.?\s*(?:no\.?|number)?\s*[:#]?\s*\+?\(?\d[\d\s().\/-]{5,}\d/gi, ''],
  [/\b(?:ssn|social security|passport|national insurance|id number|id no|licen[cs]e)\b[^.;\n]*\d[\w-]*/gi, ''], [/\b\d{3}-\d{2}-\d{4}\b/g, ''],
  [/(?<![\w/.=-])(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)/g, ''], [/(?<![\w/.=-])\+\d[\d\s().-]{7,}\d/g, ''], [/(?<![\w/.=-])\d{9,}(?![\w/])/g, ''],
  [/\b\d{1,5}[a-z]?\s+(?:[\p{Lu}\d][\p{L}\d.'’-]*\s+){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Court|Ct|Boulevard|Blvd|Terrace|Crescent|Close|Place|Pl|Parkway|Pkwy|Highway|Hwy|Circle|Cir)\b\.?(?:,?\s*(?:Apt|Apartment|Unit|Flat|Suite|#)\.?\s*\w+)?/gu, ''], [/\bP\.? ?O\.? Box \d+/gi, '']
];
export function scrub(s, contactOnly = false) { s = String(s || ''); if (!/[\d@]|\(at\)|\[at\]/i.test(s)) return s; const t = (contactOnly ? RULES.slice(0, 7) : RULES).reduce((a, [r, w]) => a.replace(r, w), s); return t === s ? s : t.replace(/\(\s*\)|\[\s*\]/g, '').replace(/[ \t]{2,}/g, ' ').replace(/ ([.,;:])/g, '$1').replace(/([,;:])\s*(?=[.,;])/g, '').trim(); }
const words = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\d']+/gu)?.map(w => w.replace(/'s?$/, '')) || [];
// Does a sentence speak of someone who is living? Looks for the first and last name close together.
export function nameFinder(people, living) {
  const first = new Map(), whole = []; for (const p of people) { if (!living.has(p.id)) continue; const w = words(p.name).filter(x => !/^(jr|sr|dr|mr|mrs|ms|miss|unknown|living|private|i{1,3}|iv)$/.test(x)); if (w.length < 2) { if (w[0]?.length > 1 && /[^a-z']/.test(w[0])) whole.push(p.name); continue; } const g = words(p.x?.given)[0], pairs = [[w[0], w.at(-1)]]; if (g && p.x.surname) pairs.push([g, words(p.x.surname).at(-1)]); for (const [a, b] of pairs) if (a && b && a !== b) (first.get(a) || first.set(a, new Set()).get(a)).add(b); }
  return s => { if (whole.some(n => s.includes(n))) return true; if (!first.size) return false; const w = words(s); for (let i = 0; i < w.length; i++) { const l = first.get(w[i]); if (l) for (let k = i + 1; k < Math.min(w.length, i + 8); k++) if (l.has(w[k])) return true; if (i && l) for (let k = Math.max(0, i - 3); k < i; k++) if (l.has(w[k])) return true; } return false; };
}
// Sentences, one by one. "Mr. Moss" and "E. J. Moss" are not the end of one.
const cutUp = s => s.split(/(?<=[.!?])(?<!(?:^|[\s.("“])(?:\p{Lu}|Mr|Mrs|Ms|Dr|St|Rev|Jr|Sr|b|d|c|ca|abt|no)\.)\s+(?=[\p{Lu}\d"“(])/u);
const LEFT = /\b(survived by|(is|are|was|were) survived|leaves behind|still living|now lives|currently lives)\b/i, BIRTH = /\b(born|birth|birthday|baby|twins)\b|\bb\.\s?\d/i;
const cased = c => c.toLowerCase() !== c.toUpperCase(), upper = c => !cased(c) || c !== c.toLowerCase(), MONTH = /^(april|may|june|august|jan|mar)$/;

// Takes the sentences about living people out of the stories of those who have died. Gives tell(id, words) and names(id, words).
// A full name is noticed anywhere. Close family is noticed by any one of their names. After such a sentence, the ones that follow go too, until they speak of someone who has died.
export function storyKeeper(people, living, {now = new Date().getFullYear()} = {}) {
  const speaks = nameFinder(people, living), by = new Map(people.map(p => [p.id, p])), kids = new Map(), mates = new Map(), put = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); }, memo = new Map(), line = now - YEARS;
  for (const p of people) { for (const q of p.parents) put(kids, q, p.id); for (const s of p.spouses) { put(mates, p.id, s.id); put(mates, s.id, p.id); } }
  function kin(id) { // the names of close family: up to three steps away, which takes in grandchildren, nieces and nephews
    if (memo.has(id)) return memo.get(id); const me = by.get(id), seen = new Set([id]), alive = new Map(), dead = new Set(words(me?.name)), whole = [], born = new Set(); let ring = [id];
    for (let step = 0; step < 3 && me; step++) { const next = []; for (const i of ring) for (const j of [...by.get(i).parents, ...(kids.get(i) || []), ...(mates.get(i) || [])]) if (!seen.has(j) && by.has(j)) { seen.add(j); next.push(j); } ring = next; }
    for (const i of seen) { const p = by.get(i); if (living.has(i)) continue; for (const w of words(p.name + ' ' + (p.x?.surname || ''))) dead.add(w); const b = yearSpan(p.birth); if (b) for (let y = Math.max(line, b.min - 3); y <= Math.min(now, b.max + 3); y++) born.add(y); }
    for (const i of seen) if (living.has(i)) { const n = by.get(i).name; if (/\p{L}/u.test(n) && ![...n].some(c => /\p{L}/u.test(c) && cased(c)) && n.length > 1) whole.push(n); for (const w of words(n)) if (w.length > 1 && /\p{L}/u.test(w) && !dead.has(w) && !/^(jr|sr|dr|mr|mrs|ms|miss|unknown|living|private|ii|iii|iv|the|of|and|de|van|von|der)$/.test(w)) alive.set(w, (alive.get(w) || new Set()).add(by.get(i).sex)); }
    for (const i of seen) if (living.has(i)) for (const w of words(by.get(i).name)) dead.delete(w); const ends = yearSpan(me?.death)?.max ?? now, out = {alive, dead, whole, born, any: alive.size > 0 || whole.length > 0 || [...seen].some(i => living.has(i)), fresh: ends >= line, sex: me?.sex}; memo.set(id, out); return out;
  }
  // who is meant: the sexes of the living people named here, or null for nobody
  const hits = (k, s) => { if (k.whole.some(n => s.includes(n))) return new Set(['U']); if (!k.alive.size) return null; let out = null; const w = [...s.matchAll(/[\p{L}\p{M}\d'’]+/gu)].map(m => m[0]); w.forEach((t, i) => { if (!upper(t[0])) return; for (const n of words(t)) { const x = k.alive.get(n); if (!x || (MONTH.test(n) && (/^\d/.test(w[i - 1] || '') || /^\d/.test(w[i + 1] || '')))) continue; out ||= new Set(); for (const v of x) out.add(v); } }); return out; };
  const names = (id, s) => speaks(s) || !!hits(kin(id), s), late = (k, s) => k.any && BIRTH.test(s) && (s.match(/(?<!\d)\d{4}(?!\d)/g) || []).some(y => +y >= line && +y <= now && !k.born.has(+y));
  function tell(id, s) {
    s = scrub(s); if (!s || !living.size) return s; const k = kin(id); let cut = false;
    const out = s.split(/\n+/).map(part => { let off = null; return cutUp(part).filter(t => {
      const h = hits(k, t); if (h || speaks(t) || (k.fresh && LEFT.test(t)) || late(k, t)) { off = h || new Set(['U']); cut = true; return false; } if (!off) return true;
      const he = /^(he|his|him)\b/i.test(t) ? 'M' : /^(she|her|hers)\b/i.test(t) ? 'F' : '', other = he && k.sex === he && !off.has('U') && !off.has(he); if (other || words(t).some(w => k.dead.has(w))) { off = null; return true; } cut = true; return false;
    }).join(' '); }).filter(t => t.trim()); return cut ? out.join('\n').trim() : s;
  }
  return {tell, names, speaks};
}

// A name with a birth year, a date or a place written into it, as people do to tell cousins apart. Only the name is kept.
const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?', TAIL = [new RegExp('[\\s,;-]*(?:\\b(?:b|born|c|ca|circa|abt|about)\\b\\.?\\s*(?:(?:in|on|about)\\s+)?(?:' + MON + '\\s*)?)?(?!\\d+(?:st|nd|rd|th)\\b)\\d.*$', 'i'), /[\s,;-]+(?:born (?:in|at|on|near)|lives|living (?:in|at)|resides)\b.*$/i];
export const plainName = s => { s = text(s).slice(0, 400).replace(/\s*[([][^)\]]*(?:\d|\bborn (?:in|at)\b|\blives\b)[^)\]]*[)\]]/gi, ''); for (const r of TAIL) s = s.replace(r, ''); return s.trim(); };
const firstOf = p => { const w = String(p.x?.given || p.name).replace(/^((dr|mr|mrs|ms|miss|rev|sir|dame|prof|capt)\.?\s+)+/i, '').trim().split(/\s+/); return w[0] || 'Living'; };
export const livingName = (p, mode) => mode === 'living' ? 'Living' : plainName(scrub(mode === 'first' ? firstOf(p) : p.name)) || 'Living';

const only = (o, keys) => Object.fromEntries(keys.filter(k => o?.[k] != null && o[k] !== '').map(k => [k, o[k]])), strings = (o, keys) => Object.fromEntries(Object.entries(only(o, keys)).map(([k, v]) => [k, text(v)]).filter(e => e[1]));
const picks = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, sound = v => Array.isArray(v) && /^data:audio\//.test(v[0]) && Number.isFinite(v[1]);

// Makes the tree that may leave the maker. It writes only the fields listed here, so nothing else from the file can slip through.
// raw: {config, people, photos, story, journeys, book, voice}. notes: true puts the notes in as stories, or a function that says yes or no for each person.
// Gives {raw, left: photos left out, captions: how many had words taken out, pages: numbers of the book pages that name somebody living}
export function protect(raw, {living, mode = 'names', notes = false, keepPhotos = false} = {}) {
  const people = raw.people || [], {tell, names, speaks} = storyKeeper(people, living), ids = new Map(), used = new Set(people.map(p => p.id)), pics = new Set(); let n = 0;
  // ids are sometimes made from names and years, so living people get a new plain one
  for (const p of people) if (living.has(p.id) && !/^(p|new-|living-)\d+$/.test(p.id)) { let id; do id = 'living-' + ++n; while (used.has(id)); used.add(id); ids.set(p.id, id); }
  const to = i => ids.get(i) || i, by = new Map(people.map(p => [p.id, p])), about = (who, s) => speaks(s) || ((mode !== 'names' || /\d/.test(s)) && who.some(i => names(i, s)));
  const c = picks(raw.config), d = picks(c.dedication), ded = strings(d, ['to', 'line', 'photo']), out = {v: 1, config: {...strings(c, ['title', 'family', 'bookTitle', 'id', 'shows']), ...(c.made === 1 && {made: 1}), ...(Object.keys(ded).length && {dedication: ded}), heart: list(c.heart).map(to)}, people: people.map(p => {
    const links = {parents: p.parents.map(to), spouses: p.spouses.map(s => living.has(p.id) || living.has(s.id) ? {id: to(s.id)} : {id: s.id, ...(s.married && {married: s.married}), ...(s.place && {place: scrub(s.place, true)})})};
    if (living.has(p.id)) return {...BLANK, id: to(p.id), name: livingName(p, mode), sex: p.sex, ...links, living: true};
    const others = (p.x?.other || []).map(i => by.get(i)).filter(Boolean), extra = others.length && !others.some(o => living.has(o.id)) ? ['The records also name ' + others.slice(0, 4).map(o => o.name).join(' and ') + (others.length > 1 ? ' as parents.' : ' as a parent.')] : [];
    const kept = s => names(p.id, s) ? '' : scrub(s), bio = [tell(p.id, p.bio), ...(p.x?.facts || []).map(kept), ...extra, (typeof notes === 'function' ? notes(p.id) : notes) && tell(p.id, p.x?.note)].filter(Boolean).join(' ').slice(0, 6000);
    return {...BLANK, id: p.id, name: scrub(p.name, true), sex: p.sex, birth: scrub(p.birth, true), birthPlace: scrub(p.birthPlace, true), death: saysAlive(p.death) || saysNothing(p.death) ? '' : scrub(p.death, true), deathPlace: scrub(p.deathPlace, true), burial: scrub(p.burial, true), ...links, ...(p.loved && {loved: true}), ...(p.order != null && {order: p.order}), bio, confidence: p.confidence || 'high',
      sources: (p.sources || []).filter(s => !names(p.id, s.title || '') && !names(p.id, decode(s.url))).map(s => ({title: scrub(s.title), url: /^https?:\/\//.test(s.url || '') && !/@/.test(decode(s.url)) ? s.url : ''})).filter(s => s.title || s.url), conflicts: (p.conflicts || []).map(c => kept(String(c))).filter(Boolean)};
  })};
  let left = 0, captions = 0; const face = Object.entries(raw.photos?.portraits || {}).filter(([i]) => by.has(i) && !living.has(i)), gallery = list(raw.photos?.gallery).filter(g => { const bad = !keepPhotos && list(g.people).some(i => living.has(i)); left += bad; return !bad; }).map(g => {
    const who = list(g.people).filter(i => by.has(i)), words_ = strings(g, ['caption', 'short']); let less = false; for (const k of Object.keys(words_)) { const all = cutUp(scrub(words_[k])), kept = all.filter(t => !about(who, t)); less ||= kept.length < all.length; words_[k] = kept.join(' ').trim(); } captions += less; pics.add(g.id);
    return {...strings(g, ['id', 'src', 'kind']), ...only({w: +g.w || 0, h: +g.h || 0}, ['w', 'h']), caption: '', ...words_, people: who.filter(i => !living.has(i))}; });
  left += Object.keys(raw.photos?.portraits || {}).filter(i => living.has(i)).length; if (face.length || gallery.length) out.photos = {portraits: Object.fromEntries(face), gallery};
  // The book is the family's own words, so nothing is cut from it. The maker says which pages to read again.
  const pages = []; let page = 0; if (raw.book?.length) out.book = raw.book.map(b => { const c = {...strings(b, ['kind', 'title', 'year', 'photo', 'photo2', 'caption', 'quote', 'quote2', 'text', 'after', 'source']), ...(b.capsule === true && {capsule: true})}; for (const k of ['photo', 'photo2']) if (c[k] && !pics.has(c[k])) delete c[k]; if (!b.kind) page++; if (['title', 'caption', 'quote', 'quote2', 'text', 'after', 'source'].some(k => c[k] && speaks(c[k])) && !b.kind) pages.push(page); return c; });
  if (raw.story?.chapters) {
    const mute = new Set(), say = about, each = (o, make) => Object.fromEntries(Object.entries(picks(o)).map(([k, v]) => [k, make(v)])), idsIn = v => list(v).filter(i => by.has(i)).map(to);
    const quote = q => q && typeof q === 'object' && text(q.text) ? {...strings(q, ['text', 'by']), ...(Number.isFinite(q.after) && {after: q.after})} : null;
    out.story = {chapters: list(raw.story.chapters).filter(c => c && typeof c === 'object').map(c => {
      const who = list(c.focus).filter(i => by.has(i)), told = q => q && !say(who, q.text) && !say(who, q.by || '') ? q : null; if (say(who, text(c.title))) return null;
      const all = list(c.lines).map(text), lines = all.filter(l => l && !say(who, l)), same = lines.length === all.length, q = quote(c.quote), qs = list(c.quotes).map(quote).filter(Boolean), okQ = told(q), okQs = qs.map(told).filter(Boolean); if (!same || (q && !okQ) || okQs.length !== qs.length) mute.add(text(c.id));
      return {...strings(c, ['id', 'title', 'shot', 'journey', 'kind']), ...only({year: Number.isFinite(+c.year) && c.year != null ? +c.year : null, yearEnd: Number.isFinite(+c.yearEnd) && c.yearEnd != null ? +c.yearEnd : null, from: Number.isFinite(c.from) ? c.from : null}, ['year', 'yearEnd', 'from']), ...(typeof c.when === 'string' && !say(who, c.when) && {when: c.when}), lines, focus: who.map(to), ...(c.big === true && {big: true}),
        ...(typeof c.mood === 'string' && {mood: c.mood}), ...(c.mood && typeof c.mood === 'object' && same && {mood: each(c.mood, text)}), ...(c.photos && {photos: list(c.photos).filter(i => pics.has(i))}), ...(okQ && {quote: okQ}), ...(okQs.length && {quotes: okQs}), ...Object.fromEntries(['near', 'way', 'ring'].filter(k => Array.isArray(c[k])).map(k => [k, idsIn(c[k])])), ...(Array.isArray(c.dark) && {dark: c.dark.map(idsIn)}),
        ...(same && {...(c.acts && {acts: each(c.acts, text)}), ...(c.see && {see: each(c.see, idsIn)}), ...(c.hold && {hold: each(c.hold, v => +v || 0)}), ...(c.linger && {linger: each(c.linger, v => +v || 0)})})}; // these count the lines, so they go when a line goes
    }).filter(c => c?.lines.length)};
    if (!out.story.chapters.length) delete out.story; const has = (out.story?.chapters || []).map(c => c.id).filter(i => i && !mute.has(i)); if (raw.voice) out.voice = Object.fromEntries(Object.entries(picks(raw.voice)).filter(([k, v]) => sound(v) && has.some(i => k.startsWith(i + '-') && /^(\d+|q\d*)$/.test(k.slice(i.length + 1)))));
  }
  if (raw.journeys) {
    const kept = list(raw.journeys.journeys).filter(j => j && typeof j === 'object').map(j => { const who = list(j.who).filter(i => by.has(i)), go = who.filter(i => !living.has(i)), says = s => speaks(s) || who.some(i => names(i, s)); if ((who.length && !go.length) || says(text(j.title)) || says(text(j.line))) return null; const note = text(j.note);
      return {...strings(j, ['id', 'title', 'mode', 'line']), ...only(j, ['year', 'yearEnd', 'certain', 'loose']), ...(note && !says(note) && {note}), who: go, path: list(j.path).map(text), ...(j.by && {by: Object.fromEntries(Object.entries(picks(j.by)).map(([k, v]) => [k, text(v)]))}), ...(typeof j.route === 'string' && {route: j.route}), sources: list(j.sources).filter(s => s && !says(text(s.title)) && !says(decode(text(s.url)))).map(s => ({title: scrub(text(s.title)), url: /^https?:\/\//.test(s.url || '') ? s.url : ''})).filter(s => s.title || s.url)}; }).filter(Boolean);
    const P = picks(raw.journeys.places), places = Object.fromEntries([...new Set(kept.flatMap(j => j.path))].filter(k => Object.hasOwn(P, k) && P[k]).map(k => [k, {...only({lat: +P[k].lat, lon: +P[k].lon}, ['lat', 'lon']), ...strings(P[k], ['name']), ...(P[k].via && {via: P[k].via === true ? true : text(P[k].via)})}]));
    out.journeys = {places, journeys: kept, births: list(raw.journeys.births).filter(b => b && by.has(b.id) && !living.has(b.id)).map(b => ({...strings(b, ['id', 'place']), ...only(b, ['lat', 'lon'])}))};
  }
  return {raw: out, left, captions, pages};
}
// The last guard, for a tree that did not come through the maker: written by hand, or sent to a website. It takes any shape of data and never throws.
// The page (src/tree.js) and scripts/build.mjs use it, and a website that keeps trees should run it before it saves or sends one.
// living: true or false, as written in the file, is believed. Anyone without it is looked at with the rule above. Everything else in the file is kept as it is.
// Gives {raw: a new tree, living: a Set of ids, blanked: [names of people who had something private taken out], photos: how many were left out}
export function guard(raw, {now} = {}) {
  raw = picks(raw); const real = new Date().getFullYear(), people = list(raw.people).filter(p => p && typeof p === 'object' && !Array.isArray(p)), id = v => text(v), who = v => list(v).map(id).filter(Boolean);
  const living = findLiving(people.map(p => ({id: id(p.id), birth: text(p.birth), death: text(p.death), burial: text(p.burial), parents: who(p.parents), spouses: list(p.spouses).filter(s => s && typeof s === 'object').map(s => ({id: id(s.id), married: text(s.married)})), living: p.living, loved: p.loved === true})), {now: Number.isInteger(now) && now > 1000 ? Math.min(now, real) : real, trust: true});
  const L = i => living.has(id(i)), blanked = [], secret = p => ['birth', 'birthPlace', 'death', 'deathPlace', 'burial', 'bio', 'loved', 'x'].some(k => p[k]) || list(p.sources).length || list(p.conflicts).length || list(p.spouses).some(s => s?.married || s?.place) || plainName(p.name) !== text(p.name).trim();
  const out = {...raw, people: people.map(p => { if (!L(p.id)) return {...p, living: false, spouses: list(p.spouses).filter(s => s && typeof s === 'object').map(s => L(s.id) ? {id: s.id} : s)}; if (secret(p)) blanked.push(plainName(p.name) || 'Living');
    return {id: p.id, name: text(p.name).trim() ? plainName(p.name) || 'Living' : '', sex: p.sex, parents: list(p.parents), spouses: list(p.spouses).filter(s => s && typeof s === 'object').map(s => ({id: s.id})), living: true, ...(Number.isFinite(p.order) && {order: p.order})}; })};
  let photos = 0; if (raw.photos && living.size) { const g = list(raw.photos.gallery), keep = g.filter(x => !who(x?.people).some(L)), faces = Object.entries(picks(raw.photos.portraits)), shown = faces.filter(([i]) => !L(i)); photos = g.length - keep.length + faces.length - shown.length; out.photos = {...raw.photos, portraits: Object.fromEntries(shown), gallery: keep}; }
  const J = raw.journeys; if (J && typeof J === 'object' && living.size) out.journeys = {...J, ...(J.births && {births: list(J.births).filter(b => b && !L(b.id))}), ...(J.journeys && {journeys: list(J.journeys).filter(j => j && !(who(j.who).length && who(j.who).every(L))).map(j => Array.isArray(j.who) ? {...j, who: j.who.filter(i => !L(i))} : j)})};
  return {raw: out, living, blanked, photos};
}
const decode = u => { try { return decodeURIComponent(u || ''); } catch { return u || ''; } };

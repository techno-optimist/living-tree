// Reads the family out of the page, and works out what the tree needs to know about each person.
// The family lives in <script type="application/json" id="tree-data">. Nothing about any family is in the code.
import {guard} from './import/privacy.js';

const HEART_YEAR = 1869, TOP_YEAR = 2026, DEPTH = 289; // the drawing was made for these years. Every family is fitted to them.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const yearIn = s => /\bBC\b/.test(s || '') ? 0 : +(String(s || '').match(/\b(1[0-9]{3}|20\d\d)\b/) || [0])[0];

// The one year to show for a date, in few words, and never surer than the date itself: '1871', 'about 1868', 'after 1830', '1712/13', '955', '44 BC'.
export function shortDate(s) {
  s = String(s || '').trim(); const bc = s.match(/\b0*(\d{1,4}) BC\b/); let y = bc ? bc[1] + ' BC' : (s.match(/\b(?:1\d{3}|20\d\d)(?:\/\d{2,4})?\b/) || [''])[0]; if (!y) y = earlyYear(s) ? String(earlyYear(s)) : ''; if (!y) return '';
  if (/^(before|bef|until|by)\b/i.test(s)) return 'before ' + y; if (/^(after|aft|since)\b/i.test(s)) return 'after ' + y;
  return /^(about|abt|around|between|bet|from|circa|ca?|cir|est|cal|calc|int|say|maybe|perhaps|possibly|probably)\b|^~|\?|\d{4}s\b/i.test(s) ? 'about ' + y : y;
}
const earlyYear = s => /\bBC\b/.test(s || '') || yearIn(s) ? 0 : +(String(s || '').match(/^(?:[a-z]+ )+(0\d{3}|[1-9]\d\d)\b/i) || String(s || '').match(/(?:^|\s)(0\d{3}|[1-9]\d\d)$/) || [0, 0])[1]; // a year before 1000, as in '0923' or '23 Nov 0955'

// In some places the family name comes first. A file that says so marks the person. With no mark at all, this is a guess from how names are handed down.
export function guessFamilyFirst(people) {
  if (people.some(p => p.familyFirst)) return false; const by = new Map(people.map(p => [p.id, p])), clean = p => String(p.name || '').replace(/\s*\([^)]*\)/g, '').replace(/[/]/g, ' ').replace(/\s+/g, ' ').trim();
  const inherits = at => { let n = 0, all = 0; for (const p of people) { const w = clean(p).split(' '); if (w.length < 2 || /^unknown\b/i.test(w[0])) continue; for (const q of p.parents) { const v = clean(by.get(q)).split(' '); if (v.length > 1 && !/^unknown\b/i.test(v[0])) { all++; if (w.at(at) === v.at(at)) n++; } } } return all ? n / all : 0; };
  return inherits(0) > .3 && inherits(0) > inherits(-1);
}
const KINDS = ['step', 'foster', 'guardian'];

// A file written by hand may hold anything. These give back the right kind of thing, or nothing.
const list = v => Array.isArray(v) ? v : [], object = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, text = v => typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
const picture = s => typeof s === 'string' && /^data:image\//i.test(s), WORDS = ['name', 'birth', 'birthPlace', 'death', 'deathPlace', 'burial', 'bio'];
function person(p) {
  const words = {}; for (const k of WORDS) words[k] = text(p[k]);
  return {...p, ...words, id: text(p.id), sex: ['M', 'F'].includes(p.sex) ? p.sex : 'U', loved: p.loved === true, familyFirst: p.familyFirst === true || undefined, via: object(p.via), living: typeof p.living === 'boolean' ? p.living : undefined, order: Number.isFinite(p.order) ? p.order : undefined, x: undefined, confidence: ['high', 'medium', 'low'].includes(p.confidence) ? p.confidence : 'high',
    parents: [...new Set((Array.isArray(p.parents) ? p.parents : [p.parents]).map(text).filter(Boolean))], spouses: list(p.spouses).map(s => ({...object(s), id: text(s?.id ?? s), married: text(s?.married), place: text(s?.place), ended: s?.ended === true || undefined, wed: typeof s?.wed === 'boolean' ? s.wed : undefined})),
    sources: list(p.sources).filter(s => s && typeof s === 'object').map(s => ({...s, title: text(s.title), url: text(s.url)})), conflicts: list(p.conflicts).map(text).filter(Boolean)};
}

// raw: {config, people, photos, story, journeys, book}. Everything but people is optional. Pure: no page needed.
export function prepare(raw) {
  raw = object(raw); const given = object(raw.config), today = new Date().getFullYear(), photos = object(raw.photos);
  const config = {title: 'The Living Tree', family: 'Our family', now: today, dedication: null, bookTitle: '', sample: false, ...given};
  for (const k of ['title', 'family', 'bookTitle']) config[k] = text(given[k]) || (k === 'title' ? 'The Living Tree' : k === 'family' && given[k] === undefined ? 'Our family' : ''); if (config.id !== undefined) config.id = text(config.id);
  if (!Number.isInteger(config.now) || config.now < 1000 || config.now > 2200) config.now = today;
  const known = [], seenIds = new Set(); for (const p of list(raw.people)) { const q = p && typeof p === 'object' ? person(p) : null; if (q?.id && !seenIds.has(q.id)) { seenIds.add(q.id); known.push(q); } }
  // The last guard, with the one rule the maker and the build use too. Of anyone who may be living, only the name and the family links go further than this.
  const safe = guard({people: known, photos: {portraits: object(photos.portraits), gallery: list(photos.gallery).filter(g => g && typeof g === 'object')}, journeys: raw.journeys}, {now: config.now}), living = safe.living, people = safe.raw.people.map(person);
  const by = new Map(people.map(p => [p.id, p]));
  for (const p of people) { p.parents = p.parents.filter(i => by.has(i) && i !== p.id).slice(0, 2); p.spouses = p.spouses.filter(s => by.has(s.id) && s.id !== p.id); }
  for (const p of people) for (const s of p.spouses) { const o = by.get(s.id); const z = o.spouses.find(z => z.id === p.id); if (!z) o.spouses.push({...s, id: p.id}); else { z.married ||= s.married; z.place ||= s.place; z.ended ||= s.ended; z.wed ??= s.wed; } }
  // what a marriage or a home was like is only told when both people have died
  for (const p of people) { for (const s of p.spouses) if (p.living || by.get(s.id).living) { delete s.ended; delete s.wed; } const via = p.living ? [] : p.parents.filter(i => KINDS.includes(p.via[i]) && !by.get(i).living).map(i => [i, p.via[i]]); if (via.length) p.via = Object.fromEntries(via); else delete p.via; }
  const kids = new Map(); for (const p of people) for (const q of p.parents) (kids.get(q) || kids.set(q, []).get(q)).push(p.id);
  const near = p => [...p.parents.map(i => [i, -1]), ...(kids.get(p.id) || []).map(i => [i, 1]), ...p.spouses.map(s => [s.id, 0])];
  let heart = [...new Set((Array.isArray(config.heart) ? config.heart : [config.heart]).map(text))].filter(i => by.has(i)).slice(0, 2); if (!heart.length && people.length) heart = pickHeart(people, by, kids);
  config.heart = heart;
  // generations: 0 for the couple at the heart, minus for older, plus for younger
  for (const p of people) delete p.gen; const walk = from => { let ring = from; while (ring.length) { const next = []; for (const id of ring) for (const [i, d] of near(by.get(id))) { const q = by.get(i); if (q.gen === undefined) { q.gen = by.get(id).gen + d; next.push(i); } } ring = next; } };
  for (const i of heart) by.get(i).gen = 0; walk(heart); for (const p of people) if (p.gen === undefined) { p.gen = 0; walk([p.id]); }
  // years: from the records, or a fair guess from the people around them
  for (const p of people) { const y = p.living ? 0 : yearIn(p.birth) || (yearIn(p.death) ? yearIn(p.death) - 65 : earlyYear(p.birth) || earlyYear(p.death) ? 1000 : 0); p.yearIsGuess = p.living || !yearIn(p.birth); p.year = y || undefined; }
  for (let pass = 0; pass < 60; pass++) { let left = 0; for (const p of people) { if (p.year !== undefined) continue; const g = near(p).filter(([i]) => by.get(i).year !== undefined).map(([i, d]) => by.get(i).year - d * 28); if (g.length) p.year = Math.round(g.reduce((a, b) => a + b, 0) / g.length); else left++; } if (!left) break; }
  const base = by.get(heart[0])?.year ?? (living.has(heart[0]) ? config.now - 30 - 28 * people.reduce((m, p) => Math.max(m, p.gen), 0) : 1900); for (const p of people) if (p.year === undefined) { p.year = base + p.gen * 28; }
  // a living person's light stands where the family around them puts it, to the nearest ten years, so the tree never gives away an age
  for (const p of people) p.year = clamp(p.living ? Math.round(p.year / 10) * 10 : p.year, 1000, config.now);
  // lines: the heart is the trunk, their ancestors are roots, their descendants are branches
  for (const p of people) p.line = 'side'; const mark = (id, step, line) => { const seen = new Set(), todo = [id]; while (todo.length) for (const i of step(todo.pop())) if (!seen.has(i)) { seen.add(i); by.get(i).line = line; todo.push(i); } };
  for (const i of heart) { mark(i, x => by.get(x).parents, 'root'); mark(i, x => kids.get(x) || [], 'branch'); } for (const i of heart) by.get(i).line = 'trunk';
  const H = heart.length ? Math.min(...heart.map(i => by.get(i).year)) : base, first = people.length ? Math.min(H, ...people.map(p => p.year)) : H, up = (TOP_YEAR - HEART_YEAR) / Math.max(20, config.now - H), down = clamp(DEPTH / Math.max(30, H - first), .45, 2.4);
  const toDrawn = y => y >= H ? HEART_YEAR + (y - H) * up : Math.max(1480, HEART_YEAR - (H - y) * down), toReal = d => d >= HEART_YEAR ? H + (d - HEART_YEAR) / up : H - (HEART_YEAR - d) / down;
  // pictures are only ever the ones inside the file. No name of a person can reach into the machinery of the page
  const portraits = Object.assign(Object.create(null), Object.fromEntries(Object.entries(safe.raw.photos.portraits).filter(([, s]) => picture(s))));
  const gallery = safe.raw.photos.gallery.filter(g => picture(g.src)).map(g => ({...g, id: text(g.id), caption: text(g.caption), short: text(g.short), people: list(g.people).map(text)}));
  const voice = Object.assign(Object.create(null), Object.fromEntries(Object.entries(object(raw.voice)).filter(([, v]) => Array.isArray(v) && typeof v[0] === 'string' && /^data:/i.test(v[0]) && Number.isFinite(v[1])))), pages = list(raw.book).filter(b => b && typeof b === 'object'), whole = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  return {config, people, familyFirst: guessFamilyFirst(people), heartYear: H, firstYear: first, now: config.now, toDrawn, toReal, photos: {portraits, gallery}, story: whole(raw.story), journeys: whole(safe.raw.journeys), book: pages.length ? pages : null, voice};
}

// With no choice made, the heart is the couple with the most known family both above and below them.
export function pickHeart(people, by = new Map(people.map(p => [p.id, p])), kids) {
  if (!kids) { kids = new Map(); for (const p of people) for (const q of p.parents || []) (kids.get(q) || kids.set(q, []).get(q)).push(p.id); }
  const count = (id, step) => { const seen = new Set(), todo = [id]; while (todo.length) for (const i of step(todo.pop())) if (by.has(i) && !seen.has(i)) { seen.add(i); todo.push(i); } return seen.size; };
  const up = i => count(i, x => by.get(x).parents || []), down = i => count(i, x => kids.get(x) || []); let best = null, top = -1;
  for (const p of people) { const mates = (p.spouses || []).map(s => s.id).filter(i => by.has(i)), d = down(p.id); if (!d && people.length > 2) continue; for (const m of mates.length ? mates : [null]) { const u = up(p.id) + (m ? up(m) : 0), s = Math.sqrt((u + 1) * (d + 1)) + (m ? .5 : 0); if (s > top) { top = s; best = m ? [p.id, m] : [p.id]; } } }
  best ||= people[0] ? [people[0].id] : []; return best.sort((a, b) => (by.get(a).sex === 'M' ? 0 : 1) - (by.get(b).sex === 'M' ? 0 : 1));
}

function readPage() { try { return JSON.parse(document.getElementById('tree-data')?.textContent || '{}'); } catch { return {}; } }
export const TREE = prepare(typeof document === 'undefined' ? (globalThis.__TREE__ || {}) : readPage());
export const CONFIG = TREE.config, NOW = TREE.now;

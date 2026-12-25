// Is this the same family, and who is who in it? A newer family file numbers everyone again, and two relatives may each send a copy. Pure.
// When it is not sure, two people stay two people. Nobody is ever given somebody else's place, and so nobody gets a wrong parent.
import {yearSpan} from './dates.js';
import {indexOf, breakLoops} from './family.js';
import {personId} from './added.js';
import {plainName} from './privacy.js';

export const flat = s => String(s || '').normalize('NFD').replace(/(?<=\p{Script=Latin}\p{M}*)\p{M}+/gu, '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const hidden = p => /^(|living|private|unknown( .*)?|new person)$/.test(flat(p.name)), known = p => !hidden(p); export {known as named};
// The name without what somebody wrote beside it: a saved tree has "Maren Lane" where the file has "Maren Lane (Half Sister)". A number joined to a word ("Ann2") tells people apart, so it stays
const said = new WeakMap(), twoOf = p => { let n = said.get(p); if (!n) { const whole = flat(p.name); said.set(p, n = [(!/\p{L}\d/u.test(p.name) && flat(plainName(p.name))) || whole, whole]); } return n; }, called = p => twoOf(p)[0], written = p => twoOf(p)[1];
const finite = s => { const y = yearSpan(s); return y && y.min > -Infinity && y.max < Infinity ? y : null; }, day = s => /^\d{1,2} [A-Z][a-z]+ \d{4}$/.test(s || '');
const fits = (a, b) => !(a.sex !== b.sex && /[MF]/.test(a.sex) && /[MF]/.test(b.sex)) && ['birth', 'death'].every(k => { const x = yearSpan(a[k]), y = yearSpan(b[k]); return !x || !y || (x.min <= y.max + 1 && y.min <= x.max + 1); });
const dated = (a, b) => ['birth', 'death'].some(k => { const x = finite(a[k]), y = finite(b[k]); return x && y && x.min <= y.max && y.min <= x.max; }), exact = (a, b) => (day(a.birth) && a.birth === b.birth) || (day(a.death) && a.death === b.death);
function close(a, b) { // one or two letters apart
  if (Math.abs(a.length - b.length) > 2 || Math.min(a.length, b.length) < 5) return false; let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length] <= 2;
}
// The same name; or one with a middle name more, or only the first name kept; or, with the same dates, a slip of the pen
const alike = [(a, b) => called(a) === called(b), (a, b) => { const v = called(a).split(' '), w = called(b).split(' '), [s, l] = v.length < w.length ? [v, w] : [w, v]; return s[0] === l[0] && (s.length > 1 ? s.at(-1) === l.at(-1) && s.every(x => l.includes(x)) : a.living === true && v.length === 1); }, (a, b) => dated(a, b) && close(called(a), called(b))];

// A name that was put right: "Mabel Dunmore" and "Amabel Rose Dunmore". The first names have something in common
const given = p => called(p).split(' ').filter((w, i, a) => w.length > 2 && (a.length < 2 || (p.familyFirst ? i > 0 : i < a.length - 1))), related = (a, b, n = 3) => given(a).some(v => given(b).some(w => v.slice(0, n) === w.slice(0, n) || v.includes(w) || w.includes(v) || close(v, w)));
const sameYear = (a, b) => ['birth', 'death'].some(k => { const x = finite(a[k]), y = finite(b[k]); return x && y && x.max - x.min < 2 && y.max - y.min < 2 && x.min <= y.max && y.min <= x.max; });

// The one person in a list who can be p. Of two with the same name, the one with the same dates, or with the same words beside the name. A living person may have lost those words, so there they prove nothing
const only = (p, l, ok) => { const q = l.filter(q => ok(p, q)); if (q.length < 2) return q[0]; const d = q.filter(q => dated(p, q)); if (d.length === 1) return d[0]; const e = p.living === true || q.some(q => q.living === true) ? [] : (d.length ? d : q).filter(q => written(p) === written(q)); return e.length === 1 ? e[0] : undefined; }, both = (p, P, Q, ok) => { const q = only(p, Q, ok); return q && only(q, P, (q, p) => ok(p, q)) === p ? q : undefined; };

// Gives a Map from the ids in a to the ids in b.
export function match(a, b) {
  const A = indexOf(a), B = indexOf(b), to = new Map(), from = new Map(), KIN = ['up', 'down', 'mates'], take = (p, q) => { to.set(p.id, q.id); from.set(q.id, p.id); todo.push(p.id); }, todo = [];
  const group = l => { const m = new Map(); for (const p of l) if (known(p)) { const k = called(p), g = m.get(k); g ? g.push(p) : m.set(k, [p]); } return m; }, GA = group(a), GB = group(b), pair = new Map();
  for (const [name, l] of GA) for (const p of l) { const q = both(p, l, GB.get(name) || [], fits); if (q) pair.set(p.id, q.id); } // the only two who can be each other
  const differ = (p, q) => { const u = A.up(p.id).map(i => A.by.get(i)).filter(known), v = B.up(q.id).map(i => B.by.get(i)).filter(known); return u.length > 0 && v.length > 0 && !u.some(x => v.some(y => alike[0](x, y) || alike[1](x, y) || close(called(x), called(y)))); };
  // a name alone proves nothing: it takes the same dates as well, or the same person beside them
  for (const [i, j] of pair) { const p = A.by.get(i), q = B.by.get(j); if (!to.has(i) && (exact(p, q) || (dated(p, q) && !differ(p, q)) || KIN.some(k => A[k](i).some(o => pair.has(o) && B[k](j).includes(pair.get(o)))))) take(p, q); }
  // last of all, somebody whose name was put right. The same full birthday, or the same partner and the same child, and nobody else in that place. Twins share a birthday, so among children the first names must be nearly the same
  const beside = (k, i, j) => A[k](i).some(o => to.has(o) && B[k](j).includes(to.get(o))), righted = (p, q, k, alone) => (exact(p, q) && (k === 'down' ? related(p, q, 5) : alone || related(p, q))) || (alone && p.sex === q.sex && beside('mates', p.id, q.id) && beside('down', p.id, q.id) && (related(p, q) || sameYear(p, q)));
  // from those who are sure, outwards. The surest way first, all the way round, before a looser one is tried
  const all = () => [...to.keys()]; for (let level = 0; level <= alike.length; level++) {
    let ring = level ? all() : todo.splice(0); while (ring.length) { for (const i of ring) for (const k of KIN) { const P = A[k](i).filter(o => !to.has(o)).map(o => A.by.get(o)).filter(known), Q = B[k](to.get(i)).filter(o => !from.has(o)).map(o => B.by.get(o)).filter(known), alone = P.length === 1 && Q.length === 1, ok = (p, q) => (level < alike.length ? alike[level](p, q) : righted(p, q, k, alone)) && fits(p, q);
      for (const p of P) { if (to.has(p.id)) continue; const q = both(p, P.filter(o => !to.has(o.id)), Q.filter(o => !from.has(o.id)), ok); if (q) take(p, q); } } ring = todo.splice(0); if (ring.length && level) { level = 0; ring = ring.flatMap(i => [i, ...KIN.flatMap(k => A[k](i)).filter(o => to.has(o))]); } }
  }
  return to;
}

// Is b a newer file of the family in a? 'same', 'other', or 'ask' when only the family can tell. both: how many people are in the two of them
export function judge(a, b) {
  const to = match(a, b), file = a.filter(p => !/^(added|new|living)-/.test(p.id)), mine = file.length ? file : a, named = mine.filter(known).length, n = mine.filter(p => to.has(p.id)).length; if (!to.size && named > 2 && b.some(known)) return {sure: 'other', both: 0, to}; // people added by hand are seldom in a family file
  return {sure: n > 1 && n >= .6 * mine.length ? 'same' : 'ask', both: to.size, to};
}

const swap = (o, to) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [to(k), v]));
export function rename(people, ids) { const to = i => ids.get(i) ?? i; return people.map(p => ({...p, id: to(p.id), parents: p.parents.map(to), spouses: p.spouses.map(s => ({...s, id: to(s.id)})), ...(p.via && {via: swap(p.via, to)}), x: {...p.x, ...(p.x?.other && {other: p.x.other.map(to)}), ...(p.x?.otherKind && {otherKind: swap(p.x.otherKind, to)}), ...(p.x?.wedNotes && {wedNotes: p.x.wedNotes.map(w => ({...w, id: to(w.id)}))})}})); }
// The same, for a film or journeys, where an id can stand anywhere
export const renameIn = (v, ids) => typeof v === 'string' ? (v.length < 200 && ids.get(v)) || v : Array.isArray(v) ? v.map(x => renameIn(x, ids)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [ids.get(k) || k, renameIn(x, ids)])) : v;

// Everyone who was there before keeps their old id. Everyone else gets one that was never used, so nothing that was hung on somebody ends up on somebody else.
// to: Map from old ids to the ids in people
export function keepIds(people, to) { const ids = new Map([...to].map(([old, now]) => [now, old])), used = new Set(to.keys()); for (const p of people) if (!ids.has(p.id)) { let id; do id = personId(); while (used.has(id)); used.add(id); ids.set(p.id, id); } return {ids, people: rename(people, ids)}; }

// Brings people from one list into another, beside the same parents, partners and children they had. to: Map from ids in source to ids in target.
// strict: only those whose parents and partners are all there. Without it a missing one is left open, and whoever has nobody left comes along unjoined.
// Gives {people, joined, rest, ids}: joined and rest are lists of the people who came along and those who could not be joined.
export function bring(target, source, to, extras, {strict = false} = {}) {
  const S = indexOf(source), T = new Map(target.map(p => [p.id, p])), ids = new Map(), E = new Map(extras.map(p => [p.id, p])); for (const p of extras) { let id = p.id; while (T.has(id)) id = personId('new-'); ids.set(p.id, id); }
  const mates = new Map(extras.map(p => [p.id, []])); for (const o of source) for (const s of o.spouses) { mates.get(o.id)?.some(m => m.id === s.id) || mates.get(o.id)?.push(s); mates.get(s.id)?.some(m => m.id === o.id) || mates.get(s.id)?.push({...s, id: o.id}); }
  const there = i => T.has(to.get(i)) || E.has(i), ends = p => [...p.parents, ...mates.get(p.id).map(s => s.id)]; if (strict) for (let more = true; more;) { more = false; for (const p of E.values()) if (!ends(p).every(there)) { E.delete(p.id); more = true; } }
  // a child who is already there gets this parent back only when it still has room, and no parent the old tree did not know
  const kids = p => S.down(p.id).filter(i => { const c = T.get(to.get(i)); return c && c.parents.length < 2 && c.parents.every(q => S.up(i).some(o => to.get(o) === q)); });
  const joined = new Set(), todo = [...E.values()].filter(p => ends(p).some(i => T.has(to.get(i))) || kids(p).length); for (const p of todo) joined.add(p.id);
  while (todo.length) { const p = todo.pop(); for (const i of [...ends(p), ...S.down(p.id)]) if (E.has(i) && !joined.has(i)) { joined.add(i); todo.push(E.get(i)); } }
  const come = extras.filter(p => strict ? joined.has(p.id) : true), here = new Set(come.map(p => p.id)), id = i => here.has(i) ? ids.get(i) : T.has(to.get(i)) ? to.get(i) : null, more = new Map();
  const added = come.map(p => { const via = p.via && Object.fromEntries(Object.entries(p.via).map(([k, v]) => [id(k), v]).filter(e => e[0] && e[0] !== 'null')); for (const c of kids(p)) if (joined.has(p.id)) more.set(to.get(c), [...(more.get(to.get(c)) || []), [ids.get(p.id), S.by.get(c).via?.[p.id]]]);
    return {...p, id: ids.get(p.id), parents: p.parents.map(id).filter(Boolean), spouses: mates.get(p.id).map(s => ({...s, id: id(s.id)})).filter(s => s.id), via}; });
  const people = [...target.map(p => { const m = more.get(p.id); if (!m) return {...p}; const add = m.slice(0, 2 - p.parents.length), via = Object.fromEntries(add.filter(e => e[1])); return {...p, parents: [...p.parents, ...add.map(e => e[0])], ...(Object.keys(via).length && {via: {...p.via, ...via}})}; }), ...added];
  breakLoops(people); return {people, ids, joined: added.filter((p, k) => joined.has(come[k].id)), rest: extras.filter(p => !joined.has(p.id)).map(p => ({...p, id: ids.get(p.id)}))};
}

// What a second copy of the same tree has that this one does not. out: people who were taken out of mine. now(id): what became of an id, or '' when it was taken out before.
// own: the copy is the very page this one was opened from, so its ids are the same without a doubt.
export function extra(mine, theirs, {out = [], now = () => undefined, own = false} = {}) {
  const M = new Map(mine.map(p => [p.id, p])), both = theirs.filter(p => M.has(p.id)), agrees = p => alike.some(f => f(p, M.get(p.id)) || f(M.get(p.id), p)), seen = both.filter(p => known(p) && known(M.get(p.id))), steady = own || seen.filter(agrees).length >= .8 * seen.length, long = i => /^(added-[a-z0-9]{12,}|(p|new-)\d{10,})$/.test(i);
  // An older page could give a number to somebody else after a newer family file. Then only those who can be told apart by name are the same
  const to = new Map(both.filter(p => own || long(p.id) || (/^new-/.test(p.id) || !steady ? known(p) && known(M.get(p.id)) && agrees(p) : true)).map(p => [p.id, p.id])); const taken = new Set(to.values()); if (!steady) for (const [a, b] of match(theirs, mine)) if (!to.has(a) && !taken.has(b)) { to.set(a, b); taken.add(b); }
  for (const p of theirs) { const i = now(p.id); if (i && M.has(i) && !to.has(p.id)) { to.set(p.id, i); taken.add(i); } }
  const X = indexOf(mine), T = indexOf(theirs), list = theirs.filter(p => (own ? /^added-/ : /^(added|new)-/).test(p.id) && !to.has(p.id) && now(p.id) !== ''), twin = new Map(), left = [], fresh = [];
  const beside = (p, q, y) => T.up(p.id).some(i => to.has(i) && y.up(q.id).includes(to.get(i))) || T.mates(p.id).some(i => to.has(i) && y.mates(q.id).includes(to.get(i))), O = indexOf([...mine, ...out.filter(p => !M.has(p.id))]);
  for (const p of list) { // the same name beside the same parent or partner is the same person, added twice
    const again = known(p) && out.find(q => alike[0](p, q) && beside(p, q, O)), q = !again && known(p) ? mine.filter(q => alike[0](p, q) && fits(p, q) && beside(p, q, X)) : []; if (again) left.push(p); else if (q.length === 1 && !taken.has(q[0].id)) { twin.set(p.id, q[0].id); to.set(p.id, q[0].id); taken.add(q[0].id); } else fresh.push(p); }
  return {to, fresh, twin, left};
}

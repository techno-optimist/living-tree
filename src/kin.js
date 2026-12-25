// How two people are related, in plain English. Pure: no DOM, no engine.
// relation(a,b) says what A is to B: "A is B's <text>".
import {BY_ID, childrenOf, parentsOf, spousesOf} from './data.js';
import {TREE, yearIn} from './tree.js';

const P = id => BY_ID.get(id);
const sexOf = id => P(id)?.sex || 'U';
const pick = (id, m, f, u) => sexOf(id) === 'M' ? m : sexOf(id) === 'F' ? f : u;
const his = id => pick(id, 'his', 'her', 'their');
const He = id => pick(id, 'He', 'She', 'They');
const They = id => pick(id, 'He is', 'She is', 'They are');

// The name people would say out loud: nickname in quotes wins, brackets go.
export function calledName(p) {
  const all = String(p?.name || '').trim(), n = all.replace(/\s*\([^)]*\)/g, '').trim() || all.replace(/[()]/g, '') || 'Name not known', q = n.match(/["“]([^"”]+)["”]/);
  if (!q) return n;
  const after = n.slice(n.indexOf(q[0]) + q[0].length).trim();
  return (q[1] + ' ' + after).trim();
}
// Where the family name comes first, a first word is not what anyone is called, so the whole name is used.
export const firstName = p => String(p?.name || '').trim() ? p.familyFirst || TREE.familyFirst ? calledName(p) : calledName(p).replace(/^(Rev|Dr|Capt|Lt|Col|Sgt|Sir|Mr|Mrs|Ms|Miss)\.?\s+(?=\S)/i, '').split(/\s+/)[0] : 'this person';
let here = []; // everyone in the sentence being written, so two people with one name can be told apart
const nm = id => { const p = P(id), n = calledName(p); return !p.living && yearIn(p.birth) && here.some(o => o !== id && calledName(P(o)) === n) ? n + ' (born ' + yearIn(p.birth) + ')' : n; };
const of_ = w => w + (w.includes(', ') ? ',' : '') + ' of ';
export const possessive = s => s + '’s';

// 'step', 'foster' or 'guardian' when the records say so, or nothing. Only the file's own words count, and only when both have died.
const viaOf = (child, parent) => P(child)?.via?.[parent] || '';

// People who had a child together but are not listed as married still count as a pair.
function partnersOf(id) {
  const out = new Set(spousesOf(id));
  for (const c of childrenOf(id)) if (!viaOf(c, id)) for (const q of parentsOf(c)) if (q !== id && !viaOf(c, q)) out.add(q);
  return [...out];
}
const married = (a, b) => spousesOf(a).includes(b) || spousesOf(b).includes(a);
function marriedYear(a, b) {
  const f = (x, y) => (P(x)?.spouses || []).find(s => s.id === y)?.married;
  return yearIn(f(a, b) || f(b, a));
}

// What the records say about two people: 'wed', 'ended' (a divorce or annulment), 'not' (never married), or '' when they are silent.
export function bond(a, b) {
  const s = [[a, b], [b, a]].map(([x, y]) => P(x)?.spouses?.find(s => s.id === y)).filter(Boolean), some = f => s.some(f);
  return some(s => s.ended) ? 'ended' : some(s => s.wed === false) ? 'not' : some(s => s.wed || s.married || s.place) ? 'wed' : '';
}
const partnerWord = (id, other) => { const w = pick(id, 'husband', 'wife', 'spouse'), k = bond(id, other); return k === 'wed' ? w : k === 'ended' ? 'former ' + w : k === 'not' ? 'partner' : w + ' or partner'; }; // when nothing is written, both are left open
const greats = n => n <= 0 ? '' : n <= 3 ? 'great-'.repeat(n) : n + ' times great-';
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const removed = n => n === 0 ? '' : n === 1 ? ', once removed' : n === 2 ? ', twice removed' : ', ' + n + ' times removed';

// ---- blood ----
function climb(id) { // every ancestor with the number of steps up and the way back down
  const m = new Map([[id, {d: 0, prev: null}]]), q = [id];
  for (let i = 0; i < q.length; i++) for (const p of parentsOf(q[i])) if (!m.has(p)) { m.set(p, {d: m.get(q[i]).d + 1, prev: q[i]}); q.push(p); }
  return m;
}
const trail = (m, id) => { const out = []; for (let c = id; c; c = m.get(c).prev) out.push(c); return out; }; // ancestor first
function siblingKind(a, b) { // 'full' | 'half' | 'maybe' | 'step' | 'foster' | 'guardian', and those three with a '?' when it may also be by birth
  const both = parentsOf(a).filter(x => parentsOf(b).includes(x)), own = both.filter(x => !viaOf(a, x) && !viaOf(b, x)), A = parentsOf(a).filter(x => !viaOf(a, x)), B = parentsOf(b).filter(x => !viaOf(b, x));
  if (own.length < both.length) { // a stepfather, or a home that took one of them in
    const x = both.find(x => !viaOf(a, x) !== !viaOf(b, x)) || both.find(x => !own.includes(x)), k = viaOf(a, x) || viaOf(b, x), two = viaOf(a, x) && viaOf(b, x);
    return own.length ? (two ? 'maybe' : 'half') : two ? k + '?' : k; // two foster children in one home may well be brothers by birth
  }
  if (both.length >= 2) return 'full';
  if (A.length >= 2 && B.length >= 2) return 'half';
  return both.some(x => partnersOf(x).length > 1) ? 'maybe' : 'full';
}
function bloodLink(a, b) {
  const A = climb(a), B = climb(b); let best = null;
  for (const [c, x] of A) { const y = B.get(c); if (y && (!best || x.d + y.d < best.da + best.db || (x.d + y.d === best.da + best.db && Math.abs(x.d - y.d) < Math.abs(best.da - best.db)))) best = {c, da: x.d, db: y.d}; }
  if (!best) return null;
  const {da, db} = best;
  let common = [...A.keys()].filter(c => A.get(c).d === da && B.get(c)?.d === db);
  if (!da || !db) common = [best.c];
  // Prefer a full link to a half link when there are several ways round.
  let kind = 'full', from = best.c;
  if (da && db) {
    const rank = {full: 0, maybe: 1, half: 2}, birth = common.filter(c => !viaOf(A.get(c).prev, c) && !viaOf(B.get(c).prev, c)); let r = 9; if (birth.length) common = birth;
    for (const c of common) { const k = siblingKind(A.get(c).prev, B.get(c).prev); if ((rank[k] ?? 3) < r) { r = rank[k] ?? 3; kind = k; from = c; } }
  }
  const up = trail(A, from).reverse(), down = trail(B, from).slice(1);
  const fork = [...up, ...down], edges = [...up.slice(1).map((q, i) => [up[i], q]), ...down.map((c, i) => [c, i ? down[i - 1] : from])].filter(e => !(da && db) || e[1] !== from), told = /^(step|foster|guardian)(\??)$/.exec(kind);
  return {da, db, common, kind: told ? 'full' : kind, via: edges.map(e => viaOf(...e)).find(Boolean) || told?.[1] || '', open: !!told?.[2], path: fork};
}
const THROUGH = {step: 'a step-family', foster: 'a foster family', guardian: 'a guardian'};
function bloodWord(a, l) {
  if (l.via) { // the word the records use for this home, and never one for blood
    const k = l.via, w = bloodWord(a, {...l, via: ''}), near = l.da + l.db === 1, two = l.da === 1 && l.db === 1;
    if (k === 'guardian' && near) return l.da ? 'ward' : 'guardian';
    const t = k === 'guardian' || (l.da && l.db && !two) ? w + ', through ' + THROUGH[k] : k === 'foster' ? 'foster ' + w : (near || two) && w !== 'parent' ? 'step' + w : 'step-' + w;
    return l.open && two ? w + (k === 'guardian' ? '' : ' or ' + t) : t;
  }
  const {da, db, kind} = l, half = kind === 'half' ? 'half-' : '';
  if (!da && !db) return 'the same person';
  if (!da) return db === 1 ? pick(a, 'father', 'mother', 'parent') : greats(db - 2) + 'grand' + pick(a, 'father', 'mother', 'parent');
  if (!db) return da === 1 ? pick(a, 'son', 'daughter', 'child') : greats(da - 2) + 'grand' + pick(a, 'son', 'daughter', 'child');
  if (da === 1 && db === 1) { const w = pick(a, 'brother', 'sister', 'sibling'); return kind === 'maybe' ? w + ' or half-' + w : half + w; }
  if (da === 1) return half + greats(db - 2) + pick(a, 'uncle', 'aunt', 'aunt or ' + half + greats(db - 2) + 'uncle');
  if (db === 1) return half + greats(da - 2) + pick(a, 'nephew', 'niece', 'niece or ' + half + greats(da - 2) + 'nephew');
  return (half ? 'half ' : '') + ord(Math.min(da, db) - 1) + ' cousin' + removed(Math.abs(da - db));
}

// ---- through marriage ----
// Cheapest walk made of blood stretches (up, then down) joined by marriages.
function walk(a, b, wed = 3) {
  const key = (id, ph) => id + '|' + ph, best = new Map([[key(a, 'u'), 0]]), prev = new Map(), done = new Set();
  const buckets = [[{id: a, ph: 'u'}]];
  for (let c = 0; c < buckets.length; c++) for (const s of buckets[c] || []) {
    const k = key(s.id, s.ph); if (done.has(k)) continue; done.add(k);
    if (s.id === b) {
      const steps = []; for (let x = k; x; x = prev.get(x)?.k) steps.push({id: x.slice(0, -2), by: prev.get(x)?.by});
      steps.reverse(); const runs = [[steps[0].id]];
      for (const t of steps.slice(1)) t.by === 'w' ? runs.push([t.id]) : runs.at(-1).push(t.id);
      return {runs, path: steps.map(t => t.id)};
    }
    const go = (id, ph, cost, by) => { const n = key(id, ph); if (done.has(n) || (best.get(n) ?? Infinity) <= c + cost) return; best.set(n, c + cost); prev.set(n, {k, by}); (buckets[c + cost] ||= []).push({id, ph}); };
    if (s.ph === 'u') for (const p of parentsOf(s.id)) go(p, 'u', 1, 'b');
    for (const ch of childrenOf(s.id)) go(ch, 'd', 1, 'b');
    for (const w of partnersOf(s.id)) go(w, 'u', wed, 'w');
  }
  return null;
}
const isBlood = (a, b, da, db) => { const l = bloodLink(a, b); return !!l && l.da === da && l.db === db; };
export const theirs = his; // 'his', 'her' or 'their', as used inside relation().text
// "She married him", "She had a child with him", or "She became the wife or partner of him" when the records do not say
const ownChild = (x, y) => childrenOf(x).some(c => parentsOf(c).includes(y) && !viaOf(c, x) && !viaOf(c, y));
const wedVerb = (x, y) => { const k = bond(x, y); return k === 'wed' || k === 'ended' ? 'married' : (k === 'not' || !married(x, y)) && ownChild(x, y) ? 'had a child with' : 'became the ' + partnerWord(x, y) + ' of'; };
const word = (x, y) => bloodWord(x, bloodLink(x, y)); // what x is to y, for blood relatives

function inLaw(a, b, runs) {
  const N = nm(a), B = nm(b), of = possessive(B), R = [runs[0], runs.at(-1)];
  const simple = (text, detail) => ({text, sentence: N + ' is ' + of + ' ' + text + '.', detail});
  if (runs.length === 2) {
    const c = R[0].at(-1), d = R[1][0], one = R[0].length === 1, two = R[1].length === 1;
    if (one && two && bond(a, b) === 'wed' && (spousesOf(a).length > 1 || spousesOf(b).length > 1)) return {text: 'married', sentence: N + ' married ' + B + '.', detail: ''}; // who came first or last is not ours to say
    if (one && two) return bond(a, b) || (spousesOf(a).length < 2 && spousesOf(b).length < 2) ? simple(partnerWord(a, b), '') : {text: partnerWord(a, b), sentence: N + ' ' + wedVerb(a, b) + ' ' + B + '.', detail: ''};
    if (one) { // a married d, a blood relative of b
      const w = word(d, b), did = He(a) + ' ' + wedVerb(a, d) + ' ' + his(b) + ' ' + w + ', ' + nm(d) + '.';
      if (isBlood(d, b, 1, 0)) return simple(pick(a, 'son-in-law', 'daughter-in-law', 'child-in-law'), did);
      if (isBlood(d, b, 1, 1)) return simple(pick(a, 'brother-in-law', 'sister-in-law', 'sibling-in-law'), did);
      if (isBlood(d, b, 0, 1)) { // a parent's other husband or wife
        const m = marriedYear(a, d), born = yearIn(P(b)?.birth), sp = partnerWord(a, d);
        // With only one parent on record, this may well be the other one. Say what is known and no more. And of the living, never guess who is or is not a parent.
        if (parentsOf(b).length < 2 || ((P(a).living || P(b).living) && !m)) return {text: sp + ' of ' + his(b) + ' ' + w, sentence: N + ' ' + wedVerb(a, d) + ' ' + of + ' ' + w + ', ' + nm(d) + '.', detail: ''};
        if (m && born && m < born) return {text: 'other ' + sp + ' of ' + his(b) + ' ' + w, sentence: N + ' ' + wedVerb(a, d) + ' ' + of + ' ' + w + ', ' + nm(d) + ', before ' + B + ' was born.', detail: ''};
        if (m && born && !viaOf(b, d)) return simple(pick(a, 'stepfather', 'stepmother', 'step-parent'), did);
        return {text: 'another ' + sp + ' of ' + his(b) + ' ' + w, sentence: N + ' was another ' + sp + ' of ' + of + ' ' + w + ', ' + nm(d) + '.', detail: ''};
      }
      if (isBlood(d, b, 1, 2) && bond(a, d) !== 'not') return simple(pick(a, 'uncle', 'aunt', 'aunt or uncle') + ' by marriage', did);
      return {text: partnerWord(a, d) + ' of ' + his(b) + ' ' + w, sentence: N + ' ' + wedVerb(a, d) + ' ' + of + ' ' + w + ', ' + nm(d) + '.', detail: ''};
    }
    if (two) { // a is a blood relative of c, who married b
      const w = word(a, c), sp = partnerWord(c, b), who = 'the ' + of_(w) + of + ' ' + sp + ', ' + nm(c) + '.', det = They(a) + ' the ' + of_(w) + his(b) + ' ' + sp + ', ' + nm(c) + '.';
      if (isBlood(a, c, 0, 1)) return simple(pick(a, 'father-in-law', 'mother-in-law', 'parent-in-law'), det);
      if (isBlood(a, c, 1, 1)) return simple(pick(a, 'brother-in-law', 'sister-in-law', 'sibling-in-law'), det);
      if (isBlood(a, c, 1, 0) && parentsOf(a).length > 1 && !viaOf(a, c)) { // only when the dates show it
        const m = marriedYear(c, b), born = yearIn(P(a)?.birth);
        if (m && born && m >= born) return simple(pick(a, 'stepson', 'stepdaughter', 'stepchild'), det);
      }
      return {text: of_(w) + his(b) + ' ' + sp, sentence: N + ' is ' + who, detail: ''};
    }
    const w1 = word(a, c), w2 = word(d, b);
    if (isBlood(a, c, 1, 0) && isBlood(d, b, 0, 1) && parentsOf(a).length > 1 && parentsOf(b).length > 1 && !viaOf(a, c) && !viaOf(b, d)) {
      const m = marriedYear(c, d), y = [P(a), P(b)].map(p => yearIn(p?.birth) || p?.year || 0);
      if (!m || m >= Math.min(...y)) return simple(pick(a, 'stepbrother', 'stepsister', 'stepsibling'), possessive(nm(a)) + ' ' + word(c, a) + ', ' + nm(c) + ', ' + wedVerb(c, d) + ' ' + possessive(nm(b)) + ' ' + w2 + ', ' + nm(d) + '.');
    }
    if (isBlood(d, b, 0, 1)) { // family of a stepfather or stepmother
      const t = inLaw(c, b, [[c], [d, b]]);
      if (t.text.startsWith('step')) return {text: of_(w1) + his(b) + ' ' + t.text, sentence: N + ' is the ' + of_(w1) + of + ' ' + t.text + ', ' + nm(c) + '.', detail: t.detail};
    }
    return {text: of_(w1) + possessive(his(b) + ' ' + w2) + ' ' + partnerWord(c, d), sentence: N + ' is the ' + of_(w1) + nm(c) + ', who ' + wedVerb(c, d) + ' ' + of + ' ' + w2 + ', ' + nm(d) + '.', detail: ''};
  }
  if (runs.length === 3 && R[0].length === 1 && R[1].length === 1) { // husband of his wife's sister
    const c = runs[1][0], d = runs[1].at(-1);
    if (c !== d) { const w = word(c, d), sp = partnerWord(d, b), t = isBlood(c, d, 0, 1) ? inLaw(a, d, [[a], [c, d]]) : null;
      if (t?.text.startsWith('step')) return {text: t.text + ' of ' + his(b) + ' ' + sp, sentence: N + ' is the ' + t.text + ' of ' + of + ' ' + sp + ', ' + nm(d) + '.', detail: t.detail};
      return {text: partnerWord(a, c) + ' of ' + possessive(his(b) + ' ' + partnerWord(d, b)) + ' ' + w, sentence: N + ' ' + wedVerb(a, c) + ' ' + nm(c) + ', the ' + of_(w) + of + ' ' + partnerWord(d, b) + ', ' + nm(d) + '.', detail: ''}; }
  }
  const n = runs.length - 1, bits = [];
  runs.forEach((r, i) => {
    const s = r[0], e = r.at(-1);
    if (s !== e) bits.push(nm(s) + ' is ' + possessive(nm(e)) + ' ' + word(s, e) + '.');
    if (runs[i + 1]) bits.push(nm(e) + ' ' + wedVerb(e, runs[i + 1][0]) + ' ' + nm(runs[i + 1][0]) + '.');
  });
  const links = n + (runs.every((r, i) => !i || /^(wed|ended)$/.test(bond(runs[i - 1].at(-1), r[0]))) ? ' marriages' : ' couples');
  return {text: 'connected through ' + links, sentence: N + ' and ' + B + ' are connected through ' + links + '.', detail: bits.join(' ')};
}

// ---- public ----
export function pathBetween(a, b) { // fewest links; when it is a tie, fewest marriages
  if (!P(a) || !P(b)) return null;
  const cost = new Map([[a, 0]]), prev = new Map(), done = new Set(), q = [a];
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (cost.get(q[i]) < cost.get(q[bi])) bi = i;
    const x = q.splice(bi, 1)[0]; if (done.has(x)) continue; done.add(x);
    if (x === b) { const out = []; for (let c = b; c; c = prev.get(c)) out.push(c); return out.reverse(); }
    const go = (n, w) => { const c = cost.get(x) + w; if (!done.has(n) && c < (cost.get(n) ?? Infinity)) { cost.set(n, c); prev.set(n, x); q.push(n); } };
    parentsOf(x).forEach(n => go(n, 1)); childrenOf(x).forEach(n => go(n, 1)); spousesOf(x).forEach(n => go(n, 1.001));
  }
  return null;
}

// Gives {text, sentence, blood, common} and also: path (the exact links the words describe), detail (one more
// plain sentence or ''), certain (false when a link is weak), note (words to show when it is weak).
export function relation(a, b) {
  if (!P(a) || !P(b)) return null;
  const l = bloodLink(a, b); let out; here = [a, b];
  if (a === b) return {text: 'the same person', sentence: 'That is the same person.', detail: '', blood: true, common: [a], path: [a], certain: true, note: ''};
  // where cousins married there are many ways round. The one people would say is the husband or wife of an aunt or uncle
  const aunt = !married(a, b) && (!l || l.da + l.db > 4) && spousesOf(a).find(d => isBlood(d, b, 1, 2)), way = aunt && bloodLink(aunt, b).path;
  const w = way ? {runs: [[a], way], path: [a, ...way]} : walk(a, b), close = way ? true : w && w.runs.length === 2 && w.path.length <= 4 && (!l || w.path.length - 1 < l.da + l.db - 2);
  here = l && !close && !married(a, b) ? [a, b, ...l.common] : w?.path || here;
  if (married(a, b)) { // cousins sometimes marry, so say both
    here = [a, b]; out = {...inLaw(a, b, [[a], [b]]), path: [a, b]};
    if (l) out.detail = nm(a) + ' is also ' + possessive(nm(b)) + ' ' + bloodWord(a, l) + '.';
  } else if (l && !close) {
    const text = bloodWord(a, l);
    let detail = '';
    if (!l.via && (l.da > 1 && l.db >= 1 || l.db > 1 && l.da >= 1)) detail = 'They both come from ' + l.common.slice(0, 2).map(nm).join(' and ') + '.';
    if (l.da === 1 && l.db === 1 && l.kind === 'half') detail = 'They have one parent in common, ' + nm(l.common[0]) + '.';
    out = {text, sentence: nm(a) + ' is ' + possessive(nm(b)) + ' ' + text + '.', detail, path: l.path, maybe: l.kind === 'maybe'};
  } else if (w) {
    out = {...inLaw(a, b, w.runs), path: w.path};
    if (l) { const more = bloodWord(a, l), plain = out.sentence.endsWith(' ' + out.text + '.'); // both are true, so both are said
      if (plain) out = {...out, text: out.text + ' and also ' + more, sentence: out.sentence.slice(0, -1) + ' and also ' + more + '.'}; else out.detail = (out.detail ? out.detail + ' ' : '') + nm(a) + ' is also ' + possessive(nm(b)) + ' ' + more + '.'; }
  }
  else return null;
  const low = out.path.some(i => P(i).confidence === 'low'), mid = out.maybe || out.path.some(i => P(i).confidence === 'medium');
  delete out.maybe;
  return {...out, blood: !!l && !l.via, common: l ? l.common : [], certain: !low && !mid,
    note: low ? 'We think so. At least one link here is not proven.' : mid ? 'Some of these links are likely, not certain.' : ''};
}

// What the next person is to this one, for reading a chain: "his mother", "her husband".
export function stepWord(from, to) {
  if (parentsOf(from).includes(to) || childrenOf(from).includes(to)) return his(from) + ' ' + bloodWord(to, bloodLink(to, from));
  return his(from) + ' ' + partnerWord(to, from);
}

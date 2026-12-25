// Small questions about a family: who is above, who is below, who joins the tree, and who makes a good heart. Pure.
import {yearSpan} from './dates.js';
export function indexOf(people) {
  const by = new Map(people.map(p => [p.id, p])), kids = new Map();
  for (const p of people) for (const q of p.parents) if (by.has(q)) { const a = kids.get(q); a ? a.push(p.id) : kids.set(q, [p.id]); }
  const mates = new Map(); const add = (a, b) => { if (!by.has(a) || !by.has(b) || a === b) return; const s = mates.get(a); s ? s.includes(b) || s.push(b) : mates.set(a, [b]); };
  for (const p of people) { for (const s of p.spouses) { add(p.id, s.id); add(s.id, p.id); } if (p.parents.length > 1) { add(p.parents[0], p.parents[1]); add(p.parents[1], p.parents[0]); } }
  // the other parents that a file names for somebody who has died. Never for anyone who may be living: that is theirs to tell
  const kin = new Map(), line = new Date().getFullYear() - 110; for (const p of people) if (p.x?.other?.length && !p.x.says && (p.x.dead || yearSpan(p.birth)?.max < line)) for (const i of p.x.other) if (by.has(i)) for (const [a, b] of [[p.id, i], [i, p.id]]) kin.get(a)?.push(b) || kin.set(a, [b]);
  return {by, other: id => kin.get(id) || [], up: id => (by.get(id)?.parents || []).filter(i => by.has(i)), down: id => kids.get(id) || [], mates: id => mates.get(id) || []};
}
// What is written about two partners, on either side. And in one word: 'wed', 'ended', 'not', or '' when nothing is (the same order as bond in src/kin.js)
export const tie = (x, a, b) => ({...x.by.get(b)?.spouses.find(s => s.id === a), ...x.by.get(a)?.spouses.find(s => s.id === b), id: b}), bondOf = t => t.ended ? 'ended' : t.wed === false ? 'not' : t.wed || t.married || t.place ? 'wed' : '';
export function reach(ids, step) { const seen = new Set(), todo = [...ids], from = new Set(ids); while (todo.length) for (const i of step(todo.pop())) if (!seen.has(i) && !from.has(i)) { seen.add(i); todo.push(i); } return seen; }
export const roots = (x, heart) => reach(heart, x.up), branches = (x, heart) => reach(heart, x.down);
export const joined = (x, heart) => { const s = reach(heart, i => [...x.up(i), ...x.down(i), ...x.mates(i), ...x.other(i)]); for (const i of heart) s.add(i); return s; };
// How many generations up or down
export function depth(ids, step) { let ring = [...ids], n = 0; const seen = new Set(ring); for (;;) { const next = []; for (const i of ring) for (const j of step(i)) if (!seen.has(j)) { seen.add(j); next.push(j); } if (!next.length) return n; n++; ring = next; } }

// When a family is too big for one tree: the straight line first, then whoever is closest.
export function nearest(x, heart, most) {
  const keep = new Set(heart), take = ring => { const next = []; for (const i of ring) if (!keep.has(i) && keep.size < most) { keep.add(i); next.push(i); } return next; };
  let up = [...heart], down = [...heart]; while (up.length || down.length) { up = take(up.flatMap(x.up)); down = take(down.flatMap(x.down)); }
  let ring = [...keep]; while (ring.length && keep.size < most) ring = take(ring.flatMap(i => [...x.mates(i), ...x.up(i), ...x.down(i), ...x.other(i)])); return keep;
}
export function onlyThese(people, keep) { return people.filter(p => keep.has(p.id)).map(p => ({...p, parents: p.parents.filter(i => keep.has(i)), spouses: p.spouses.filter(s => keep.has(s.id))})); }

// Nobody can be their own ancestor. Where the file says so, the least likely link is let go. Gives how many were let go.
export function breakLoops(people) {
  const by = new Map(people.map(p => [p.id, p])), state = new Map(); let cut = 0;
  const year = p => +(String(p.birth).match(/\d{4}/) || [0])[0];
  for (const start of people) {
    if (state.has(start.id)) continue; const path = [[start, 0]]; state.set(start.id, 1);
    while (path.length) {
      const top = path.at(-1), [p] = top; if (top[1] >= p.parents.length) { state.set(p.id, 2); path.pop(); continue; }
      const id = p.parents[top[1]], q = by.get(id); if (!q) { top[1]++; continue; }
      if (state.get(id) === 1) { // a loop: look along it for a parent born after the child
        const ring = path.slice(path.findIndex(e => e[0] === q)).map(e => e[0]); let at = ring.length - 1; ring.forEach((c, i) => { const up = ring[i + 1] || q; if (year(c) && year(up) && year(up) > year(c)) at = i; });
        const child = ring[at], up = ring[at + 1] || q; child.parents = child.parents.filter(i => i !== up.id); cut++; for (const e of path) state.delete(e[0].id); path.length = 0; path.push([start, 0]); state.set(start.id, 1); continue;
      }
      top[1]++; if (!state.has(id)) { state.set(id, 1); path.push([q, 0]); }
    }
  }
  return cut;
}

// Good couples for the heart: many roots below and many branches above. A quick count first, then an exact one for the best.
export function suggestHearts(people, {first = null, living = new Set(), many = 3, x = indexOf(people)} = {}) {
  if (!people.length) return [];
  const quick = step => { const n = new Map(); for (const p of people) { if (n.has(p.id)) continue; const todo = [p.id]; while (todo.length) { const i = todo.at(-1), next = step(i).filter(j => !n.has(j)); if (next.length && todo.length < 1e5) todo.push(...next); else { n.set(i, Math.min(1e6, step(i).reduce((a, j) => a + 1 + (n.get(j) || 0), 0))); todo.pop(); } } } return n; };
  const U = quick(x.up), D = quick(x.down), score = (u, d, pair, live) => Math.sqrt((u + 1) * (d + 1)) * (live ? .85 : 1) + (pair ? .5 : 0), all = [], done = new Set();
  for (const p of people) for (const m of x.mates(p.id).length ? x.mates(p.id) : [null]) { const key = m && m < p.id ? m + '|' + p.id : p.id + '|' + (m || ''); if (done.has(key)) continue; done.add(key); all.push({ids: m ? [p.id, m] : [p.id], s: score(U.get(p.id) + (m ? U.get(m) : 0), Math.max(D.get(p.id), m ? D.get(m) : 0), m, living.has(p.id) || (m && living.has(m)))}); }
  all.sort((a, b) => b.s - a.s);
  const exact = ids => { const up = roots(x, ids).size, down = branches(x, ids).size; return {ids: [...ids].sort((a, b) => (x.by.get(a).sex === 'M' ? 0 : 1) - (x.by.get(b).sex === 'M' ? 0 : 1)), up, down, s: score(up, down, ids[1], ids.some(i => living.has(i)))}; };
  const best = all.slice(0, 40).map(a => exact(a.ids)).sort((a, b) => b.s - a.s), out = [], near = a => out.some(o => o.ids.some(i => a.ids.includes(i)));
  for (const b of best) if (out.length < many - (first ? 1 : 0) && !near(b)) out.push({...b, why: 'most'});
  if (first && x.by.has(first)) { const f = exact([first, ...x.mates(first).slice(0, 1)]); f.ids = [first, ...f.ids.filter(i => i !== first)]; if (!near(f)) out.push({...f, why: 'first'}); }
  return out;
}

// ---- the small picture of the tree in the maker: where each light stands ----
export function sketch(x, heart, most = 700) {
  const dots = [], lines = [], seen = new Set(heart), P = Math.PI;
  const size = (step, id, d = 0, mine = new Set()) => { if (d > 11 || mine.has(id) || mine.size > 400) return 0; mine.add(id); const k = step(id); return k.length ? k.reduce((a, i) => a + size(step, i, d + 1, mine), .4) : 1; };
  const at = (a, r) => [Math.cos(a) * r * 1.12, Math.sin(a) * r], R = d => 26 + 104 * Math.pow(d, .74);
  // each light gets a slice as wide as its own family. way is 1 for roots and -1 for branches. Closest family first, so a cut never leaves it lopsided
  const wait = []; const fan = (...a) => wait.push(a), grow = (ids, from, step, a0, a1, d, way) => {
    const list = ids.filter(i => !seen.has(i)), w = list.map(i => Math.pow(size(step, i), .7)), all = w.reduce((a, b) => a + b, 0) || 1; let a = a0;
    list.forEach((i, k) => { const b = a + (a1 - a0) * w[k] / all, mid = (a + b) / 2; if (!seen.has(i) && dots.length < most) { seen.add(i); const p = at(mid * way, R(d)); dots.push({id: i, x: p[0], y: p[1], d: d * -way}); lines.push([from, p, d * -way]); if (d < 12) fan(step(i), p, step, a, b, d + 1, way); } a = b; });
  };
  const two = heart.length > 1; heart.forEach((id, k) => dots.push({id, x: two ? (k ? 11 : -11) : 0, y: 0, d: 0, heart: true}));
  heart.forEach((id, k) => fan(x.up(id), [two ? (k ? 5 : -5) : 0, 14], x.up, two ? (k ? .12 : .5) * P : .14 * P, two ? (k ? .5 : .88) * P : .86 * P, 1, 1));
  fan([...new Set(heart.flatMap(x.down))], [0, -14], x.down, .08 * P, .92 * P, 1, -1); for (let i = 0; i < wait.length && dots.length < most; i++) grow(...wait[i]); return {dots, lines};
}

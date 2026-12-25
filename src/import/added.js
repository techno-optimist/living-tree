// What visitors add to a finished tree: people and notes. How they are kept, brought together, and hung on a tree that has changed since. Pure.
const list = v => Array.isArray(v) ? v : [], own = (o, k) => o && Object.hasOwn(o, k) ? o[k] : undefined;
export const hash = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const some = (n, base) => { let s = ''; for (let i = 0; i < n; i++) s += (Math.random() * base | 0).toString(36); return s; };
// Ids are never made from a name, and never used twice, so an old copy can never point at the wrong person.
export const addedId = () => 'added-' + some(14, 36), personId = (start = 'p') => start + (1 + Math.random() * 8 | 0) + some(11, 10);
export const cleanAdded = r => r && typeof r === 'object' && typeof r.id === 'string' && /^added-[a-z0-9-]{1,90}$/.test(r.id) && typeof r.name === 'string' && r.name.trim() ? {
  id: r.id, name: r.name.trim().slice(0, 80), sex: ['M', 'F', 'U'].includes(r.sex) ? r.sex : 'U',
  parents: list(r.parents).filter(x => typeof x === 'string').slice(0, 2),
  spouses: list(r.spouses).map(s => ({id: s?.id})).filter(s => typeof s.id === 'string').slice(0, 6)
} : null;
export const cleanNote = n => n && typeof n.id === 'string' && typeof n.text === 'string' && typeof n.from === 'string' ? {id: n.id.slice(0, 40), from: n.from.slice(0, 60), text: n.text.slice(0, 2000), date: String(n.date || '').slice(0, 40)} : null;
export const readAdded = s => { let d = s; if (typeof s === 'string') try { d = JSON.parse(s || 'null'); } catch { d = null; } return {notes: list(d?.notes).map(cleanNote).filter(Boolean), people: list(d?.people).map(cleanAdded).filter(Boolean), gone: list(d?.gone).filter(x => typeof x === 'string')}; };

// Was this one taken out? A page writes only hashes of the notes that were left out of it, so an id never says anything about anybody
export const takenOut = gone => { const g = new Set(gone); return id => g.has(id) || g.has(hash(id)); };
// Two lists become one. What was taken out in either of them stays out.
export function mergeAdded(a, b) {
  const gone = [...new Set([...a.gone, ...b.gone])], out = takenOut(gone), byId = (...l) => [...new Map(l.flat().filter(x => !out(x.id)).map(x => [x.id, x])).values()];
  return {gone, notes: byId(a.notes, b.notes), people: byId(a.people, b.people).map(r => ({...r, parents: r.parents.filter(i => !out(i)), spouses: r.spouses.filter(s => !out(s.id))}))};
}
// What a browser keeps for one tree. Pages of version 1.0.0 write their whole drawer over, and drop whoever they cannot place. So their drawer is only read, and never trusted to hold everyone
export const drawers = (old, now) => mergeAdded(readAdded(old), readAdded(now));

// Finds the place of each added person in this tree. has(id): is this person in the file. settled: what the owner did with people added before.
// Gives {placed: parents before children, waiting: who has nobody to stand beside here}. A link is never moved to somebody else.
export function place(people, has, settled = {}) {
  const now = i => own(settled, hash(i)), here = new Set(), is = i => has(i) || here.has(i), placed = []; let wait = people.filter(r => !has(r.id) && now(r.id) === undefined), moved = true;
  const to = i => is(i) ? i : now(i) ?? i; // an empty one was taken out by the owner
  while (wait.length && moved) {
    moved = false; const next = [];
    for (const r of wait) {
      if (here.has(r.id)) continue; const parents = [...new Set(r.parents.map(to))].filter(i => i && i !== r.id), spouses = r.spouses.map(s => ({id: to(s.id)})).filter(s => s.id && s.id !== r.id), need = [...parents, ...spouses.map(s => s.id)], alone = !r.parents.length && !r.spouses.length;
      if (need.every(is) && (need.length || (alone && people.some(o => o.parents.includes(r.id) || o.spouses.some(s => s.id === r.id))))) { here.add(r.id); placed.push({...r, parents, spouses}); moved = true; } else next.push(r);
    }
    wait = next;
  }
  // a few who only hold on to each other have no place on the tree either
  const ends = r => [...r.parents, ...r.spouses.map(s => s.id)], safe = new Set(); for (moved = true; moved;) { moved = false; for (const r of placed) { const e = ends(r); if (!safe.has(r.id) ? e.some(i => has(i) || safe.has(i)) : e.some(i => here.has(i) && !safe.has(i))) { for (const i of [r.id, ...e]) if (here.has(i)) safe.add(i); moved = true; } } }
  return {placed: placed.filter(r => safe.has(r.id)), waiting: [...wait, ...people.filter(r => here.has(r.id) && !safe.has(r.id))]};
}

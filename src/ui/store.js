// People added by the family. Kept on this device, and inside any saved copy of the page.
// This runs while the page loads, before the tree is drawn, so added people grow with everyone else.
import {PEOPLE, BY_ID, CONFIG, addPerson} from '../data.js';
import {openFamily} from '../family/state.js';
import {hash, addedId, cleanAdded, cleanNote, readAdded, mergeAdded, drawers, place} from '../import/added.js';

// Each tree has its own drawer, so people added to one family never turn up in another.
// OLD is the drawer of version 1.0.0. Families still open those pages, so it is read and never written.
const HERE = hash(CONFIG.id ? 'id ' + CONFIG.id : 'people ' + PEOPLE.map(p => p.id).sort().join('\n')), KEY = 'living-tree.added.v3.' + HERE, OLD = 'living-tree.added.v2.' + HERE, TAG = 'ui-added-people', DATA = 'tree-data';
const json = v => JSON.stringify(v).replace(/</g, '\\' + 'u003c'), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); // so no name can ever close a tag

export let remembers = true; // false when this browser will not keep things
let mine = {people: [], gone: [], notes: []}, records = [], capsule = [], lost = [], shut = []; // shut: notes the owner left out of this very page. An older page of the same tree still has them
const first = new Map(); // each record as it was written. An older copy of this tree may still need its links

function skeleton() { // the page as it was sent, with the big script left out until it is needed
  try {
    const c = document.documentElement.cloneNode(true); c.querySelector('#' + TAG)?.remove(); const b = c.querySelector('#boot'); if (b?.dataset.say) b.innerHTML = b.dataset.say; // a phone's file preview runs nothing, and shows only these words
    const live = [...document.scripts].filter(s => s.id !== TAG), copy = [...c.querySelectorAll('script')];
    if (live.length !== copy.length) return null;
    copy.forEach((s, i) => { s.textContent = '@@' + i + '@@'; });
    return {html: '<!doctype html>' + c.outerHTML, main: live};
  } catch { return null; }
}
const page = skeleton();

const drawer = () => drawers(localStorage.getItem(OLD), localStorage.getItem(KEY));
(function load() {
  try { mine = drawer(); } catch { remembers = false; }
  const inside = readAdded(document.getElementById(TAG)?.textContent), all = mergeAdded(inside, mine), {placed, waiting} = place(all.people, i => BY_ID.has(i), CONFIG.settled);
  for (const r of all.people) first.set(r.id, r); for (const r of placed) put(r); lost = waiting; capsule = all.notes; shut = inside.gone;
})();
openFamily(); // what the family added on a website is laid over all of this, and is never kept here or in a saved copy
function put(r) { records.push(r); if (!first.has(r.id)) first.set(r.id, r); return addPerson({...r, parents: [...r.parents], spouses: r.spouses.map(s => ({...s}))}); }
// The same tree may be open in another tab, or in an older copy, so what is in the drawer now is read again and never written over.
function keep() {
  try { const now = drawer(); mine = mergeAdded(now, {people: records.map(r => first.get(r.id) || r), gone: mine.gone, notes: capsule}); localStorage.setItem(KEY, JSON.stringify({v: 1, ...mine})); remembers = true; } catch { remembers = false; }
  return remembers;
}

// The time capsule: notes to family not born yet.
export const notes = () => capsule.slice();
export function addNote(from, text) { capsule.push(cleanNote({id: 'note-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), from, text, date: new Date().toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'})})); return keep(); }
export function dropNote(id) { capsule = capsule.filter(n => n.id !== id); mine.gone.push(id); return keep(); }

export const added = () => records.slice(), waiting = () => lost.slice(), gone = () => [...mine.gone.map(i => /^added-/.test(i) ? i : hash(i)), ...shut]; // waiting: kept on this device, but there is nobody in this copy for them to stand beside
export function newId() { let id; do id = addedId(); while (BY_ID.has(id)); return id; }
export function create(list) { const out = list.map(r => put(cleanAdded(r))); keep(); return out; }
export function alsoGoes(id) { // who would lose their only way back to the tree
  const left = records.filter(r => r.id !== id), mineIds = new Set(records.map(r => r.id)), ok = new Set(); let moved = true;
  const ends = r => [...r.parents, ...r.spouses.map(s => s.id)];
  while (moved) { moved = false; for (const r of left) if (!ok.has(r.id) && (ends(r).some(i => !mineIds.has(i) || ok.has(i)) || left.some(o => ok.has(o.id) && ends(o).includes(r.id)))) { ok.add(r.id); moved = true; } }
  return left.filter(r => !ok.has(r.id)).map(r => r.id);
}
export function remove(id) {
  const out = new Set([id, ...alsoGoes(id)]); mine.gone = [...new Set([...mine.gone, ...out])];
  for (const r of records) if (!out.has(r.id)) { const f = first.get(r.id); first.set(r.id, {...f, parents: f.parents.filter(i => !out.has(i)), spouses: f.spouses.filter(s => !out.has(s.id))}); }
  records = records.filter(r => !out.has(r.id)).map(r => ({...r, parents: r.parents.filter(i => !out.has(i)), spouses: r.spouses.filter(s => !out.has(s.id))}));
  return keep();
}
function assemble(tag, title, raw) {
  if (!page) return null; let first = true;
  return page.html.replace(/<title>[^<]*<\/title>/, () => '<title>' + esc(title) + '</title>').replace(/(<script\b[^>]*>)@@(\d+)@@(<\/script>)/g, (m, a, n, z) => { const t = (first ? tag : '') + a + (raw && page.main[n].id === DATA ? json(raw) : page.main[n].textContent) + z; first = false; return t; });
}
const tagOf = d => '<script type="application/json" id="' + TAG + '">' + json({v: 1, ...d}) + '<' + '/script>';
export const copyHTML = () => assemble(tagOf({people: records, notes: capsule, ...(shut.length && {gone: shut})}), CONFIG.title); // this same page, with the added people inside it
export function buildPage(raw, notes = raw?.notes) { // this same page, holding another family. Notes for the time capsule go where visitors' notes go
  const {notes: _, gone, ...tree} = raw || {}, tag = readAdded({notes, gone}); return assemble(tag.notes.length || tag.gone.length ? tagOf({people: [], notes: tag.notes, ...(tag.gone.length && {gone: tag.gone})}) : '', raw?.config?.title || 'The Living Tree', tree);
}
export const fileName = (title = CONFIG.title, more = '') => (String(title || '').replace(/[\\/:*?"<>|\p{C}]/gu, ' ').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '').slice(0, 80).trim() || 'The Living Tree') + more + '.html';
export function saveCopy() {
  const html = copyHTML(); if (!html) return false;
  const u = URL.createObjectURL(new Blob([html], {type: 'text/html'})), a = document.createElement('a');
  a.href = u; a.download = fileName(CONFIG.title, ', family copy'); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
}

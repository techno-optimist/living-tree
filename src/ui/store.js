// People added by the family. Kept on this device, and inside any saved copy of the page.
// This runs while the page loads, before the tree is drawn, so added people grow with everyone else.
import {PEOPLE, BY_ID, CONFIG, addPerson} from '../data.js';

// Each tree has its own drawer, so people added to one family never turn up in another.
const hash = s => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const KEY = 'living-tree.added.v2.' + hash(CONFIG.id ? 'id ' + CONFIG.id : 'people ' + PEOPLE.map(p => p.id).sort().join('\n')), TAG = 'ui-added-people', DATA = 'tree-data';
const json = v => JSON.stringify(v).replace(/</g, '\\' + 'u003c'), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); // so no name can ever close a tag
const clean = r => r && typeof r === 'object' && typeof r.id === 'string' && /^added-[a-z0-9-]{1,90}$/.test(r.id) && typeof r.name === 'string' && r.name.trim() ? {
  id: r.id, name: r.name.trim().slice(0, 80), sex: ['M', 'F', 'U'].includes(r.sex) ? r.sex : 'U',
  parents: (Array.isArray(r.parents) ? r.parents : []).filter(x => typeof x === 'string').slice(0, 2),
  spouses: (Array.isArray(r.spouses) ? r.spouses : []).map(s => ({id: s?.id})).filter(s => typeof s.id === 'string').slice(0, 6)
} : null;
const cleanNote = n => n && typeof n.id === 'string' && typeof n.text === 'string' && typeof n.from === 'string' ? {id: n.id.slice(0, 40), from: n.from.slice(0, 60), text: n.text.slice(0, 2000), date: String(n.date || '').slice(0, 40)} : null;
const read = s => { try { const d = JSON.parse(s || 'null'); return {notes: (d?.notes || []).map(cleanNote).filter(Boolean), people: (d?.people || []).map(clean).filter(Boolean), gone: (d?.gone || []).filter(x => typeof x === 'string')}; } catch { return {people: [], gone: [], notes: []}; } };

export let remembers = true; // false when this browser will not keep things
let mine = {people: [], gone: [], notes: []}, records = [], capsule = [];

function skeleton() { // the page as it was sent, with the big script left out until it is needed
  try {
    const c = document.documentElement.cloneNode(true); c.querySelector('#' + TAG)?.remove();
    const live = [...document.scripts].filter(s => s.id !== TAG), copy = [...c.querySelectorAll('script')];
    if (live.length !== copy.length) return null;
    copy.forEach((s, i) => { s.textContent = '@@' + i + '@@'; });
    return {html: '<!doctype html>' + c.outerHTML, main: live};
  } catch { return null; }
}
const page = skeleton();

(function load() {
  try { mine = read(localStorage.getItem(KEY)); } catch { remembers = false; }
  const inside = read(document.getElementById(TAG)?.textContent);
  const all = new Map(); for (const r of [...inside.people, ...mine.people]) if (!mine.gone.includes(r.id)) all.set(r.id, r);
  attach([...all.values()]);
  const seen = new Map(); for (const n of [...inside.notes, ...mine.notes]) if (!mine.gone.includes(n.id)) seen.set(n.id, n); capsule = [...seen.values()];
})();
function attach(list) { // parents before children; anyone who cannot be joined to the tree is left out
  let wait = list, moved = true;
  while (wait.length && moved) {
    moved = false; const next = [];
    for (const r of wait) {
      if (BY_ID.has(r.id)) continue; const need = [...r.parents, ...r.spouses.map(s => s.id)];
      if (need.every(i => BY_ID.has(i)) && (need.length || list.some(o => o.parents.includes(r.id) || o.spouses.some(s => s.id === r.id)))) { put(r); moved = true; } else next.push(r);
    }
    wait = next;
  }
}
function put(r) { records.push(r); return addPerson({...r, parents: [...r.parents], spouses: r.spouses.map(s => ({...s}))}); }
function keep() { try { localStorage.setItem(KEY, JSON.stringify({v: 1, people: records, gone: mine.gone, notes: capsule})); remembers = true; } catch { remembers = false; } return remembers; }

// The time capsule: notes to family not born yet.
export const notes = () => capsule.slice();
export function addNote(from, text) { capsule.push(cleanNote({id: 'note-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), from, text, date: new Date().toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'})})); return keep(); }
export function dropNote(id) { capsule = capsule.filter(n => n.id !== id); mine.gone.push(id); return keep(); }

export const added = () => records.slice();
export function newId(name) { const s = name.normalize('NFD').toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'family'; let id; do id = 'added-' + s + '-' + Math.random().toString(36).slice(2, 8); while (BY_ID.has(id)); return id; }
export function create(list) { const out = list.map(r => put(clean(r))); keep(); return out; }
export function alsoGoes(id) { // who would lose their only way back to the tree
  const left = records.filter(r => r.id !== id), mineIds = new Set(records.map(r => r.id)), ok = new Set(); let moved = true;
  const ends = r => [...r.parents, ...r.spouses.map(s => s.id)];
  while (moved) { moved = false; for (const r of left) if (!ok.has(r.id) && (ends(r).some(i => !mineIds.has(i) || ok.has(i)) || left.some(o => ok.has(o.id) && ends(o).includes(r.id)))) { ok.add(r.id); moved = true; } }
  return left.filter(r => !ok.has(r.id)).map(r => r.id);
}
export function remove(id) {
  const out = new Set([id, ...alsoGoes(id)]); mine.gone = [...new Set([...mine.gone, ...out])];
  records = records.filter(r => !out.has(r.id)).map(r => ({...r, parents: r.parents.filter(i => !out.has(i)), spouses: r.spouses.filter(s => !out.has(s.id))}));
  return keep();
}
function assemble(tag, title, raw) {
  if (!page) return null; let first = true;
  return page.html.replace(/<title>[^<]*<\/title>/, () => '<title>' + esc(title) + '</title>').replace(/(<script\b[^>]*>)@@(\d+)@@(<\/script>)/g, (m, a, n, z) => { const t = (first ? tag : '') + a + (raw && page.main[n].id === DATA ? json(raw) : page.main[n].textContent) + z; first = false; return t; });
}
export const copyHTML = () => assemble('<script type="application/json" id="' + TAG + '">' + json({v: 1, people: records, notes: capsule}) + '<' + '/script>', CONFIG.title); // this same page, with the added people inside it
export const buildPage = raw => assemble('', raw?.config?.title || 'The Living Tree', raw || {}); // this same page, holding another family
export const fileName = (title = CONFIG.title, more = '') => (String(title || '').replace(/[\\/:*?"<>|\p{C}]/gu, ' ').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '').slice(0, 80).trim() || 'The Living Tree') + more + '.html';
export function saveCopy() {
  const html = copyHTML(); if (!html) return false;
  const u = URL.createObjectURL(new Blob([html], {type: 'text/html'})), a = document.createElement('a');
  a.href = u; a.download = fileName(CONFIG.title, ', family copy'); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
}

// The notes of the family while the tree is open: read once from the website around the page, then kept in step as things are added.
// Only globalThis.livingTreeHost.family turns this on (docs/data-format.md). Without it nothing here does anything, and no message is ever sent.
import {CONFIG, PEOPLE, BY_ID, addPerson, dropPerson, everyone} from '../data.js';
import {storyKeeper, livingName} from '../import/privacy.js';
import {isKey, writer} from './note.js';
import {MOST, checkNote, lay, line, jpeg, privateIn} from './rules.js';

const host = globalThis.livingTreeHost, F = host?.family && typeof host.family === 'object' ? host.family : null, can = k => typeof F?.[k] === 'function', said = (v, most) => typeof v === 'string' ? line(v.slice(0, most), most) : '';
export const family = {on: !!F, canAdd: F?.canAdd === true && F.failed !== true && can('send') && !!CONFIG.id, owner: F?.owner === true && can('erase'), photos: can('sendFile') && can('get'), name: said(F?.name, MOST.by), hint: said(F?.hint, 200) || 'Write it here.', failed: F?.failed === true, adding: F?.adding !== false};
export const SHOWS = ['first', 'living'].includes(CONFIG.shows) ? CONFIG.shows : 'names';
/** May people be added here? A tree that leaves out the names of the living would only show "Living". */
export const canJoin = family.canAdd && SHOWS !== 'living';
/** A frame that a website opens for one visit forgets everything (livingTreeFramed), so nothing is asked for there that could not be kept. alone: nobody has said that a website is around this page. */
export const alone = !F && globalThis.livingTreeFramed !== true, forgets = !alone && typeof host?.save !== 'function';
/** "Add yourself" keeps people on this device, which a frame of a website cannot do. */
export const canKeep = !F && !forgets;
/** May the tree itself be changed from here? Where the family adds to it and the website offers no way to save, the maker would only make another file, and that is not what "change" says. */
export const canMake = !F || typeof host?.save === 'function';

/** Notes that nobody can see: the website could not open them, or they are not right. They still take up room, so the owner may delete them. */
let closed = family.owner && Array.isArray(F.unread) ? [...new Set(F.unread.filter(isKey))] : [];
export const unread = () => [...new Set([...closed, ...laid.bad])];
let notes = F && Array.isArray(F.notes) ? F.notes.filter(n => n && typeof n === 'object').slice(0, MOST.notes) : [], base = null, laid = {items: [], people: [], of: () => [], bad: []}; const mine = new Set();
function again() {
  const was = new Set(laid.people.map(p => p.id)); laid = lay(notes, {tree: CONFIG.id, has: i => base.has(i), living: i => base.get(i), settled: CONFIG.settled && typeof CONFIG.settled === 'object' ? CONFIG.settled : {}, shows: SHOWS});
  const now = new Set(laid.people.map(p => p.id)), left = [...was].filter(i => !now.has(i)); left.forEach(dropPerson);
  return {left, came: laid.people.filter(p => !was.has(p.id)).map(p => addPerson({...p, parents: [...p.parents], spouses: p.spouses.map(s => ({...s})), family: true}))};
}
/** Called once, after the people kept on this device are in the tree and before it is drawn. */
export function openFamily() { if (!F || base) return; base = new Map(PEOPLE.map(p => [p.id, p.living])); try { again(); } catch (e) { console.error(e); } }
export const items = () => laid.items, addedTo = id => laid.of(id), isMine = i => mine.has(i.id);
/** Who else would lose their place if this one were taken back. */
export function alsoGoes(item) { const out = new Set([item.note.id]); for (let more = true; more;) { more = false; for (const p of laid.people) if (!out.has(p.id) && [...p.parents, ...p.spouses.map(s => s.id)].some(i => out.has(i))) { out.add(p.id); more = true; } } return [...out].slice(1).map(i => BY_ID.get(i)?.name).filter(Boolean); }
export const setName = v => { family.name = said(v, MOST.by); try { F.setName?.(family.name); } catch { /* it is only a convenience */ } };

/** Tells the website that something typed here is not on the tree yet, so it can ask before the page is left. */
let waiting = false; export const setUnsent = v => { if (v === waiting) return; waiting = v; try { F.unsent?.(v); } catch { /* it is only a convenience */ } };
/** Sends one note, and only then shows it. Gives {item, came, left}. draft: the same for every try of one form. When the answer to a try is lost, the website may have kept it, and then the next try takes its place. */
async function send(note, media = [], draft) {
  const full = checkNote({v: 1, tree: CONFIG.id, by: writer(family.name, SHOWS), ...note}, CONFIG.id); if (!full) throw new Error('Something in it could not be read. Please look at it again.');
  const r = await F.send(full, media, draft); if (full.kind === 'undo' && r?.gone === true) { const was = laid.items.find(i => i.id === full.note); notes = notes.filter(n => n.id !== full.note); if (was?.note.media) forget(was.note.media); return again(); } // there was no room to hide it, so it is gone from the website
  const id = String(r?.noteId ?? ''); if (!/^[\w-]{1,64}$/.test(id)) throw new Error('');
  if (!notes.some(n => n.id === id)) notes.push({id, at: Number.isFinite(r.at) ? r.at : Date.now(), note: full}); mine.add(id); const moved = again(); return {...moved, item: laid.items.find(i => i.id === id)};
}
export const addMemory = (p, text, draft) => send({kind: 'memory', person: p.id, called: p.name.slice(0, 200), text}, [], draft);
/** photo: {blob, w, h, media}. Its place at the website is remembered on it, so trying again does not send the picture twice. */
export async function addPhoto(p, photo, caption, step, draft) {
  for (let again = false; ; again = true) {
    photo.media ||= await F.sendFile(photo.blob, step);
    try { return await send({kind: 'photo', person: p.id, called: p.name.slice(0, 200), media: photo.media, w: photo.w, h: photo.h, bytes: photo.blob.size, type: 'image/jpeg', caption}, [photo.media], draft); }
    catch (e) { if (e?.code !== 'media' || again) throw e; photo.media = null; } // the website let go of the picture meanwhile, or used it for an earlier try: it is sent once more
  }
}
/** Only what the tree will show of the name is sent. */
export const showName = name => livingName({name}, SHOWS);
export const addSomeone = (r, draft) => send({kind: 'person', ...r, name: showName(r.name)}, [], draft);
export const takeBack = item => send({kind: 'undo', note: item.id});
async function wipe(ids) { for (const [k, id] of ids.entries()) try { await F.erase(id); notes = notes.filter(n => n.id !== id); } catch (e) { if (!k) throw e; } } // once the first is gone, what is left points at nothing
export async function deleteForGood(item) { await wipe([item.id, ...item.undos]); if (item.note.media) forget(item.note.media); return again(); }
/** The owner deletes many at once: things with whatever took them back, and the ids of notes that nobody can see. */
export async function deleteMany(list, ids = []) {
  const all = [...new Set([...list.flatMap(i => [i.id, ...i.undos]), ...ids])];
  for (let k = 0; k < all.length; k += 100) { const some = all.slice(k, k + 100), out = new Set(some); if (can('eraseMany')) await F.eraseMany(some); else for (const id of some) await F.erase(id); notes = notes.filter(n => !out.has(n.id)); closed = closed.filter(i => !out.has(i)); }
  for (const i of list) if (i.note.media) forget(i.note.media); return again();
}
/** The owner puts back what somebody took back, by deleting every note that says so. */
export async function putBack(item) { for (const id of item.undos) await wipe([id]); return again(); }

export function look(text) { const all = everyone(); return privateIn(text, storyKeeper(all, new Set(all.filter(p => p.living).map(p => p.id)))); }

// ---- photos: fetched when they come near the screen, two at a time ----
const urls = new Map(), here = new Map(), lanes = [Promise.resolve(), Promise.resolve()]; let turn = 0;
function forget(media) { const u = here.get(media); urls.delete(media); here.delete(media); if (u) URL.revokeObjectURL(u); }
const shown = u => [...document.images].some(i => i.src === u);
/** An address inside this page for one photo. It is looked at again first: it must be a JPEG, and no larger than this app makes them. Past 80, the oldest that are not on the page now are let go. */
export function photoUrl(media) {
  if (urls.has(media)) return urls.get(media); const k = turn++ % lanes.length; for (const [m, u] of here) { if (here.size < 80) break; if (!shown(u)) forget(m); }
  const p = lanes[k].then(async () => { const got = await F.get(media); if (!(got?.size > 0 && got.size <= MOST.bytes)) throw new Error('size'); const b = new Uint8Array(await got.arrayBuffer()), j = jpeg(b); if (!j || !j.w || !j.h || Math.max(j.w, j.h) > MOST.side) throw new Error('kind'); const u = URL.createObjectURL(new Blob([b], {type: 'image/jpeg'})); if (urls.get(media) === p) here.set(media, u); return u; });
  lanes[k] = p.catch(() => {}); urls.set(media, p); p.catch(() => { if (urls.get(media) === p) urls.delete(media); }); return p;
}

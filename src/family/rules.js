// What the family adds to a tree that is open on a website: small notes, laid over the tree and never written into it. Pure.
// A note was written on somebody else's computer, so the same check runs before one is sent and again when it is read.
// Whatever is not exactly right is left out by itself. It never breaks the other notes, or the tree.
import {hash, place} from '../import/added.js';
import {livingName, scrub} from '../import/privacy.js';
import {MOST, NEW_ID, checkNote, isKey, object, writer} from './note.js';
export {MOST, NEW_ID, checkNote, line, goodName, shortName, writer} from './note.js';

/** Lays the notes over a tree. has(id), living(id): about the people in the tree itself. settled, shows: from its config.
 * Gives {items: every good note but the undo ones, in the order they came, people: who joins the tree, parents first, of(id): what to show for somebody, bad}.
 * bad: the ids of notes that no one can see anywhere: those that are not right, and those that take back nothing.
 * An item is {id, at, note, by, state, person, name, undos, hid}. by: the writer's name as this tree may show it. hid: when it was first taken back, or 0. state: 'shown', 'off' (taken back), 'living' (about somebody who counts as living) or 'lost' (no place on this tree now). */
export function lay(notes, {tree, has, living, settled = {}, shows = 'names'}) {
  const time = n => Number.isFinite(n.at) && n.at > 0 && n.at < 8e15 ? n.at : 0, items = [], undos = new Map(), when = new Map(), seen = new Set(), here = new Map(), bad = [];
  for (const n of (Array.isArray(notes) ? notes : []).slice(0, MOST.notes)) {
    if (!object(n) || !isKey(n.id) || seen.has(n.id)) continue; seen.add(n.id); const note = checkNote(n.note, tree); if (!note) { bad.push(n.id); continue; }
    if (note.kind === 'undo') { when.set(n.id, time(n)); const l = undos.get(note.note); l ? l.push(n.id) : undos.set(note.note, [n.id]); continue; }
    items.push({id: n.id, at: time(n), note, by: writer(note.by, shows), state: 'lost', person: null, name: '', undos: [], hid: 0});
  }
  for (const i of items) if (undos.has(i.id)) { i.state = 'off'; i.undos = undos.get(i.id); i.hid = Math.min(...i.undos.map(u => when.get(u))); }
  const all = new Set(items.map(i => i.id)); for (const [to, l] of undos) if (!all.has(to)) bad.push(...l);
  // people: the first note about somebody counts. The app's own rules find their place, so whoever the owner took out stays out
  const list = new Map(); for (const i of items) if (i.note.kind === 'person') { i.name = livingName({name: i.note.name}, shows); if (i.state !== 'off' && !list.has(i.note.id) && list.size < MOST.people) list.set(i.note.id, i); }
  // Somebody of the tree itself who is not in it any more, with no word about them (a newer file did not have them): that link is let go while another one still holds
  const links = r => { const said = i => Object.hasOwn(settled, hash(i)), holds = [...r.parents, r.partner].some(i => i && (NEW_ID.test(i) || has(i) || said(i) && has(settled[hash(i)]))), ok = i => !holds || NEW_ID.test(i) || has(i) || said(i); return {parents: r.parents.filter(ok), spouses: r.partner && ok(r.partner) ? [{id: r.partner}] : []}; };
  const {placed} = place([...list.values()].map(({note: r, name}) => ({id: r.id, name, sex: r.sex, ...links(r)})), has, settled);
  for (const r of placed) { const i = list.get(r.id); i.state = 'shown'; i.person = r.id; here.set(r.id, [i]); }
  // words and photos: by id, then by what the owner's changes say became of that id. Never by a name
  const now = i => Object.hasOwn(settled, hash(i)) ? settled[hash(i)] : '';
  for (const i of items) if (i.note.kind === 'person' && i.state === 'lost') { const to = [i.note.id, now(i.note.id)].find(has); if (to) { i.state = 'shown'; i.person = to; } } // the owner's own tree has them by now
  for (const i of items) if (i.note.kind !== 'person') {
    const to = has(i.note.person) || here.has(i.note.person) ? i.note.person : has(now(i.note.person)) ? now(i.note.person) : null; if (!to) continue; i.person = to; if (i.state === 'off') continue;
    if (!has(to) || living(to) !== false) { i.state = 'living'; continue; } i.state = 'shown'; const l = here.get(to); l ? l.push(i) : here.set(to, [i]);
  }
  return {items, people: placed, of: i => here.get(i) || [], bad};
}

/** What was already there at a time, and was only taken back after it: what somebody who misused the link may have hidden. */
export const hiddenSince = (items, t) => items.filter(i => i.state === 'off' && i.at < t && i.hid >= t);

// ---- before words are sent ----
// The checks of the maker, and two that are quicker to worry. Nothing is taken out here: the writer is only asked to look again.
const NUMBER = /(?<![\w/])\+?\(?\d[\d\s().\/-]{5,}\d(?!\w)/g;
// A house number, a name and a kind of street. Some of these are everyday words too ("5 miles close to the river"), or a last name ("in 1945 Nell Hill"), so those need capital letters, and no year after a word like "in".
const HOUSE = '(?<![\\w/.])\\d{1,5}[a-z]?,?\\s+', PLAIN = "(?:(?!(?:miles?|km|yards?|feet|blocks?|doors?|houses?|years?|days?|hours?|minutes?|of|the|by|on|in|to|a|at|from|and|along|up|down)\\s)[\\p{L}.'’-]+\\s+){1,2}", CAPS = "(?:\\p{Lu}[\\p{L}.'’-]*,?\\s+){1,3}";
const STREETS = [
  new RegExp(HOUSE + PLAIN + '(?:street|avenue|ave|road|rd|boulevard|blvd|highway|hwy|parkway|pkwy)\\b', 'iu'), new RegExp(HOUSE + PLAIN + '[Ss]t\\b(?!\\.?\\s+\\p{Lu})', 'u'), // but not "3 sons at St. Mary's"
  new RegExp('(?:(?<!\\b(?:[Ii]n|[Ss]ince|[Bb]y|[Uu]ntil|[Bb]efore|[Aa]fter|[Ff]rom|[Aa]bout|of|and|to)\\s)|(?!(?:1[5-9]|20)\\d\\d\\b))' + HOUSE + CAPS + '(?:St|Street|Ave|Avenue|Rd|Road|Ln|Lane|Dr|Drive|Ct|Court|Crescent|Terrace|Close|Hill|Way|Place|Pl|Square|Sq|Gardens|Grove|Row|Broadway)\\b', 'u'),
  new RegExp(HOUSE + CAPS + '(?:[Aa]pt|[Aa]partment|[Ff]lat|[Uu]nit|[Ss]uite)\\b\\.?\\s*#?\\d', 'u')];
const CALLED = /\b(?:ring|call|phone|telephone|tel|mobile|cell|text|reach)\b[^.!?\n]{0,30}$/i; // a bare row of figures is an army number as often as a phone number, unless the words say so
const phone = (m, s) => { const g = m[0].match(/\d+/g); return g.join('').length > 6 && !g.some(d => /^(1[5-9]|20)\d\d$/.test(d)) && (!/^\d{7,9}$/.test(m[0]) || CALLED.test(s.slice(0, m.index))); }; // with a year in it, it is more likely a date
export const contacts = s => scrub(s) !== s || STREETS.some(r => r.test(s)) || [...s.matchAll(NUMBER)].some(m => phone(m, s));
/** What may be private in these words: {contact, living}. keeper: from storyKeeper, which knows the names of the living. */
export const privateIn = (s, keeper) => ({contact: contacts(s), living: !!keeper && (keeper.speaks(s) || keeper.calls(s) === 'sure')});

/** What a JPEG says about itself: {w, h, hidden: it holds more than a picture, such as where it was taken}, or null when it is not one. */
export function jpeg(b) {
  if (!b || b.length < 12 || b[0] !== 0xff || b[1] !== 0xd8) return null; let at = 2, hidden = false;
  while (at + 9 < b.length) {
    if (b[at] !== 0xff) return null; const m = b[at + 1]; if (m === 0xff) { at++; continue; } const long = b[at + 2] * 256 + b[at + 3]; if (long < 2) return null;
    if (m === 0xe1 || m === 0xfe || (m > 0xe2 && m < 0xf0 && m !== 0xee)) hidden = true;
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return {h: b[at + 5] * 256 + b[at + 6], w: b[at + 7] * 256 + b[at + 8], hidden};
    if (m === 0xda || m === 0xd9) return null; at += 2 + long;
  } return null;
}

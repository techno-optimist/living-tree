// The check of one note that the family added. Pure, and it needs nothing else, so a website that keeps the notes can use this very file:
// what it gives back is plain and flat, so a note that is not can never reach the page (docs/data-format.md).
export const MOST = {text: 4000, caption: 600, name: 80, by: 60, side: 2000, bytes: 2 * 1024 * 1024, notes: 4000, people: 400};
const BAD = ['__proto__', 'constructor', 'prototype'];
export const object = v => !!v && typeof v === 'object' && !Array.isArray(v), isKey = v => key(v) !== null;
const get = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;
// Marks that cannot be seen but turn the reading direction around could make a name look like another one
const HIDDEN = /[\p{Bidi_Control}\p{Noncharacter_Code_Point}]/gu;
const words = (v, most) => { if (v === undefined) return ''; if (typeof v !== 'string' || v.length > most) return null; return v.replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n]/gu, ' ').replace(HIDDEN, '').trim(); };
export const line = (v, most) => { const t = words(v, most); return t && t.replace(/\s+/g, ' '); };
const id = v => typeof v === 'string' && v.length > 0 && v.length <= 200 && !BAD.includes(v) && !/\p{Cc}/u.test(v) ? v : null, key = v => typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && !BAD.includes(v) ? v : null, whole = (v, most) => Number.isInteger(v) && v > 0 && v <= most ? v : null;
export const NEW_ID = /^added-[a-z0-9]{12,40}$/;
/** Is this a name, and nothing else? No numbers, no web or email address, and at least one letter that can be seen. The form asks this, and so does the check. */
export const goodName = s => typeof s === 'string' && !/[\p{Nd}@]|:\/\/|\bwww\./iu.test(s) && /\p{L}/u.test(s.replace(/\p{Default_Ignorable_Code_Point}/gu, ''));

/** The first name alone, for a tree that shows only first names of the living. "Aunt Wren Hill" is "Aunt Wren". Empty when it is not sure which part that is. */
export const shortName = s => { s = line(s, 400) || ''; const kin = /^(aunt(?:ie|y)?|uncle|cousin)\s+/i.exec(s), rest = s.slice(kin ? kin[0].length : 0).replace(/^((dr|mr|mrs|ms|miss|rev|sir|dame|prof|capt)\.?\s+)+/i, ''), last = /^\p{Lu}[\p{Lu}'’-]{2,}\s+(.*\p{Ll}.*)$/u.exec(rest), n = last ? last[1] : rest; return n.includes(',') ? '' : [kin && kin[1], n.split(' ')[0]].filter(Boolean).join(' '); };
/** What a tree may say about who wrote a note: a living person too, so their name follows config.shows. */
export const writer = (by, shows) => shows === 'living' ? '' : shows === 'first' ? shortName(by) : by;

const KINDS = {
  memory: v => ({person: id(get(v, 'person')), called: line(get(v, 'called'), 200), text: words(get(v, 'text'), MOST.text) || null}),
  photo: v => ({person: id(get(v, 'person')), called: line(get(v, 'called'), 200), media: key(get(v, 'media')), w: whole(get(v, 'w'), MOST.side), h: whole(get(v, 'h'), MOST.side), bytes: whole(get(v, 'bytes'), MOST.bytes), type: get(v, 'type') === 'image/jpeg' ? 'image/jpeg' : null, caption: words(get(v, 'caption'), MOST.caption)}),
  person(v) {
    const me = get(v, 'id'), up = get(v, 'parents') ?? [], partner = get(v, 'partner') ?? '', sex = get(v, 'sex'), name = line(get(v, 'name'), MOST.name), parents = Array.isArray(up) && up.length <= 2 ? up.map(id) : [null], all = [...parents, partner].filter(i => i !== '');
    // nobody is their own parent or partner, no one is named twice, and somebody has to join them to the tree
    if (parents.includes(null) || (partner !== '' && !id(partner)) || !all.length || all.includes(me) || new Set(all).size < all.length) return null;
    return {id: typeof me === 'string' && NEW_ID.test(me) ? me : null, name: goodName(name) ? name : null, sex: ['M', 'F', 'U'].includes(sex) ? sex : null, parents, partner};
  },
  undo: v => ({note: key(get(v, 'note'))})
};
/** One note, with only the fields that belong in it, or null. tree: config.id of the tree it must belong to. */
export function checkNote(v, tree) {
  try {
    if (!object(v) || BAD.some(k => Object.hasOwn(v, k)) || get(v, 'v') !== 1 || typeof tree !== 'string' || !tree || get(v, 'tree') !== tree) return null;
    const kind = get(v, 'kind'), more = typeof kind === 'string' && Object.hasOwn(KINDS, kind) ? KINDS[kind](v) : null, by = line(get(v, 'by'), MOST.by); if (!more || by === null || Object.values(more).includes(null)) return null;
    return {v: 1, tree, kind, ...more, by};
  } catch { return null; }
}

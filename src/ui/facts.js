// Words about one person, worked out only from what the tree holds.
import {BY_ID, HOME, PARTNER, CONFIG, TREE, yr, yearsLabel as label} from '../data.js';
import {relation, calledName, firstName, possessive, theirs} from '../kin.js';
import {JOURNEYS} from '../journeys/auto.js';
import * as Book from '../book.js';
export {calledName, firstName, possessive};
export const yearsLabel = p => !p.living && yr(p.birth) && yr(p.birth) === yr(p.death) && !/^(after|before) /i.test(p.birth + ' ') && !/^(after|before) /i.test(p.death) ? yr(p.birth) : label(p);

const MON = {jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11};
const full = s => { const m = String(s || '').trim().match(/^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})$/); return m && MON[m[2].toLowerCase()] != null ? [+m[3], MON[m[2].toLowerCase()], +m[1]] : null; };
export function age(p) { // {years, exact} or null
  if (p.living || !yr(p.birth) || !yr(p.death) || /^(after|before) /i.test(p.death) || /^(after|before) /i.test(p.birth)) return null;
  const a = full(p.birth), b = full(p.death);
  if (a && b) { const n = b[0] - a[0] - (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2]) ? 1 : 0); return n < 0 ? null : {years: n, exact: true}; }
  const mo = s => { const m = String(s || '').toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/); return m && !/about|before|after|or /i.test(s) ? MON[m[1]] : null; }, x = mo(p.birth), y = mo(p.death), sure = x != null && y != null && x !== y;
  const n = yr(p.death) - yr(p.birth) - (sure && y < x ? 1 : 0); if (sure && n >= 1 && n <= 112) return {years: n, exact: true}; return n < 0 || n > 112 ? null : {years: n, exact: false};
}
export function ageLine(p) {
  const a = age(p); if (!a) return '';
  if (a.exact && a.years < 1) return 'Lived for less than a year.';
  if (!a.exact && a.years < 2) return 'Lived only a short time.';
  return a.exact ? 'Lived to ' + a.years + '.' : 'Lived to about ' + a.years + '.';
}
export const diedYoung = p => { const a = age(p); return (a && a.years < 14) || /died (as a baby|in infancy|young|as a child)/i.test(p.bio || ''); };

// What this tree has to offer. Anything it does not have gets no button.
export const HAS_BOOK = Book.HAS_BOOK ?? !!TREE.book, BOOK_TITLE = String(CONFIG.bookTitle || '').trim() || 'The family book';
export const HAS_JOURNEYS = !!JOURNEYS.journeys?.length || (JOURNEYS.births?.length || 0) >= 5;

// The people at the heart, by the names we use for them.
export const hearts = [HOME, PARTNER].filter(i => BY_ID.has(i));
const twins = hearts.length === 2 && firstName(BY_ID.get(HOME)) === firstName(BY_ID.get(PARTNER));
export const heartName = id => twins ? calledName(BY_ID.get(id)) : firstName(BY_ID.get(id));
export const heartNames = () => hearts.map(heartName).join(' and ');

const memo = new Map();
export const forgetKin = () => memo.clear();
// "son of his sister" becomes "son of Ada’s sister", and "nephew" becomes "Ada’s nephew"
const say = (t, his, name) => !t ? '' : t === 'married' ? 'married ' + name : t.startsWith('connected') ? 'connected to ' + name + t.slice(9)
  : (' ' + t).includes(' ' + his + ' ') ? (' ' + t).replace(' ' + his + ' ', () => ' ' + possessive(name) + ' ').trim() : possessive(name) + ' ' + t;
const text = (id, whom) => id === whom || !BY_ID.has(whom) ? '' : relation(id, whom)?.text || '';
const to = (id, whom) => { const k = id + '|' + whom; if (!memo.has(k)) memo.set(k, BY_ID.has(whom) ? say(text(id, whom), theirs(whom), heartName(whom)) : ''); return memo.get(k); };
export const toHeart = id => to(id, HOME);
export const toPartner = id => to(id, PARTNER);
export function toBoth(id) { // one or two short lines, or none
  if (id === HOME || id === PARTNER) return [id === HOME ? toPartner(id) : toHeart(id)].filter(Boolean);
  const a = text(id, HOME), b = text(id, PARTNER), bare = (t, w) => (' ' + t).replace(' ' + theirs(w) + ' ', ' * ');
  if (a && b && !a.startsWith('connected') && bare(a, HOME) === bare(b, PARTNER)) return [say(a, theirs(HOME), heartNames())];
  const lines = [toHeart(id), toPartner(id)].filter(Boolean), second = /^[^’]+ of .+’s (husband|wife|spouse|partner)$/;
  return lines.length === 2 && lines.some(l => !second.test(l)) ? lines.filter(l => !second.test(l) || l.startsWith('step')) : lines; // "Ada’s aunt" is enough, without "aunt of Ben’s wife" under it
}
export function youAre(id) { // the same thing, said to the person: "You are Ada’s nephew."
  const w = toBoth(id)[0]; if (!w) return 'You are part of the tree now.';
  if (w.startsWith('married ') && !w.startsWith('married to ')) return 'You ' + w + '.';
  return 'You are ' + (/^(connected|married) to /.test(w) || hearts.some(i => w.startsWith(heartName(i))) ? '' : 'the ') + w + '.';
}
export const pretty = n => String(n || '').trim().replace(/"([^"]+)"/g, '“$1”') || 'Name not known'; // the old typeface needs real quote marks
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const years = id => yearsLabel(BY_ID.get(id));

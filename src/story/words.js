// Small helpers for writing about people in plain English. Pure: no page, no tree.
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const age = n => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : n === 100 ? 'one hundred' : n.toLocaleString('en-US');
export const count = n => n <= 20 ? age(n) : n.toLocaleString('en-US');
export const many = (n, one, more = one + 's') => count(n) + ' ' + (n === 1 ? one : more);
export const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : count(n) + ' times';
export const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
export const poss = s => s + '’s';

// the words for he, she or they
const WORDS = { M: ['he', 'him', 'his', 'was', 'son', 'father'], F: ['she', 'her', 'her', 'was', 'daughter', 'mother'], U: ['they', 'them', 'their', 'were', 'child', 'parent'] };
export const say = p => { const [he, him, his, was, child, parent] = WORDS[p.sex] || WORDS.U; return { he, him, his, was, child, parent, He: cap(he), His: cap(his) }; };

const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const monthOf = w => w ? MONTHS.findIndex(m => m.toLowerCase().startsWith(w.toLowerCase().slice(0, 3))) + 1 : 0;
// Reads a date as people write it. Gives {y, m, d, sure, text}, or null when there is no year in it.
// text fits after "was born": "on 5 August 1871", "in 1871", "around 1871", "before 1871".
export function readDate(raw) {
  const s = String(raw || '').trim(), years = s.match(/\b(1\d{3}|20\d\d)\b/g); if (!years) return null;
  const y = +years[0], low = s.toLowerCase(), vague = text => ({ y, m: 0, d: 0, sure: false, text });
  if (/^(bef|before|by|until)\b/.test(low)) return vague('before ' + y); if (/^(aft|after)\b/.test(low)) return vague('after ' + y);
  if (years.length > 1 && years[1] !== years[0]) return vague('between ' + y + ' and ' + years[1]);
  if (/^(ab(ou)?t|around|circa|ca?|est|cal|int|say|maybe|perhaps|possibly|probably)\b|^~|\?|\b\d{4}\s*\/\s*\d|^(bet|between|from|to)\b/.test(low)) return vague('around ' + y);
  let m = 0, d = 0, k;
  if ((k = s.match(/^\d{4}-(\d\d)(?:-(\d\d))?$/))) { m = +k[1]; d = +(k[2] || 0); }
  else if ((k = s.match(/^(?:(\d{1,2})(?:st|nd|rd|th)?\s+)?([A-Za-z]{3,9})\.?,?\s+\d{4}$/))) { d = +(k[1] || 0); m = monthOf(k[2]); }
  else if ((k = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+\d{4}$/))) { m = monthOf(k[1]); d = +k[2]; }
  if (m < 1 || m > 12) m = d = 0; if (d < 1 || d > new Date(Date.UTC(2000, m, 0)).getUTCDate()) d = 0;
  return { y, m, d, sure: true, text: d ? 'on ' + d + ' ' + MONTHS[m - 1] + ' ' + y : m ? 'in ' + MONTHS[m - 1] + ' ' + y : 'in ' + y };
}
export const dayText = t => t.d + ' ' + MONTHS[t.m - 1];
const stamp = t => { const x = new Date(0); x.setUTCFullYear(t.y, t.m - 1, t.d); return x.getTime() / 864e5; };
export const daysBetween = (a, b) => a?.sure && b?.sure && a.d && b.d ? Math.round(stamp(b) - stamp(a)) : null;
// How old: {n, exact}, or null when we cannot tell
export function ageAt(born, then) {
  if (!born?.sure || !then?.sure || then.y < born.y) return null;
  if (born.d && then.d) { const n = then.y - born.y - (then.m < born.m || (then.m === born.m && then.d < born.d) ? 1 : 0); return n < 0 ? null : { n, exact: true }; }
  return { n: then.y - born.y, exact: false };
}

// A sentence, to its full stop: "St. Olave, Kaldvik." and "Ada Quill Jr. Bell." do not end early.
export const SENTENCE = /(?:[^.]|(?<=\b(?:St|Ste|Mt|Ft|Dr|Jr|Sr|Co|\p{Lu}))\.)*\./.source;
// The other names the records give someone: a nickname, or a name from a marriage. The importer writes them as one sentence.
export const alsoNamed = bio => [...String(bio || '').matchAll(new RegExp('(?<=^|\\s)Also recorded as (' + SENTENCE + ')', 'gu'))].map(m => m[1].slice(0, -1).trim());

// "in Lowmoor, Northshire". Keeps the part people would say, and never more than three parts.
const parts = raw => String(raw || '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').split(',').map(x => x.trim()).filter(x => x && !/^(unknown|n\/?a|-+|\?+|not known)$/i.test(x));
export function place(raw) { const a = parts(raw); if (!a.length) return ''; const b = a.length > 3 ? [a[0], ...a.slice(-2)] : a, s = b.join(', '); return s.length > 64 ? [b[0], b.at(-1)].filter((x, i, l) => l.indexOf(x) === i).join(', ').slice(0, 64) : s; }
export const inPlace = raw => { const s = place(raw); return !s || /\?|^(probably|possibly|perhaps|maybe|prob\.?|poss\.?)\s/i.test(s) ? '' : /^(at|on|near|in|aboard|off)\s/i.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : 'in ' + s; };
export const town = raw => (parts(raw)[0] || '').slice(0, 40);

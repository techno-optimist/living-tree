// Turns the dates in family files into plain words: 'about 1850', 'before 1900', '12 Mar 1871'. Pure.
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const MORE = {janv: 0, ene: 0, gen: 0, 'fév': 1, fev: 1, 'févr': 1, 'mär': 2, mrz: 2, mars: 2, mrt: 2, maa: 2, avr: 3, abr: 3, mai: 4, mei: 4, mag: 4, maj: 4, juin: 5, giu: 5, juil: 6, lug: 6, 'aoû': 7, 'août': 7, aou: 7, ago: 7, sept: 8, set: 8, okt: 9, out: 9, ott: 9, dez: 11, 'déc': 11, dic: 11};
const month = s => { const k = s.toLowerCase().replace(/\.$/, ''); if (k in MORE) return MORE[k]; const i = MON.findIndex(m => m.toLowerCase() === k.slice(0, 3)); if (i >= 0) return 'january february march april may june july august september october november december'.split(' ')[i].startsWith(k) || (![2, 4].includes(i) && !/^(decea|decade|junior|sepul)/.test(k)) ? i : -1; return MORE[k.slice(0, 4)] ?? MORE[k.slice(0, 3)] ?? -1; };
const NOTHING = /^(\(?\s*(unknown|unk|not known|not found|no date|undated|private|living|deceased|dead|died|yes|y|n\/?a|none|null|date|tbd|infant|stillborn)\s*\)?|[-?._/\s()]*|0+)$/i;

// ---- other calendars, turned into the one we use today ----
const utc = (y, m, d) => { const t = new Date(0); t.setUTCFullYear(y, m, d); return t; }, say = t => t.getUTCDate() + ' ' + MON[t.getUTCMonth()] + ' ' + t.getUTCFullYear();
const REP = ['VEND', 'BRUM', 'FRIM', 'NIVO', 'PLUV', 'VENT', 'GERM', 'FLOR', 'PRAI', 'MESS', 'THER', 'FRUC', 'COMP'], FIRST = [0, 22, 22, 22, 23, 22, 22, 22, 23, 23, 23, 23, 24, 23, 23];
function french(s) { const m = s.trim().toUpperCase().match(/^(?:(\d{1,2}) )?(?:([A-Z]{4})[A-Z]* )?(\d{1,2})$/); if (!m || !FIRST[+m[3]]) return ''; const y = 1791 + +m[3]; if (!m[2]) return 'about ' + (y + 1); const i = REP.indexOf(m[2]); if (i < 0) return ''; const t = utc(y, 8, FIRST[+m[3]] + i * 30 + (+m[1] || 1) - 1); return m[1] ? say(t) : MON[t.getUTCMonth()] + ' ' + t.getUTCFullYear(); }
const HEB = {TSH: /tishri/, CSH: /heshvan/, KSL: /kislev/, TVT: /tevet/, SHV: /shevat/, ADR: /^adar( i)?$/, ADS: /^adar( ii)?$/, NSN: /nisan/, IYR: /iyar/, SVN: /sivan/, TMZ: /tamuz/, AAV: /^av$/, ELL: /elul/};
let hebrew; function jewish(s) {
  const m = s.trim().toUpperCase().match(/^(?:(\d{1,2}) )?(?:([A-Z]{3}) )?(\d{4})$/); if (!m) return ''; const near = 'about ' + (+m[3] - 3760); if (!HEB[m[2]]) return near;
  try { hebrew ||= new Intl.DateTimeFormat('en-u-ca-hebrew', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}); let best = null; for (let i = 0, t = utc(+m[3] - 3761, 7, 25); i < 420; i++, t = new Date(+t + 864e5)) { const p = Object.fromEntries(hebrew.formatToParts(t).map(x => [x.type, x.value])); if (+p.year === +m[3] && HEB[m[2]].test(p.month.toLowerCase()) && +p.day === (+m[1] || 1)) best = t; } return !best ? near : m[1] ? say(best) : MON[best.getUTCMonth()] + ' ' + best.getUTCFullYear(); } catch { return near; }
}

const fullYear = (y, two) => { if (!two) return y; if (two.length > 2) return y + '/' + two; let b = Math.floor(+y / 100) * 100 + +two; if (b < +y) b += 100; return y + '/' + b; };
// One date by itself. Gives '' when it is not one.
function one(s) {
  s = s.trim().replace(/,/g, ' ').replace(/\s+/g, ' '); let m;
  if ((m = s.match(/^~F (.+)$/))) return french(m[1]); if ((m = s.match(/^~H (.+)$/))) return jewish(m[1]);
  let end = ''; if ((m = s.match(/^(.*\d) ?(?:B\.? ?C\.?(?: ?E\.?)?)$/i))) { s = m[1]; end = ' BC'; } else s = s.replace(/^A\.?D\.? |(?<=\d) ?(?:A\.? ?D\.?|C\.?E\.?)$/i, '');
  if ((m = s.match(/^(\d{3,4})(?:\/(\d{2,4}))?$/))) return fullYear(m[1], m[2]) + end;
  if (end && /^\d{1,4}$/.test(s)) return s + end;
  if ((m = s.match(/^(\d{4})-(\d\d)(?:-(\d\d))?(?:T.*)?$/)) && +m[2] <= 12) return [+m[3] || '', MON[m[2] - 1] || '', m[1]].filter(Boolean).join(' ');
  if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/)) && +m[2] <= 12) return [+m[1] || '', MON[m[2] - 1] || '', m[3]].filter(Boolean).join(' ');
  if ((m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/))) { const a = +m[1], b = +m[2]; return a > 12 && a < 32 && b > 0 && b <= 12 ? a + ' ' + MON[b - 1] + ' ' + m[3] : b > 12 && b < 32 && a > 0 && a <= 12 ? b + ' ' + MON[a - 1] + ' ' + m[3] : a === b && a ? a + ' ' + MON[a - 1] + ' ' + m[3] : s; } // 3/4/1871 could be March or April, so it stays as it was written
  if ((m = s.match(/^([\p{L}]{3,9})[/-][\p{L}]{3,9}[/-]([\p{L}]{3,9}) (\d{4})$/u)) && month(m[1]) >= 0 && month(m[2]) >= 0) return MON[month(m[1])] + ' to ' + MON[month(m[2])] + ' ' + m[3];
  if ((m = s.match(/^(?:Q([1-4]) (\d{4})|(\d{4}) Q([1-4]))$/i))) { const q = (m[1] || m[4]) * 3; return MON[q - 3] + ' to ' + MON[q - 1] + ' ' + (m[2] || m[3]); }
  const w = s.replace(/^(\d{1,2})(?:st|nd|rd|th)\b/i, '$1').replace(/(?<=\p{L})[-./ ]+(?=\d)|(?<=\d)[-. ]+(?=\p{L})/gu, ' ');
  if ((m = w.match(/^(?:(\d{1,2}|\?+|-+|x+) )?(\p{L}{3,9}) (\d{3,4})(?:\/(\d{2,4}))?$/iu)) && month(m[2]) >= 0) { const d = +m[1] || 0; return (d && d < 32 ? d + ' ' : '') + MON[month(m[2])] + ' ' + fullYear(m[3], m[4]) + end; }
  if ((m = w.match(/^(\p{L}{3,9}) (\d{1,2})(?:st|nd|rd|th)? (\d{4})$/iu)) && month(m[1]) >= 0 && +m[2] < 32) return +m[2] + ' ' + MON[month(m[1])] + ' ' + m[3];
  if ((m = w.match(/^\d{1,2} (\d{4})$/))) return m[1]; if ((m = w.match(/^(\d{1,2}) (\p{L}{3,9})$/u)) && month(m[2]) >= 0) return +m[1] + ' ' + MON[month(m[2])];
  return '';
}
const about = s => /^(about|before|after|between|from|until) /.test(s) ? s : 'about ' + s;

export function plainDate(raw, phrase = '') {
  let s = String(raw ?? '').slice(0, 200).replace(/\s+/g, ' ').trim(); phrase = String(phrase || '').slice(0, 200); if (!s && phrase) s = '(' + phrase + ')'; if (NOTHING.test(s)) return phrase && s && !NOTHING.test(phrase) ? plainDate('', phrase) : '';
  let m; if ((m = s.match(/^INT\.? ([^(]*)\(.*\)?$/i))) return plainDate(m[1]);
  if ((m = s.match(/^\((.*)\)$/))) { s = m[1].trim(); return NOTHING.test(s) ? '' : read(s) || s.slice(0, 80); }
  const clean = s.replace(/@#D(GREGORIAN|JULIAN|ROMAN|UNKNOWN)@ ?/gi, '').replace(/@#DHEBREW@ ?/gi, '~H ').replace(/@#DFRENCH R@ ?/gi, '~F ').replace(/\b(GREGORIAN|JULIAN) (?=\S)/g, '').replace(/\bHEBREW (?=\S)/g, '~H ').replace(/\bFRENCH_R (?=\S)/g, '~F ').trim();
  return read(clean) || tidy(clean);
}
const tidy = s => { s = s.replace(/~[FH] /g, '').slice(0, 80); return /[a-z]/.test(s) ? s : s.toLowerCase(); };
function read(s) {
  let m, a, b;
  if ((m = s.match(/^(?:BET|BTW|BETWEEN)\.? (.+?) ?(?:\bAND\b|&|\bTO\b|–|(?<=\d) ?-) ?(.+)$/i)) && (a = one(m[1])) && (b = one(m[2]))) return a === b ? 'about ' + a : 'between ' + a + ' and ' + b;
  if ((m = s.match(/^FROM\.? (.+?) TO (.+)$/i)) && (a = one(m[1])) && (b = one(m[2]))) return a === b ? a : 'from ' + a + ' to ' + b;
  if ((m = s.match(/^(?:WFT )?(?:EST\.? )?(\d{4}) ?[-–] ?(\d{4})$/i))) return +m[1] < +m[2] ? 'between ' + m[1] + ' and ' + m[2] : 'about ' + m[1];
  if ((m = s.match(/^FROM\.? (.+)$/i)) && (a = one(m[1]))) return 'from ' + a; if ((m = s.match(/^TO (.+)$/i)) && (a = one(m[1]))) return 'until ' + a;
  if ((m = s.match(/^(?:(?:ABT|ABOUT|ABOU|AROUND|APPROX(?:IMATELY)?|APX|CIRCA|CIR|CA|C|EST(?:IMATED)?|CAL(?:C|CULATED)?|WFT EST|SAY)\b\.?|C(?=\d)|~(?![FH] )) ?(.+)$/i)) && (a = read(m[1]))) return about(a);
  if ((m = s.match(/^(?:(?:BEF|BEFORE|BY|PRIOR TO)\b\.?|<) ?([^>]+)$/i)) && (a = one(m[1]))) return 'before ' + a;
  if ((m = s.match(/^(?:(?:AFT|AFTER|SINCE)\b\.?|>) ?(.+)$/i)) && (a = one(m[1]))) return 'after ' + a;
  if ((m = s.match(/^<(.+)>$/)) || (m = s.match(/^\[(.+)\]$/)) || (m = s.match(/^(.+?) ?\(?\?+\)?$/)) || (m = s.match(/^(\d{4})s$/))) return (a = one(m[1])) && 'about ' + a;
  return one(s);
}
// The earliest and latest year a date can mean. Used to be careful about who may be living.
export function yearSpan(text) {
  const s = String(text || ''); if (/\bBC\b/.test(s)) return {min: -1, max: -1}; const y = (s.match(/(?<!\d)\d{3,4}(?!\d)/g) || []).map(Number).filter(n => n > 99 && n < 2200); if (!y.length) return null;
  const a = Math.min(...y), b = Math.max(...y); if (/^before |^until /i.test(s)) return {min: -Infinity, max: b, open: true}; if (/^(after|from) /i.test(s) && y.length < 2) return {min: a, max: Infinity, open: true}; return /^about /i.test(s) ? {min: a - 10, max: b + 10} : {min: a, max: b};
}

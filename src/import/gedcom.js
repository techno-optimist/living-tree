// Reads a GEDCOM file (5.5, 5.5.1 or 7.0) from any family history program. Pure: no page needed.
// It reads a little at a time, so a very large file never freezes the page, and it forgives what it can.
import {detect, decoderFor} from './bytes.js';
import {plainDate, yearSpan} from './dates.js';
import {breakLoops} from './family.js';
import {saysAlive, saysNothing} from './privacy.js';

const LINE = /^[\s\0]*(\d{1,2})[ \t]+(?:@([^@]+)@[ \t]*)?([A-Z_][A-Z0-9_]*)(?:[ \t](.*))?$/;
export class ImportError extends Error { constructor(code, message) { super(message || code); this.code = code; } }
const breathe = () => new Promise(r => setTimeout(r, 0));
const kid = (n, t) => n?.k.find(c => c.t === t), all = (n, ...t) => n ? n.k.filter(c => t.includes(c.t)) : [], val = (n, t) => (kid(n, t)?.v || '').trim(), link = v => (/^@([^@#]+)@$/.exec((v || '').trim()) || [])[1], squash = s => String(s || '').replace(/\s+/g, ' ').trim();
const secret = n => all(n, 'RESN').some(r => /confidential|privacy|private/i.test(r.v)) || all(n, '_PRIV', '_PRIVATE', '_PRIVACY').some(r => !/^(n|no|0|false)$/i.test(r.v.trim()));
const ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
export function plainText(s) { // some programs write notes as web pages
  s = String(s || ''); if (/<\/?(p|br|b|i|u|div|span|a|ul|li|em|strong|font|h\d)\b[^<>]*>/i.test(s)) s = (/<\/(script|style)>/i.test(s) ? s.replace(/<(script|style)\b[^<>]*>[^<]*(?:<(?!\/?(?:script|style)\b)[^<]*)*<\/\1>/gi, '') : s).replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, '\n').replace(/<[^<>]*>/g, '');
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => { if (e[0] !== '#') return ENT[e.toLowerCase()] ?? m; const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }).replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const NONAME = /^(unknown|unk|lnu|fnu|mnu|n\.? ?n\.?|not known|no name|nn)$/i, shown = s => /\p{L}/u.test(s) && !NONAME.test(s.trim()) ? s : '';
export function readName(n) {
  const raw = squash(n?.v), m = raw.match(/^([^/]*)\/([^/]*)\/?(.*)$/), after = squash(m?.[3]), given = squash(m ? m[1] : val(n, 'GIVN') || (kid(n, 'SURN') ? '' : raw)), surname = squash(m ? m[2] : val(n, 'SURN'));
  const suffix = /^(jr|sr|junior|senior|[ivx]+|esq|m\.?d|ph\.?d|\d+(st|nd|rd|th))\b/i.test(after.replace(/^[,. ]+/, '')), first = shown(given) || (m && !suffix ? shown(after) : '');
  let name = m ? [shown(given), shown(surname), after].filter(Boolean).join(' ') : raw || squash([val(n, 'NPFX'), val(n, 'GIVN'), val(n, 'SPFX'), val(n, 'SURN'), val(n, 'NSFX')].join(' '));
  if (m && !first && shown(surname)) name = 'Unknown ' + name; if (!shown(name)) name = '';
  return {name: name.slice(0, 160), given: first, surname: shown(surname)};
}
export const cleanPlace = s => squash(s).split(',').map(x => x.trim()).filter(x => x && !/^(unknown|unk|\?+|-+)$/i.test(x)).join(', ').slice(0, 160);
const placeOf = e => { const p = cleanPlace(val(e, 'PLAC')); if (p) return p; const a = kid(e, 'ADDR'); return a ? cleanPlace([val(a, 'CITY'), val(a, 'STAE'), val(a, 'CTRY')].join(',')) : ''; };
const dateOf = e => { const d = kid(e, 'DATE'); return d ? plainDate(d.v, val(d, 'PHRASE')) : ''; };
const year4 = s => (String(s).match(/\d{4}/) || [''])[0], lower = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const sentence = (a, date, place) => a + (date ? ' ' + (/^\d{1,2} /.test(date) ? 'on ' : /^(before|after|between|from|until) /.test(date) ? '' : 'in ') + date : '') + (place ? (date ? ', ' : ' in ') + place : '') + '.';
const DATED = ['CENS', 'RESI', 'OCCU', 'IMMI', 'EMIG', 'NATU', 'GRAD', 'EDUC', 'BAPM', 'CHR', 'CHRA', 'CONF', 'BARM', 'BASM', 'FCOM', 'ORDN', 'RETI', 'PROP'], REST = ['BURI', 'CREM'];
const RANK = {birth: 0, natural: 0, biological: 0, '': 0, unknown: 1, adopted: 2, foster: 3, step: 4, guardian: 4, sealing: 5}, rank = s => RANK[s] ?? 1;

// Gives {people, first, title, program, version, encoding, families, problems: [{text, count}]}.
// Every person has the fields the tree uses, and .x with what only the maker may see (it never leaves the maker).
export async function parseGedcom(input, {onProgress = () => {}, signal, rest = breathe} = {}) {
  if (typeof Blob !== 'undefined' && input instanceof Blob) input = await input.arrayBuffer();
  let text = null, bytes = null, dec = null, enc = {name: 'text', skip: 0};
  if (typeof input === 'string') text = input; else { bytes = input instanceof Uint8Array ? input : new Uint8Array(input); enc = await detect(bytes, rest); dec = decoderFor(enc.name); }
  const total = text !== null ? text.length : bytes.length, STEP = 1 << 18, trouble = new Map(), oops = (t, n = 1) => n && trouble.set(t, (trouble.get(t) || 0) + n);
  if (enc.bad && enc.name === 'utf-8') oops('Some letters in the file could not be read.', enc.bad);
  const indi = [], fams = [], sour = new Map(), notes = new Map(); let head = null, cur = null, last = null, level = -1, stack = [], lines = 0, odd = 0;

  function line(s) {
    if (!s || !s.trim()) return; const m = LINE.exec(s); lines++;
    if (!m) { if (last) { last.v += '\n' + s.trim(); odd++; } else if (lines > 40) throw new ImportError('not-gedcom'); return; }
    let v = m[4] || ''; if (v.includes('@@')) v = v.replaceAll('@@', '@'); const t = m[3], n = +m[1];
    if (t === 'CONC' || t === 'CONT') { if (last && last.v.length < 2e5) last.v += (t === 'CONT' ? '\n' : '') + v; return; }
    const node = {t, v, x: m[2]?.trim(), k: []}; last = node;
    if (n === 0) { if (cur) keep(cur); cur = node; stack = [node]; level = 0; return; }
    if (!cur) { cur = {t: '', v: '', k: []}; stack = [cur]; level = 0; }
    level = Math.min(n, level + 1); stack.length = level; stack[level - 1].k.push(node); stack[level] = node;
  }
  const webOf = s => (String(s).match(/https?:\/\/[^\s<>"')]+/) || [''])[0];
  function keep(r) {
    if (!r.x && link(r.v)) r.x = link(r.v); const t = r.t; // some programs swap the two
    if (t === 'INDI') indi.push(person(r)); else if (t === 'FAM') fams.push(family(r));
    else if (t === 'SOUR') { const title = squash(plainText(val(r, 'TITL') || val(r, 'ABBR') || val(r, 'NAME'))).slice(0, 240); if (r.x && !secret(r)) sour.set(r.x, {title, url: webOf(val(r, 'WWW') || val(r, '_LINK') || val(r, 'PUBL'))}); }
    else if (t === 'NOTE' || t === 'SNOTE') { if (r.x && !secret(r)) notes.set(r.x, plainText(r.v).slice(0, 2e4)); } else if (t === 'HEAD') head ||= r;
  }
  function cites(n) { return all(n, 'SOUR').filter(s => !secret(s)).map(s => ({id: link(s.v), text: link(s.v) ? '' : squash(plainText(s.v)).slice(0, 240), page: squash(plainText(val(s, 'PAGE'))), sure: val(s, 'QUAY')})); }
  function person(r) {
    const names = all(r, 'NAME').map(readName), main = names.find(n => n.name) || {name: '', given: '', surname: ''}, x = {given: main.given, surname: main.surname, facts: [], other: [], note: [], cites: [...cites(r), ...all(r, 'NAME', 'BIRT', 'DEAT', 'BURI').flatMap(cites)]}, S = val(r, 'SEX')[0]?.toUpperCase();
    const ev = (...t) => all(r, ...t).filter(e => !secret(e) && !/^n$/i.test(e.v.trim())), births = ev('BIRT'), deaths = ev('DEAT'), bur = ev(...REST)[0], bap = ev('CHR', 'BAPM').find(e => dateOf(e)), b = births.find(dateOf) || births[0], d = deaths.find(dateOf) || deaths[0];
    const p = {id: '', name: main.name, sex: S === 'M' || S === 'F' ? S : 'U', birth: dateOf(b), birthPlace: births.map(placeOf).find(Boolean) || '', death: dateOf(d), deathPlace: deaths.map(placeOf).find(Boolean) || '', burial: bur ? [placeOf(bur), dateOf(bur)].filter(Boolean).join(', ') : '', parents: [], spouses: [], living: false, bio: '', confidence: 'high', sources: [], conflicts: [], x};
    // some programs write "still living" where the death should be. With a year in it ("living in 1850") it only proves that nobody wrote down a death
    const when = e => [val(e, 'DATE'), val(kid(e, 'DATE'), 'PHRASE'), e.v, /^\(?(still )?(living|alive|private)\)?$/i.test(val(e, 'PLAC')) ? 'living' : ''].find(saysAlive) || (!year4(dateOf(e)) && all(e, 'NOTE').map(n => plainText(n.v).slice(0, 400)).find(t => /\b(still|is|was) (still )?(living|alive)\b/i.test(t))) || '', says = e => !!when(e), now = e => says(e) && !year4(when(e)), hidden = /^(living|private|alive)$/i.test(main.given) || /^(living|private)( person| individual)?$/i.test(main.name) || deaths.some(now) || births.some(now) || all(r, '_LIVING', 'LIVING', '_LVG').some(n => !/^(n|no|0|false)$/i.test(n.v.trim()));
    // a bare "1 DEAT" with nothing beside it proves nothing, so it does not count
    x.dead = !hidden && ([...deaths.filter(e => !says(e)), ...all(r, ...REST)].some(e => /^y/i.test(e.v.trim()) || e.k.some(c => (['DATE', 'PLAC', 'AGE', 'CAUS'].includes(c.t) && (/^\(?unknown\)?$/i.test(c.v.trim()) || !saysNothing(c.v))) || (c.t === 'ADDR' && placeOf(e)))) || all(r, 'PROB').some(dateOf));
    if (secret(r)) x.says = 'private'; else if ((hidden && !x.dead) || all(r, 'NO').some(n => /DEAT/.test(n.v))) x.says = 'living';
    const seen = ev(...DATED).map(e => yearSpan(dateOf(e))?.max).filter(y => y > 0 && y < Infinity); if (seen.length) x.seen = Math.min(...seen);
    if (!p.birth && bap) { const y = year4(dateOf(bap)); if (y) p.birth = 'about ' + y; } if (!p.death && bur) { const y = year4(dateOf(bur)); if (y) p.death = 'about ' + y; }
    const also = [...new Set(names.slice(1).map(n => n.name).filter(n => n && n !== p.name))]; if (also.length) x.facts.push('Also recorded as ' + also.slice(0, 4).join(', ') + '.');
    if (bap) x.facts.push(sentence(bap.t === 'CHR' ? 'Christened' : 'Baptized', dateOf(bap), placeOf(bap)));
    const jobs = [...new Set(ev('OCCU').map(e => squash(e.v)).filter(v => v && v.length < 80).map(lower))]; if (jobs.length) x.facts.push('Work in the records: ' + jobs.slice(0, 4).join(', ') + '.');
    for (const [t, w] of [['EMIG', 'Left home'], ['IMMI', 'Arrived'], ['NATU', 'Became a citizen']]) { const e = ev(t).find(e => dateOf(e) || placeOf(e)); if (e) x.facts.push(t === 'EMIG' && !dateOf(e) ? 'Left ' + placeOf(e) + '.' : sentence(w, dateOf(e), placeOf(e))); }
    const other = (list, of, word) => { for (const e of list.slice(0, 6)) { const y = dateOf(e); if (year4(y) && year4(y) !== year4(of)) p.conflicts.push('Another record gives the ' + word + ' as ' + y + '.'); } }; other(births.filter(e => e !== b), p.birth, 'birth'); other(deaths.filter(e => e !== d), p.death, 'death');
    for (const n of all(r, 'NOTE', 'SNOTE')) if (!secret(n)) x.note.push(link(n.v) ? {id: link(n.v)} : plainText(n.v).slice(0, 2e4));
    return {xref: r.x, p, famc: all(r, 'FAMC').map(f => ({id: link(f.v), how: val(f, 'PEDI').toLowerCase()})).filter(f => f.id), fams: all(r, 'FAMS').map(f => link(f.v)).filter(Boolean)};
  }
  function family(r) {
    const w = all(r, 'MARR').filter(e => !secret(e)), m = w.find(dateOf) || w[0];
    return {xref: r.x, pair: [...new Set(all(r, 'HUSB', 'WIFE').map(n => link(n.v)).filter(Boolean))], kids: all(r, 'CHIL').map(c => ({id: link(c.v), dad: val(c, '_FREL').toLowerCase(), mum: val(c, '_MREL').toLowerCase()})).filter(c => c.id), dad: link(val(r, 'HUSB')), mum: link(val(r, 'WIFE')), married: m ? dateOf(m) : '', place: w.map(placeOf).find(Boolean) || '', secret: secret(r)};
  }

  // ---- read, a piece at a time ----
  let tail = '', at = enc.skip || 0, clock = Date.now();
  while (at < total) {
    const end = Math.min(total, at + STEP), part = text !== null ? text.slice(at, end) : dec.decode(bytes.subarray(at, end), {stream: end < total}); at = end;
    const rows = (tail + part).split(/\r\n|\n|\r/); tail = rows.pop(); for (const s of rows) line(s); if (tail.length > 4e6) throw new ImportError('not-gedcom');
    if (Date.now() - clock > 14) { onProgress({part: at / total * .9, people: indi.length}); await rest(); if (signal?.aborted) throw new ImportError('stopped'); clock = Date.now(); }
  }
  line(tail); if (cur) keep(cur); cur = last = null; stack = [];
  if (!indi.length) throw new ImportError(head ? 'empty' : 'not-gedcom');
  oops('Some lines were broken. They were joined to the line above.', odd);

  // ---- join everyone up, with a pause now and then so the page stays awake ----
  let turn = 0; const pause = async () => { if (Date.now() - clock < 14) return; await rest(); if (signal?.aborted) throw new ImportError('stopped'); clock = Date.now(); };
  const by = new Map(), people = []; let n = 0;
  for (const r of indi) {
    if (!(++turn & 511)) await pause(); const twin = r.xref && by.get(r.xref); if (twin) { oops('Two people had the same number in the file.'); if (twin.p.name === r.p.name && (!r.p.birth || !twin.p.birth || r.p.birth === twin.p.birth)) { for (const k of ['birth', 'birthPlace', 'death', 'deathPlace', 'burial']) twin.p[k] ||= r.p[k]; twin.p.x.dead ||= r.p.x.dead; twin.p.x.says ||= r.p.x.says; twin.fams.push(...r.fams); twin.famc.push(...r.famc); r.p = null; continue; } }
    r.p.id = 'p' + ++n; people.push(r.p); if (r.xref && !twin) by.set(r.xref, r);
  }
  const P = id => by.get(id)?.p, famBy = new Map(), kidsIn = new Map(), up = new Map(), inFam = id => kidsIn.get(id) || kidsIn.set(id, new Set()).get(id); let gone = 0;
  for (const f of fams) { if (!(++turn & 511)) await pause(); if (f.xref && !famBy.has(f.xref)) famBy.set(f.xref, f); for (const c of f.kids) inFam(c.id).add(f.xref); }
  for (const r of by.values()) { // a link is often written on one side only
    if (!(++turn & 511)) await pause();
    for (const id of r.fams) { const f = famBy.get(id); if (!f) gone++; else if (!f.pair.includes(r.xref) && f.pair.length < 2) f.pair.push(r.xref); }
    for (const c of r.famc) { const f = famBy.get(c.id); if (!f) gone++; else if (!inFam(r.xref).has(c.id)) { f.kids.push({id: r.xref, dad: '', mum: ''}); inFam(r.xref).add(c.id); } }
  }
  for (const f of fams) {
    if (!(++turn & 511)) await pause(); const pair = f.pair.filter(id => { if (P(id)) return true; gone++; return false; }), [a, b] = pair;
    if (a && b) { const A = P(a), B = P(b), m = f.secret ? {} : {...(f.married && {married: f.married}), ...(f.place && {place: f.place})}; for (const [p, q] of [[A, B], [B, A]]) { const s = p.spouses.find(s => s.id === q.id); s ? Object.assign(s, {...m, ...s}) : p.spouses.push({id: q.id, ...m}); } }
    if (f.married) for (const id of pair) { const x = P(id).x, y = yearSpan(f.married)?.max; if (y > 0 && y < Infinity) x.wed = Math.min(x.wed || 9999, y); }
    for (const c of f.kids) {
      const k = by.get(c.id); if (!k) { gone++; continue; } if (pair.includes(c.id)) { oops('Someone was written down as their own parent.'); continue; } if (!pair.length) continue;
      const how = k.famc.find(z => z.id === f.xref)?.how || '', ids = pair.filter(id => !/step|foster|guardian/.test(id === f.dad ? c.dad : id === f.mum ? c.mum : '')); (up.get(c.id) || up.set(c.id, []).get(c.id)).push({r: ids.length ? Math.max(rank(how), Math.min(rank(c.dad), rank(c.mum))) : 4, ids: ids.length ? ids : pair, all: pair});
    }
  }
  for (const [id, list] of up) { // birth parents first, then the ones who adopted, then step and foster parents
    if (!(++turn & 511)) await pause(); list.sort((a, b) => a.r - b.r || b.ids.length - a.ids.length); const p = P(id), top = list[0]; p.parents = top.ids.map(i => P(i).id);
    if (top.ids.length === 1) { const more = list.find(l => l !== top && l.r === top.r && l.ids.length === 1 && l.ids[0] !== top.ids[0] && P(l.ids[0]).sex !== P(top.ids[0]).sex); if (more) p.parents.push(P(more.ids[0]).id); }
    p.x.other = [...new Set(list.flatMap(l => l.all.map(i => P(i).id)))].filter(i => !p.parents.includes(i));
  }
  oops('Some links pointed to people who are not in the file.', gone); onProgress({part: .95, people: people.length}); await rest(); clock = Date.now();
  oops('Someone was written down as their own ancestor. That link was left out.', breakLoops(people)); await pause();
  for (const {p} of indi) { // where it all came from
    if (!(++turn & 511)) await pause(); if (!p) continue; const x = p.x, seen = new Set(), sure = x.cites.map(c => c.sure).filter(q => /^[0-3]$/.test(q)).map(Number);
    for (const c of x.cites) { const s = c.id ? sour.get(c.id) : {title: c.text, url: ''}; if (!s) continue; const page = c.page.replace(/https?:\/\/\S+/g, '').trim(), title = squash([s.title, page.length < 120 && page].filter(Boolean).join(', ')), url = webOf(c.page) || s.url; if ((!title && !url) || seen.has(title + url) || p.sources.length >= 12) continue; seen.add(title + url); p.sources.push({title: title || url, url}); }
    if (sure.length && Math.max(...sure) < 2) { p.confidence = Math.max(...sure) ? 'medium' : 'low'; p.conflicts.push('The family file marks these records as not certain.'); }
    x.note = x.note.map(n => typeof n === 'string' ? n : notes.get(n.id) || '').filter(Boolean).join('\n\n'); delete x.cites; p.name ||= 'Unknown';
  }
  onProgress({part: 1, people: people.length}); const src = kid(head, 'SOUR'), home = ['_ROOT', '_HME', '_HOME'].map(t => link(val(head, t))).find(i => i && by.has(i));
  return {people, first: (home && P(home)?.id) || people[0].id, title: squash(val(src, '_TREE')).slice(0, 80), program: squash(val(src, 'NAME') || src?.v).slice(0, 60), version: val(kid(head, 'GEDC'), 'VERS'), encoding: enc.name, families: fams.length, problems: [...trouble].map(([text, count]) => ({text, count}))};
}

// The film: the one in the tree file, or one written from the records.
// It says only what the records say. A date that is a guess is called "around", or is left out.
// About people who are living it gives names and counts, and nothing else.
//
// A chapter: {id, year, yearEnd, title, lines, focus, shot, kind}
//   when   the words shown in place of the year ('' shows none)
//   from   the year the tree starts at, when it is not the year shown      near  [ids] who to look at first, for roots
//   see    {line: [ids]}  who the camera goes to on that line
//   acts   {line: 'pulse' | 'ring' | 'dark' | 'back'}  what the tree does on that line
//   way    [ids] the road for the pulse      ring  [ids] lit one by one      dark  [[ids], ...] the lights that go out, step by step
//   hold, linger   {line: seconds}           quotes  [{after: line, text, by}]
import { TREE, shortDate } from '../tree.js';
import { JOURNEYS } from '../journeys/auto.js';
import { cap, age, count, many, times, list, poss, say, readDate, dayText, daysBetween, ageAt, inPlace, town, SENTENCE } from './words.js';
import { chapterTime } from './time.js';

const MOST = 14, LEAST = 6, LONGEST = 420, SHORTEST = 122;
// a long row of lights is lit a few at a time, so it never takes more than about six seconds
export const ringSize = n => Math.ceil(n / 40), ringSteps = n => Math.ceil(n / ringSize(n)), ringGap = n => Math.max(.15, Math.min(.55, 6 / ringSteps(n))), darkGap = n => Math.min(.45, 6 / n);
const mix = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const MADE = new RegExp('(?<=^|\\s)(?:(?:Work in the records: |Also recorded as |The records also name )' + SENTENCE + '|(?:Christened|Baptized|Left home|Arrived|Became a citizen) (?:on|in|before|after|between|from|until) (?:[\\p{L}\\d]+ ){0,6}\\d{4}(?:\\.|, ' + SENTENCE + '))', 'gu');
const NOBODY = /^(unnamed|not known|no name|private|living|n\.?n\.?|\?+|-+|_+)?$/i, UNNAMED = /^(still-?born|still-?birth|unnamed|unknown|baby|infant|newborn|miscarriage|miscarried|twin|triplet|male|female|child|son|daughter|boy|girl)$/i;
const JOINS = x => /^[ye]$/.test(x) || /^(de|del|des|di|da|das|dos|du|la|le|las|los|van|von|der|den|ter|ten|st\.?)$/i.test(x), JR = /,?\s+(Jr|Sr|I{2,3}|IV)\.?$/i;
const LOST = 'someone whose name is lost', KEPT = 'someone whose name is not shown here', MANY = { [LOST]: 'people whose names are lost', [KEPT]: 'people whose names are not shown here', 'a baby': 'babies', 'a child': 'children' };

export function writeFilm(tree, trips = {}) {
  const { people, config, now } = tree, by = new Map(people.map(p => [p.id, p])), kids = new Map(), P = id => by.get(id);
  if (!people.length) return { chapters: [] };
  for (const p of people) for (const q of p.parents) (kids.get(q) || kids.set(q, []).get(q)).push(p.id);
  // a stepchild, a foster child or a ward has a full place here, but is never said to be born to that parent
  const kidsOf = id => kids.get(id) || [], via = (c, q) => by.get(c).via?.[q] || '', bornTo = id => kidsOf(id).filter(c => !via(c, id)), bornOf = id => P(id).parents.filter(q => !via(id, q)), heart = config.heart.filter(i => by.has(i)), A = P(heart[0]) || people[0], B = P(heart[1]) || null, couple = B ? [A.id, B.id] : [A.id];
  // The wording is chosen by the family itself: the same family always gets the same film, and another family gets another.
  const roll = dice(mix((config.id || '') + (config.family || '') + people.length + people.slice(0, 40).map(p => p.id + p.name).join())), pick = a => a[Math.floor(roll() * a.length)];

  // ---- what may be said about whom
  const hidden = p => !!(p.living || p.added || p.loved), sure = p => p.confidence !== 'low';
  const born = p => hidden(p) ? null : readDate(p.birth), died = p => hidden(p) ? null : readDate(p.death), bornSure = p => sure(p) && born(p)?.sure ? born(p) : null, diedSure = p => sure(p) && died(p)?.sure ? died(p) : null;
  const clean = p => String(p.name || '').replace(/\s*\([^)]*\)/g, '').replace(/[/]/g, ' ').replace(/\s+/g, ' ').trim(), called = p => { const n = clean(p), q = n.match(/["“]([^"”]+)["”]/); return q ? (q[1] + ' ' + n.slice(n.indexOf(q[0]) + q[0].length)).replace(/\s+/g, ' ').trim() : n; };
  // The words before the last name. That can have more than one word: small ones ("de la Cruz"), and those a parent has too ("García López"). The middle name of a parent with the same last name is not one of them
  const tail = p => clean(p).replace(JR, '').toLowerCase().split(' '), front = (p, n) => {
    const w = n.replace(JR, '').split(' '), end = w.at(-1).toLowerCase(), up = p.parents.map(P).filter(Boolean).map(q => ({ v: tail(q), sex: q.sex })), of = x => up.some(({ v, sex }) => v.length > 1 && (v.at(-1) === x || (v.slice(1, -1).includes(x) && v.at(-1) !== end && !(sex === 'F' && up.some(o => o.v.at(-1) === end)))));
    if (w.length < 2) return w; if (p.familyFirst) return w.slice(1); const has = (x, not) => up.findIndex(({ v }, i) => i !== not && v.length > 1 && v.slice(1).includes(x)), last = has(end); let k = w.length - 1, two = false; while (k > 1) { const x = w[k - 1].toLowerCase(); if (JOINS(w[k - 1])) { k--; continue; } if (two || last < 0 || !of(x) || has(x, last) < 0) break; two = true; k--; } return w.slice(0, k);
  };
  // "No Name", "Still Born", "Twin 2" and "Son of Tom Lane", in the words that are looked for
  const plainly = p => clean(p).replace(/\b(?:no name|not named)\b/gi, 'Unnamed').replace(/\bstill born\b/gi, 'Stillborn').replace(/\b(twin|triplet|baby|infant|child|boy|girl)\s+(?:#?\d+|[A-D])(?=\s|$)/gi, '$1').replace(/\b(stillborn|infant|baby|child|son|daughter|boy|girl)\s+of\s.*$/i, '$1 .');
  // "Stillborn", "Infant Son" and "Baby Girl" are not names. Gives 'a baby', 'a son', or '' when it is a name, or when the records show somebody who grew up (Son and Baby are names too)
  const unborn = p => /\bstill[- ]?(born|birth)\b/i.test(clean(p)), baby = p => {
    const n = plainly(p), w = n.split(' '), kin = new Set(p.parents.map(P).filter(Boolean).flatMap(tail)), sets = familyFirst && !p.familyFirst && w.length > 1 ? [w.slice(1), w.length === 2 && /^son$/i.test(w[0]) ? [] : w.slice(0, -1)] : [front(p, n)], // Son is a family name too
      no = sets.find(l => l.length && l.every(x => UNNAMED.test(x) && !kin.has(x.toLowerCase()))); if (!no) return ''; if (hidden(p)) return unborn(p) ? 'a baby' : '';
    const g = ageAt(bornSure(p), diedSure(p)); if (kidsOf(p.id).length || p.spouses.length || g?.n > 4) return ''; if (no.some(x => /^(still.*|baby|infant|newborn|miscarr.*)$/i.test(x)) || g?.n < 3) return 'a baby'; const k = no.find(x => /^(child|son|daughter|boy|girl)$/i.test(x)); return k ? 'a ' + k.toLowerCase() : no.some(x => /^(twin|triplet|male|female)$/i.test(x)) ? 'a child' : '';
  };
  const named = p => !!p && !NOBODY.test(clean(p)) && !(p.living && /^(living|private)\b/i.test(clean(p))) && !/\b(unknown|unnamed|no name|not named)\b/i.test(clean(p)) && !baby(p);
  const short = s => { if (s.length <= 44) return s; const w = s.split(' '); s = w.length > 2 ? w[0] + ' ' + w.at(-1) : s; return s.length > 44 ? [...s].slice(0, 42).join('') + '…' : s; };
  // a name that the family chose not to show is not lost, and that person may be watching
  const full = p => named(p) ? short(called(p)) : baby(p) || (p.living ? KEPT : LOST);
  // In some places the family name comes first. The file may say so of a person, or it can be seen in the whole tree. Then a first word is not a first name, and whole names are used.
  const familyFirst = tree.familyFirst, whole = p => familyFirst || p.familyFirst;
  // "Stillborn John Lane" is John. When a parent is missing, or both have one last name, "Garrow Pell" may be all last name, so both words are said
  const bare = p => { const n = called(p); if (!/^(still[- ]?born|infant|newborn|twin|triplet)\s/i.test(n)) return ''; const w = n.replace(/^still born/i, 'Stillborn').split(' '), k = w.findIndex(x => !UNNAMED.test(x) && /\p{L}/u.test(x)), up = p.parents.map(P).filter(q => q && named(q)).map(tail); if (k < 0 || k >= front(p, w.join(' ')).length) return ''; return up.length > 1 && up.every(v => v.length > 1) && up[0].at(-1) !== up[1].at(-1) ? w[k] : w.slice(k).join(' '); };
  const given = p => { if (!named(p) || whole(p)) return full(p); return short(bare(p) || called(p).replace(/^(Rev|Dr|Capt|Lt|Col|Deacon|Sir|Lady|Mrs|Mr|Miss|Ms)\.?\s+/i, '').split(' ')[0]) || full(p); };
  const nameless = l => { const m = new Map(); for (const p of l) if (!named(p)) m.set(full(p), (m.get(full(p)) || 0) + 1); return [...m].map(([w, n]) => n === 1 ? w : count(n) + ' ' + (MANY[w] || w.slice(2) + 's')); }; // told together, after the names
  const twin = B && given(A) === given(B), a = twin ? full(A) : given(A), b = B ? (twin ? full(B) : given(B)) : '', pair = [A, B].filter(Boolean), known = pair.every(named), both = known ? list(B ? [a, b] : [a]) : list([...pair.filter(named).map(given), ...nameless(pair)]), bothFull = list([...pair.filter(named).map(full), ...nameless(pair)]), us = say(A), They = B ? 'They' : us.He, them = B ? 'them' : us.him;
  const names = ids => { const l = ids.map(P).filter(named), f = l.map(given); return [...f.map((n, k) => f.indexOf(n) !== f.lastIndexOf(n) ? full(l[k]) : n), ...nameless(ids.map(P))]; };

  // ---- who came before, and who came after
  const climb = (id, step) => { const m = new Map([[id, { d: 0, from: null }]]), q = [id]; for (let i = 0; i < q.length; i++) for (const n of step(q[i])) if (!m.has(n)) { m.set(n, { d: m.get(q[i]).d + 1, from: q[i] }); q.push(n); } return m; };
  const up = id => climb(id, i => P(i).parents), isHeart = id => couple.includes(id), above = couple.map(up);
  const older = m => [...m.keys()].filter(i => !isHeart(i)), roots = [...new Set(above.flatMap(older))], after = new Map(); for (const i of couple) for (const [k, v] of climb(i, kidsOf)) if (v.d && !isHeart(k) && !(after.get(k) <= v.d)) after.set(k, v.d);
  const kidWord = (p, n) => n < 2 ? say(p).child : 'great-'.repeat(n - 2) + 'grand' + say(p).child, elderWord = (p, n) => n < 2 ? say(p).parent : 'great-'.repeat(n - 2) + 'grand' + say(p).parent;
  const homeWord = (p, k) => k === 'guardian' ? k : (k === 'foster' ? 'foster ' : p.sex === 'M' || p.sex === 'F' ? 'step' : 'step-') + say(p).parent;
  const toHeart = p => { for (const [k, m] of above.entries()) { const d = m.get(p.id)?.d; if (!d || d > 5 || !named(couple.map(P)[k])) continue; let i = p.id, j, told = ''; while ((j = m.get(i).from)) { told ||= via(j, i); i = j; } if (!told) return poss(k ? b : a) + ' ' + elderWord(p, d); if (d === 1) return poss(k ? b : a) + ' ' + homeWord(p, told); } return ''; }, line = i => above.some(m => m.has(i)), near = i => line(i) || after.has(i);
  const together = kidsOf(A.id).filter(i => !B || P(i).parents.includes(B.id)).sort((x, y) => (P(x).order ?? 99) - (P(y).order ?? 99) || P(x).year - P(y).year);
  const clock = p => Math.min(now, Math.max(1000, p.year)), yearOf = (p, t = born(p)) => t ? t.y : clock(p), whenOf = p => !born(p) ? '' : born(p).sure ? undefined : cap(born(p).text);
  const oldText = s => /^(about|before|after) /.test(s) ? s.replace('about', 'around') : 'in ' + s; // for a year before 1000, which nothing here counts with
  const birthLine = p => { const t = born(p), w = hidden(p) ? '' : inPlace(p.birthPlace); const old = !t && !hidden(p) && shortDate(p.birth); return t ? full(p) + ' was born ' + t.text + (w ? ', ' + w : '') + '.' : old ? full(p) + ' was born ' + oldText(old) + (w ? ', ' + w : '') + '.' : w ? full(p) + ' was born ' + w + '. The year is not in our records.' : ''; };
  const spine = [], extra = [], add = (c, slot) => { (slot ? extra : spine).push(slot ? { ...c, slot } : c); return c; };

  // ---- one light
  const knows = i => born(P(i)) || died(P(i)), oldest = l => l.sort((x, y) => yearOf(P(x)) - yearOf(P(y)))[0], good = roots.filter(i => named(P(i)) && !hidden(P(i))), depth = i => Math.max(...above.map(m => m.get(i)?.d || 0));
  const F = P(oldest(good.filter(i => knows(i) && sure(P(i)))) ?? oldest(good.filter(knows)) ?? good.sort((x, y) => depth(y) - depth(x))[0] ?? A.id);
  const road = above.map(m => { const w = []; for (let i = m.has(F.id) ? F.id : null; i; i = m.get(i).from) w.push(i); return w; }).filter(w => w.length > 1).sort((x, y) => x.length - y.length)[0] || null;
  {
    const t = born(F), e = died(F), says = birthLine(F), lines = [pick(F === A ? ['Here is one light. Look how far it reaches.', 'It begins with one light.', 'Come close. Here is one light.'] : ['It is dark. Then there is one light.', 'Before all the others, there was this one.', 'Out of all that dark, one light.', yearOf(F, t || e) < now - 110 && (t || e) ? 'Long before you were born, this light was lit.' : 'Here is one light, a long way down.'])];
    const gone = !e && !hidden(F) && shortDate(F.death); lines.push(says || (e || gone ? full(F) + ' died ' + (e ? e.text : oldText(gone)) + '. The year of birth is lost.' : hidden(F) || !named(F) ? 'This is ' + full(F) + '.' : 'This is ' + full(F) + '. A name is all that was kept, and it is enough to begin.'));
    if (F !== A) {
      const first = t && people.every(p => p === F || hidden(p) || yearOf(p) > t.y);
      lines.push(!sure(F) || !t ? pick(['This far back we cannot be certain. This is our best reading of the records.', 'The records are thin here. This is as much as they say.']) : first ? pick(['Of everyone in this tree, nobody we know of came earlier.', 'In this whole tree, this is the first year anyone can put a name to.']) : '');  if (!lines.at(-1)) lines.pop();
    }
    const c = add({ id: 'one-light', kind: 'first', shot: 'person', year: yearOf(F, t || e), when: t ? whenOf(F) : e ? 'Before ' + e.y : '', title: pick(['One light', 'The first light', 'A light in the dark']), lines, focus: [F.id], linger: { 0: .6 } });
    if (road) { const n = road.length - 1, end = full(P(road.at(-1))); c.way = road; c.acts = { [lines.length]: 'pulse' }; c.hold = { [lines.length]: Math.min(10, 1.4 + .62 * n) + 3.2 }; lines.push(n === 1 ? 'Watch it pass, from parent to child, to ' + end + '.' : pick(['Now follow it. Parent to child, ' + times(n) + ', until it comes to ' + end + '.', 'Watch it go. It is handed from parent to child ' + times(n) + ', and it reaches ' + end + '.'])); }
    else if (after.size > 1) lines.push(pick(['Keep an eye on this one. A great deal grows from here.', 'Remember this one. Much of what you are about to see begins here.']));
  }

  // ---- the roots on each side
  const lastWord = p => p.familyFirst ? clean(p).split(' ')[0] : clean(p).replace(/,?\s+(Jr|Sr|I{2,3}|IV)\.?$/i, '').split(' ').at(-1), handed = new Set(); if (!familyFirst) for (const p of people) for (const q of p.parents) if (clean(p).includes(' ') && lastWord(p) === lastWord(P(q)) && lastWord(p).length > 2) handed.add(lastWord(p));
  const sides = [x => 'Where ' + x + ' came from', x => 'The roots of ' + x, x => 'Behind ' + x], t0 = Math.floor(roll() * sides.length);
  couple.forEach((id, k) => {
    const p = P(id), pa = p.parents.map(P), n = !named(p) ? 'this person' : k ? b : a, anc = older(above[k]), real = pa.filter(named); if (!real.length) return;
    const told = pa.some(q => via(id, q.id)), lines = [told ? real.map(q => poss(n) + ' ' + (via(id, q.id) ? homeWord(q, via(id, q.id)) : say(q).parent) + ' was ' + full(q)).join(', and ') + '.' : real.length > 1 ? poss(n) + ' parents were ' + list(real.map(full)) + '.' : 'We know one of ' + poss(n) + ' parents: ' + full(real[0]) + '.'];
    const more = anc.length - pa.length, first = anc.map(P).filter(q => born(q) && !/^after/.test(born(q).text)).sort((x, y) => born(x).y - born(y).y || !!bornSure(y) - !!bornSure(x))[0], from = first ? born(first).y : 0, since = first && (bornSure(first) ? '' : /^before/.test(born(first).text) ? 'before ' : 'about ') + from;
    if (more > 0) lines.push(cap(more === 1 ? 'one more person stands behind them' : k && spine.some(c => c.id === 'roots-1') ? 'on this side, ' + count(more) + ' more' : pick([count(more) + ' more mothers and fathers stand behind them', 'behind them stand ' + count(more) + ' more mothers and fathers'])) + (from && from < clock(p) - 25 ? ', going back to ' + since : '') + '.');
    const seen = new Map(), here = new Map(); for (const i of anc) { const q = P(i), w = lastWord(q), v = hidden(q) || !sure(q) || !inPlace(q.birthPlace).startsWith('in ') ? '' : town(q.birthPlace); if (named(q) && handed.has(w) && w !== lastWord(p)) seen.set(w, (seen.get(w) || 0) + 1); if (v) here.set(v, (here.get(v) || 0) + 1); }
    const top = m => [...m].sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => x[0]), sur = top(seen), tw = top(here);
    if ((k === 0 || tw.length < 2) && sur.length > 1) lines.push(pick(['Other names flow into this one: ', 'Other families run into this one: ', 'Listen to some of the names that led here: ']) + list(sur) + '.');
    else if (tw.length > 1 && !spine.some(c => c.id === 'roots-1' && c.lines.length > 3)) lines.push(pick(here.size <= tw.length && [...here.values()].reduce((s, x) => s + x, 0) === anc.length ? ['They were born in ' + list(tw) + '.', 'Look where they began: ' + list(tw) + '.'] : ['Some of them were born in ' + list(tw) + '.', 'Look where some of them began: ' + list(tw) + '.']));
    const t = born(p), w = hidden(p) ? '' : inPlace(p.birthPlace), kid = p.sex === 'M' ? 'boy' : p.sex === 'F' ? 'girl' : 'child', where = t ? ', born ' + t.text + (w ? ', ' + w : '') : '';
    lines.push(more > 0 ? (t ? (k && spine.some(c => c.id === 'roots-1') ? 'And then, ' + t.text + (w ? ', ' + w : '') + ', came ' + n + '.' : 'And all of it leads to one ' + kid + where + '.') : told ? 'All of those lives came together around ' + n + '.' : pick(['All of those lives, and every one of them led to ' + n + '.', named(p) ? 'Take away any one of them, and there is no ' + n + '.' : 'Take away any one of them, and this light goes out.'])) : told ? 'And beside them, one ' + kid + where + '.' : t ? (real.length > 1 ? 'And from them came one ' : 'And then came one ') + kid + where + '.' : (real.length > 1 ? 'And from them came ' : 'And then came ') + n + '.');
    const pb = pa.map(q => bornSure(q)?.y).filter(Boolean), y = pb.length ? Math.min(...pb) : Math.min(...pa.map(clock));
    add({ id: 'roots-' + (k + 1), kind: 'roots', shot: 'roots', from: Math.max(...pa.map(clock)), near: [id, ...pa.map(q => q.id)], year: Math.min(y, clock(p)), yearEnd: clock(p), when: pb.length ? String(y) : '', title: sides[(t0 + k) % sides.length](n), lines, focus: [id, ...pa.map(q => q.id), ...anc.filter(i => !p.parents.includes(i))] });
  });

  // ---- where the trail stops
  const ends = [...roots, ...couple].filter(i => !P(i).parents.length);
  if (ends.length && people.length > 1) {
    const lines = roots.length ? [pick(['Follow any root far enough, and the trail stops.', 'Every root ends somewhere in the dark.']), ends.length === 1 ? 'One person down here has no parents written beside the name.' : cap(count(ends.length)) + ' people down here have no parents written beside their names.'] : [pick(['Underneath, it is dark.', 'Now look down, where the roots should be.']), 'Nobody has written down who came before ' + both + '.'];
    lines.push(ends.length === 1 ? 'There was a mother and a father. Their names may still be out there.' : pick(['They had mothers and fathers too. We have not learned their names yet.', 'There were mothers and fathers before them. Their names may still be out there.', 'Somebody held them as babies. We do not know who, yet.']), pick(['The dark is only the part of the family we have not met.', 'If you know a name, you could light one of them.', 'One old letter, one good question, and another light comes on.']));
    add({ id: 'the-trail', kind: 'gaps', shot: 'roots', year: clock(A), when: '', title: pick(['Where the trail stops', 'The edge of the light', 'The ones we have not met']), lines, focus: ends, score: 5.4 }, roots.length ? 'below' : null);
  }

  // ---- journeys, told by where people were born
  {
    const far = (x, y) => { const r = Math.PI / 180, s = Math.sin((y.lat - x.lat) * r / 2) ** 2 + Math.cos(x.lat * r) * Math.cos(y.lat * r) * Math.sin((y.lon - x.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(s))); };
    const closers = ['The records do not say why they went. They only show that they did.', 'What the road was like, we do not know. Only where it began, and where it ended.', 'It is a short line on a map. It was not a short thing to do.'], off = Math.floor(roll() * closers.length), spots = trips.places || {};
    const found = (trips.journeys || []).filter(j => j && j.id && +j.year && (j.path || []).length > 1 && j.path.every(k => spots[k]) && j.certain !== false && (j.who || []).length && j.who.every(i => by.has(i) && !hidden(P(i)))).map(j => { const s = spots[j.path[0]], e = spots[j.path.at(-1)], km = far(s, e); return { j, s, e, km, score: Math.log2(1 + km / 60) + (j.who.some(isHeart) ? 4 : j.who.some(line) ? 2.5 : j.who.some(near) ? 1.5 : 0) }; }).sort((x, y) => y.score - x.score);
    // who was born where the road begins, and who was born where it ends
    const tellTrip = (j, s, e) => {
      const at = (p, spot) => named(p) && sure(p) && born(p) && inPlace(p.birthPlace).startsWith('in ') && town(p.birthPlace) === town(spot.name), says = p => (born(p).sure ? 'in ' + born(p).y : born(p).text), from = j.who.map(P).filter(p => at(p, s)).sort((x, y) => born(x).y - born(y).y);
      for (const p of from) { const heirs = [...climb(p.id, bornTo)].filter(([i, v]) => v.d && !hidden(P(i)) && at(P(i), e) && j.who.concat(j.who.flatMap(kidsOf)).includes(i)).sort((x, y) => Math.abs(born(P(x[0])).y - j.yearEnd) - Math.abs(born(P(y[0])).y - j.yearEnd)); if (!heirs.length) continue;
        const [i, { d }] = heirs[0], q = P(i), gap = born(q).y - born(p).y; if (gap < 12) continue; const exact = born(p).sure && born(q).sure, later = exact ? (gap <= 100 ? age(gap) : String(gap)) + ' years later' : 'Later', mid = [...new Set(j.path.slice(1, -1).map(k => spots[k]).filter(x => !x.via && x.name).map(x => town(x.name)))];
        return [full(p) + ' was born ' + inPlace(p.birthPlace) + ', ' + says(p) + '.', cap(d > 3 ? count(d) + ' generations on, ' + (exact ? 'and ' + later + ', ' : '') + full(q) + ' was born ' : later + ', ' + say(p).his + ' ' + kidWord(q, d) + ' ' + full(q) + ' was born ') + inPlace(q.birthPlace) + (exact ? '' : ', ' + says(q)) + '.', ...(mid.length ? ['In between, the family had been in ' + list(mid.slice(0, 4)) + '.'] : [])]; }
      const text = String(j.line || '').trim().replace(/\s+/g, ' ') || 'The family went from ' + s.name + ' to ' + e.name + '.', out = []; for (const x of text.match(/.+?(?:[.!?](?=\s\p{Lu})|$)/gu) || [text]) { const y = x.trim(); if (!y) continue; if (out.length && (out.at(-1) + ' ' + y).length < 130) out[out.length - 1] += ' ' + y; else out.push(y); } return out.slice(0, 3);
    };
    const used = new Set(); let n = 0;
    for (const { j, s, e, km, score } of found) {
      const key = [s.name, e.name].sort().join('|'); if (used.has(key) || used.has(j.who[0]) || n > 3) continue; used.add(key); used.add(j.who[0]);
      const step = km > 1500 ? 100 : 10, to = x => (Math.round(x / step) * step).toLocaleString('en-US'), lines = tellTrip(j, s, e);
      if (km >= 80 && lines.length < 3) lines.push('As a bird flies, that is about ' + to(km * .6214) + ' miles, or ' + to(km) + ' kilometres.');
      lines.push(closers[(off + n) % closers.length]); n++;
      add({ id: 'journey-' + j.id, kind: 'journey', shot: 'journey', journey: j.id, year: j.year, yearEnd: j.yearEnd, title: j.title || 'From ' + town(s.name) + ' to ' + town(e.name), lines, focus: j.who, score: 9 - n * 1.6 + score * .1 }, 'time');
    }
  }

  // ---- the two at the heart
  const wed = B && (A.spouses.find(s => s.id === B.id) || B.spouses.find(s => s.id === A.id)), open = couple.every(i => !hidden(P(i))), wedDate = open && wed ? readDate(wed.married) : null, wedPlace = open && wed ? inPlace(wed.place) : '';
  const alone = !B && F === A, pairYear = wedDate?.y ?? Math.max(...couple.map(i => clock(P(i))));
  {
    const lines = [B ? pick(['This is the heart of the tree: ' + bothFull + '.', 'Two lights, side by side. ' + cap(bothFull) + '.', roots.length ? 'Here is where the roots meet: ' + bothFull + '.' : 'At the heart of it all: ' + bothFull + '.']) : pick(['This is the heart of the tree: ' + bothFull + '.', 'Everything here gathers around one light. ' + cap(bothFull) + '.'])];
    couple.forEach((id, k) => { const l = birthLine(P(id)); if (l && F.id !== id && !spine.some(c => c.id === 'roots-' + (k + 1))) lines.push(l); });
    if (wed) {
      lines.push(wedDate ? 'They married ' + wedDate.text + (wedPlace ? ', ' + wedPlace : '') + '.' : wedPlace ? 'They married ' + wedPlace + '.' : open && (wed.wed || wed.ended) && wed.wed !== false ? 'They married. The day is not in our records.' : 'They found each other, and here they are.');
      const ages = couple.map(i => ageAt(bornSure(P(i)), wedDate)); if (wedDate?.sure && ages.every(g => g?.exact && g.n > 15 && g.n < 95)) lines.push(ages[0].n === ages[1].n ? 'They were both ' + age(ages[0].n) + '.' : cap(a) + ' was ' + age(ages[0].n) + '. ' + cap(b) + ' was ' + age(ages[1].n) + '.');
    }
    if (B) lines.push(roots.length ? (after.size ? pick([above.every(m => m.size > 6) ? (wedDate ? 'Two long lines of people, and on that day they became one.' : 'Two long lines of people, and here they become one.') : 'From here on, it is one tree.', 'From here on, it is one tree.', roots.length > 9 ? 'Behind them, a crowd. Between them, a beginning.' : 'From here on, it is one tree.']) : 'From here on, it is one tree.') : after.size ? pick(['Every family has a moment like this one, when two people decide to begin.', 'Two people, and a whole tree still to come.']) : 'Two people, side by side.'); else if (roots.length) lines.push('Everyone below has been leading here.'); else if (after.size) lines.push('And from here, the tree begins to climb.');
    if (!alone) add({ id: 'the-heart', kind: 'pair', shot: B ? 'pair' : 'person', year: pairYear, when: wedDate ? (wedDate.sure ? undefined : cap(wedDate.text)) : B ? '' : whenOf(A), title: !known || both.length > 36 ? 'The heart of the tree' : both, lines, focus: couple });
  }

  // ---- the words that were kept
  // sentences the importer put together from dates and jobs are nobody's words, so they are never quoted
  const kept = p => { const s = String(p.bio || '').trim().replace(/\s+/g, ' ').replace(MADE, ' ').trim().replace(/\s+/g, ' '); if (hidden(p) || !s || /https?:|www\.|[<>{}|]|\bliving\b/i.test(s)) return ''; const cut = s.length <= 150 ? s : (s.match(/^.{30,149}[.!?](?=\s)/) || s.match(/^.{30,190}?[.!?](?=\s|$)/) || [''])[0]; return cut && (cut.match(/\d/g) || []).length < 9 ? cut : ''; };
  {
    const w = couple.filter(i => kept(P(i)));
    if (w.length) { const lines = [pick(['The records say this about ', 'This was written down about ', 'These words were kept about ']) + (w[0] === A.id ? a : b) + '.'], quotes = w.map((i, k) => ({ after: k, text: kept(P(i)), by: 'About ' + full(P(i)) })); if (w[1]) lines.push('And this, about ' + b + '.');
      add({ id: 'kept-words', kind: 'words', shot: B ? 'pair' : 'person', year: pairYear, when: '', title: pick(['The words we kept', 'What was written down', 'In a few words']), lines, quotes, focus: couple, see: Object.fromEntries(w.map((i, k) => [k, [i]])) }); }
    const o = people.filter(p => !isHeart(p.id) && named(p) && sure(p) && kept(p).length > 40 && born(p)).sort((x, y) => near(y.id) - near(x.id) || Math.abs(110 - kept(x).length) - Math.abs(110 - kept(y).length));
    o.slice(0, 2).forEach((p, k) => { const r = toHeart(p); add({ id: 'words-' + (k + 1), kind: 'words', shot: 'person', year: born(p).y, when: whenOf(p), title: full(p), lines: [birthLine(p) + (r ? ' ' + say(p).He + ' ' + say(p).was + ' ' + r + '.' : ''), pick(['This is what was written down.', 'This is what the records kept.'])], quotes: [{ after: 1, text: kept(p), by: 'About ' + full(p) }], focus: [p.id], score: 6 - k * 1.5 }, 'time'); });
  }

  // ---- their children, one light at a time
  const callOut = ids => { const n = names(ids); return (n.length <= 9 && n.join().length < 120) || ids.filter(i => named(P(i))).length < 7 ? list(n) + '.' : n.slice(0, 6).join(', ') + ', and ' + count(ids.length - 6) + ' more.'; }, ringing = (ids, k = 1) => ({ acts: { [k]: 'ring' }, ring: ids, hold: { [k]: ringSteps(ids.length) * ringGap(ids.length) + 2.2 } });
  if (together.length) {
    const n = together.length, ks = together.map(P), ys = ks.map(p => bornSure(p)?.y), all = ys.every(Boolean), parents = ks.filter(p => kidsOf(p.id).length).length, home = together.some(i => couple.some(q => via(i, q))), lines = n === 1 ? [home ? 'There was one child: ' + given(ks[0]) + '.' : They + ' had one child: ' + given(ks[0]) + '.'] : home ? ['There were ' + count(n) + ' children.', callOut(together)] : [They + ' had ' + count(n) + ' children.', callOut(together)];
    const c = { id: 'their-children', kind: 'children', shot: 'family', year: all ? Math.min(...ys) : Math.max(pairYear, Math.min(...ks.map(clock))), yearEnd: Math.max(...ks.map(clock)), when: all ? undefined : '', title: n === 1 ? (named(ks[0]) ? given(ks[0]) : 'One child') : cap(count(n)) + ' children', lines, focus: [...couple, ...together], ...(n > 1 ? ringing(together) : {}) };
    if (n > 2 && all && c.yearEnd - c.year > 1) lines.push(home ? 'The oldest was born in ' + c.year + ', the youngest in ' + c.yearEnd + '.' : pick(['The first came in ' + c.year + ', the last in ' + c.yearEnd + '.', cap(age(c.yearEnd - c.year)) + ' years lie between the first and the last.']));
    if (n > 1 && parents > 1 && parents < n) lines.push(cap(count(parents)) + ' of them had children of their own.'); else if (n > 1 && parents === n) lines.push(n === 2 ? 'Both of them had children too.' : pick(['Every one of them had children of their own.', 'And every one of them had children too.']));
    if (n === 1) lines.push(after.size > 1 && !home ? 'Everyone who comes after ' + them + ' comes through ' + (named(ks[0]) ? given(ks[0]) : 'this one child') + '.' : 'One is enough to carry a light forward.');
    couple.forEach((i, k) => { const who = named(P(i)) ? (k ? b : a) : B ? 'one of them' : 'this person', rest = kidsOf(i).filter(x => !together.includes(x)), m = rest.filter(x => !via(x, i)).length, more = rest.length - m; if (more) lines.push(cap(count(more)) + (more === 1 ? ' more child belongs' : ' more children belong') + ' here too, beside ' + who + '.'); if (m) lines.push(who + ' also had ' + many(m, 'child', 'children') + ' with someone else. ' + (m === 1 ? 'That light belongs here too.' : 'They belong here too.')); });
    if (n === 1 && after.size > 1 && couple.some(i => kidsOf(i).length > 1)) lines.splice(1, 1); add(c);
  } else if (B && couple.some(i => kidsOf(i).length)) { const k = [...new Set(couple.flatMap(kidsOf))]; add({ id: 'their-children', kind: 'children', shot: 'family', year: pairYear, yearEnd: Math.max(...k.map(i => clock(P(i)))), when: '', title: 'The children', lines: ['There ' + (k.length === 1 ? 'was one child' : 'were ' + count(k.length) + ' children') + '.', callOut(k)], focus: [...couple, ...k], ...ringing(k) }); }

  // ---- the ones who died young. Only long ago: a loss that is still fresh is not for a film to tell.
  const young = (p, most) => { const x = bornSure(p), y = diedSure(p); if (!x || !y || y.y > now - 45) return null; const g = ageAt(x, y); return g && g.n < most ? g : null; };
  const came = p => given(p) + ' came ' + born(p).text + ', and is remembered here.', lost = together.filter(i => (named(P(i)) || baby(P(i))) && young(P(i), 18)); let lostYear = 0;
  if (lost.length) {
    const tell = i => { const p = P(i), g = young(p, 18), d = daysBetween(born(p), died(p)); if (baby(p) || unborn(p)) return came(p); return given(p) + ' was born ' + born(p).text + (g.n === 0 ? (d === 0 ? ', and died the same day.' : g.exact ? ', and died before turning one.' : ', and died the same year.') : ', and died ' + (g.exact ? 'at ' + age(g.n) : died(p).text) + '.'); };
    const some = lost.slice(0, 3), lines = some.map(tell), one = lost.length === 1, all = lost.every(i => named(P(i))); if (lost.length > 3) lines.push(list(names(lost.slice(3, 9)).concat(lost.length > 9 ? ['others'] : [])) + ' did not grow up either.');
    lines.push(pick([one ? (all ? given(P(lost[0])) : 'This baby') + ' has a place here, as bright as anyone.' : 'They have their places here, as bright as anyone.', 'A short life is still a whole life. The light stays on.', !all ? (one ? 'This light is part of the family too.' : 'These lights are part of the family too.') : one ? 'Say the name. That is what a tree like this is for.' : 'Say their names. That is what a tree like this is for.']));
    const ys = lost.map(i => died(P(i)).y); lostYear = Math.min(...ys);
    add({ id: 'not-forgotten', kind: 'lost', shot: 'family', year: lostYear, yearEnd: Math.max(...ys), title: one ? pick(['A small light', all ? 'For ' + given(P(lost[0])) : 'A small light']) : pick(['The ones who left early', 'The ones they lost']), lines, focus: [...lost, ...couple], see: Object.fromEntries(lines.map((l, k) => [k, k < some.length ? [...couple, some[k]] : [...couple, ...lost]])), linger: Object.fromEntries(lines.map((l, k) => [k, 1.3])) });
  }

  // ---- the years after
  const goes = couple.map(i => ({ p: P(i), t: diedSure(P(i)), n: i === A.id ? a : b })).filter(x => x.t).sort((x, y) => x.t.y - y.t.y || x.t.m - y.t.m || x.t.d - y.t.d);
  if (goes.length === couple.length) {
    const [x, y] = goes, g = ageAt(bornSure(x.p), x.t), last = y || x, had = [...after.keys()].filter(i => (bornSure(P(i))?.y ?? 9999) < last.t.y).length, lines = [x.n + ' died ' + x.t.text + (g?.exact ? ', at ' + age(g.n) : '') + '.'];
    if (y) { const k = x.t.d && y.t.d ? Math.floor(daysBetween(x.t, y.t) / 365.25) : 0, only = wed && !wed.ended && y.p.spouses.length === 1; lines.push(y.n + (only && k > 0 ? ' lived ' + (k === 1 ? 'another year' : age(k) + ' more years') + ', and died ' + y.t.text + '.' : x.t.y === y.t.y ? ' followed in the same year.' : ' died ' + y.t.text + '.')); }
    if (had > 1) lines.push(pick(['By then, at least ' + count(had) + ' new lights were already burning above ' + them + '.', 'By then the branches held at least ' + count(had) + ' more lights.'])); if (had < 2) lines.push(after.size ? pick(['Look at ' + them + ' now, still in the middle of everything.', 'Everything above still leans on ' + them + '.']) : 'The light is still on.');
    add({ id: 'the-years-after', kind: 'evening', shot: B ? 'pair' : 'person', year: x.t.y, yearEnd: last.t.y, title: pick(['The years after', 'Evening']), lines, focus: couple, linger: { 0: 1, 1: 1 } });
  }

  // ---- true things worth stopping for. The best few are used, in order of time.
  const facts = people.filter(p => named(p) && sure(p) && !hidden(p));
  { // a long life
    const x = facts.map(p => ({ p, g: ageAt(bornSure(p), diedSure(p)) })).filter(x => x.g && x.g.n >= 86 && x.g.n <= 112).sort((x, y) => y.g.n - x.g.n || line(y.p.id) - line(x.p.id))[0];
    if (x) { const { p, g } = x, w = say(p), t = born(p), e = died(p), r = isHeart(p.id) ? '' : toHeart(p), beside = facts.filter(o => o !== p && bornSure(o) && diedSure(o) && born(o).y < e.y && died(o).y > t.y).length, lines = [full(p) + ' lived to be ' + (g.exact ? '' : 'about ') + age(g.n) + '.'];
      if (r) lines.push(w.He + ' ' + w.was + ' ' + r + '.'); lines.push('Born ' + t.text + ', died ' + e.text + '.'); if (beside > 9) lines.push('At least ' + count(beside) + ' others in this tree shared some of those years.');
      lines.push(pick(['So many mornings, in one life.', 'Think how much of the world can change in one life.'])); add({ id: 'a-long-life', kind: 'person', shot: 'person', year: t.y, yearEnd: e.y, title: g.exact ? pick([cap(age(g.n)) + ' years', 'A long life']) : 'A long life', lines, focus: [p.id], score: 6.5 + (r ? 1 : 0) + (g.n - 86) * .1 }, 'time'); }
  }
  { // many children
    const met = new Set(); let best = null;
    for (const p of people) { if (isHeart(p.id) || !named(p)) continue; const sets = new Map(); for (const i of kidsOf(p.id)) { const m = P(i).parents.find(q => q !== p.id) || ''; sets.set(m, [...(sets.get(m) || []), i]); }
      for (const [m, l] of sets) { const key = [p.id, m].sort().join('|'); if (met.has(key) || isHeart(m) || (m && !named(P(m)))) continue; met.add(key); const k = l; if (l.filter(i => named(P(i))).length >= 7 && !(best?.k.length >= k.length)) best = { p, m, k }; } }
    if (best) { const k = best.k.sort((x, y) => P(x).year - P(y).year), n = k.length, ys = k.map(i => bornSure(P(i))?.y), all = ys.every(Boolean), span = all ? Math.max(...ys) - Math.min(...ys) : 0, pa = [best.p, P(best.m)].filter(Boolean).sort((x, y) => (x.sex === 'M' ? 0 : 1) - (y.sex === 'M' ? 0 : 1)), lines = [k.some(i => pa.some(q => via(i, q.id))) ? 'With ' + list(pa.map(full)) + ' there were ' + count(n) + ' children.' : list(pa.map(full)) + ' had ' + count(n) + ' children.', callOut(k)];
      if (span > 5) lines.push('From the first to the last was ' + age(span) + ' years.'); lines.push(pick(['Say the names slowly. It takes a while.', 'Each of those names was chosen by someone.']));
      add({ id: 'many-children', kind: 'children', shot: 'family', year: all ? Math.min(...ys) : Math.min(...k.map(i => clock(P(i)))), yearEnd: Math.max(...k.map(i => clock(P(i)))), when: all ? undefined : '', title: pick(['A full house', cap(count(n)) + ' children']), lines, focus: [...pa.map(q => q.id), ...k], score: 5 + n * .25, ...ringing(k) }, 'time'); }
  }
  { // two birthdays on one day, and one light going out as another comes on
    let same = null, hand = null;
    for (const p of facts) { const t = bornSure(p); if (!t?.d) continue; for (const [i, { d }] of climb(p.id, bornOf)) { const o = P(i); if (!d || d > 3 || !named(o)) continue; const ot = bornSure(o), oe = diedSure(o), dear = isHeart(i) || isHeart(p.id) ? 2 : near(i) ? 1 : 0;
      if (ot?.d === t.d && ot.m === t.m && t.y > ot.y) { const s = dear - d * .6; if (!same || s > same.s) same = { p, o, d, s, t, ot }; }
      const days = daysBetween(oe, t); if (days > 0 && days < 200 && d > 1) { const s = dear - days / 90 + (given(o) === given(p) ? 2 : 0); if (!hand || s > hand.s) hand = { p, o, d, s, t, oe, days }; } } }
    if (same) { const { p, o, d, s, t, ot } = same; add({ id: 'same-day', kind: 'two', shot: 'family', year: ot.y, yearEnd: t.y, when: dayText(ot), title: pick(['The same day', 'One birthday, two lights']), lines: [full(o) + ' was born on ' + dayText(ot) + ' ' + ot.y + '.', cap(age(t.y - ot.y)) + ' years later, to the day, came ' + full(p) + ', ' + say(o).his + ' ' + kidWord(p, d) + '.', pick(['One day in the year, twice as bright.', 'One date to remember, and two people to remember it for.'])], focus: [o.id, p.id], see: { 0: [o.id], 1: [o.id, p.id] }, score: 6 + s }, 'time'); }
    if (hand) { const { p, o, d, s, t, oe, days } = hand; add({ id: 'handed-on', kind: 'two', shot: 'family', year: oe.y, yearEnd: t.y, title: pick(['One goes, one comes', 'They just missed each other']), lines: [full(o) + ' died ' + oe.text + '.', cap(age(days)) + (days === 1 ? ' day' : ' days') + ' later, ' + say(o).his + ' ' + kidWord(p, d) + ' ' + full(p) + ' was born.', pick(['They never met. Here, they are in the same tree.', 'One light, and then another. They never met, except here.'])], focus: [o.id, p.id], see: { 0: [o.id], 1: [o.id, p.id] }, linger: { 1: 1 }, score: 6.4 + s * .5 }, 'time'); }
  }
  { // a long marriage
    let best = null; for (const p of facts) for (const s of p.spouses) { const q = P(s.id); if (p.id > q.id || !named(q) || !sure(q) || hidden(q) || (isHeart(p.id) && isHeart(q.id)) || s.ended || s.wed === false || p.spouses.length > 1 || q.spouses.length > 1) continue; const t = readDate(s.married), x = diedSure(p), y = diedSure(q); if (!t?.sure || !x || !y) continue; const first = x.y < y.y ? p : q, n = died(first).y - t.y - 1; if (n >= 50 && n < 85 && !(best?.n >= n)) best = { p, q, t, first, n, at: s.place }; }
    if (best) { const { p, q, t, first, n, at } = best, w = inPlace(at); add({ id: 'side-by-side', kind: 'pairs', shot: 'pair', year: t.y, yearEnd: died(first).y, title: pick(['Side by side', 'More than ' + age(n) + ' years']), lines: [full(p) + ' and ' + full(q) + ' married ' + t.text + (w ? ', ' + w : '') + '.', 'It was more than ' + age(n) + ' years before one of them died. ' + (given(p) === given(q) ? full(first) : given(first)) + ' went first.', pick(['That is a great many breakfasts.', 'Half a century, and then some.'])], focus: [p.id, q.id], score: 5 + (n - 50) * .12 }, 'time'); }
  }
  { // two at once
    let best = null; for (const k of kids.values()) { const m = new Map(); for (const i of k) { const t = bornSure(P(i)); if (t?.d && named(P(i)) && !P(i).via && P(i).parents.length > 1) { const key = P(i).parents.join() + '|' + t.y + '-' + t.m + '-' + t.d; m.set(key, [...(m.get(key) || []), i]); } } for (const l of m.values()) if (l.length > 1 && l.length < 4 && !best) best = l; }
    if (best) { const t = born(P(best[0])), pa = P(best[0]).parents.filter(i => named(P(i))), two = best.length === 2; add({ id: 'two-at-once', kind: 'two', shot: 'family', year: t.y, title: two ? 'Two at once' : 'Three at once', lines: ['On ' + dayText(t) + ' ' + t.y + (pa.length ? ', ' + list(pa.map(i => full(P(i)))) + ' had ' : ' came ') + (two ? 'twins.' : 'triplets.'), list(names(best)) + '.', two ? pick(['Two lights, lit on the same day.', 'They came into the world together, and they are together here.']) : 'Three lights, lit on the same day.'], focus: [...best, ...P(best[0]).parents], see: { 1: best }, score: 5.5 }, 'time'); }
  }
  if (!familyFirst) { // one name, again and again
    const m = new Map(); for (const p of people) if (named(p) && !p.familyFirst && clean(p).includes(' ')) { const n = given(p); if (n.replace(/[^\p{L}]/gu, '').length > 2) m.set(n, [...(m.get(n) || []), p.id]); }
    let best = null; for (const [n, ids] of m) { if (ids.length < 3) continue; let carried = 0; for (const i of ids) for (const [j, { d }] of climb(i, x => P(x).parents)) if (d && d < 5 && given(P(j)) === n) carried = Math.max(carried, d === 2 ? 2 : 1); if (!carried) continue; const s = carried * 2 + Math.min(4, ids.length * .4) + (couple.some(i => ids.includes(i)) ? 3 : 0); if (!best || s > best.s) best = { n, ids, s, carried }; }
    if (best) { const { n, ids, carried } = best, l = ids.sort((x, y) => P(x).year - P(y).year), first = l.map(P).find(bornSure), lines = [cap(count(l.length)) + ' people in this tree were given the name ' + n + '.']; if (first) lines.push('The first we can date was born in ' + born(first).y + '.'); if (carried === 2) lines.push('At least once it went from a grandparent to a grandchild.'); lines.push(pick(['Each time, somebody chose it again.', 'Again and again, somebody looked at a baby and said it.']));
      add({ id: 'one-name', kind: 'name', shot: 'overview', year: now, when: first ? 'Since ' + born(first).y : '', title: pick([n + ', again', 'The name ' + n]), lines, focus: l, score: 6.2 + Math.min(2, best.s * .15), ...ringing(l, 0) }, 'late'); }
  }
  if (!lost.length) { // the small lights of the whole tree
    const l = people.filter(p => (named(p) || baby(p)) && sure(p) && !hidden(p) && young(p, 10)), n = l.length; if (n) add({ id: 'small-lights', kind: 'lost', shot: n > 1 ? 'overview' : 'person', year: now, when: '', title: n > 1 ? 'The small lights' : 'A small light', lines: n > 1 ? [cap(count(n)) + ' children in this tree did not live to be ten.', pick(['They have their places here, as bright as anyone.', 'Somebody wrote them down, so that we would know.'])] : [baby(l[0]) || unborn(l[0]) ? came(l[0]) : full(l[0]) + ' was born ' + born(l[0]).text + ', and did not live to be ten.', 'A short life is still a whole life. The light stays on.'], focus: l.map(p => p.id), linger: { 0: 1.5, 1: 1.5 }, score: 5.8 }, 'late');
  }

  // ---- the crown, up to today
  if ([...after.values()].some(d => d > 1)) {
    const gens = []; for (const d of after.values()) gens[d] = (gens[d] || 0) + 1; const word = d => d === 1 ? ['child', 'children'] : ['great-'.repeat(d - 2) + 'grandchild', 'great-'.repeat(d - 2) + 'grandchildren'], bits = gens.map((n, d) => n && d < 5 ? many(n, ...word(d)) : '').filter(Boolean), living = people.filter(p => p.living).length;
    const all = [...after.keys()].some(i => P(i).via && Object.keys(P(i).via).some(q => isHeart(q) || after.has(q))) ? 'have a place in the branches above' : 'come from', lines = [cap(list(bits)) + '.']; if (gens.length <= 5) lines.unshift(pick(['Now look up.', 'And now, up into the branches.', 'Now the tree opens.'])); if (gens.length > 5) lines.push('And it did not stop there. In all, ' + count(after.size) + ' people ' + all + ' ' + both + '.'); else if (gens.length > 3) lines.push('That makes ' + count(after.size) + ' people, and all of them ' + all + ' ' + both + '.');
    lines.push(living > 1 ? pick([cap(count(living)) + ' people in this tree may be living now. Perhaps you know some of them.', cap(count(living)) + ' of the people in this tree may be alive today. Perhaps you are one.']) : 'Each of them began the same way: as one small light.');
    add({ id: 'look-up', kind: 'crown', shot: 'crown', year: pairYear, yearEnd: now, when: wedDate?.sure || bornSure(B || A) ? undefined : 'To today', title: pick(['Look up', 'The branches', 'And then, all of this']), lines, focus: couple });
  }

  // ---- take one light away
  {
    const spare = new Set([...F.spouses.map(s => s.id), ...F.parents]), gone = new Set([F.id]), steps = [[F.id]]; let ring = [F.id], joined = false;
    while (ring.length) { const next = []; for (const i of ring) for (const k of bornTo(i)) if (!gone.has(k) && !spare.has(k)) { gone.add(k); next.push(k); } for (const i of [...next]) for (const s of P(i).spouses) if (!gone.has(s.id) && !spare.has(s.id) && !P(s.id).parents.length) { gone.add(s.id); next.push(s.id); joined = true; } if (next.length) steps.push(next); ring = next; }
    const w = say(F), n = gone.size - 1, all = gone.size === people.length, total = cap(count(people.length)) + ' lights.';
    if (n > 0 && !hidden(F)) {
      const lines = [people.length > 2 ? pick(['This is all of it. ', 'Here is everyone we know of. ']) + total : 'Here they both are.'];
      if (all) { steps.shift(); lines.push('Suppose it had stopped with ' + full(F) + '.', n === 1 ? 'The other light would not be in this tree.' : 'None of the other lights would be in this tree.', n === 1 ? 'Now bring it back.' : 'Now bring them back.'); }
      else lines.push('Take one away. Just one: ' + full(F) + '.', cap(count(n)) + (n === 1 ? ' other light goes out.' : ' other lights go out. ' + (joined ? pick(['Everyone who came from ' + w.him + ', and those they brought with them.', 'The children, their children, and many of the people beside them.']) : 'Everyone who came from ' + w.him + '.')), 'Now bring ' + w.him + ' back.');
      lines.push(pick(['One life holds up so many others.', 'That is how much one life can carry.'])); add({ id: 'without-one', kind: 'dark', shot: 'overview', year: now, when: '', title: pick(['What if', 'If one had been missing']), lines, focus: [F.id], dark: steps, acts: { 1: 'dark', 3: 'back' }, hold: { 1: steps.length * darkGap(steps.length) + 3 }, linger: { 2: 1.8, 3: 1 } });
    }
  }

  // ---- the one who is watching
  {
    const t = bornSure(F), n = people.length, span = t ? now - t.y : 0, lines = [n === 1 ? 'So far, this is a tree of one.' : span > 60 ? 'More than ' + (Math.ceil(span / 10) * 10 - 10) + ' years, one light at a time.' : cap(count(n)) + ' people. ' + cap(count(n)) + ' names worth knowing.', n === 1 ? 'Every tree starts that way.' : 'Every one of them was somebody’s child.'];
    lines.push(pick(['And today, you are the one looking at ' + (n === 1 ? 'it' : 'them') + '.', 'And now somebody is thinking of ' + (n === 1 ? full(A) : 'them') + ' again. You are.']), pick(['There is room here for one more.', 'There is still a dark place in the branches. It has been waiting.']));
    add({ id: 'the-next-light', kind: 'close', shot: 'overview', year: now, when: 'Today', title: pick(['And you', 'You are here', 'You, watching']), lines, focus: couple, linger: { 1: 1, 2: 1, 3: 1.6 } });
  }

  // ---- when little is known yet, the film is about finding out
  const fill = [
    { id: 'the-space', kind: 'space', shot: 'overview', title: pick(['All that space', 'So much room']), lines: ['Look at the space around ' + (people.length === 1 ? 'this light' : 'these lights') + '.', 'Go back one step, and anyone has two parents. Another step, and there are four grandparents.', 'Ten steps back, there are more than a thousand places.', pick(['Every one of those places had a face.', 'Somebody stood in every one of them.'])] },
    { id: 'worth-asking', kind: 'ask', shot: B ? 'pair' : 'person', title: pick(['Questions worth asking', 'Ask somebody']), lines: ['Who is the oldest person in the family you ever met?', 'What made them laugh? What did they cook? What did they never talk about?', pick(['Ask while there is somebody to ask.', 'Somebody still knows. Ask them soon.'])], linger: { 1: 1.5, 2: 1 } },
    { id: 'written-down', kind: 'space', shot: 'overview', title: 'How a light is lit', lines: ['Someone asks a question. Someone remembers. Someone writes it down.', people.length === 1 ? 'That is how this light came to be here.' : 'That is how the lights in this tree came to be here.', 'It takes about a minute, and then it can last for hundreds of years.'] },
    { id: 'one-more-look', kind: 'ask', shot: 'person', title: 'One more look', lines: ['Come close again.', people.length === 1 ? 'One person. One name. A whole life around it that no record can hold.' : 'Behind every name here is a whole life that no record can hold.', 'If you know a story, tell it to someone today.'] },
  ].map(c => ({ year: now, when: '', focus: couple, ...c }));

  // ---- choose, and put in order of time
  const length = l => l.reduce((s, c) => s + chapterTime(c), 0), chosen = []; for (const c of extra.sort((x, y) => y.score - x.score)) if (spine.length + chosen.length < MOST && length([...spine, ...chosen, c]) <= LONGEST) chosen.push(c);
  { const k = chosen.findIndex(c => c.slot === 'below'); if (k >= 0) spine.splice(spine.findIndex(c => c.kind === 'pair'), 0, ...chosen.splice(k, 1)); }
  const out = [spine[0]], timed = chosen.filter(c => c.slot === 'time').sort((x, y) => x.year - y.year), late = chosen.filter(c => c.slot === 'late'), before = y => { while (timed.length && timed[0].year < y) out.push(timed.shift()); };
  const lastly = [...spine].findIndex(c => ['crown', 'dark', 'close'].includes(c.kind));
  spine.forEach((c, i) => { if (!i) return; if (['roots', 'pair', 'evening'].includes(c.kind)) before(c.year); if (i === lastly) before(Infinity); if (['dark', 'close'].includes(c.kind)) out.push(...late.splice(0)); if (c.kind === 'close') while (fill.length && (out.length + 1 < LEAST || length([...out, c]) < SHORTEST)) out.push(fill.shift()); out.push(c); });
  const chapters = out.map(({ score, slot, ...c }) => ({ ...c, title: cap(c.title), year: Math.round(c.year), yearEnd: Math.round(Math.max(c.year, c.yearEnd ?? c.year)), lines: c.lines.map(cap) }));

  // ---- photographs of the people in a chapter, when everyone in the picture may be shown
  const shown = new Set(); for (const c of chapters) { if (!['pair', 'children', 'evening', 'person', 'words', 'pairs', 'two', 'lost'].includes(c.kind)) continue; const g = tree.photos.gallery.filter(x => x?.id && x.src && x.w > 0 && x.h > 0 && !shown.has(x.id) && x.kind !== 'document' && (x.people || []).some(i => c.focus.slice(0, 9).includes(i)) && x.people.every(i => !by.has(i) || !hidden(P(i)))).slice(0, 2); if (g.length) { c.photos = g.map(x => x.id); g.forEach(x => shown.add(x.id)); } }
  return { chapters };
}

// A film that came with the tree: small slips in it must not stop the show.
const seconds = v => Number.isFinite(+v) ? Math.min(60, Math.max(0, +v)) : 0, SHOTS = ['person', 'journey', 'roots', 'pair', 'trunk', 'family', 'crown', 'overview'];
export function mendStory(story, tree) {
  const has = new Set(tree.people.map(p => p.id)), ids = new Set(), text = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '', arr = v => Array.isArray(v) ? v : [], some = v => arr(v).filter(x => has.has(x)), entries = (v, f) => v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, f(x)]).filter(([k, x]) => /^\d+$/.test(k) && x)) : undefined, num = v => v === null || v === '' || v === undefined || !Number.isFinite(+v) ? null : +v; let last = tree.firstYear;
  const chapters = (Array.isArray(story?.chapters) ? story.chapters : []).filter(c => c && typeof c === 'object').map((c, i) => {
    const lines = (Array.isArray(c.lines) ? c.lines : [c.lines]).map(l => text(l).trim()).filter(Boolean); if (!lines.length) return null;
    const year = Math.min(tree.now, Math.max(1000, num(c.year) ?? last)), focus = (Array.isArray(c.focus) ? c.focus : []).filter(x => has.has(x)); last = year; let id = text(c.id) || 'chapter-' + (i + 1); while (ids.has(id)) id += '-' + i; ids.add(id);
    return { ...c, id, year, yearEnd: Math.min(tree.now, Math.max(year, num(c.yearEnd) ?? year)), when: c.when === undefined || c.when === null ? (num(c.year) === null ? '' : undefined) : text(c.when), title: text(c.title) || 'Chapter ' + (i + 1), lines, focus: focus.length ? focus : tree.config.heart.slice(), shot: SHOTS.includes(c.shot) ? c.shot : 'overview', quote: text(c.quote?.text) ? { text: text(c.quote.text), by: text(c.quote.by) } : undefined,
      photos: arr(c.photos).map(text), quotes: c.quotes === undefined ? undefined : arr(c.quotes).filter(q => text(q?.text)).map(q => ({ ...q, text: text(q.text), by: text(q.by), after: Math.max(0, num(q.after) ?? lines.length - 1) })), big: arr(c.big), way: c.way && some(c.way), ring: c.ring && some(c.ring), near: some(c.near).length ? some(c.near) : undefined, dark: c.dark && arr(c.dark).map(some).filter(l => l.length),
      see: entries(c.see, v => some(v).length && some(v)), acts: entries(c.acts, text), hold: entries(c.hold, seconds), linger: entries(c.linger, seconds) };
  }).filter(Boolean);
  return chapters.length ? { ...story, chapters } : null;
}

export const STORY = mendStory(TREE.story, TREE) || writeFilm(TREE, JOURNEYS);

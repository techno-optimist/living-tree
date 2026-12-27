// Every person in these tests is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseGedcom} from '../src/import/gedcom.js';
import {findLiving, protect, scrub, nameFinder, guard, plainName, livingName, storyKeeper} from '../src/import/privacy.js';
import {readTree} from '../src/import/open.js';
import {createWork} from '../src/maker/work.js';
import {hash} from '../src/import/added.js';

const now = 2026, P = (id, o = {}) => ({id, name: id, sex: 'U', birth: '', death: '', burial: '', parents: [], spouses: [], sources: [], conflicts: [], x: {}, ...o});
const live = (list, o) => [...findLiving(list, {now, ...o})].sort();
const load = async () => { const r = await parseGedcom(new Uint8Array(fs.readFileSync(new URL('./fixtures/family-551.ged', import.meta.url)))); return {r, of: n => r.people.find(p => p.name.startsWith(n)).id}; };

test('who may be living', () => {
  assert.deepEqual(live([P('young', {birth: '3 Feb 1951'}), P('old', {birth: '1850'}), P('died', {birth: '1990', death: '2001'}), P('buried', {birth: '1990', burial: 'Hill'}), P('said', {x: {dead: true}}), P('nothing')]), ['nothing', 'young']);
  assert.deepEqual(live([P('edge', {birth: '1916'}), P('past', {birth: '1915'}), P('about', {birth: 'about 1910'}), P('before', {birth: 'before 1950'}), P('between', {birth: 'between 1900 and 1920'}), P('after', {birth: 'after 1800'})]), ['about', 'after', 'before', 'between', 'edge']);
});
test('no dates: the family around them tells, and when unsure they count as living', () => {
  assert.deepEqual(live([P('gran'), P('kid', {birth: '1880', parents: ['gran']})]), []); // the mother of someone born in 1880
  assert.deepEqual(live([P('mum'), P('kid', {birth: '1960', parents: ['mum']})]), ['kid', 'mum']);
  assert.deepEqual(live([P('dad', {birth: '1700'}), P('kid', {parents: ['dad']}), P('mate', {spouses: [{id: 'kid'}]})]), []);
  assert.deepEqual(live([P('a', {x: {seen: 1880}}), P('b', {x: {wed: 1990}}), P('c', {spouses: [{id: 'd', married: '1870'}]}), P('d')]), ['b']);
  assert.deepEqual(live([P('slip', {birth: '1800'}), P('kid', {birth: '1990', parents: ['slip']})]), ['kid', 'slip']); // 1800 is a slip for 1980 or so
  const ring = [P('a', {birth: 'before 1950', parents: ['b']}), P('b', {parents: ['a']})]; assert.ok(live(ring).length <= 2); // bad data must not hang
});
test('what a person tells us wins, and private records stay private', () => {
  const l = [P('a', {birth: '1960'}), P('b', {birth: '1850'}), P('c', {birth: '1700', death: '1750', x: {dead: true, says: 'private'}}), P('d', {living: false, birth: '1970'})];
  assert.deepEqual(live(l), ['a', 'c', 'd']); assert.deepEqual(live(l, {over: {a: 'passed', b: 'living'}}), ['b', 'c', 'd']); assert.deepEqual(live(l, {trust: true}), ['a', 'c']);
});
test('contact details go, history stays', () => {
  for (const [a, b] of [['Write to a.b@example.org today', 'Write today'], ['Phone: +1 (555) 013-7788.', ''], ['Call 555-013-2244 now', 'now'], ['SSN 000-12-3456', ''], ['He lives at 12 High Street, Apt 4 in town', 'He lives at a certain address in town'], ['P.O. Box 991, Hill', 'Hill'], ['a (at) example (dot) org', '']]) assert.equal(scrub(a), b, a);
  for (const s of ['Lived there 1850-1860, then 1861 to 1872.', 'Born 12 Mar 1871 at Hill Farm', 'Regiment 1234, page 56/78', 'She had 12 children and 40 sheep', 'Film 007645123, image 4']) assert.equal(scrub(s), s === 'Film 007645123, image 4' ? 'Film, image 4' : s);
  const f = nameFinder([P('x', {name: 'Maren Elise Thornquist', x: {given: 'Maren Elise', surname: 'Thornquist'}}), P('y', {name: 'Old Thornquist'})], new Set(['x'])); assert.ok(f('her girl Maren Thornquist')); assert.ok(f('Thornquist, Maren, 1988')); assert.ok(!f('Old Thornquist of the hill'));
});

const PRIVATE = ['1988', '17 Sep', '1951', '3 Feb', 'Zellwick', 'Old Mill', '4417', 'Quillon', '90817', '7788', 'maren.private', 'example.org', '000-12', 'zebra', 'swim at dawn', 'maren-face', 'Birth certificate', '2244', '1978', '20 May', '2019'];
test('nothing private about a living person is left, whatever is chosen', async () => {
  const {r, of} = await load(), living = findLiving(r.people, {now}); assert.deepEqual([...living].sort(), [of('Maren'), of('Anders')].sort());
  for (const mode of ['names', 'first', 'living']) for (const notes of [false, true]) {
    const {raw} = protect({config: {heart: [of('Anders'), of('Ruth')]}, people: r.people, photos: {portraits: {[of('Maren')]: 'data:image/jpeg;base64,AAAA'}, gallery: [{id: 'g', src: 'x', caption: 'c', people: [of('Maren')]}]}}, {living, mode, notes}), s = JSON.stringify(raw);
    for (const bad of PRIVATE) assert.ok(!s.toLowerCase().includes(bad.toLowerCase()), mode + ' ' + notes + ' leaks ' + bad); assert.ok(!s.includes('"x"')); assert.ok(!raw.photos?.portraits || !Object.keys(raw.photos.portraits).length);
    const maren = raw.people.find(p => p.id === of('Maren')); assert.equal(maren.name, {names: 'Maren Elise Thornquist', first: 'Maren', living: 'Living'}[mode]); assert.deepEqual(maren.parents, [of('Anders'), of('Ruth')]); assert.equal(maren.living, true);
    if (mode !== 'names') assert.ok(!s.includes('Maren Elise') && !s.includes('Anders Olaf')); const ruth = raw.people.find(p => p.id === of('Ruth')); assert.equal(ruth.birth, '9 Jun 1953'); assert.deepEqual(ruth.spouses, [{id: of('Anders')}]); assert.equal(ruth.bio.includes('She sang alto'), notes); assert.equal(ruth.bio.includes('baked for the whole street'), notes); assert.ok(raw.people.find(p => p.name === 'Olaf Thornquist').sources.length);
  }
});
test('ids made of names and years are replaced everywhere for living people', () => {
  const t = readTree({config: {heart: ['tess-moss-1980', 'old-moss-1850'], made: 1}, people: [{id: 'tess-moss-1980', name: 'Tess Moss', sex: 'F', living: true, birth: '1980', bio: 'secret', parents: ['old-moss-1850']}, {id: 'old-moss-1850', name: 'Old Moss', sex: 'M', birth: '1850', living: false, bio: 'Tess Moss was born in 1980. He kept bees.'}], story: {chapters: [{id: 'c', year: 1850, title: 'T', lines: ['Tess Moss came in 1980.', 'And bees.'], focus: ['tess-moss-1980']}]}, journeys: {places: {}, births: [{id: 'tess-moss-1980', place: 'Hill'}], journeys: [{id: 'j', who: ['tess-moss-1980']}]}, voice: {'c-0': ['data:', 1]}}), living = findLiving(t.people, {now, trust: t.trust});
  const {raw} = protect({...t}, {living, mode: 'living'}), s = JSON.stringify(raw); assert.ok(!/tess|1980|secret|Hill/i.test(s), s); assert.equal(raw.config.heart[0], raw.people[0].id); assert.deepEqual(raw.people[0].parents, ['old-moss-1850']); assert.equal(raw.people[1].bio, 'He kept bees.'); assert.deepEqual(raw.voice, {}); assert.deepEqual(raw.story.chapters[0].focus, [raw.people[0].id]);
});

// ---- what other people's files do ----
const ged = (...rows) => parseGedcom('0 HEAD\n1 GEDC\n2 VERS 5.5.1\n' + rows.join('\n') + '\n0 TRLR\n'), born = '1 BIRT\n2 DATE 17 SEP 1988\n2 PLAC Quillon';
const made = async (rows, set = {}) => { const t = await ged(...rows), w = createWork(); w.begin(t); w.set({scope: 'all', ...set}, 'x'); return {out: w.compose(), w, t}; };
test('a death that says somebody is alive is not a death', async () => {
  for (const d of ['(still living)', 'Not dead', 'LIVING in 2010', '(alive 2019)', '(Not deceased)', '(lives in Quillon)', 'N/A', '-', 'Living']) { const {out} = await made(['0 @I1@ INDI', '1 NAME Maren /Thornquist/', born, '1 DEAT', '2 DATE ' + d]), s = JSON.stringify(out.raw); assert.equal(out.raw.people[0].living, true, d); assert.ok(!/1988|Quillon|2010|2019/.test(s), d + ' ' + s); }
  for (const d of ['1 DEAT\n2 NOTE Still living in 2020', '1 DEAT', '1 DEAT\n2 SOUR @S1@', '1 DEAT\n2 PLAC Living']) assert.equal((await made(['0 @I1@ INDI', '1 NAME Maren /Thornquist/', born, d])).out.raw.people[0].living, true, d);
  for (const d of ['1 DEAT Y', '1 DEAT\n2 DATE 12 MAR 2001', '1 DEAT\n2 DATE UNKNOWN', '1 DEAT\n2 PLAC Hill', '1 DEAT\n2 AGE 12', '1 DEAT\n2 DATE 2001\n2 NOTE His wife is still living', '1 DEAT\n2 DATE (no longer living)']) assert.equal((await made(['0 @I1@ INDI', '1 NAME Maren /Thornquist/', born, d])).out.raw.people[0].living, false, d);
  assert.equal((await made(['0 @I1@ INDI', '1 NAME Old /Moss/', '1 BIRT', '2 DATE 1800', '1 DEAT', '2 DATE living in 1850'])).out.raw.people[0].living, false);
  for (const death of ['no', 'None', '?', 'still living']) assert.deepEqual(live([P('a', {birth: '1988', death}), P('b', {birth: '1988', death: '2001'})]), ['a'], death);
  assert.deepEqual(live([P('constructor', {birth: '1988'})]), ['constructor']); // an odd id is not an answer from the family
});
test('a living person’s name gives nothing else away', () => {
  for (const [a, b] of [['Ann (1990) Thornquist', 'Ann Thornquist'], ['Bo Moss b. 17 Sep 1988 Quillon', 'Bo Moss'], ['Bo Moss born Sep 1988', 'Bo Moss'], ['Bo Moss, 1988', 'Bo Moss'], ['Bo Moss (born in Quillon)', 'Bo Moss'], ['Bo Moss, lives in Quillon', 'Bo Moss'], ['Bo Moss 3rd', 'Bo Moss 3rd'], ['Bo (Bob) Moss', 'Bo (Bob) Moss'], ['Ann May', 'Ann May'], ['Ann Moss (born Hill)', 'Ann Moss (born Hill)']]) assert.equal(plainName(a), b, a);
  assert.equal(livingName(P('x', {name: '1988'}), 'names'), 'Living'); assert.equal(livingName(P('x', {name: 'Ann(1990) Moss'}), 'first'), 'Ann');
});
test('stories told about the dead do not tell about the living', async () => {
  const fam = note => ['0 @I1@ INDI', '1 NAME Olaf /Thornquist/', '1 SEX M', '1 BIRT', '2 DATE 1920', '1 DEAT', '2 DATE 1999', '1 FAMS @F1@', '1 NOTE ' + note, '0 @I2@ INDI', '1 NAME Maren /Thornquist/', '1 SEX F', born, '1 FAMC @F1@', '0 @F1@ FAM', '1 HUSB @I1@', '1 CHIL @I2@'], told = async n => (await made(fam(n), {notes: true})).out.raw.people[0].bio;
  for (const n of ['Survived by his daughter Maren, born 17 Sep 1988, a nurse at Quillon Hospital.', 'Maren Thornquist is his daughter. She was born 17 Sep 1988 and is a nurse at Quillon Hospital.', 'His daughter Maren Smith (born 1988) lives in Quillon.', 'Maren E. J. K. L. Thornquist born 1988', 'Maren’s home is in Quillon.', 'A daughter was born in 1988. She is a nurse.']) assert.equal(await told(n), '', n);
  assert.equal(await told('Maren is his daughter. She is a nurse. He kept bees. Olaf sang in May 1950.'), 'He kept bees. Olaf sang in May 1950.');
  assert.equal(await told('He was born in 1920. He met Mr. Moss in 1950.'), 'He was born in 1920. He met Mr. Moss in 1950.');
  const old = [P('a', {name: 'Ada Moss', birth: '1850', death: '1900'}), P('z', {name: 'Zed Hill', birth: '1990'})], k = storyKeeper(old, new Set(['z']), {now}); assert.equal(k.tell('a', 'Survived by two sons. She sang.'), 'Survived by two sons. She sang.'); // long ago, so it is history
});
const kid = {id: 'k', name: 'Maren Thornquist', birth: '17 Sep 1988', birthPlace: 'Quillon', parents: ['o']}, olaf = {id: 'o', name: 'Olaf Thornquist', birth: '1900', death: '1970', living: false}, px = 'data:image/png;base64,iVBORw0KGgo=';
const again = (raw, set) => { const w = createWork(); w.begin(readTree(raw)); if (set) w.set(set, 'x'); return w.compose(); };
test('a tree file brought back in keeps only the fields a tree has', () => {
  const o = again({config: {heart: ['o'], note: 'Quillon'}, people: [kid, olaf], photos: {gallery: [{id: 'g', src: px, caption: 'Maren Thornquist, born 17 Sep 1988, Quillon', short: 'Maren 1988', secretField: 'Quillon', people: ['o']}]}, book: [{title: 'Bees', text: 'He kept bees.', hidden: 'Quillon'}, {title: 'More', text: 'Maren Thornquist was here.'}],
    story: {extra: 'Quillon', chapters: [{id: 'c', year: 1900, title: 'Bees', lines: ['Maren Thornquist is a nurse.', 'He kept bees.', 'And a boat.'], acts: {1: 'pulse'}, hold: {1: 3}, quote: {text: 'I am Maren Thornquist, 1988', by: 'M'}, focus: ['o'], odd: 'Quillon'}, {id: 'd', year: 1988, title: 'Maren Thornquist, 1988', lines: ['Hello.']}, {id: 'e', year: 1920, title: 'The boat', lines: ['It was blue.'], acts: {0: 'pulse'}}]}, voice: {'c-0': ['data:audio/mp4;base64,AA', 1], 'e-0': ['data:audio/mp4;base64,AA', 1], 'e-9x': ['data:audio/mp4;base64,AA', 1], 'z-0': ['data:audio/mp4;base64,AA', 1]},
    journeys: {places: {q: {name: 'Quillon', lat: 1, lon: 1}, h: {name: 'Hill', lat: 2, lon: 2, odd: 'Quillon'}, t: {name: 'Tarn', lat: 3, lon: 3}}, births: [{id: 'k', place: 'Quillon', lat: 1, lon: 1}, {id: 'o', place: 'Hill', lat: 2, lon: 2}], journeys: [{id: 'j', who: ['o', 'k'], path: ['q', 'h'], title: 'Maren Thornquist goes to Quillon', line: ''}, {id: 'i', who: ['o'], path: ['h', 't'], title: 'Olaf goes', line: 'By boat.', year: 1930, odd: 'Quillon'}]}}), s = JSON.stringify(o.raw);
  assert.ok(!/1988|Quillon|secretField|odd|hidden|nurse/.test(s), s); assert.equal(o.captions, 1); assert.deepEqual(o.pages, [2]); assert.equal(o.raw.book[1].text, 'Maren Thornquist was here.');
  assert.deepEqual(o.raw.story.chapters.map(c => c.id), ['c', 'e']); assert.deepEqual(o.raw.story.chapters[0].lines, ['He kept bees.', 'And a boat.']); for (const k of ['acts', 'hold', 'quote']) assert.equal(o.raw.story.chapters[0][k], undefined); assert.deepEqual(o.raw.story.chapters[1].acts, {0: 'pulse'}); assert.deepEqual(Object.keys(o.raw.voice), ['e-0']);
  assert.deepEqual(o.raw.journeys.journeys.map(j => j.id), ['i']); assert.deepEqual(Object.keys(o.raw.journeys.places), ['h', 't']); assert.deepEqual(o.raw.journeys.births.map(b => b.id), ['o']);
});
test('a film goes when it would name people who are now left out', () => {
  const raw = {config: {heart: ['o'], made: 1, shows: 'names'}, people: [kid, olaf, {id: 'r', name: 'Ruth Hill', birth: '1950', living: false, spouses: [{id: 'o'}]}], story: {chapters: [{id: 'c', year: 1900, title: 'One child', lines: ['They had one child: Maren.'], focus: ['o', 'k']}]}, voice: {'c-0': ['data:audio/mp4;base64,AA', 1]}};
  assert.equal(again(raw).raw.story.chapters.length, 1); for (const set of [{mode: 'living'}, {mode: 'first'}, {over: {r: 'living'}}]) { const {raw: o} = again(raw, set); assert.equal(o.story, undefined); assert.equal(o.voice, undefined); }
});
test('the last guard: a tree written by hand, or sent to a website', () => {
  const raw = {config: {heart: ['o']}, people: [olaf, kid, {...kid, id: 'liv', name: 'Tess Moss (1988)', living: true}, {...kid, id: 'x3', living: 'false'}, {...kid, id: 'said', name: 'Bo Moss', living: false}, {...kid, id: 'odd', living: false, death: 'still living'}, null, 5], photos: {portraits: {k: px, o: px}, gallery: [{id: 'g', src: px, people: ['k', 'o']}, {id: 'h', src: px, people: ['o']}]}, journeys: {births: [{id: 'k'}, {id: 'o'}], journeys: [{who: ['k']}, {who: ['k', 'o']}]}}, was = JSON.stringify(raw), g = guard(raw, {now});
  assert.equal(JSON.stringify(raw), was); assert.deepEqual([...g.living].sort(), ['k', 'liv', 'odd', 'x3']); assert.equal(g.blanked.length, 4); assert.equal(g.photos, 2); assert.deepEqual(g.raw.people.map(p => p.living), [false, true, true, true, false, true]); assert.equal(g.raw.people[2].name, 'Tess Moss'); assert.equal(g.raw.people[4].birth, kid.birth);
  assert.ok(!/1988|Quillon/.test(JSON.stringify({...g.raw, people: g.raw.people.filter(p => p.living)}))); assert.deepEqual(g.raw.journeys, {births: [{id: 'o'}], journeys: [{who: ['o']}]}); assert.deepEqual(guard(g.raw, {now}).blanked, []);
  for (const bad of [null, 5, 'x', [], {people: 'x'}, {people: [{id: 7, parents: 5, spouses: [null, 'x', {}], sources: 'y'}], photos: 'x', journeys: 4}, {people: [{id: 'a', name: {}, parents: {}, spouses: {}}], photos: {gallery: [null, {people: 'abc'}], portraits: 'z'}, journeys: {births: {}, journeys: [null]}}]) assert.ok(Array.isArray(guard(bad).raw.people || []));
  assert.equal(guard({people: [{...kid}]}, {now: 2190}).living.size, 1); // a year far ahead does not make anyone old
  const sample = JSON.parse(fs.readFileSync(new URL('../sample/tree.json', import.meta.url))), s = guard(sample); assert.deepEqual(s.blanked, []); assert.equal(s.photos, 0); assert.deepEqual(s.raw.photos, sample.photos);
});

test('what does not prove a death: a date still open, the word Present, and a grave kept for later', async () => {
  const of = async (...rows) => (await made(['0 @1@ INDI', '1 NAME Maren /Hill/', born, ...rows])).out.raw.people[0].living, next = new Date().getFullYear() + 1; for (const d of ['Present', '(present)', 'Current', 'today', 'AFT 2020', 'BEF ' + next, 'FROM 1988 TO PRESENT']) assert.equal(await of('1 DEAT', '2 DATE ' + d), true, d);
  for (const p of ['Hill Cemetery (reserved)', 'Hill Cemetery, family plot', 'Prepaid, Hill Cemetery', 'Future: Hill']) assert.equal(await of('1 BURI', '2 PLAC ' + p), true, p); assert.equal(await of('1 BURI', '2 PLAC Hill Cemetery', '2 NOTE Plot is reserved'), true);
  for (const rows of [['1 BURI', '2 PLAC Hill Cemetery'], ['1 BURI', '2 PLAC Hill Cemetery, Plot 12'], ['1 DEAT', '2 DATE BEF 2015'], ['1 DEAT Y', '2 DATE AFT 2010'], ['1 DEAT', '2 DATE 2012', '1 BURI', '2 PLAC Hill (reserved)']]) assert.equal(await of(...rows), false, rows.join());
  assert.deepEqual(live([P('a', {birth: '1950', death: 'after 2020'}), P('b', {death: 'after 1850'}), P('c', {birth: '1870', death: 'after 1920'}), P('d', {birth: '1960', death: 'before 2027'}), P('e', {birth: '1960', death: 'before 2020'})]), ['a', 'd']);
});
const mother = (note, ...girl) => ['0 @I1@ INDI', '1 NAME Ruth /Quill/', '1 SEX F', '1 BIRT', '2 DATE 1925', '1 DEAT', '2 DATE 2012', '1 FAMS @F1@', '1 NOTE ' + note, '0 @I3@ INDI', '1 NAME Imogen /Quill/', '1 SEX F', '1 BIRT', '2 DATE 1958', ...girl, '1 FAMC @F1@', '0 @F1@ FAM', '1 WIFE @I1@', '1 CHIL @I3@'];
test('nicknames, married names, small letters and "still lives" are noticed', async () => {
  const told = async (n, rows = []) => { const {out} = await made([...mother(n, '2 PLAC Leeds', '1 NAME Immy /Osei/', '2 NICK Midge'), ...rows], {notes: true}); return out.raw.people[0].bio; };
  for (const n of ['Immy is a nurse in Leeds.', 'Midge had cancer.', 'Immy Osei lives in Leeds.', 'imogen had cancer in 2019.', 'Ruth baked. imogen had cancer.', 'Her widower still lives at Overton.', 'Mrs Osei keeps the letters.']) assert.equal(await told(n), '', n); assert.equal(await told('she baked. imogen had cancer in 2019.'), 'she baked.'); assert.equal(await told('She baked bread.'), 'She baked bread.');
  const {out} = await made(['0 @I9@ INDI', '1 NAME Zed /Moss/', '1 DEAT Y', '1 NOTE Midge Osei called.', ...mother('x', '1 NAME Immy /Osei/', '2 NICK Midge')], {notes: true}); assert.equal(out.raw.people[0].bio, ''); // no family of his, but a whole name
  const job = (await made(['0 @I1@ INDI', '1 NAME Ruth /Quill/', '1 DEAT', '2 DATE 2012', '1 OCCU nurse to Midge', '1 SOUR Letter from Midge, Leeds', '1 FAMS @F1@', '0 @I3@ INDI', '1 NAME Imogen /Quill/', '2 NICK Midge', '1 FAMC @F1@', '0 @F1@ FAM', '1 WIFE @I1@', '1 CHIL @I3@'])).out.raw; assert.doesNotMatch(JSON.stringify(job), /Midge|Leeds/);
});
test('people who are left out are still recognised, and never written', async () => {
  const {t} = await made([...mother('She baked. Tess Moss, her carer, has epilepsy. She sang.'), '0 @I4@ INDI', '1 NAME Tess /Moss/', '1 BIRT', '2 DATE 1990']), living = findLiving(t.people, {now}), joined = t.people.filter(p => p.name !== 'Tess Moss'), without = (o = {}) => protect({people: joined}, {living, notes: true, ...o});
  assert.match(without().raw.people[0].bio, /epilepsy/); const o = without({known: t.people}); assert.equal(o.raw.people[0].bio, 'She baked.'); assert.equal(o.raw.people.length, 2); assert.deepEqual(o.words, ['p1']);
  const {t: u} = await made(mother('Imogen has two sons in Leeds. Ruth sang.')), [ruth, girl] = u.people; for (const known of [[girl], [{...girl, living: false}]]) { const q = protect({people: [ruth]}, {living: new Set(), notes: true, known}); assert.equal(q.raw.people[0].bio, 'Ruth sang.'); assert.equal(q.raw.people.length, 1); } // taken out by hand, with the links she had, and nobody said whether she is living
});
test('a removed sentence does not go on in the next line, and paragraphs stay apart', () => {
  const l = [P('r', {name: 'Ruth Quill', sex: 'F', birth: '1925', death: '2012'}), P('i', {name: 'Imogen Quill', sex: 'F', birth: '1958', parents: ['r']})], {tell} = storyKeeper(l, new Set(['i']), {now});
  assert.equal(tell('r', 'Ruth baked.\n\nImogen helped.\n\nRuth sang.'), 'Ruth baked.\n\nRuth sang.'); assert.equal(tell('r', 'Ruth baked.\nImogen helped.\nBread, mostly.'), 'Ruth baked.\nBread, mostly.'); assert.equal(tell('r', 'Imogen was treated for a long time at the\nLeeds clinic for depression. Ruth sang.'), 'Ruth sang.'); assert.equal(tell('r', 'Imogen is a daughter.\nShe is a nurse.\n\nBread, mostly.'), 'Bread, mostly.'); assert.equal(tell('r', 'Bread.\nAnd jam.'), 'Bread.\nAnd jam.');
});
test('homes and phone numbers of our own time go, old addresses and page numbers stay', async () => {
  for (const s of ['22 Birch Way', '9 birch road', '12 rue des Lilas', 'Hauptstrasse 12', '14 Church hill lane']) assert.equal(scrub('At ' + s + ', Hill'), 'Hill', s); for (const s of ['07700 900456', '01632 960111', '020 7946 0321', '(020) 7946 0321', '01 23 45 67 89']) assert.equal(scrub('At ' + s + ', Hill'), 'Hill', s); for (const s of ['3 miles down the road', '12 mile road', '2 old farm road', 'page 03 1871 1872', 'Box 0123 45', '01-02-1950', 'In 1850 the road was long', 'Landweg 1850']) assert.equal(scrub(s), s, s);
  const at = async (birth, death, place, k = 'deathPlace') => (await made(['0 @1@ INDI', '1 NAME Ada /Moss/', '1 BIRT', '2 DATE ' + birth, '1 DEAT', ...(death ? ['2 DATE ' + death] : ['2 CAUS fever']), '2 PLAC ' + place, '1 BURI', '2 PLAC ' + place])).out.raw.people[0][k];
  for (const [a, b] of [['22 Birch Road, Overton', 'Overton'], ['St Mark, 5 Church Lane, Overton', 'St Mark, Overton'], ['22 Birch Road', '22 Birch Road'], ['100 Mile House, British Columbia', '100 Mile House, British Columbia'], ['Overton, Northshire', 'Overton, Northshire']]) { assert.equal(await at('1925', '2012', a), b); assert.equal(await at('1925', '', a, 'burial'), b); } assert.equal(await at('1820', '1890', '22 Birch Road, Overton'), '22 Birch Road, Overton'); assert.equal(await at('1780', '', '22 Birch Road, Overton'), '22 Birch Road, Overton');
});
test('private remarks beside a name go, names stay', () => {
  for (const n of ['Wren Halloran (adopted)', 'Wren (Adopted) Halloran', 'Wren Halloran - divorced', 'Wren Halloran – adopted by Bo', 'Wren Halloran, adopted', 'Wren Halloran (step-daughter)', 'Wren Halloran [foster]', 'Wren Halloran (was adopted 1980)']) assert.equal(plainName(n), 'Wren Halloran', n); for (const n of ['Wren (Bob) Halloran', 'Wren Hill (born Halloran)', 'Anna Step-Hill', 'Anna (Foster) Hill', 'Anna Gay', 'Anna - Hill', 'Ann Moss, Jr']) assert.equal(plainName(n), n);
});
test('first names only: the last name is never the one that stays', () => {
  for (const [n, want] of [['Halloran, Wren', 'Wren'], ['HALLORAN Wren', 'Wren'], ['Wren Halloran', 'Wren'], ['Wren Halloran, Jr', 'Wren'], ['Moss Hill, Wren', 'Living'], ['WREN HALLORAN', 'WREN'], ['JJ Halloran', 'JJ']]) assert.equal(livingName(P('a', {name: n}), 'first'), want, n);
  const o = protect({config: {title: 'The Tree', family: 'Imogen Fenwick Family'}, people: [P('a', {name: 'Imogen Fenwick'})]}, {living: new Set(['a']), mode: 'living'}); assert.deepEqual(o.titles, ['family']);
});
test('added ids that say nothing are kept, older ones with a name in them are renamed', () => {
  const plain = 'added-k3j9x2m4q8zt', old = 'added-tess-moss-4k2j9x', t = readTree({config: {made: 1, settled: {abc123: plain, d4: old, e5: 'gone', 'added-tess': 'x', f6: 5}}, people: [{id: plain, name: 'Bo Moss', living: true, parents: [old]}, {id: old, name: 'Tess Moss', living: true}]}); assert.deepEqual(t.config.settled, {abc123: plain, d4: old, e5: ''});
  const go = () => protect(t, {living: new Set([plain, old])}), o = go(), id = o.renamed[old]; assert.match(id, /^living-\d{12}$/); assert.deepEqual(o.renamed, {[old]: id}); assert.deepEqual(o.raw.people.map(p => p.id), [plain, id]); assert.deepEqual(o.raw.people[0].parents, [id]); assert.deepEqual(o.raw.config.settled, {abc123: plain, d4: id, e5: ''});
  assert.notEqual(go().renamed[old], id); assert.deepEqual(protect(o.raw, {living: new Set([plain, id])}).renamed, {}); // never given out twice, and kept from then on
  const w = createWork(); w.begin(t); const {settled} = w.compose().raw.config, now = settled.d4; assert.match(now, /^added-[a-z0-9]{12,}$/); assert.deepEqual(settled, {abc123: plain, d4: now, e5: '', [hash(old)]: now}); // the maker gives them an id that is never used again
});
test('the last guard keeps the kind of a link only between people who have died', () => {
  const g = guard({people: [{id: 'a', living: false, spouses: [{id: 'b', ended: true}, {id: 'c', wed: true}]}, {id: 'b', living: true, familyFirst: true, spouses: [{id: 'a', ended: true}]}, {id: 'c', living: false}, {id: 'k', living: false, parents: ['a', 'b'], via: {a: 'step', b: 'foster', z: 'step'}}, {id: 'm', living: true, parents: ['a'], via: {a: 'step'}}, {id: 'n', living: false, parents: ['a'], via: {a: 'adopted'}}]}, {now}).raw.people;
  assert.deepEqual(g[0].spouses, [{id: 'b'}, {id: 'c', wed: true}]); assert.deepEqual(g[1].spouses, [{id: 'a'}]); assert.equal(g[1].familyFirst, true); assert.deepEqual(g[3].via, {a: 'step'}); assert.equal('via' in g[4], false); assert.equal('via' in g[5], false);
});
const lost = (...rows) => made(['0 @I1@ INDI', '1 NAME Maren /Hill/', '1 SEX F', born, ...rows], {notes: true});
test('a stillbirth beside a living woman is the child she lost, and the family is asked', async () => {
  for (const rows of [['1 EVEN', '2 TYPE Stillbirth'], ['1 EVEN Stillborn child', '2 TYPE Children'], ['1 FACT Stillborn', '2 TYPE Children'], ['1 EVEN', '2 TYPE Stillbirth', '1 NOTE Maren has epilepsy.']]) { const {out, w} = await lost(...rows), s = JSON.stringify(out.raw); assert.equal(out.raw.people[0].living, true, rows.join()); assert.doesNotMatch(s, /1988|Quillon|epilepsy/); assert.deepEqual(w.unproven.map(p => p.name), ['Maren Hill']); w.set({over: {[w.s.people[0].id]: 'passed'}}, 'x'); assert.deepEqual(w.unproven, []); assert.equal(w.compose().raw.people[0].birth, '17 Sep 1988'); }
  for (const rows of [['1 EVEN', '2 TYPE Stillbirth', '1 OCCU nurse'], ['1 EVEN', '2 TYPE Stillbirth', '2 DATE 2009'], ['1 EVEN', '2 TYPE Stillbirth', '2 DATE 1988', '1 OCCU nurse']]) { const {out, w} = await lost(...rows); assert.equal(out.raw.people[0].living, true, rows.join()); assert.deepEqual(w.unproven, []); } // a life of her own: nothing to ask
  assert.equal((await lost('1 EVEN', '2 TYPE Stillbirth', '2 DATE 1988')).out.raw.people[0].living, false);
});
const tree4 = (set = {}) => { const base = {kind: 'gedcom', people: [P('p1', {name: 'Ruth Quill', sex: 'F', birth: '1925', death: '2012'}), P('p2', {name: 'Imogen Quill', sex: 'F', birth: '1958', parents: ['p1'], x: {given: 'Imogen', surname: 'Quill', aka: ['Midge']}}), P('p3', {name: 'Rose Quill', sex: 'F', birth: '1960', parents: ['p1'], x: {given: 'Rose', surname: 'Quill'}})], first: 'p1', title: '', families: 1, problems: [], config: {}}, w = createWork(); w.begin(base); w.set({scope: 'all', ...set}, 'x'); return w; }, shot = (caption, people = []) => [{id: 'g', src: px, w: 1, h: 1, caption, people}];
test('a photo of somebody living stays out when she is taken out of the tree, or is missing in a newer file', () => {
  const w = tree4({gallery: shot('A day at the sea', ['p2'])}); assert.equal(w.compose().left, 1); w.takeOut('p2'); let o = w.compose(); assert.equal(o.left, 1); assert.ok(!JSON.stringify(o.raw).includes(px)); assert.equal(w.who('p2').name, 'Imogen Quill'); assert.ok(w.shy('p2'));
  w.set({keepPhotos: true, gallery: shot('Midge at the sea. The tide was out.', ['p2'])}, 'x'); o = w.compose(); assert.equal(o.raw.photos.gallery[0].caption, 'The tide was out.'); assert.deepEqual(o.raw.photos.gallery[0].people, []); assert.equal(o.captions, 1); // kept on purpose, and still without her name
  const v = tree4({gallery: shot('A day at the sea', ['p2'])}), base = v.s.base; v.begin({...base, people: base.people.filter(p => p.id !== 'p2')}, 'newer', {}, {same: true}); v.set({scope: 'all'}, 'x'); o = v.compose(); assert.equal(o.raw.people.length, 2); assert.equal(o.left, 1); assert.equal(o.raw.photos?.gallery.length || 0, 0);
  const d = tree4({gallery: shot('Ruth, 1950', ['p1'])}); d.takeOut('p1'); o = d.compose(); assert.equal(o.left, 0); assert.equal(o.raw.photos.gallery[0].caption, 'Ruth, 1950'); // she had died, so nothing changes
  const said = tree4({over: {p2: 'passed'}, gallery: shot('The sea', ['p2'])}); said.takeOut('p2'); assert.equal(said.compose().left, 0); // the family said so
});
test('no names: first names and nicknames in the family’s own words are found, and the promise is only made when it is true', () => {
  const page = text => [{key: 'k', title: '', text, photo: ''}], w = tree4({mode: 'living', to: 'Imogen and Walter', title: 'Midge’s Tree', gallery: shot('Imogen on her 60th birthday, 17 Sep 2018. The cake was blue.'), book: page('Midge has epilepsy.')}), o = w.compose();
  assert.equal(o.raw.photos.gallery[0].caption, 'The cake was blue.'); assert.equal(o.captions, 1); assert.deepEqual(o.pages, [1]); assert.equal(o.raw.book[0].text, 'Midge has epilepsy.'); assert.deepEqual(o.titles, ['title']); assert.equal(o.gift, true); assert.equal(o.named, true);
  for (const t of ['Ruth baked bread.', 'The rose garden in May 1920.', 'Quill Farm, 1910', 'Imogenium is not a word.', 'We walked home in June.']) { const c = tree4({mode: 'living', gallery: shot(t), book: page(t)}).compose(); assert.equal(c.raw.photos.gallery[0].caption, t); assert.deepEqual(c.pages, [], t); assert.equal(c.named, false, t); }
  const maybe = tree4({mode: 'living', book: page('Rose garden, spring.')}).compose(); assert.deepEqual(maybe.pages, []); assert.equal(maybe.named, true); assert.deepEqual(tree4({mode: 'living', book: page('We sat with Rose at the lake.')}).compose().pages, [1]);
  const first = tree4({mode: 'first', to: 'Imogen', gallery: shot('Imogen at the sea. Imogen, born 1958.')}).compose(); assert.equal(first.raw.photos.gallery[0].caption, 'Imogen at the sea.'); assert.equal(first.gift, false); // a first name is what they chose to show
  const names = tree4({to: 'Imogen', gallery: shot('Imogen at the sea')}).compose(); assert.equal(names.captions, 0); assert.equal(names.named, false); assert.equal(names.gift, false);
  assert.equal(storyKeeper([P('a', {name: 'Ann Moss'}), P('b', {name: 'Ann Hill', birth: '1800', death: '1880'})], new Set(['a']), {now}).calls('Ann in 2018'), 'sure'); // the other Ann was long gone
});
test('more remarks beside a name go whole, and other names stay', async () => {
  const of = async n => (await made(['0 @1@ INDI', '1 NAME ' + n])).out.raw.people[0].name;
  for (const n of ['Maren /Hill/ adopted', 'Maren /Hill/ (given up for adoption)', 'Maren /Hill/ (by adoption)', 'Maren /Hill/ (twin, adopted)', 'Adopted Maren /Hill/', 'Maren /Hill/ [Bo is not her father]', 'Maren /Hill/ (illegit.)', 'Maren /Hill/ (living in Leeds)', 'Maren /Hill/ *adopted*', 'Maren /Hill/ (adopted', 'Maren /Hill/ (mother (Ann))', 'Maren /Hill/ lives with Bo', 'Maren adopted /Hill/']) assert.equal(await of(n), 'Maren Hill', n);
  for (const n of ['Maren (Mia) /Hill/', 'Maren /Hill/ (née Osei)', 'Maren /Hill/ (born van der Berg)', 'Maren /Hill/ Jr.', 'Maren "Mia" /Hill/', 'José /García/ y López', 'Ana /Hill/ de la Cruz', 'Anna /Foster/', 'Ann (Mary Lou) /Hill/', 'maren /hill/', "Ann /O'Neil/ (O'Hara)", 'Will /Child/']) assert.equal(await of(n), n.replaceAll('/', ''), n);
  for (const n of ['Maren () Hill', 'Maren Hill (', 'Maren Hill (née )', 'Maren Hill ((()']) assert.equal(plainName(n), 'Maren Hill', n);
  assert.equal(livingName(P('a', {name: 'Adopted Hill', x: {given: 'Adopted', surname: 'Hill'}}), 'first'), 'Living'); assert.equal(livingName(P('a', {name: 'Adopted Hill'}), 'first'), 'Living');
});
test('close family told of as it is now goes, with or without a name, and the past stays', () => {
  const l = [P('r', {name: 'Ruth Quill', sex: 'F', birth: '1925', death: '2012', spouses: [{id: 'w'}]}), P('w', {name: 'Walter Quill', sex: 'M', death: '1990'}), P('i', {name: 'Imogen Quill', sex: 'F', birth: '1958', parents: ['r', 'w']})], {tell} = storyKeeper(l, new Set(['i']), {now});
  for (const s of ['Her daughter is a nurse at Overton Hospital.', 'Her son in law is a policeman at Leeds.', 'Her daughter, now sixty, is a nurse.', 'She has a daughter who lives in Leeds.', 'Her grandson works at the mill.', 'Her great-granddaughter in Leeds has asthma.', 'Her sister and brother are in care.']) assert.equal(tell('r', s), '', s); assert.equal(tell('r', 'Her daughter is a nurse. She has two cats. Ruth sang.'), 'Ruth sang.');
  for (const s of ['His wife is buried beside him.', 'Her son is said to have drowned.', 'Her husband’s farm is now a museum.', 'His brother managed the gas works.', 'Their children have all died.', 'Her husband Walter is on the ship list.', 'The child is listed in the 1930 census.', 'Her daughter was a nurse.', 'Her husband built the house that is now the school.', 'Her brother has no known grave.', 'When she was a child, the town had no road.']) assert.equal(tell('r', s), s);
  const old = storyKeeper([P('a', {name: 'Ada Moss', birth: '1850', death: '1900'}), P('z', {name: 'Zed Moss', birth: '1990', parents: ['a']})], new Set(['z']), {now}); assert.equal(old.tell('a', 'Her son is a baker at Hill.'), 'Her son is a baker at Hill.'); // written long ago
});
test('a year and a name are not a house and a street', () => {
  const k = storyKeeper([P('t', {name: 'Thomas Lane', birth: '1829', death: '1901'}), P('g', {name: 'Ada Grove', birth: '1831', death: '1910'}), P('l', {name: 'Zed Moss'})], new Set(['l']), {now});
  for (const s of ['In 1851 Thomas Lane moved to Leeds.', 'In 1852 Ada Grove married the baker. In 1880 Thomas Lane built her a new oven.', 'In 1912 William Grove married Ada.', 'The 1911 Census Row shows him.', 'Under the 1870 Milky Way.', 'On 12 May 1851 Thomas Lane moved.', 'On 12 May Thomas Lane moved.', 'In 1851 Thomas St. John came.']) { assert.equal(scrub(s), s); assert.equal(k.tell('t', s), s); }
  for (const s of ['1851 Thomas Lane married.', 'Between 1851 and 1860 Thomas Lane baked.']) assert.equal(k.tell('t', s), s); // only the tree knows that this is a name
  for (const s of ['at 1851 Birch Lane', 'at 1851 Thomas Lane', 'from 1920 Oak Street', 'They lived in 1200 Oak Street', 'near 1405 Cedar Court', '12 May Lane', '44 Ada Grove']) assert.doesNotMatch(k.tell('t', s + ', Hill'), /Lane|Street|Court|Grove/, s); assert.equal(k.tell('t', 'In 1851 12 High Street burned.'), 'In 1851 a certain address burned.');
  const o = protect({people: [P('t', {name: 'Thomas Lane', death: '1901', bio: 'He lived at 12 High Street, Hill.'}), P('g', {name: 'Ada Grove', death: '1910', bio: 'In 1851 Thomas Lane moved.'})]}, {living: new Set()}); assert.deepEqual(o.tidy, ['t']); assert.deepEqual(o.words, []);
});
test('an age, a day or a soldier’s number before a name from the tree is not a house', () => {
  const k = storyKeeper([P('t', {name: 'Tom Lane', death: '1901'}), P('h', {name: 'Thomas Lane', death: '1901'}), P('g', {name: 'Ada Grove', death: '1910'})], new Set(), {now});
  for (const s of ['At 21 Tom Lane married Ada Moss. On March 3 Tom Lane opened a bakery in Leeds.', 'Aged 19 Ada Grove went into service.', 'Private 4512 Thomas Lane served in the war.', 'He came home, and at 40 Tom Lane started again.', 'When he was 21 Thomas Lane left.', 'At the age of 9 Ada Grove could read.', 'At 21 Tom Lane was a baker in Leeds. At 65 Tom Lane still baked every day.', 'At 30 Tom Lane had six children.', 'By 30 Tom Lane had a shop.', 'At 21 Tom Lane, a baker, married Ada.', 'At 14 Ada Grove could swim.', 'At 40 Tom Lane was a father.', 'At 70 Ada Grove walked to church.']) assert.equal(k.tell('t', s), s);
  for (const s of ['The family at 14 Thomas Lane moved to Leeds.', 'He lived at 14 Thomas Lane.', 'At 14 Thomas Lane the roof fell in.', 'At 14 Thomas Lane lived the Mosses.', 'At 21 Birch Lane opened a bakery.', 'Write to Ada May 3 Thomas Lane, Leeds.', 'Aged 19 he lived at 12 Ada Grove.', 'Private house, 4512 Thomas Lane.', 'At 14 Thomas Lane was a small shop.', 'At 14 Thomas Lane was the family home.', 'At 14 Thomas Lane still stands the old house.', 'At 14 Thomas Lane still lives a baker.', 'At 14 Thomas Lane, a small house, was lost in the fire.', 'At 14 Thomas Lane, the family kept hens.', 'At 14 Thomas Lane lodged two sailors.', 'She lived at 14 Thomas Lane, a baker, had a cat.', 'The family at 14 Thomas Lane had a cat.', 'Our bakery, at 14 Thomas Lane was busy.', 'At 14 Thomas Lane had two rooms and a yard.']) assert.doesNotMatch(k.tell('t', s), /\d (Tom|Thomas|Ada|Birch)/, s);
});
test('remarks with capitals go too, and names in brackets stay', () => {
  for (const n of ['(Half Sister)', '(Half-brother)', 'Half Sister', 'Step Sister', 'Adoptive', '(Foster)', '(Step)', '(Adoptée)', '(Deaf)', '(Born Deaf)', '(Schizophrenia)', '(Down Syndrome)', '(Lesbian)', '(Transgender)', '(Affair)', '(Bo Hill\'s Son)', '(Bo’s)']) assert.equal(plainName('Maren Lane ' + n), 'Maren Lane', n);
  for (const n of ['Anna (Foster) Hill', 'Anna Hill (née Foster)', 'Anna Hill (born Foster)', 'Anna Hill (née Blind)', 'Ann Step', 'Rosa Halfacre', 'Tom Half', "Ann O'Neil (O'Hara)", 'Halfdan Moss (Halfdan)', 'Ada Hill (Raper)', 'Maren Hill (Mrs. Foster)']) assert.equal(plainName(n), n);
});
test('no small word is left hanging where an address was', () => {
  for (const [a, b] of [['Our house at 14 Elm Street, 1950', 'Our house, 1950'], ['14 Elm Street, 1950', '1950'], ['Mum outside 14 Elm Street', 'Mum'], ['The shop, 22 High Street, Leeds', 'The shop, Leeds'], ['The shop, 22 High Street', 'The shop'], ['They moved to 14 Elm Street. She sang.', 'They moved. She sang.'], ['She sang. 14 Elm Street, Leeds. He baked.', 'She sang. Leeds. He baked.'], ['Home, 14 Elm Street!', 'Home!'], ['Tom (at 14 Elm Street) and Ada', 'Tom and Ada']]) { assert.equal(scrub(a), b, a); assert.equal(scrub(b), b); }
  for (const s of ['What we look at, 1950', 'The one she came from. 1950', 'Ada, whom he thought of, in 1950', 'The gate he stood near, 1950', 'Come in, 1950']) { assert.equal(scrub(s), s); assert.equal(scrub(s + ' and 14 Elm Street'), s); }
  const o = protect({people: [], photos: {gallery: ['Our house at 14 Elm Street, 1950', 'The farm, 1950', '14 Elm Street'].map((caption, i) => ({id: 'g' + i, src: 'data:image/png;base64,AA', caption}))}}, {living: new Set(), now}); assert.deepEqual([o.swept, o.reads], [2, ['Our house, 1950', '']]);
});
test('an address taken out from under a photo is told', () => {
  const o = caption => { const r = protect({people: [P('t', {name: 'Tom Lane', death: '1901'})], photos: {gallery: [{id: 'g', src: 'data:image/png;base64,AA', caption}]}}, {living: new Set(), now}); return [r.swept, r.captions, /Elm Street|900/.test(r.raw.photos.gallery[0].caption)]; };
  assert.deepEqual(o('Our house at 14 Elm Street, 1950'), [1, 0, false]); assert.deepEqual(o('Call 07700 900456'), [1, 0, false]); for (const c of ['The farm, 1950', 'Elm Street in 1950', 'Tom, aged 9, with 2 dogs', '', 'In 1950. The tide  was out.']) assert.deepEqual(o(c), [0, 0, /Elm/.test(c)], c);
});

// ---- the sentence that is left ----
const TREE = ['Thomas Lane', 'Ada Grove', 'Mary Close', 'Infant Van Lane'].map((name, i) => P('t' + i, {name, birth: '1830', death: '1900'})), mended = storyKeeper(TREE, new Set(), {now}).scrub, reads = pairs => { for (const [a, b] of pairs) { assert.equal(mended(a), b, a); assert.equal(mended(b), b, 'again: ' + b); } };
test('where an address was taken out, the sentence still reads well and is still true', () => {
  reads([ // the words around it go too when the rest is true
    ['He lived at 14 Elm Street with his aunt.', 'He lived with his aunt.'], ['The shop at 14 Elm Street burned down.', 'The shop burned down.'], ['Moved from 3 Oak Road to 14 Elm Street in 1950.', 'Moved in 1950.'], ['At 14 Elm Street, the family kept hens.', 'The family kept hens.'], ['The deeds of 14 Elm Street are in her name.', 'The deeds are in her name.'], ["14 Elm Street's garden was famous.", 'The garden was famous.'], ['The parcel was sent to 14 Elm Street.', 'The parcel was sent.'], ['HE LIVED AT 14 ELM STREET WITH HIS AUNT.', 'HE LIVED WITH HIS AUNT.']]);
  reads([ // and when it would not be, plain words stand there
    ['He never lived at 14 Elm Street with his aunt.', 'He never lived at a certain address with his aunt.'], ['He lived at 14 Elm Street.', 'He lived at a certain address.'], ['He lived in Flat 3 at 14 Elm Street until 1950.', 'He lived at a certain address until 1950.'], ['14 Elm Street was their home for forty years.', 'A certain address was their home for forty years.'], ['The family home was 14 Elm Street.', 'The family home was a certain address.'], ['They bought 14 Elm Street in 1950.', 'They bought a certain address in 1950.'], ['The bomb that hit 14 Elm Street killed no one.', 'The bomb that hit a certain address killed no one.'], ['After 14 Elm Street was sold, they moved.', 'After a certain address was sold, they moved.'], ['A photo of Tom in front of 14 Elm Street', 'A photo of Tom in front of a certain address'],
    ['He lived at 3 Oak Road, 14 Elm Street and 9 Mill Lane.', 'He lived at more than one address.'], ['They lived first at 3 Oak Road and later at 14 Elm Street.', 'They lived first at a certain address and later at another.'], ['Not 14 Elm Street but 41 Elm Street was the family home.', 'Not a certain address but another was the family home.']]);
  reads([ // the town stays, and somebody's name is not a town
    ['She was born at 22 Birch Road, Overton.', 'She was born in Overton.'], ['Moved from 3 Oak Road, Leeds to 14 Elm Street, York in 1950.', 'Moved from Leeds to York in 1950.'], ['They moved to 1420 Maple Avenue, Dayton, OH 45402.', 'They moved to Dayton, OH.'], ['He lived at 14 Elm Street in Leeds.', 'He lived in Leeds.'], ['Dinner at 14 Elm Street, Peter and Ada came.', 'Dinner, Peter and Ada came.'], ['Tea at 14 Elm Street, Thomas, with cake.', 'Tea, Thomas, with cake.'], ['He never lived at 14 Elm Street, Leeds.', 'He never lived at a certain address, Leeds.']]);
  reads([ // marks and lines
    ['He lived at 14 Elm St. His aunt lived there too.', 'He lived at a certain address. His aunt lived there too.'], ['The house - 14 Elm Street - was sold.', 'The house was sold.'], ['The house, 14 Elm Street, was sold.', 'The house was sold.'], ['The bakery (14 Elm Street, Leeds) closed.', 'The bakery (Leeds) closed.'], ['1901: 3 Oak Road, Leeds. 1911: 14 Elm Street, York.', '1901: Leeds. 1911: York.'], ['Homes:\n- 3 Oak Road\n- 14 Elm Street\nHe kept bees.', 'Homes:\nHe kept bees.'], ['1. 3 Oak Road, 1901-1911\n2. 14 Elm Street, 1911-1920', '1. 1901-1911\n2. 1911-1920'], ['He was born in 1901\n14 Elm Street\nLeeds', 'He was born in 1901\nLeeds'], ['He lived at 14 Elm\nStreet until he died.', 'He lived at a certain address until he died.']]);
});
test('no English word is put into another language', () => {
  reads([['Elle habitait 12 rue de la Paix avec sa mère.', 'Elle habitait avec sa mère.'], ['Er wohnte in der Lindenstraße 14 mit seiner Tante.', 'Er wohnte mit seiner Tante.'], ['Er wohnte nie in der Lindenstraße 14 mit seiner Tante.', 'Er wohnte nie in der mit seiner Tante.'], ['Hij woonde in de Kerkstraat 9 met zijn zus.', 'Hij woonde met zijn zus.'], ['14 Elm Street war ihr Zuhause.', 'war ihr Zuhause.'], ['Vivían en 14 Elm Street con su tía.', 'Vivían con su tía.'], ['Koupili 14 Elm Street v roce 1950.', 'Koupili v roce 1950.']]);
});
test('more ways to write an address go, whole', () => {
  reads([['He lived at 14, Elm Street, Leeds.', 'He lived in Leeds.'], ['He lived at 14-16 Elm Street, Leeds.', 'He lived in Leeds.'], ['He lived at 14/2 Elm Street with his aunt.', 'He lived with his aunt.'], ['He lived at No. 14 Elm Street with his aunt.', 'He lived with his aunt.'], ['He lived at Apt 4B, 1420 Maple Avenue, Dayton.', 'He lived in Dayton.'], ['He lived at 14 Elm Street, Leeds LS6 2AB.', 'He lived in Leeds.'], ['They lived at 6 Beacon Rise, Bath.', 'They lived in Bath.'], ['He lived at 221B Baker Way, London.', 'He lived in London.'], ['Family settled at 4 Rue Lepic in Paris.', 'Family settled in Paris.'], ['Er wohnte Berliner Straße 22 in Köln.', 'Er wohnte in Köln.'], ['They had a flat at 14 Elm Street and a boat.', 'They had a flat and a boat.']]);
  for (const s of ['Regiment 14, High Street Barracks.', 'Chapter 3, Park Lane.', 'Of the 14, Baker Street had two.', 'In May 14, Regent Street burned.', 'He left, and at 21, Peter Lane married Ada.', 'He left, and at 40 John Park lost his wife.', 'In 1950 Rue Lepic was paved.', 'He owned 3 Rose Hill cups.']) assert.equal(mended(s), s);
});
test('more numbers beside a name from the tree', () => {
  for (const s of ["At 21 Thomas Lane's father died.", 'By 40 Thomas Lane and his wife had six children.', 'At 21 Thomas Lane quietly married Ada.', 'On 12 Infant Van Lane was buried beside her.']) assert.equal(mended(s), s);
  reads([['At 27b Thomas Lane opened a bakery.', 'Opened a bakery.'], ['He lived at 12 Infant Van Lane, Leeds.', 'He lived in Leeds.'], ['They bought 5 Baby Brook Drive.', 'They bought a certain address.'], ['Thomas Lane 72 Ada Grove 70', 'Thomas Lane'], ['Thomas 40\nAda Grove 38\nMary Close 12', 'Thomas'], ['Children:\n1 Thomas Lane\n2 Mary Close\n3 Infant Van Lane', 'Children:'], ['The census lists 7 Van Lane children.', 'The census lists children.']]);
});
test('years and dates are not a phone number or a passport, and what is left reads well', () => {
  for (const s of ['He was at home 1901-1911 with his mother.', 'His work 1920-1935 was in the mill.', 'They were married by license 12 May 1890 in Hull.', 'Her passport was stamped in Hull in 1920 and she sailed.']) assert.equal(mended(s), s);
  for (const s of ['Home 01632 960123', 'tel 1901-1911', 'home 1901-1911 555', 'passport issued in 1950, 533401234', 'Passport 1950 1960 2010', 'National insurance number 1950', 'licence 1923']) assert.equal(mended(s), '', s);
  reads([['You can phone 01632 960123 or write to Ada.', 'You can phone or write to Ada.'], ['Call her on 07700 900456 in the evenings.', 'Call her in the evenings.'], ['Write to ada@example.org for the photos.', 'Write for the photos.'], ['Phone 020 7946 0958, evenings only.', 'evenings only.']]);
});
test('no part of an address, a phone number or an id is left, wherever it stands', () => {
  const homes = ['4417 Zelm Street', '27b Quoak Road', '4417 Zelm St.', 'No. 4417 Zelm Lane', 'Flat 77, 4417 Quoak Avenue', '4417-4419 Zelm Road', '4417 Zelm\nStreet', '4417 Zelm Way, Apt 77', '27b, avenue Zelm', 'Zelmstraße 27b', 'P.O. Box 4417', '07700 904417', 'zelm@quoak.example'], towns = ['', ', Leeds', ', Leeds LS6 2AB', ' in Leeds', '\nLeeds'];
  const frames = ['He lived at @ with his aunt.', 'He never lived at @.', '@ was their home.', 'They bought @ in 1950.', 'At @ they kept hens.', 'At @, Ada, a baker, married.', 'Moved from @ to @ in 1950.', 'He lived at @, @ and @.', 'Not @ but @ was home.', 'Homes:\n- @\n- @\n- @', '1. @, 1901-1911\n2. @, 1911-1920', 'The house, @, was sold.', '(@)', 'At @ Ada kept hens.', "The door of @'s shop.", 'Please write to @.', 'Elle habitait @ avec sa mère.', 'Er wohnte in der @ mit ihr.', 'Aged 9 he left @'];
  for (const f of frames) for (const a of homes) for (const t of towns) { let i = homes.indexOf(a); const s = f.replace(/@/g, () => homes[i++ % homes.length] + t); for (const o of [mended(s), scrub(s)]) assert.doesNotMatch(o, /zelm|quoak|44\d\d|27b|77|LS6|2AB|[\x01-\x05]|undefined/i, s); }
});
test('a long note made to be slow is still quick', () => {
  for (const t of ['at 14 Elm Street and ', '14 Elm Street, ', 'At 14 Thomas Lane had a ', 'passport id no ', 'LS6 2AB ', 'call' + ' '.repeat(500), '14 Elm Street' + '\n'.repeat(500), '14 Elm Street \x04 \x01']) { const from = Date.now(); mended('14 Elm Street ' + t.repeat(Math.ceil(2e5 / t.length))); assert.ok(Date.now() - from < 4000, t.slice(0, 20)); }
});

test('taking an address out does not turn a day, a trade or a child into a town, or change what somebody did', () => {
  for (const [from, to] of [
    ['He died at 27 Lansdowne Road, Monday, 4 June 1938.', 'He died, Monday, 4 June 1938.'],
    ['Mary was born in 1901 at 27 Lansdowne Road, Tom in 1903 at 9 Quarry Street, and Will in 1905 at 14 Hope Street.', 'Mary was born in 1901, Tom in 1903, and Will in 1905.'],
    ['Ada was born at 27 Lansdowne Road, William in Leeds.', 'Ada was born, William in Leeds.'],
    ['He was born at 14 Elm Street, Leeds in 1890.', 'He was born in Leeds in 1890.'],
    ['He left his wife at 27 Lansdowne Road and went to Canada.', 'He left his wife at a certain address and went to Canada.'],
    ['He stopped working at 940 Ash Street in 1932 and moved to a bakery.', 'He stopped working at a certain address in 1932 and moved to a bakery.'],
    ['Mary Pease of 27 Lansdowne Road signed as witness.', 'Mary Pease signed as witness.'],
    ['After the war, 27 Lansdowne Road was sold.', 'After the war, a certain address was sold.'],
    ['He gave his address as 27 Lansdowne Road, Hull.', 'He gave his address as Hull.'],
    ['By 1921 they had moved to 9 Quarry Street, where they stayed until 1940.', 'By 1921 they had moved to a certain address, where they stayed until 1940.']
  ]) assert.equal(scrub(from), to);
});

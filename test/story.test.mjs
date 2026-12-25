// The film, written for many invented families. Run with: node --test test/story.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const person = (id, name, more = {}) => ({ id, name, sex: 'U', birth: '', death: '', parents: [], spouses: [], living: false, ...more });
// a family grown from a seed: ancestors for some generations above, descendants below
function grow({ up = 3, down = 3, each = 3, start = 1880, seed = 7, first = ['Ada', 'Bram', 'Cleo', 'Dov', 'Edda', 'Finn', 'Gus', 'Hetty', 'Ivo', 'Juno'], cap = 1e9, sex = true } = {}) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, of = a => a[Math.floor(rnd() * a.length)], people = [], last = ['Quill', 'Marsh', 'Fenwick', 'Oakes', 'Tarn'], date = y => (1 + Math.floor(rnd() * 28)) + ' ' + of(['Jan', 'Mar', 'Jun', 'Oct']) + ' ' + y;
  const add = (y, fam, more = {}) => { const live = y > 1940, p = person('p' + people.length, of(first) + ' ' + fam, { sex: sex ? of(['M', 'F']) : 'U', birth: live ? '' : date(y), death: live ? '' : date(y + 40 + Math.floor(rnd() * 50)), birthPlace: live ? '' : of(['Lowmoor, Northshire', 'Tarnby', 'Port Ellery, Westland']), living: live, ...more }); p.y = y; people.push(p); return p; };
  const wed = (a, b) => { const m = a.living || b.living ? '' : date(Math.max(a.y, b.y) + 23); a.spouses.push({ id: b.id, married: m }); b.spouses.push({ id: a.id, married: m }); };
  const a = add(start, 'Quill'), b = add(start + 2, 'Marsh'); wed(a, b);
  const above = (p, d) => { if (!d) return; const f = add(p.y - 30, p.name.split(' ').at(-1), { sex: 'M' }), m = add(p.y - 28, of(last), { sex: 'F' }); wed(f, m); p.parents = [f.id, m.id]; above(f, d - 1); above(m, d - 1); };
  const below = (x, y, d) => { if (!d) return; for (let i = 0; i < each && people.length < cap; i++) { const by = Math.max(x.y, y.y) + 24 + i * 3; if (by > 2024) return; const k = add(by, x.name.split(' ').at(-1), { parents: [x.id, y.id] }), m = add(by + 1, of(last)); wed(k, m); below(k, m, d - 1); } };
  above(a, up); above(b, up); below(a, b, down); return { config: { heart: [a.id, b.id], now: 2026, family: 'Family ' + seed }, people };
}

const both = [{ id: 'b', married: '3 May 1901' }], FAMILIES = {
  one: { config: { now: 2026 }, people: [person('a', 'Ada Quill')] },
  'one, living': { config: { now: 2026 }, people: [person('a', 'Ada Quill', { living: true, birth: '4 May 1983', birthPlace: 'Tarnby' })] },
  two: { config: { now: 2026 }, people: [person('a', 'Ada Quill', { birth: '1877', death: '1950', spouses: both }), person('b', 'Bram Oakes', { birth: '1870' })] },
  'five, all living': { config: { now: 2026, heart: ['a', 'b'] }, people: [person('a', 'Ada Quill', { living: true, birth: '1980', sex: 'F', spouses: [{ id: 'b', married: '6 June 2008', place: 'Tarnby' }] }), person('b', 'Bea Oakes', { living: true, birth: '1981', birthPlace: 'Lowmoor', sex: 'F' }), ...['Cy', 'Dee', 'Eli'].map((n, i) => person('k' + i, n + ' Quill', { living: true, birth: String(2010 + i), parents: ['a', 'b'] }))] },
  'only ancestors': grow({ up: 5, down: 0, start: 1890 }), 'only descendants': grow({ up: 0, down: 3 }), forty: grow({ up: 2, down: 2, seed: 11 }), hundreds: grow({ up: 5, down: 5, seed: 23 }), thousands: grow({ up: 8, down: 7, each: 5, cap: 3000, seed: 31, start: 1820 }), 'no sexes': grow({ sex: false, seed: 41 }),
  'no dates': (() => { const t = grow({ up: 2, down: 2, seed: 5 }); for (const p of t.people) { p.birth = p.death = p.birthPlace = ''; for (const s of p.spouses) s.married = ''; } return t; })(),
  'guesses only': (() => { const t = grow({ up: 3, down: 2, seed: 9 }); for (const p of t.people) { if (p.birth) p.birth = 'abt ' + p.birth.slice(-4); if (p.death) p.death = 'before ' + p.death.slice(-4); p.confidence = 'low'; } return t; })(),
  'one parent, one heart': { config: { heart: ['a'], now: 2026 }, people: [person('m', 'Mo Tarn', { birth: '1840', sex: 'F' }), person('a', 'Ada Tarn', { birth: '1866', death: '1930', parents: ['m'], sex: 'F' }), person('c', 'Cleo Tarn', { birth: '1890', parents: ['a'], sex: 'F' })] },
  loops: { config: { now: 2026 }, people: [person('a', 'Ada Quill', { parents: ['c'], birth: '1900' }), person('b', 'Bram Quill', { parents: ['a'], birth: '1930' }), person('c', 'Cleo Quill', { parents: ['b'], birth: '1960', death: '1961' })] },
  'same name, new marriage': { config: { heart: ['a', 'b'], now: 2026 }, people: [person('a', 'Sam Quill', { sex: 'M', birth: '2 Feb 1850', death: '1920', spouses: [{ id: 'b' }, { id: 'z', married: '1899' }] }), person('b', 'Sam Oakes', { sex: 'F', birth: '1852', death: '1897' }), person('z', 'Zed Marsh', { birth: '1860' }), person('k', 'Kit Quill', { parents: ['a', 'b'], birth: '1880' }), person('l', 'Lou Quill', { parents: ['a', 'z'], birth: '1900' })] },
  'other scripts': { config: { heart: ['a', 'b'], now: 2026 }, people: [person('a', '王小明', { sex: 'M', birth: '1888', death: '1950', spouses: [{ id: 'b' }] }), person('b', 'فاطمة الزهراء', { sex: 'F', birth: '1890' }), person('c', 'Александр Константинович Преображенский-Воскресенский Третий и Последний', { parents: ['a', 'b'], birth: '1915' }), person('d', '???', { parents: ['a', 'b'] }), person('e', '', { parents: ['c'] })] },
  'children who died': { config: { heart: ['a', 'b'], now: 2026 }, people: [person('a', 'Ada Quill', { sex: 'F', birth: '1 Jan 1880', death: '3 Mar 1950', spouses: both }), person('b', 'Bram Oakes', { sex: 'M', birth: '1 Feb 1878', death: '4 Apr 1960' }), person('c', 'Cleo Oakes', { parents: ['a', 'b'], birth: '5 May 1903', death: '6 May 1903' }), person('d', 'Dov Oakes', { parents: ['a', 'b'], birth: '5 May 1905', death: '1 Apr 1912' }), person('e', 'Edda Oakes', { parents: ['a', 'b'], birth: '1908', death: '1991' })] },
  unlinked: { config: { now: 2026 }, people: Array.from({ length: 12 }, (_, i) => person('x' + i, 'Person ' + 'ABCDEFGHIJKL'[i] + ' Tarn', { birth: String(1700 + i * 20) })) },
  'year 1000': { config: { heart: ['b'], now: 2026 }, people: [person('a', 'Ada', { birth: '1004' }), person('b', 'Bram', { birth: '1040', parents: ['a'] })] },
};

globalThis.__TREE__ = FAMILIES.hundreds;
const { STORY, writeFilm, mendStory } = await import('../src/story/auto.js'), { prepare } = await import('../src/tree.js'), { chapterTime, words } = await import('../src/story/time.js'), { readDate, ageAt, inPlace } = await import('../src/story/words.js');
const film = (raw, trips) => { const tree = prepare(JSON.parse(JSON.stringify(raw))); return { tree, chapters: writeFilm(tree, trips).chapters }; }, text = c => [c.title, c.when || '', ...c.lines, ...(c.quotes || []).flatMap(q => [q.text, q.by])].join('\n'), whole = f => f.chapters.map(text).join('\n');

for (const [name, raw] of Object.entries(FAMILIES)) test('a good film for: ' + name, () => {
  const c0 = process.cpuUsage(), { tree, chapters } = film(raw), spent = process.cpuUsage(c0), ids = new Set(tree.people.map(p => p.id)), minutes = chapters.reduce((s, c) => s + chapterTime(c), 0) / 60; assert.ok((spent.user + spent.system) / 1000 < 3000, 'too slow'); // time on the processor, so a busy computer does not fail a good change
  assert.ok(chapters.length >= 6 && chapters.length <= 14, chapters.length + ' chapters'); assert.ok(minutes >= 1.95 && minutes <= 7.2, minutes.toFixed(2) + ' minutes'); assert.equal(new Set(chapters.map(c => c.id)).size, chapters.length);
  assert.equal(chapters[0].id, 'one-light'); assert.equal(chapters.at(-1).id, 'the-next-light');
  for (const c of chapters) {
    assert.ok(Number.isInteger(c.year) && Number.isInteger(c.yearEnd) && c.year <= c.yearEnd && c.yearEnd <= tree.now, c.id + ' years'); assert.ok(c.focus.length && c.focus.every(i => ids.has(i)), c.id + ' focus'); assert.ok(c.lines.length > 0 && c.lines.length <= 6 && c.title.length < 60);
    for (const k of Object.keys({ ...c.acts, ...c.see, ...c.hold })) assert.ok(+k < c.lines.length, c.id + ' line ' + k);
    for (const l of c.lines) { assert.ok(l.length <= 210, l); assert.match(l, /[.!?:…”]$/u, l); assert.doesNotMatch(l, /undefined|NaN|null|\bInvalid|  |—|\.\.|, ,| ,|\(s\)/, l); assert.doesNotMatch(l, /(?<![-\w])(one|1) (children|people|days|years|grandchildren|lights)\b/i, l); assert.doesNotMatch(l, /\bThey was\b|\bhe were\b/, l); }
  }
});

test('nothing but names and counts about people who are living', () => {
  for (const [name, raw] of Object.entries(FAMILIES)) { const f = film(raw), says = whole(f); for (const p of f.tree.people.filter(p => p.living)) for (const v of [p.birth, p.birthPlace]) if (v && !f.tree.people.some(q => !q.living && (q.birth.includes(v) || q.birthPlace === v))) assert.ok(!says.includes(v), name + ' tells ' + v); }
  const f = film(FAMILIES['five, all living']); assert.doesNotMatch(whole(f), /\b(19|20)\d\d\b|Tarnby|June/); for (const c of f.chapters) assert.notEqual(c.when, undefined, c.id + ' would show a year');
});
test('a birth year with no death, not long ago, is treated as a living person', () => { const says = whole(film({ config: { now: 2026 }, people: [person('a', 'Ada Quill', { birth: '1961', birthPlace: 'Tarnby', living: undefined })] })); assert.doesNotMatch(says, /1961|Tarnby/); });
test('a guess is never told as a fact', () => {
  const says = whole(film(FAMILIES['guesses only'])); for (const m of says.matchAll(/born (in|on) [^.\n]*\d{4}/g)) assert.fail(m[0]); assert.match(says, /around \d{4}/);
  assert.doesNotMatch(whole(film(FAMILIES['no dates'])), /\b1[0-9]{3}\b/);
});
test('two families do not read the same, and one family always reads the same', () => {
  const read = seed => film(grow({ up: 3, down: 3, seed })).chapters.flatMap(c => [c.title, ...c.lines]); assert.deepEqual(read(3), read(3));
  let same = 0, all = 0; for (let s = 50; s < 60; s++) { const a = read(s), b = new Set(read(s + 100)); all += a.length; same += a.filter(l => b.has(l)).length; } assert.ok(same / all < .5, 'too much alike: ' + (same / all).toFixed(2));
});
test('children who died young are remembered gently, and a fresh loss is not told', () => {
  const f = film(FAMILIES['children who died']), c = f.chapters.find(c => c.kind === 'lost'); assert.deepEqual(c.focus.slice(0, 2), ['c', 'd']); assert.match(c.lines[0], /^Cleo was born on 5 May 1903, and died before turning one\.$/); assert.match(c.lines[1], /at six/);
  const late = JSON.parse(JSON.stringify(FAMILIES['children who died'])); Object.assign(late.people[3], { birth: '5 May 2001', death: '1 Apr 2012' }); late.people[2].death = '1980'; assert.ok(!film(late).chapters.some(c => c.kind === 'lost'));
});
test('taking one light away tells the true number', () => {
  for (const n of ['forty', 'hundreds', 'only descendants']) { const f = film(FAMILIES[n]), c = f.chapters.find(c => c.kind === 'dark'), gone = new Set(c.dark.flat()); assert.equal(c.dark.flat().length, gone.size); if (!/Suppose/.test(c.lines[1])) { assert.ok(gone.size < f.tree.people.length); assert.ok(c.lines[2].toLowerCase().startsWith(gone.size - 1 > 20 ? (gone.size - 1).toLocaleString('en-US') : ''), c.lines[2]); } }
});
test('journeys are told when there are any, and never with a living person', () => {
  const trips = who => ({ places: { x: { name: 'Lowmoor', lat: 53, lon: -2 }, y: { name: 'Port Ellery', lat: 44, lon: -63 } }, journeys: [{ id: 'j', title: 'Over the sea', year: 1850, who: [who], path: ['x', 'y'], line: 'They went.', certain: true }] }), t = prepare(FAMILIES.forty), root = t.people.find(p => p.line === 'root').id, living = t.people.find(p => p.living).id;
  assert.ok(writeFilm(t, trips(root)).chapters.some(c => c.journey === 'j')); assert.ok(!writeFilm(t, trips(living)).chapters.some(c => c.journey)); assert.ok(!writeFilm(t, { ...trips(root), places: {} }).chapters.some(c => c.journey));
});
test('the page gets the same film, and a hand-written film is used and mended', () => {
  assert.ok(STORY.chapters.length > 6); const t = prepare(FAMILIES.forty), m = mendStory({ chapters: [{ id: 'a', lines: ['Hello.'], focus: ['nobody'] }, { id: 'a', year: 1900, yearEnd: 1800, title: 'B', lines: 'One line.', shot: 'spin' }, { lines: [] }, null] }, t);
  assert.equal(m.chapters.length, 2); assert.notEqual(m.chapters[0].id, m.chapters[1].id); assert.equal(m.chapters[1].yearEnd, 1900); assert.equal(m.chapters[1].shot, 'overview'); assert.ok(m.chapters[0].focus.length); assert.equal(mendStory({ chapters: [] }, t), null); assert.equal(mendStory(null, t), null);
  assert.deepEqual(writeFilm(prepare({ people: [] })).chapters, []);
});
test('dates, ages and places are read as people write them', () => {
  for (const [a, b] of [['5 Aug 1871', 'on 5 August 1871'], ['Aug 5, 1871', 'on 5 August 1871'], ['1871-08-05', 'on 5 August 1871'], ['AUG 1871', 'in August 1871'], ['1871', 'in 1871'], ['ABT 1871', 'around 1871'], ['bef. 1871', 'before 1871'], ['BET 1870 AND 1875', 'between 1870 and 1875'], ['1712/13', 'around 1712'], ['05/08/1871', 'in 1871'], ['31 Feb 1871', 'in February 1871'], ['1871?', 'around 1871']]) assert.equal(readDate(a)?.text, b, a);
  assert.equal(readDate('unknown'), null); assert.deepEqual(ageAt(readDate('5 Aug 1871'), readDate('4 Aug 1900')), { n: 28, exact: true }); assert.equal(ageAt(readDate('abt 1871'), readDate('1900')), null);
  assert.equal(inPlace('Tarnby, , Westshire, Northland (now Southland)'), 'in Tarnby, Westshire, Northland'); assert.equal(inPlace('At sea'), 'at sea'); assert.equal(inPlace('?'), ''); assert.ok(words('王小明出生于一八八八年') > 3);
});
test('the importer’s own sentences are never quoted as if somebody wrote them', () => {
  const one = bio => film({ config: { heart: ['a'], now: 2026 }, people: [person('a', 'Ada Quill', { birth: '1866', death: '1930', bio }), person('c', 'Cleo Quill', { birth: '1890', death: '1950', parents: ['a'] })] }).chapters.find(c => c.kind === 'words');
  for (const bio of ['Work in the records: railway porter.', 'Christened on 12 Feb 1869, St. Olave, Kaldvik.', 'Also recorded as Ada Quill Jr. Work in the records: baker, cook. Arrived in 1888, Port Ellery.', 'Baptized before 1870. The records also name Dov Marsh as a parent.']) assert.equal(one(bio), undefined, bio);
  const c = one('Work in the records: baker. She kept bees, a diary, and a lamp in the window. Arrived in 1888, Port Ellery.'); assert.equal(c.quotes[0].text, 'She kept bees, a diary, and a lamp in the window.'); assert.doesNotMatch(c.lines.join(' '), /Somebody took the trouble/);
  assert.equal(one('Arrived in Tarnby with nothing but a fiddle.').quotes[0].text, 'Arrived in Tarnby with nothing but a fiddle.');
});
test('the film takes nobody living away, and says only what is true', () => {
  assert.ok(!film(FAMILIES['five, all living']).chapters.some(c => c.kind === 'dark'));
  for (const raw of Object.values(FAMILIES)) { const says = whole(film(raw)); assert.doesNotMatch(says, /had never been born|are living now|are alive today|are still out there/); }
  const small = whole(film(FAMILIES['one parent, one heart'])); assert.doesNotMatch(small, /Two long lines|a crowd/);
  // the earliest year counts, also when it is not exact
  const old = whole(film({ config: { heart: ['a'], now: 2026 }, people: [person('g', 'Gus Quill', { birth: 'between 1781 and 1782', death: '1850' }), person('f', 'Finn Quill', { birth: '1810', death: '1880', parents: ['g'] }), person('h', 'Hetty Oakes', { birth: '5 May 1786', death: '1850' }), person('m', 'Mo Oakes', { birth: '1812', death: '1890', parents: ['h'] }), person('a', 'Ada Quill', { birth: '1840', death: '1900', parents: ['f', 'm'] })] })); assert.match(old, /going back to about 1781/);
});
test('a hand-written film with the wrong kind of thing in it is mended', () => {
  const t = prepare(FAMILIES.forty), a = t.config.heart[0], [c] = mendStory({ chapters: [{ id: 5, title: { a: 1 }, lines: ['Hello.'], photos: 'g', quote: 'x', quotes: 'y', see: { 0: 'x', 1: [a] }, acts: 'dark', hold: { 0: 'long' }, dark: 'x', ring: [a, 'nobody'], when: 1900 }] }, t).chapters;
  assert.equal(c.id, '5'); assert.equal(c.title, 'Chapter 1'); assert.deepEqual(c.photos, []); assert.deepEqual(c.quotes, []); assert.deepEqual(c.see, { 1: [a] }); assert.deepEqual(c.ring, [a]); assert.deepEqual(c.dark, []); assert.equal(c.when, '1900');
});
test('a file that hides the living as "Living Tarrant" gives nobody the name Living', () => {
  const l = (id, name, o = {}) => person(id, name, {living: true, ...o}), {chapters} = film({config: {heart: ['a', 'b'], now: 2026}, people: [person('a', 'Joe Tarrant', {sex: 'M', birth: '1930', death: '2001', spouses: [{id: 'b', married: '1955'}]}), person('b', 'Peg Holl', {sex: 'F', birth: '1932', death: '2010'}), l('c', 'Living Tarrant', {parents: ['a', 'b'], spouses: [{id: 'e'}]}), l('d', 'Living Tarrant', {parents: ['a', 'b']}), l('e', 'Living Smith'), l('f', 'Private Tarrant', {parents: ['c', 'e']}), l('g', 'Living Tarrant', {parents: ['c', 'e']})]}), all = chapters.map(text).join('\n');
  assert.doesNotMatch(all, /\bLiving\b|\bPrivate\b/); assert.ok(!chapters.some(c => c.kind === 'name'));
  const kept = film({config: {heart: ['a'], now: 2026}, people: [person('a', 'Livingston Hill', {birth: '1850', death: '1900'}), l('b', 'Livia Hill', {parents: ['a']})]}).chapters.map(text).join('\n'); assert.match(kept, /Livingston/); assert.match(kept, /Livia/); // other names are left as they are
});
const PAIR = [person('a', 'Tom Lane', {sex: 'M', birth: '1901', death: '1970', spouses: [{id: 'b', married: '1922'}]}), person('b', 'Ada Moss', {sex: 'F', birth: '1903', death: '1980'})], hid = (id, name = 'Living', o = {}) => person(id, name, {living: true, ...o}), under = {parents: ['a', 'b']};
test('a name the family chose not to show is not called lost', () => {
  for (const name of ['Living', 'Private', 'Living /Tarrant/']) {
    const one = whole(film({config: {heart: ['x', 'b'], now: 2026}, people: [person('b', 'Ruth Quill', {sex: 'F', birth: '1925', death: '2012', spouses: [{id: 'x'}]}), hid('x', name, {sex: 'M'}), hid('c', name, {parents: ['x', 'b']}), hid('d', name, {parents: ['x', 'b']})]}));
    assert.doesNotMatch(one, /is lost|are lost|\bLiving\b|\bPrivate\b/); assert.match(one, /Ruth Quill and someone whose name is not shown here/); assert.match(one, /^The heart of the tree$/m); assert.match(one, /^Two people whose names are not shown here\.$/m);
    // the heart is living, and the parents have died
    const two = whole(film({config: {heart: ['x', 'y'], now: 2026}, people: [...PAIR, hid('x', name, {...under, spouses: [{id: 'y'}]}), hid('y', name), hid('c', name, {parents: ['x', 'y']})]})); assert.match(two, /This person’s parents were Tom Lane and Ada Moss\./); assert.doesNotMatch(two, /here’s|is lost|no this person|[.] (someone|two people)/);
  }
  assert.match(whole(film({config: {heart: ['x'], now: 2026}, people: [person('x', 'Unknown', {birth: '1850', death: '1900'}), person('y', 'Ada Hill', {parents: ['x'], birth: '1880', death: '1950'})]})), /[Ss]omeone whose name is lost/);
});
test('in a family called Son, nobody is taken for a son', () => {
  for (const first of [true, undefined]) for (const second of [true, false]) { const p = (id, name, sex, o) => person(id, name, {sex, familyFirst: first, ...o}), up = {parents: second ? ['a', 'b'] : ['a']}, t = whole(film({config: {heart: ['a', 'b'], now: 2026}, people: [p('a', 'Son Dae-jung', 'M', {birth: '1901', death: '1970', spouses: [{id: 'b'}]}), p('b', 'Kim Soon-ja', 'F', {birth: '1903', death: '1980'}), p('c', 'Son Mi-rae', 'F', {...up, birth: '1924', death: '1925'}), p('d', 'Son Eun-ji', 'F', {...up, death: '1950'}), p('e', 'Son Yu-na', 'F', {...up, death: '1960'}), p('f', 'Son Baby', 'U', {...up, birth: '1930', death: '1930'})]}));
    assert.doesNotMatch(t, /\bsons\b|a son\b/); if (second) assert.match(t, /Son Mi-rae was born in 1924/); if (second) assert.match(t, /Son Eun-ji, Son Yu-na and a baby|Son Eun-ji, Son Yu-na, Son Mi-rae and a baby|Son Mi-rae, Son Eun-ji, Son Yu-na and a baby/); }
});
test('Stillborn, Baby and Infant Son are not told as names', () => {
  const of = (...kids) => film({config: {heart: ['a', 'b'], now: 2026}, people: [...PAIR, ...kids]}), kid = (id, name, birth = '', death = '', o = {}) => person(id, name, {...under, birth, death, ...o});
  for (const n of ['Stillborn Lane', 'Baby Lane', 'Infant Son /Lane/', 'Baby Girl Lane', 'Unnamed Infant Lane', 'Daughter Lane', 'Stillborn']) { const f = of(kid('c', n, '1924', '1924'), hid('d', 'Bo Lane', under)), t = whole(f), c = f.chapters.find(c => c.id === 'not-forgotten'); assert.match(t, /^Bo and a baby\.$/m, n); assert.equal(c.lines[0], 'A baby came in 1924, and is remembered here.'); assert.doesNotMatch(t, /Stillborn|Infant|Baby|Daughter|Say the name|^For /m, n); }
  const three = whole(of(...['1922', '1924', '1926'].map((y, i) => kid('s' + i, 'Stillborn Lane', y, y)))); assert.match(three, /^Three babies\.$/m);
  assert.match(whole(of(kid('c', 'Stillborn John Lane', '1924', '1924'))), /^John came in 1924, and is remembered here\.$/m); assert.match(whole(of(kid('c', 'Son Lane'), kid('d', 'Bo Lane'))), /^Bo and a son\.$/m); // with no dates, nobody knows how old he was
  for (const n of ['Stillborn Twin Lane', 'Stillborn Twin 1 Lane', 'No Name Lane', 'Newborn Lane', 'Male Infant Lane', 'Still Born Lane', 'Stillborn Son of Tom Lane', 'Stillborn de la Cruz', 'Stillborn Van Dyke', 'Stillborn Moss Lane']) assert.match(whole(of(kid('c', n, '1924', '1924'), kid('d', 'Bo Lane'))), /^Bo and a baby\.$/m, n);
  // a last name of two words is not half a first name. When nobody can tell, both words are said
  const two = (n, pa, ma, o = {}) => whole(film({config: {heart: ['a', 'b'], now: 2026}, people: [{...PAIR[0], name: pa}, {...PAIR[1], name: ma}, kid('c', n, '1924', '1924', o), kid('d', 'Bo Lane')]}));
  for (const [n, pa, ma] of [['Stillborn García López', 'José García Ruiz', 'Ana López Vidal'], ['Stillborn García López', 'José García Ruiz', 'Ana López'], ['Stillborn Garrow Pell', 'Ewan Pell', 'Isla Garrow'], ['Baby Girl Silva Costa', 'João Alves Costa', 'Maria Sousa Silva']]) assert.match(two(n, pa, ma), /^Bo and a baby\.$/m, n);
  assert.match(two('Stillborn Garrow Pell', 'Ewan Pell', 'Isla Pell'), /^Garrow Pell came in 1924/m); assert.match(two('Stillborn Garrow Pell', 'Ewan Pell', 'Isla Pell', {parents: ['a', 'b']}), /^Garrow Pell and Bo\.$/m);
  for (const [n, pa, ma, say] of [['Infant William Lane', 'George William Lane', 'Ada Moss', 'William'], ['Infant Ann Lane', 'Tom Lane', 'Mary Ann Moss', 'Ann'], ['Infant John Lane', 'John Lane', 'Ada Moss', 'John'], ['Infant Son Ben Lane', 'Tom Lane', 'Ada Moss', 'Ben'], ['Infant Luz García López', 'José García', 'Ana López', 'Luz']]) assert.match(two(n, pa, ma), new RegExp('^' + say + ' and Bo\\.$', 'm'), n);
  // a first name that a parent has too is still the child's own
  for (const [n, pa, ma, say] of [['Infant Luis García López', 'José Luis García Ruiz', 'Ana López Vidal', 'Luis'], ['Infant Jón Ólafsson', 'Ólafur Jón Sigurðsson', 'Ada Moss', 'Jón'], ['Infant Omar Khalid', 'Khalid Omar Saleh', 'Ada Moss', 'Omar'], ['Stillborn William Lane', 'George William', 'Ada Moss', 'William']]) assert.match(two(n, pa, ma), new RegExp('^' + say + '( \\S+)* and Bo\\.$', 'm'), n);
  // names, also when they look like such a word
  for (const [n, o] of [['Son Lane', {birth: '1924', death: '1990'}], ['Baby Lane', {birth: '1924', death: '1999'}], ['Boyd Lane', {birth: '1924', death: '1924'}], ['Julia Child', {birth: '1924', death: '1925'}], ['Sonny Lane', {}], ['Infanta Lane', {}], ['Son Nguyen', {living: true}], ['Girlie Lane', {}]]) assert.match(whole(of(kid('c', n, '', '', o), kid('d', 'Bo Lane'))), new RegExp('\\b' + n.split(' ')[0] + '\\b'), n);
});

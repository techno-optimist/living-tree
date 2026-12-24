// The journeys worked out from birthplaces. Every family here is invented. Run with: node --test test/journeys.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.__TREE__ = { config: { heart: ['a'], now: 2026 }, people: [{ id: 'a', name: 'Ada Quill' }] };
const { workOut, mendJourneys, wayBetween } = await import('../src/journeys/auto.js'), { prepare } = await import('../src/tree.js'), { locate } = await import('../src/journeys/places.js'), { km, ground, between } = await import('../src/journeys/sea.js');
const person = (id, name, birth, birthPlace = '', parents = [], more = {}) => ({ id, name, sex: 'U', birth: birth ? String(birth) : '', death: birth ? String((parseInt(String(birth).match(/\d{4}/)) || 1900) + 60) : '', birthPlace, parents, spouses: [], living: false, ...more });
const run = (people, config = {}, more = {}) => { const tree = prepare(JSON.parse(JSON.stringify({ config: { heart: [people.at(-1).id], now: 2026, ...config }, people, ...more }))); const J = workOut(tree); sound(J, tree); return J; };
// true of every answer, for any family
function sound(J, tree) {
  assert.ok(J.journeys.length <= 12); assert.equal(new Set(J.journeys.map(j => j.id)).size, J.journeys.length); const by = new Map(tree.people.map(p => [p.id, p]));
  for (const p of Object.values(J.places)) assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 181);
  for (const j of J.journeys) { assert.ok(j.path.length > 1 && j.path.every(k => J.places[k])); assert.ok(j.year > 0 && j.yearEnd >= j.year); assert.ok(j.who.length); assert.doesNotMatch(j.line + j.title + j.note, /undefined|null|NaN/); for (const id of j.who) assert.ok(!by.get(id).living); for (const m of Object.values(j.by)) assert.ok(['ship', 'steamer', 'wagon', 'walk', 'train', 'car', 'plane'].includes(m)); }
  for (const b of J.births) assert.ok(!by.get(b.id).living);
}
const move = (from, to, y0, y1) => run([person('p', 'Ada Quill', y0, from), person('c', 'Bram Quill', y1, to, ['p'])]);

test('one move, in honest words', () => { const [j] = move('Galway, Ireland', 'New York, New York', 1825, 1852).journeys; assert.equal(j.year, 1825); assert.equal(j.yearEnd, 1852); assert.match(j.line, /^Between 1825 and 1852, Ada Quill moved from Galway, Ireland to New York/); assert.equal(j.mode, 'ship'); assert.equal(j.route, 'guess'); assert.deepEqual(j.who, ['p']); });
test('children born in two places show when the family moved', () => { const [j] = run([person('m', 'Ada Quill', 1820, 'Bristol, England'), person('f', 'Bram Quill', 1818, 'Bristol, England'), person('k1', 'Cleo Quill', 1845, 'Bristol, England', ['m', 'f']), person('k2', 'Dov Quill', 1852, 'Boston, Massachusetts', ['m', 'f'])]).journeys; assert.match(j.line, /^Between 1845 and 1852 the family moved from Bristol, England to Boston, Massachusetts\./); assert.ok(j.who.includes('m') && j.who.includes('f')); });
test('steps on one line are joined', () => { const J = run([person('a', 'Ada Quill', 1800, 'Bergen, Norway'), person('b', 'Bram Quill', 1828, 'Liverpool, England', ['a']), person('c', 'Cleo Quill', 1856, 'Chicago, Illinois', ['b']), person('d', 'Dov Quill', 1882, 'Denver, Colorado', ['c'])]).journeys; assert.equal(J.length, 1); assert.equal(J[0].title, 'From Bergen to Denver'); assert.match(J[0].line, /Bram Quill, born there in 1828, moved on to Chicago by 1856\./); });
test('people who made the same move share it', () => { const J = run([person('a', 'Ada Quill', 1820, 'Cork, Ireland'), person('b', 'Bram Oakes', 1822, 'Cork, Ireland'), person('c', 'Cleo Quill', 1850, 'Boston, Massachusetts', ['a']), person('d', 'Dov Oakes', 1851, 'Boston, Massachusetts', ['b']), person('e', 'Edda Quill', 1880, 'Boston, Massachusetts', ['c', 'd'])]).journeys; assert.equal(J.length, 1); assert.deepEqual(J[0].who.slice().sort(), ['a', 'b']); });
test('short hops and vague places are not journeys', () => { assert.equal(move('Dublin, Ireland', 'Kildare, Ireland', 1800, 1830).journeys.length, 0); assert.equal(move('Ireland', 'Cork, Ireland', 1800, 1830).journeys.length, 0); assert.equal(move('Qwertyville', 'Cork, Ireland', 1800, 1830).journeys.length, 0); });
test('living people give nothing away', () => {
  const J = run([person('p', 'Ada Quill', 1930, 'Lagos, Nigeria'), person('c', 'Bram Quill', 1960, 'London, England', ['p'], { living: true, death: '' })]); assert.equal(J.journeys.length, 0); assert.deepEqual(J.births.map(b => b.id), ['p']);
  const K = run([person('p', 'Ada Quill', 1930, 'Lagos, Nigeria', [], { death: '', living: undefined }), person('c', 'Bram Quill', 1960, 'London, England', ['p'], { death: '', living: undefined })]); assert.equal(K.births.length, 0); assert.equal(K.journeys.length, 0); // no word of a death, so perhaps living
  assert.doesNotMatch(JSON.stringify(run([person('p', 'Ada Quill', 1930, 'Lagos, Nigeria'), person('q', 'Bram Quill', 1955, 'London, England', ['p']), person('c', 'Zelda Quill', 1957, 'Paris, France', ['p'], { living: true })])), /Zelda|1957/);
});
test('no dates: it says so, and never makes one up', () => { const J = run([person('p', 'Ada Quill', '', 'Palermo, Italy'), person('c', 'Bram Quill', '', 'Buenos Aires, Argentina', ['p'])], { heart: ['c'] }); assert.equal(J.journeys.length, 1); for (const j of J.journeys) { assert.doesNotMatch(j.line, /\d{4}/); assert.ok(j.loose); assert.equal(j.certain, false); } });

const ROADS = [['Galway, Ireland', 'New York, New York', 1840, ['ship']], ['Taishan, Guangdong, China', 'San Francisco, California', 1870, ['steamer']], ['Lagos, Nigeria', 'London, England', 1930, ['steamer']], ['Agrigento, Sicily, Italy', 'Buenos Aires, Argentina', 1895, ['steamer']], ['Jalandhar, Punjab, India', 'Nairobi, Kenya', 1900, ['train', 'steamer']], ['Kyiv, Ukraine', 'Warsaw, Poland', 1885, ['train']], ['Boston, Massachusetts', 'Chicago, Illinois', 1835, ['wagon']], ['Leeds, England', 'Dunedin, New Zealand', 1850, ['ship']], ['Suva, Fiji', 'Vancouver, British Columbia', 1910, ['steamer']], ['Mumbai, India', 'Durban, South Africa', 1890, ['steamer']], ['Manila, Philippines', 'Honolulu, Hawaii', 1920, ['steamer']], ['Berlin, Germany', 'Cape Town, South Africa', 1840, ['ship']], ['Milan, Italy', 'Toronto, Ontario, Canada', 1972, ['plane']], ['Oslo, Norway', 'Reykjavik, Iceland', 1800, ['ship']], ['Beirut, Lebanon', 'Sydney, New South Wales, Australia', 1905, ['steamer']]];
for (const [a, b, year, need] of ROADS) test('a sensible way from ' + a + ' to ' + b, () => {
  const A = locate(a), B = locate(b), w = wayBetween(A, B, year), line = [A, ...w.pts, B], modes = Object.values(w.by); for (const m of need) assert.ok(modes.includes(m), modes.join()); let mode = '', all = 0, over = 0;
  for (let i = 1; i < line.length; i++) { mode = w.by[i - 1] || mode; if (mode !== 'ship' && mode !== 'steamer') continue; const p = [line[i - 1].lat, line[i - 1].lon], q = [line[i].lat, line[i].lon], n = Math.ceil(km(p, q) / 6); for (let k = 1; k < n; k++) { all++; if (ground(...between(p, q, k / n))) over++; } } assert.ok(!all || over / all < .04, (over / all * 100).toFixed(1) + '% over land');
});

test('hard families do not break it', () => {
  assert.deepEqual(run([person('a', 'Ada Quill', '')]).journeys, []); run([person('a', '王小明', 1880, '广州, 中国'), person('b', 'فاطمة', 1905, 'Singapore', ['a'])]);
  run([person('a', 'Ada', 1900, 'Rome, Italy', ['c']), person('b', 'Bram', 1930, 'Paris, France', ['a']), person('c', 'Cleo', 1960, 'Lima, Peru', ['b'])]); run([person('a', 'Ada', 1004, 'York, England'), person('b', 'Bram', 1040, 'Bergen, Norway', ['a'])]);
  run([person('a', '', 1850, 'Cork, Ireland'), person('b', '???', 1880, 'Chicago, Illinois', ['a'])]); run([person('a', 'Ada', 'abt 1850', 'of <Cork>, Ireland'), person('b', 'Bram', 'bet 1870 and 1880', 'prob. Chicago, Illinois?', ['a'])]);
});
test('five thousand people in good time', () => {
  const towns = ['Cork, Ireland', 'Leeds, England', 'Boston, Massachusetts', 'Chicago, Illinois', 'Sydney, New South Wales', 'Mumbai, India', 'Nairobi, Kenya', 'Lima, Peru', 'Kyiv, Ukraine', 'Osaka, Japan', '', 'Somewhere'], people = []; let s = 5; const rnd = n => (s = s * 16807 % 2147483647) % n;
  for (let i = 0; i < 5000; i++) people.push(person('p' + i, 'Person ' + String.fromCharCode(65 + i % 26), 1900 - Math.floor(Math.log2(i + 1)) * 26, towns[rnd(towns.length)], 2 * i + 2 < 5000 ? ['p' + (2 * i + 1), 'p' + (2 * i + 2)] : []));
  const c0 = process.cpuUsage(), J = run(people, { heart: ['p0'] }), c = process.cpuUsage(c0), ms = (c.user + c.system) / 1000; assert.ok(J.journeys.length > 5); assert.ok(ms < 4000, ms.toFixed(0) + ' ms'); assert.ok(new Set(J.journeys.map(j => j.title)).size > J.journeys.length * .7, 'too much alike');
});
test('journeys that came with the tree are kept, and slips in them are mended', () => {
  const tree = prepare({ config: { heart: ['a'], now: 2026 }, people: [person('a', 'Ada Quill', 1850, 'Cork, Ireland')] });
  const J = mendJourneys({ places: { x: { name: 'Here', lat: 10, lon: 20 }, y: { name: 'There', lat: '30', lon: '-40' }, bad: { lat: null, lon: 3 } }, journeys: [{ id: 'one', title: 'A trip', year: 1870, who: ['a', 'nobody'], mode: 'ship', path: ['x', 'bad', 'y'] }, { path: ['x'] }, null, { id: 'one', path: ['y', 'x'] }] }, tree);
  assert.equal(J.journeys.length, 2); assert.deepEqual(J.journeys[0].path, ['x', 'y']); assert.deepEqual(J.journeys[0].who, ['a']); assert.notEqual(J.journeys[1].id, 'one'); assert.equal(J.births.length, 1); assert.deepEqual(mendJourneys({}, tree).journeys, []);
  const two = prepare({ config: { heart: ['a'], now: 2026 }, people: [person('a', 'Ada Quill', 1990, '', [], { living: true, death: '' })] }); assert.equal(mendJourneys({ places: { x: { name: 'Here', lat: 10, lon: 20 }, y: { name: 'There', lat: 30, lon: 40 } }, journeys: [{ id: 'q', year: 2015, who: ['a'], path: ['x', 'y'] }] }, two).journeys.length, 0);
});

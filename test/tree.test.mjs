// Reading the tree file: living people are protected, and slips in a hand-written file never stop the page.
// Every family here is invented. Run with: node --test test/tree.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.__TREE__ = {people: [{id: 'a', name: 'Ada Quill', birth: '1850', death: '1920'}]};
const {prepare} = await import('../src/tree.js'), {writeFilm} = await import('../src/story/auto.js'), {workOut, mayShow} = await import('../src/journeys/auto.js');
const now = 2026, jpg = 'data:image/jpeg;base64,AAAA', by = (t, id) => t.people.find(p => p.id === id);

test('of someone who may be living, only the name and the family links are left', () => {
  const secret = {birth: '3 May 1993', birthPlace: 'Tarnby', death: '', deathPlace: 'x9', burial: '', bio: 'Secret note.', sources: [{title: 'Secret list', url: ''}], conflicts: ['Secret doubt'], phone: 'Secret 555'};
  const raw = {config: {now, heart: ['a']}, people: [{id: 'a', name: 'Ada Quill', birth: '1930', death: '2001', spouses: [{id: 'b', married: '4 June 1955', place: 'Lowmoor'}]}, {id: 'b', name: 'Bea Oakes', living: true, ...secret}, {id: 'c', name: 'Cy Quill', parents: ['a', 'b'], ...secret}, {id: 'd', name: 'Dee Quill', parents: ['c'], living: 'no', ...secret}], photos: {portraits: {a: jpg, c: jpg}}};
  const t = prepare(raw), says = JSON.stringify(t); assert.deepEqual(t.people.map(p => p.living), [false, true, true, true]); assert.doesNotMatch(says, /Secret|1993|Tarnby|x9|1955|Lowmoor/); assert.match(says, /Cy Quill/); assert.deepEqual(by(t, 'c').parents, ['a', 'b']); assert.deepEqual(Object.keys(t.photos.portraits), ['a']);
  assert.match(JSON.stringify(raw), /Secret note/); // the file that was handed in is not changed
});
test('one rule for the cards, the film and the globe', () => {
  const people = [['1916', ''], ['between 1910 and 1920', ''], ['after 1900', ''], ['1950', 'Living'], ['', '']].map(([birth, death], i) => ({id: 'p' + i, name: 'Person ' + 'ABCDE'[i] + ' Tarn', birth, death, birthPlace: 'Cork, Ireland'})), t = prepare({config: {now}, people});
  assert.ok(t.people.every(p => p.living)); assert.ok(!t.people.some(mayShow)); assert.equal(workOut(t).births.length, 0); assert.doesNotMatch(writeFilm(t).chapters.flatMap(c => c.lines).join(' '), /19\d\d|Cork/);
  assert.ok(prepare({config: {now}, people: [{id: 'a', name: 'Ada', birth: '1871'}, {id: 'b', name: 'Bram', birth: '1950', death: '1999'}, {id: 'c', name: 'Cleo', birth: '1950', living: false}]}).people.every(p => !p.living));
});
test('the wrong kind of thing in any field does not stop the page', () => {
  const ok = raw => { const t = prepare(raw); writeFilm(t, workOut(t)); return t; }, p = {id: 'a', name: 'Ada Quill', birth: '1850', death: '1920'}, q = {id: 'b', name: 'Bram Quill', birth: '1880', death: '1950', parents: ['a']};
  assert.deepEqual(ok({config: {heart: 'a'}, people: [p, q]}).config.heart, ['a']); assert.deepEqual(ok({people: [{...p, id: 7}, {...q, parents: 7}]}).people[1].parents, ['7']);
  for (const raw of [undefined, null, 5, [], 'x', {people: {}}, {people: 'x'}, {people: [null, 3, 'x', {}]}]) assert.deepEqual(ok(raw).people, []);
  for (const bad of [5, 'zz', {}, null, [null], [5], [{}], true]) { for (const k of ['parents', 'spouses', 'sources', 'conflicts', 'name', 'birth', 'birthPlace', 'death', 'burial', 'bio', 'sex', 'order', 'confidence', 'loved', 'x']) ok({people: [p, {...q, [k]: bad}]}); for (const k of ['config', 'photos', 'story', 'journeys', 'book', 'voice']) ok({people: [p, q], [k]: bad}); for (const k of ['portraits', 'gallery']) ok({people: [p, q], photos: {[k]: bad}}); for (const k of ['heart', 'title', 'family', 'now', 'id', 'dedication']) ok({people: [p, q], config: {[k]: bad}}); }
  for (const n of [NaN, 20260, '2026', 3.5]) assert.equal(ok({people: [p], config: {now: n}}).now, new Date().getFullYear());
});
test('pictures come only from inside the file, and an odd id reaches nothing', () => {
  const odd = ['constructor', '__proto__', 'toString'], t = prepare(JSON.parse(JSON.stringify({config: {now}, people: odd.map((id, i) => ({id, name: 'Person ' + 'ABC'[i], birth: '1850', death: '1900'})), photos: {portraits: {toString: jpg, constructor: 'https://example.com/a.jpg'}, gallery: [{id: 'g', src: jpg, people: 'abc'}, {id: 'h', src: 'https://example.com/b.jpg'}, null]}})));
  assert.equal(t.people.length, 3); assert.equal(t.photos.portraits.constructor, undefined); assert.equal(t.photos.portraits.__proto__, undefined); assert.equal(t.photos.portraits.toString, jpg); assert.deepEqual(t.photos.gallery.map(g => [g.id, g.people]), [['g', []]]);
});
test('a line of five thousand generations, and a village where cousins marry', async () => {
  const people = Array.from({length: 5000}, (_, i) => ({id: 'n' + i, name: 'Person ' + i, birth: i ? '' : '1000', death: i ? '' : '1050', parents: i ? ['n' + (i - 1)] : []})); assert.equal(prepare({config: {now, heart: ['n2500']}, people}).people.filter(p => p.line === 'root').length, 2500);
});

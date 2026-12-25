// Marriages, homes and names as the records tell them: ended, never, silent, step, foster, family name first. Everyone here is invented.
import test from 'node:test';
import assert from 'node:assert/strict';

const p = (id, name, sex, more = {}) => ({id, name, sex, birth: '1850', death: '1910', parents: [], spouses: [], living: false, ...more});
globalThis.__TREE__ = {config: {heart: ['hal', 'edie'], now: 2026}, people: [
  p('hal', 'Hal Tarn', 'M', {spouses: [{id: 'edie', married: 'after 1870'}]}), p('edie', 'Edie Marsh', 'F'), p('bo', 'Bo Tarn', 'F', {parents: ['hal', 'edie'], birth: '1875'}),
  p('ned', 'Ned Crisp', 'M', {parents: ['hal', 'edie'], via: {hal: 'foster', edie: 'foster'}, birth: '1876'}), p('ivo', 'Ivo Crisp', 'M', {parents: ['hal', 'edie'], via: {hal: 'foster', edie: 'foster'}, birth: '1877'}), p('van', 'Van Hoole', 'M', {parents: ['hal', 'edie'], via: {hal: 'step'}, birth: '1869'}), p('wyn', 'Wyn Pell', 'F', {parents: ['hal'], via: {hal: 'guardian', nobody: 'step'}}), p('kit', 'Kit Crisp', 'U', {parents: ['ned'], birth: '1899'}),
  p('fred', 'Fred Dray', 'M', {spouses: [{id: 'joan'}]}), p('joan', 'Joan Kerr', 'F', {}), p('ivor', 'Ivor Pell', 'M', {spouses: [{id: 'maud', wed: false}]}), p('maud', 'Maud Strand', 'F', {spouses: [{id: 'ivor'}]}), p('una', 'Una Pell', 'F', {parents: ['ivor', 'maud']}),
  p('ray', 'Ray Oakes', 'M', {spouses: [{id: 'vera', married: '1890', ended: true}, {id: 'sue', wed: true}]}), p('vera', 'Vera Lind', 'F', {spouses: [{id: 'ray'}]}), p('sue', 'Sue Bly', 'F'), p('ann', 'Ann Fenn', 'F', {spouses: [{id: 'bea'}]}), p('bea', 'Bea Moss', 'F'), p('lee', 'Lee Fenn', 'U', {parents: ['ann', 'bea']}),
  p('dan', 'Dan Webb', 'M', {living: true, spouses: [{id: 'amy', ended: true}, {id: 'joy', wed: true}], via: {hal: 'step'}, parents: ['hal']}), p('amy', 'Amy Coe', 'F', {living: true}), p('joy', 'Joy Lamb', 'F', {living: true}), p('sam', 'Sam Webb', 'M', {living: true, parents: ['dan', 'joy']}),
  p('lan', 'Phạm Ngọc Lan', 'F', {familyFirst: true, bio: 'Also recorded as Lan Hoa, Mrs. Đỗ. Work in the records: weaver.'}), p('agnes', 'Agnes Dorn', 'F', {bio: 'Also recorded as Nessie, Agnes St. Clair Vell, Granny Bun. She kept bees.'}), p('liv', 'Liv Holm', 'F', {living: true, bio: 'Also recorded as Peggy.'})]};
const {TREE, prepare, shortDate} = await import('../src/tree.js'), {relation, bond, stepWord, firstName} = await import('../src/kin.js'), {yearsLabel, BY_ID} = await import('../src/data.js');
globalThis.document = {getElementById: () => null}; globalThis.localStorage = {getItem: () => null}; // enough of a page for the words on the cards
const {find} = await import('../src/ui/search.js'), {toBoth, age} = await import('../src/ui/facts.js'), {writeFilm} = await import('../src/story/auto.js'), {alsoNamed} = await import('../src/story/words.js');
const text = (a, b) => relation(a, b).text, film = (people, config = {}) => writeFilm(prepare({config: {heart: ['a', 'b'], now: 2026, ...config}, people})).chapters.flatMap(c => [c.title, ...c.lines]).join('\n');

test('husband, partner, or neither said: only what the records say', () => {
  assert.equal(bond('hal', 'edie'), 'wed'); assert.equal(text('hal', 'edie'), 'husband'); assert.equal(bond('joan', 'fred'), ''); assert.equal(text('fred', 'joan'), 'husband or partner'); assert.equal(text('ann', 'bea'), 'wife or partner');
  assert.equal(bond('maud', 'ivor'), 'not'); assert.equal(relation('ivor', 'maud').sentence, 'Ivor Pell is Maud Strand’s partner.'); assert.equal(bond('vera', 'ray'), 'ended'); assert.equal(text('vera', 'ray'), 'former wife'); assert.equal(relation('sue', 'ray').sentence, 'Sue Bly married Ray Oakes.');
  assert.equal(stepWord('ray', 'vera'), 'his former wife');
});
test('of the living, no marriage and no home is ever described', () => {
  const says = JSON.stringify(TREE.people.filter(p => p.living)); assert.doesNotMatch(says, /ended|"wed"|step/); assert.equal(bond('dan', 'amy'), ''); assert.equal(text('dan', 'hal'), 'son');
  const r = relation('amy', 'sam'); assert.equal(r.sentence, 'Amy Coe became the wife or partner of Sam Webb’s father, Dan Webb.'); assert.doesNotMatch(r.sentence + r.text, /is married/);
});
test('foster children, stepchildren and wards are called what the records call them', () => {
  assert.deepEqual([text('hal', 'ned'), text('ned', 'edie'), text('van', 'hal'), text('hal', 'van'), text('van', 'edie'), text('hal', 'wyn'), text('wyn', 'hal')], ['foster father', 'foster son', 'stepson', 'stepfather', 'son', 'guardian', 'ward']);
  assert.deepEqual([text('ned', 'bo'), text('van', 'bo'), text('ned', 'ivo'), text('ned', 'van'), text('van', 'ned'), text('bo', 'wyn'), text('hal', 'kit'), text('bo', 'kit')], ['foster brother', 'half-brother', 'brother or foster brother', 'foster brother', 'foster brother', 'sister, through a guardian', 'foster grandfather', 'aunt, through a foster family']);
  assert.equal(relation('van', 'bo').detail, 'They have one parent in common, Edie Marsh.'); assert.equal(relation('bo', 'kit').detail, ''); assert.equal(relation('ned', 'hal').blood, false); assert.equal(stepWord('hal', 'van'), 'his stepson'); assert.deepEqual(toBoth('ned'), ['Hal and Edie’s foster son']); assert.deepEqual(BY_ID.get('wyn').via, {hal: 'guardian'});
  assert.equal(text('una', 'maud'), 'daughter'); assert.equal(text('ann', 'lee'), 'mother');
});
test('a short date is never surer than the record', () => {
  for (const [a, b] of [['between 1868 and 1872', 'about 1868'], ['about 1805', 'about 1805'], ['after 1890', 'after 1890'], ['until 1890', 'before 1890'], ['12 Mar 1871', '1871'], ['1712/13', '1712/13'], ['1871?', 'about 1871'], ['0923', '923'], ['23 Nov 0955', '955'], ['between 910 and 920', 'about 910'], ['44 BC', '44 BC'], ['1200 BC', '1200 BC'], ['', ''], ['unknown', ''], ['Jan to Mar 1880', '1880']]) assert.equal(shortDate(a), b, a);
  const label = (birth, death) => yearsLabel({birth, death}); assert.equal(label('between 1868 and 1872', 'between 1940 and 1945'), 'about 1868 to about 1940'); assert.equal(label('0923', '23 Nov 0955'), '923 to 955'); assert.equal(label('', 'after 1900'), 'Died after 1900'); assert.equal(label('1880', '1880'), '1880'); assert.equal(label('about 1880', '1880'), 'about 1880'); assert.equal(label('', ''), 'Dates not found'); assert.equal(label('1871', ''), '1871 to ?');
  assert.equal(age({birth: 'between 3 Mar 1868 and 1872', death: '1 Jun 1940'}).exact, false);
  const old = film([p('a', 'Edred Quill', 'M', {birth: '0923', death: '23 Nov 0955'}), p('b', 'Osla Marsh', 'F', {birth: '', death: ''})]); assert.match(old, /born in 923/); assert.doesNotMatch(old, /not in our records|Dates not found/);
});
test('the family name first: nobody is called by it alone', () => {
  assert.equal(firstName(BY_ID.get('lan')), 'Phạm Ngọc Lan'); assert.equal(firstName(BY_ID.get('hal')), 'Hal');
  const says = film([p('a', 'Phạm Văn Đức', 'M', {familyFirst: true, spouses: [{id: 'b'}]}), p('b', 'Lê Thu Hà', 'F', {familyFirst: true}), p('c', 'Phạm Ngọc Lan', 'F', {familyFirst: true, parents: ['a', 'b'], birth: '1880'})]); assert.match(says, /had one child: Phạm Ngọc Lan\./); assert.doesNotMatch(says, /Phạm and Lê|Phạm died|Phạm\./);
  const old = prepare({people: [p('a', 'Nguyễn Văn Đức', 'M'), p('b', 'Nguyễn Ngọc Mai', 'F', {parents: ['a']})]}); assert.equal(old.familyFirst, true); assert.equal(TREE.familyFirst, false); // no mark: seen in the names themselves
});
test('people are found by a nickname or a married name, and the living only by their name', () => {
  assert.deepEqual(alsoNamed(BY_ID.get('agnes').bio), ['Nessie, Agnes St. Clair Vell, Granny Bun']);
  for (const q of ['Nessie', 'bun', 'Agnes Vell', 'Agnes']) assert.equal(find(q)[0], 'agnes', q); assert.deepEqual(find('bees'), []); assert.deepEqual(find('Peggy'), []);
});
test('the film: no wedding that is not written down, and no long marriage that ended', () => {
  const pair = s => [p('a', 'Ada Quill', 'F', {birth: '1840', death: '1920', spouses: [{id: 'b', ...s}]}), p('b', 'Bram Oakes', 'M', {birth: '1841', death: '1921'})]; assert.match(film(pair({})), /found each other/); assert.match(film(pair({wed: true})), /They married\. The day/); assert.match(film(pair({wed: false})), /found each other/); assert.doesNotMatch(film(pair({})), /married/i);
  const long = s => film([...pair({}), p('c', 'Cy Fenn', 'M', {birth: '1840', death: '1915', spouses: [{id: 'd', married: '1860', ...s}]}), p('d', 'Dot Moss', 'F', {birth: '1840', death: '1918'})]); assert.match(long({}), /before one of them died/); assert.doesNotMatch(long({ended: true}), /before one of them died/);
});
test('the film: a foster child has a place, and is not said to be born there', () => {
  const says = film([p('a', 'Hal Tarn', 'M', {spouses: [{id: 'b', wed: true}]}), p('b', 'Edie Marsh', 'F'), p('c', 'Bo Tarn', 'F', {parents: ['a', 'b'], birth: '1875'}), p('d', 'Ned Crisp', 'M', {parents: ['a', 'b'], via: {a: 'foster', b: 'foster'}, birth: '1876'}), p('e', 'Van Hoole', 'M', {parents: ['a'], via: {a: 'step'}, birth: '1870'})]);
  assert.match(says, /There were two children\./); assert.match(says, /One more child belongs here too, beside Hal\./); assert.doesNotMatch(says, /They had|someone else/);
  const up = film([p('a', 'Ned Crisp', 'M', {parents: ['h', 'e'], via: {h: 'foster', e: 'foster'}, birth: '1876'}), p('h', 'Hal Tarn', 'M'), p('e', 'Edie Marsh', 'F')], {heart: ['a']}); assert.match(up, /Ned’s foster father was Hal Tarn, and Ned’s foster mother was Edie Marsh\./); assert.doesNotMatch(up, /parents were|came one/);
});

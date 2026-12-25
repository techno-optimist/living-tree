// What a family can say about a couple, and the homes that the tree will not name. Everyone here is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createWork} from '../src/maker/work.js';
import {parseGedcom} from '../src/import/gedcom.js';
import {readTree} from '../src/import/open.js';

const P = (id, name, sex, o = {}) => ({id, name, sex, birth: '', birthPlace: '', death: '', deathPlace: '', burial: '', parents: [], spouses: [], bio: '', confidence: 'high', sources: [], conflicts: [], x: {dead: true}, ...o}), json = v => JSON.parse(JSON.stringify(v));
const typedIn = people => { const w = createWork(); w.begin({kind: 'typed', people, first: 'new-1', title: '', families: 0, problems: [], config: {}}); return w; }, saved = w => json(w.compose().raw), of = (raw, name) => raw.people.find(p => p.name === name), change = raw => { const w = createWork(); w.begin({...readTree(json(raw)), kind: 'own', trust: true}); return w; };
const four = () => typedIn([P('new-1', 'Eve Marlow', 'F', {living: true, parents: ['new-2', 'new-3'], x: {}}), P('new-2', 'Dan Marlow', 'M', {living: true, parents: ['new-4', 'new-5'], x: {}, spouses: [{id: 'new-3'}]}), P('new-3', 'Joan Pike', 'F', {spouses: [{id: 'new-2'}]}), P('new-4', 'Sid Marlow', 'M', {spouses: [{id: 'new-5'}]}), P('new-5', 'Nell Ash', 'F')]); // the link stands on one side only
const ged = async (...s) => ({kind: 'gedcom', ...await parseGedcom('0 HEAD\n1 GEDC\n2 VERS 5.5.1\n' + s.join('\n') + '\n0 TRLR\n')}), who = (x, n, sex, b, d, more = '') => '0 @' + x + '@ INDI\n1 NAME ' + n + '\n1 SEX ' + sex + (b ? '\n1 BIRT\n2 DATE ' + b : '') + (d ? '\n1 DEAT\n2 DATE ' + d : '') + more;

test('a family can say that a couple married, when, that they parted, or that they did not', () => {
  const w = four(), sid = () => of(saved(w), 'Sid Marlow').spouses, nell = () => of(saved(w), 'Nell Ash').spouses, both = more => { assert.deepEqual(sid(), [{id: 'new-5', ...more}]); assert.deepEqual(nell(), [{id: 'new-4', ...more}]); };
  assert.equal(w.bond('new-4', 'new-5'), ''); w.wed('new-4', 'new-5', 'wed'); both({wed: true}); w.wed('new-5', 'new-4', 'wed', '1931'); both({married: '1931', wed: true}); assert.equal(w.bond('new-5', 'new-4'), 'wed');
  w.wed('new-4', 'new-5', 'ended'); both({married: '1931', ended: true, wed: true}); assert.equal(w.bond('new-4', 'new-5'), 'ended'); w.wed('new-4', 'new-5', 'not'); both({wed: false}); w.wed('new-4', 'new-5', ''); assert.deepEqual(sid(), [{id: 'new-5'}]);
  assert.doesNotMatch(JSON.stringify(saved(w)), /1931|"was"/); w.wed('new-4', 'new-5', 'wed'); both({married: '1931', wed: true}); w.wed('new-4', 'new-5', 'wed', ''); both({wed: true}); w.undo(); both({married: '1931', wed: true}); // a wrong touch loses no day
  assert.deepEqual(of(saved(change(saved(w))), 'Sid Marlow').spouses, [{id: 'new-5', married: '1931', wed: true}]);
});
test('two parents of one child are asked about, and nothing is written until the family answers', () => {
  const pair = via => typedIn([P('new-1', 'Greta Ashlock', 'F', {parents: ['new-2', 'new-3'], ...(via && {via})}), P('new-2', 'Josef Ashlock', 'M'), P('new-3', 'Anna Ashlock', 'F')]), w = pair(); assert.deepEqual([w.partners('new-2'), w.partners('new-3'), w.tied('new-2', 'new-3')], [['new-3'], ['new-2'], false]); assert.deepEqual(of(saved(w), 'Josef Ashlock').spouses, []);
  w.wed('new-2', 'new-3', 'wed', '1928'); assert.equal(w.tied('new-3', 'new-2'), true); assert.deepEqual([of(saved(w), 'Josef Ashlock').spouses, of(saved(w), 'Anna Ashlock').spouses], [[{id: 'new-3', married: '1928', wed: true}], [{id: 'new-2', married: '1928', wed: true}]]);
  for (const k of ['step', 'foster', 'guardian']) assert.deepEqual([pair({'new-3': k}).partners('new-2'), pair({'new-3': k}).partners('new-3')], [[], []], k); assert.deepEqual(four().partners('new-5'), ['new-4']); assert.deepEqual(w.partners('new-1'), []); // the link may stand on one side only
});
test('nothing said about a couple is written when one of them may be living', () => {
  const w = four(); w.wed('new-2', 'new-3', 'ended', '1961'); assert.doesNotMatch(JSON.stringify(saved(w)), /1961|ended|"wed"/); w.wed('new-4', 'new-5', 'ended', '1931'); w.set({over: {'new-5': 'living'}}, 'x'); assert.doesNotMatch(JSON.stringify(saved(w)), /1931|ended|"wed"/);
});
test('of two partners, only the one who is meant changes, and nobody changes place', () => {
  const w = typedIn([P('a', 'Per Moss', 'M', {spouses: [{id: 'b', married: '1900', place: 'Bergen'}, {id: 'c'}, {id: 'd'}]}), P('b', 'Ida Holt', 'F'), P('c', 'Una Vale', 'F'), P('d', 'Kit Vane', 'F')]); w.wed('a', 'c', 'not'); assert.deepEqual(of(saved(w), 'Per Moss').spouses, [{id: 'b', married: '1900', place: 'Bergen'}, {id: 'c', wed: false}, {id: 'd'}]); w.wed('b', 'a', 'ended'); assert.deepEqual(of(saved(w), 'Per Moss').spouses[0], {id: 'b', married: '1900', place: 'Bergen', ended: true, wed: true});
});
test('a newer file keeps what the family said about a couple, until it says something itself', async () => {
  const file = marr => ged(who('A', 'Sid /Marlow/', 'M', '1903', '1983'), who('B', 'Nell /Ash/', 'F', '1904', '1984'), who('C', 'Dan /Marlow/', 'M', '1931', '1999'), '0 @F@ FAM\n1 HUSB @A@\n1 WIFE @B@\n1 CHIL @C@' + marr), w = createWork(); w.begin(await file('')); const id = n => w.s.people.find(p => p.name === n).id; w.wed(id('Sid Marlow'), id('Nell Ash'), 'ended', '1930');
  const same = change(saved(w)); same.begin(await file('')); assert.deepEqual(of(saved(same), 'Nell Ash').spouses.map(({id, ...s}) => s), [{married: '1930', ended: true, wed: true}]);
  const other = change(saved(w)); other.begin(await file('\n1 MARR\n2 DATE 1929')); const s = of(saved(other), 'Nell Ash').spouses[0]; assert.deepEqual([s.married, s.ended, s.wed], ['1929', true, true]); assert.deepEqual([other.s.report.parted, other.s.report.wed], [['Sid Marlow and Nell Ash'], []]); // the file has the wedding, and is silent about the parting
  const now = async (how, day, marr) => { w.wed(id('Sid Marlow'), id('Nell Ash'), how, day); const c = change(saved(w)); c.begin(await file(marr)); const {married, ended, wed} = of(saved(c), 'Sid Marlow').spouses[0]; return [married, ended, wed, c.s.report.parted.length, c.s.report.wed.length]; }, M = '\n1 MARR\n2 DATE 1929';
  assert.deepEqual(await now('not', '', M), ['1929', undefined, true, 0, 1]); assert.deepEqual(await now('not', '', M + '\n1 DIV Y'), ['1929', true, true, 0, 1]); assert.deepEqual(await now('ended', '1930', M + '\n1 DIV Y'), ['1929', true, true, 0, 0]); assert.deepEqual(await now('wed', '1930', M), ['1929', undefined, true, 0, 0]); assert.deepEqual(await now('', '', M), ['1929', undefined, true, 0, 0]); assert.deepEqual(await now('not', '', ''), [undefined, undefined, false, 0, 0]);
});
test('another copy that says more about a marriage is named', () => {
  const w = four(), raw = saved(w), sis = change(raw), mine = change(raw); assert.deepEqual(mine.look(readTree(saved(sis))).brings.stay.dates, []); sis.wed('new-4', 'new-5', 'wed', '1931'); assert.deepEqual(mine.look(readTree(saved(sis))).brings.stay.dates, ['Sid Marlow', 'Nell Ash']); assert.deepEqual(sis.look(readTree(raw)).brings.stay.dates, []);
});

const HOMES = [who('1', 'Hugh /Lane/', 'M', '1940', '2015'), who('2', 'Eva /Cole/', 'F', '1942', '2019'), who('3', 'Bea /Lane/', 'F', '1968'), who('4', 'Ike /Moss/', 'M', '1970', '', '\n1 FAMC @F@\n2 PEDI foster'), who('5', 'Vic /Orr/', 'F', '1966', '', '\n1 FAMC @F@\n2 PEDI step'), who('6', 'Ned /Ames/', 'M', '1969', '', '\n1 FAMC @F@\n2 PEDI adopted'), who('7', 'Una /Bell/', 'F', '1964', '2001', '\n1 FAMC @F@\n2 PEDI foster'), who('8', 'Kit /Moss/', 'F', '2001', '', '\n1 FAMC @G@'), '0 @F@ FAM\n1 HUSB @1@\n1 WIFE @2@\n1 CHIL @3@\n1 CHIL @4@\n1 CHIL @5@\n1 CHIL @6@\n1 CHIL @7@', '0 @G@ FAM\n1 HUSB @4@\n1 CHIL @8@'];
test('the family is shown the homes that the tree does not name, and adoption is never among them', async () => {
  const w = createWork(); w.begin(await ged(...HOMES)); assert.deepEqual(w.homes.map(p => w.nameOf(p.id) + ': ' + w.homeOf(p)), ['Ike Moss: foster child of Hugh Lane and Eva Cole', 'Vic Orr: stepchild of Hugh Lane and Eva Cole']); // Una has died, so her card says it. Bea and Ned need no word
  const text = JSON.stringify(saved(w).people.filter(p => p.living)); assert.doesNotMatch(text, /foster|step|adopt|via/); const ike = w.homes[0].id; assert.deepEqual(w.leaveHome(ike).sort(), ['Ike Moss', 'Kit Moss']); assert.equal(of(saved(w), 'Ike Moss'), undefined); assert.deepEqual(w.homes.map(p => w.nameOf(p.id)), ['Vic Orr']); assert.deepEqual(w.leaveHome(ike), []);
  w.undo(); assert.equal(of(saved(w), 'Ike Moss').parents.length, 2); assert.equal(change(saved(w)).homes.length, 0); // the saved file does not know it any more
});
test('somebody who went with a link to a home is asked about when a newer file brings them back', async () => {
  const back = async out => { const w = createWork(); w.begin(await ged(...HOMES)); const id = n => w.s.people.find(p => p.name === n).id; for (const n of out) w.leaveHome(id(n)); const raw = saved(w); if (out.length) assert.doesNotMatch(JSON.stringify(raw), /Ike|Kit/); const c = change(raw); assert.equal(c.homes.length, 0); c.begin(await ged(...HOMES)); return c; };
  const c = await back(['Ike Moss']); assert.equal(c.s.report.taken, true); assert.deepEqual(c.s.report.freshIds.map(c.nameOf).sort(), ['Ike Moss', 'Kit Moss']); assert.deepEqual([c.s.report.homes, c.homes.length], [true, 2]);
  const none = await back([]); assert.deepEqual([none.s.report.taken, none.s.report.freshIds], [false, []]); // nobody was left out
  const w = createWork(); w.begin(await ged(...HOMES)); w.leaveHome(w.homes[0].id); w.undo(); assert.equal(saved(w).config.settled, undefined); w.leaveHome(w.homes[0].id); w.set({scope: 'all'}, 'x'); assert.equal(saved(w).config.settled, undefined); assert.ok(of(saved(w), 'Ike Moss')); // still in the tree, so nothing is written
});
test('only the link to that home goes, and the other parent stays', () => {
  const w = change({people: [{id: 'p1', name: 'Rolf Eng', sex: 'M', death: '2015'}, {id: 'p2', name: 'Ada Holm', sex: 'F', death: '2019'}, {id: 'p3', name: 'Bo Holm', sex: 'M', living: true, parents: ['p1', 'p2'], via: {p1: 'step', p2: 'adopted'}}]}); assert.deepEqual(w.homes.map(p => w.homeOf(p)), ['stepchild of Rolf Eng']); assert.deepEqual(w.leaveHome('p3'), []); assert.deepEqual(of(saved(w), 'Bo Holm').parents, ['p2']);
});
test('notes for the time capsule that name someone living are not promised to be clean', () => {
  const w = four(); w.set({mode: 'living', capsule: [{id: 'note-a', from: 'Eve', text: 'Eve Marlow was here.', date: ''}]}, 'x'); assert.equal(w.compose().named, true); w.set({capsule: [{id: 'note-a', from: 'Me', text: 'The bread is warm.', date: ''}]}, 'x'); assert.equal(w.compose().named, false);
});

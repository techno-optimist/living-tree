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
test('nothing said about a couple is written when one of them may be living', () => {
  const w = four(); w.wed('new-2', 'new-3', 'ended', '1961'); assert.doesNotMatch(JSON.stringify(saved(w)), /1961|ended|"wed"/); w.wed('new-4', 'new-5', 'ended', '1931'); w.set({over: {'new-5': 'living'}}, 'x'); assert.doesNotMatch(JSON.stringify(saved(w)), /1931|ended|"wed"/);
});
test('of two partners, only the one who is meant changes, and nobody changes place', () => {
  const w = typedIn([P('a', 'Per Moss', 'M', {spouses: [{id: 'b', married: '1900', place: 'Bergen'}, {id: 'c'}, {id: 'd'}]}), P('b', 'Ida Holt', 'F'), P('c', 'Una Vale', 'F'), P('d', 'Kit Vane', 'F')]); w.wed('a', 'c', 'not'); assert.deepEqual(of(saved(w), 'Per Moss').spouses, [{id: 'b', married: '1900', place: 'Bergen'}, {id: 'c', wed: false}, {id: 'd'}]); w.wed('b', 'a', 'ended'); assert.deepEqual(of(saved(w), 'Per Moss').spouses[0], {id: 'b', married: '1900', place: 'Bergen', ended: true, wed: true});
});
test('a newer file keeps what the family said about a couple, until it says something itself', async () => {
  const file = marr => ged(who('A', 'Sid /Marlow/', 'M', '1903', '1983'), who('B', 'Nell /Ash/', 'F', '1904', '1984'), who('C', 'Dan /Marlow/', 'M', '1931', '1999'), '0 @F@ FAM\n1 HUSB @A@\n1 WIFE @B@\n1 CHIL @C@' + marr), w = createWork(); w.begin(await file('')); const id = n => w.s.people.find(p => p.name === n).id; w.wed(id('Sid Marlow'), id('Nell Ash'), 'ended', '1930');
  const same = change(saved(w)); same.begin(await file('')); assert.deepEqual(of(saved(same), 'Nell Ash').spouses.map(({id, ...s}) => s), [{married: '1930', ended: true, wed: true}]);
  const other = change(saved(w)); other.begin(await file('\n1 MARR\n2 DATE 1929')); const s = of(saved(other), 'Nell Ash').spouses[0]; assert.deepEqual([s.married, s.ended, s.wed], ['1929', undefined, true]);
});
test('another copy that says more about a marriage is named', () => {
  const w = four(), raw = saved(w), sis = change(raw), mine = change(raw); assert.deepEqual(mine.look(readTree(saved(sis))).brings.stay.dates, []); sis.wed('new-4', 'new-5', 'wed', '1931'); assert.deepEqual(mine.look(readTree(saved(sis))).brings.stay.dates, ['Sid Marlow', 'Nell Ash']); assert.deepEqual(sis.look(readTree(raw)).brings.stay.dates, []);
});

test('notes for the time capsule that name someone living are not promised to be clean', () => {
  const w = four(); w.set({mode: 'living', capsule: [{id: 'note-a', from: 'Eve', text: 'Eve Marlow was here.', date: ''}]}, 'x'); assert.equal(w.compose().named, true); w.set({capsule: [{id: 'note-a', from: 'Me', text: 'The bread is warm.', date: ''}]}, 'x'); assert.equal(w.compose().named, false);
});

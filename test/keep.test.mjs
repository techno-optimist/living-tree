// Never losing or mixing up what a family made: save, open, change, save, open. Everyone here is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGedcom} from '../src/import/gedcom.js';
import {readTree} from '../src/import/open.js';
import {createWork} from '../src/maker/work.js';
import {hash, addedId, place, mergeAdded, readAdded} from '../src/import/added.js';
import {match, judge, bring} from '../src/import/same.js';

const ged = async (people, fams) => ({kind: 'gedcom', ...await parseGedcom('0 HEAD\n1 GEDC\n2 VERS 5.5.1\n' + people.map(([x, name, sex, birth, death, more = '']) => '0 @' + x + '@ INDI\n1 NAME ' + name + '\n1 SEX ' + sex + (birth ? '\n1 BIRT\n2 DATE ' + birth : '') + (death ? '\n1 DEAT\n2 DATE ' + death : '') + more).join('\n') + '\n' + fams.map(([h, w, ...c], i) => '0 @F' + i + '@ FAM' + (h ? '\n1 HUSB @' + h + '@' : '') + (w ? '\n1 WIFE @' + w + '@' : '') + c.map(k => '\n1 CHIL @' + k + '@').join('')).join('\n') + '\n0 TRLR\n')});
const OLD = [['A', 'Bertil /Quillfeather/', 'M', '1840', '1901'], ['B', 'Oda /Marrowby/', 'F', '1844', '1910']], CORE = [['C', 'Arne /Quillfeather/', 'M', '4 MAY 1870', '1940'], ['D', 'Signe /Tolliver/', 'F', '1873', '1951'], ['E', 'Tobias /Quillfeather/', 'M', '1928', '2001'], ['F', 'Greta /Ashlock/', 'F', '1931', '2010'], ['G', 'Nora /Quillfeather/', 'F', '1958', ''], ['H', 'Owen /Quillfeather/', 'M', '1961', '']], FAMS = [['C', 'D', 'E'], ['E', 'F', 'G', 'H']];
const v1 = () => ged(CORE, FAMS), v2 = (more = [], fams = [], core = CORE) => ged([...OLD, ...more, ...core], [['A', 'B', 'C'], ...FAMS, ...fams]), other = () => ged([['A', 'Pascoe /Wetherwax/', 'M', '1880', '1950'], ['B', 'Lettie /Bramblecote/', 'F', '1884', '1960'], ['C', 'Hollis /Wetherwax/', 'M', '1910', '2005']], [['A', 'B', 'C']]);
const json = v => JSON.parse(JSON.stringify(v)), make = (t, set) => { const w = createWork(); w.begin(t); if (set) w.set(set, 'x'); return w; }, idOf = (raw, name) => raw.people.find(p => p.name === name)?.id, nameOf = (raw, id) => raw.people.find(p => p.id === id)?.name;
// a page: the tree in it, and what a browser remembers for it
const open = (raw, drawer = {people: [], notes: [], gone: []}, inside = {people: [], notes: [], gone: []}) => { const has = new Set(raw.people.map(p => p.id)), all = mergeAdded(readAdded(inside), readAdded(drawer)), {placed, waiting} = place(all.people, i => has.has(i), raw.config.settled); return {placed, waiting, notes: all.notes, says: placed.map(r => r.name + ' < ' + r.parents.map(i => nameOf(raw, i) || placed.find(q => q.id === i)?.name).join(' & '))}; };
const change = (raw, page = {placed: [], notes: []}, gone = []) => { const w = createWork(); w.begin({...readTree(json(raw), page.placed, page.notes), kind: 'own', trust: true, gone}); return w; };
const add = (name, parents, o = {}) => ({id: addedId(), name, sex: 'F', parents, spouses: [], ...o}), drawer = (...people) => ({people, notes: [], gone: []}), note = {id: 'note-1', from: 'Wren', text: 'The kitchen smells of cardamom.', date: '24 December 2026'};

test('a newer family file keeps everyone in their place, and nobody gets a wrong parent', async () => {
  const w = make(await v1()), first = w.compose().raw, nora = idOf(first, 'Nora Quillfeather'), mine = drawer(add('Wren Quillfeather', [nora])); assert.deepEqual(open(first, mine).says, ['Wren Quillfeather < Nora Quillfeather']);
  const c = change(first, open(first, mine)); c.begin(await v2()); const next = c.compose().raw; assert.equal(next.config.id, first.config.id); assert.equal(idOf(next, 'Nora Quillfeather'), nora); assert.equal(next.people.length, 9);
  for (const p of first.people) assert.equal(nameOf(next, p.id), p.name); for (const n of ['Bertil Quillfeather', 'Oda Marrowby']) assert.ok(!first.people.some(p => p.id === idOf(next, n)), n + ' has a new id');
  assert.deepEqual(next.people.find(p => p.name === 'Wren Quillfeather').parents, [nora]); assert.deepEqual(open(next, mine).says, []); // she is in the file now, once
  assert.deepEqual(c.s.report.kept, ['Wren Quillfeather']); assert.deepEqual(c.s.report.fresh, ['Bertil Quillfeather', 'Oda Marrowby']);
  // somebody who opens the new page with an older drawer still finds the right mother, and a second newer file changes nothing
  const kit = drawer(add('Kit Quillfeather', [nora])); assert.deepEqual(open(next, kit).says, ['Kit Quillfeather < Nora Quillfeather']); const d = change(next); d.begin(await v2()); assert.deepEqual(d.compose().raw.people.map(p => p.id).sort(), next.people.map(p => p.id).sort());
});
test('an id is never used again, so an old copy cannot point at a stranger', async () => {
  const first = make(await v1()).compose().raw, owen = idOf(first, 'Owen Quillfeather'), kit = drawer(add('Kit Quillfeather', [owen])), c = change(first); c.begin(await v2([], [['E', 'F', 'G']], CORE.slice(0, 5))); // Owen is not in the newer file
  const next = c.compose().raw; assert.ok(!next.people.some(p => p.id === owen)); assert.deepEqual(c.s.report.gone, ['Owen Quillfeather']); assert.deepEqual(open(next, kit).says, []); assert.equal(open(next, kit).waiting[0].name, 'Kit Quillfeather');
  const d = change(next); d.begin(await v2([['X', 'Ivo /Quillfeather/', 'M', '1990', '']], [['E', 'F', 'X']], CORE.slice(0, 5))); assert.deepEqual(open(d.compose().raw, kit).says, []);
});
test('nothing goes from one family to another', async () => {
  const w = make(await v1(), {to: 'Nan Greta', bookTitle: 'Our book', book: [{key: 'a', title: 'The blue door', text: 'x'}], capsule: [note], portraits: {p1: 'data:image/png;base64,AAAA'}, mode: 'first'}), id = w.compose().raw.config.id, t = await other(); assert.equal(w.judge(t).sure, 'other'); w.begin(t);
  const {raw} = w.compose(), s = JSON.stringify(raw); assert.notEqual(raw.config.id, id); assert.doesNotMatch(s, /Greta|blue door|cardamom|data:image/); assert.deepEqual(w.s.report, {other: true}); w.undo(); assert.equal(w.compose().raw.config.dedication.to, 'Nan Greta'); assert.equal(w.compose().raw.config.id, id);
});
test('when it is not clear, only the family can say so', async () => {
  const a = (await v1()).people, b = (await ged([['A', 'Greta /Ashlock/', 'F', '1931', '2010'], ['B', 'Ida /Ashlock/', 'F', '1900', '1980'], ['C', 'Per /Ashlock/', 'M', '1899', '1970']], [['C', 'B', 'A']])).people; assert.deepEqual({...judge(a, b), to: 0}, {sure: 'ask', both: 1, to: 0});
  const w = make(await v1(), {to: 'Nan Greta'}); w.begin({kind: 'gedcom', people: b, problems: []}); assert.equal(w.s.to, ''); w.undo(); w.begin({kind: 'gedcom', people: b, problems: []}, 'x', {}, {same: true}); assert.equal(w.s.to, 'Nan Greta');
});
test('two people are only the same when more than a name says so', () => {
  const P = (id, name, o = {}) => ({id, name, sex: 'U', birth: '', death: '', parents: [], spouses: [], x: {}, ...o}), at = (a, b) => Object.fromEntries(match(a, b));
  assert.deepEqual(at([P('a', 'Jon Moss', {living: true})], [P('b', 'Jon Moss')]), {}); // a name alone
  assert.deepEqual(at([P('a', 'Jon Moss'), P('c', 'Una Moss', {parents: ['a']})], [P('b', 'Jon Moss'), P('d', 'Una Moss', {parents: ['b']})]), {a: 'b', c: 'd'});
  assert.deepEqual(at([P('a', 'Jon Moss', {birth: '1850'}), P('c', 'Una Moss', {parents: ['a']})], [P('b', 'Jon Moss', {birth: '1850'}), P('d', 'Una Moss', {parents: ['b'], birth: '1880'}), P('e', 'Una Moss', {parents: ['b'], birth: '1884'})]), {a: 'b'}); // two sisters with one name
  assert.deepEqual(at([P('a', 'Jon Moss', {birth: '1850'})], [P('b', 'Jon Moss', {birth: '1890'})]), {}); assert.deepEqual(at([P('a', 'Jon Moss', {birth: '1850', sex: 'M'})], [P('b', 'Jon Moss', {birth: '1850', sex: 'F'})]), {});
  const old = [P('a', 'Jon Moss', {birth: '1850'}), P('c', 'Una', {living: true, parents: ['a']}), P('k', 'Mary Ann Moss', {parents: ['a']}), P('l', 'Living', {living: true, parents: ['a']})], now = [P('b', 'Jon Moss', {birth: '1850'}), P('d', 'Una Rose Moss', {parents: ['b']}), P('m', 'Mary Jane Moss', {parents: ['b']}), P('n', 'Bo Moss', {parents: ['b']})]; assert.deepEqual(at(old, now), {a: 'b', c: 'd'}); // first names only, and nobody is guessed
  assert.deepEqual(at([P('a', 'Lữ An', {birth: '1850'})], [P('b', 'Lư An', {birth: '1850'})]), {a: 'b'}); assert.deepEqual(at([P('a', '王小明', {birth: '1850'})], [P('b', '王小民', {birth: '1850'})]), {});
});
test('people added by hand come along, are not added twice, and are named when they have no place', async () => {
  const first = make(await v1()).compose().raw, g = n => idOf(first, n + ' Quillfeather'), wren = add('Wren Quillfeather', [g('Nora')]), una = add('Una Quillfeather', [g('Owen')]), bo = add('Bo Hill', [una.id]), ash = add('Ash Hill', [], {spouses: [{id: g('Owen')}]}), page = open(first, drawer(wren, una, bo, ash)); assert.equal(page.placed.length, 4);
  const c = change(first, page); c.begin(await v2([['W', 'Wren /Quillfeather/', 'F', '1990', '']], [['', 'G', 'W']])); const next = c.compose().raw; assert.equal(next.people.filter(p => p.name === 'Wren Quillfeather').length, 1); assert.equal(idOf(next, 'Wren Quillfeather'), wren.id); assert.deepEqual(next.people.find(p => p.id === bo.id).parents, [una.id]); assert.deepEqual(open(next, drawer(wren, una, bo, ash)).says, []);
  const d = change(first, page); d.begin(await v2([], [], CORE.slice(0, 5))); assert.deepEqual(d.s.report.kept, ['Wren Quillfeather']); assert.deepEqual(d.s.report.apart, ['Una Quillfeather', 'Bo Hill', 'Ash Hill']); assert.ok(d.person(una.id)); assert.ok(!d.compose().raw.people.some(p => p.id === una.id)); assert.ok(!(hash(una.id) in (d.compose().raw.config.settled || {})));
});
test('a parent added by hand comes back only when the newer file leaves room for them', async () => {
  const w = make(await v1()), arne = w.s.people.find(p => p.name === 'Arne Quillfeather').id, mum = {...w.s.people[0], id: 'new-900000000001', name: 'Oda Marrowbie', sex: 'F', birth: '', death: '', parents: [], spouses: [], x: {}}; w.set({people: [...w.s.people.map(p => p.id === arne ? {...p, parents: [mum.id]} : p), mum]}, 'x'); const first = w.compose().raw;
  const same = change(first); same.begin(await v1()); assert.deepEqual(same.person(arne).parents, [mum.id]); assert.deepEqual(same.s.report.kept, ['Oda Marrowbie']);
  const more = change(first); more.begin(await v2()); assert.deepEqual(more.person(arne).parents.map(more.nameOf), ['Bertil Quillfeather', 'Oda Marrowby']); assert.deepEqual(more.s.report.apart, ['Oda Marrowbie']);
});
test('words, photos, notes and typed stories stay with the right person', async () => {
  const w = make(await v1(), {to: 'Nan Greta', capsule: [note]}), at = n => w.s.people.find(p => p.name.startsWith(n)).id; w.set({portraits: {[at('Signe')]: 'data:image/png;base64,AAAA'}, gallery: [{id: 'g', src: 'data:image/png;base64,AAAA', w: 1, h: 1, caption: 'c', people: [at('Tobias')]}], people: w.s.people.map(p => p.id === at('Arne') ? {...p, bio: 'He mended clocks.\n\nChristened in 1870.'} : p), heart: [at('Tobias'), at('Greta')]}, 'x');
  const c = change(w.compose().raw, {placed: [], notes: w.compose().raw.notes}); c.begin(await v2()); const {raw} = c.compose(); assert.deepEqual(Object.keys(raw.photos.portraits), [idOf(raw, 'Signe Tolliver')]); assert.deepEqual(raw.photos.gallery[0].people, [idOf(raw, 'Tobias Quillfeather')]); assert.equal(raw.people.find(p => p.name === 'Arne Quillfeather').bio, 'He mended clocks.'); assert.deepEqual(raw.config.heart.map(i => nameOf(raw, i)), ['Tobias Quillfeather', 'Greta Ashlock']); assert.deepEqual(raw.notes, [note]); assert.deepEqual(readTree(json(raw)).notes, [note]);
  c.set({noCapsule: true}, 'x'); assert.equal('notes' in c.compose().raw, false);
});
test('who counts as living is never loosened by a newer file without a clear record', async () => {
  const w = make(await v1()), nora = w.s.people.find(p => p.name.startsWith('Nora')).id, core = more => CORE.map(p => p[0] === 'G' ? [...p.slice(0, 4), '', more] : p);
  const a = change(w.compose().raw); a.begin(await v2([], [], core('\n1 BURI\n2 PLAC Hill'))); assert.ok(a.living.has(nora)); const b = change(w.compose().raw); b.begin(await v2([], [], core('\n1 DEAT\n2 DATE 2025'))); assert.ok(!b.living.has(nora)); assert.deepEqual(b.s.report.died, ['Nora Quillfeather']);
  w.set({over: {[nora]: 'passed'}}, 'x'); const c = change(w.compose().raw); c.begin(await v2()); assert.ok(c.living.has(nora)); assert.deepEqual(c.s.report.alive, ['Nora Quillfeather']);
});

test('somebody who added themselves is in the tree once, however often it is changed', async () => {
  const first = make(await v1()).compose().raw, nora = idOf(first, 'Nora Quillfeather'), old = 'added-wren-quillfeather-4k2j9x', mine = drawer({...add('Wren Quillfeather', [nora]), id: old}, {...add('Kit Quillfeather', [old]), id: 'added-kit-quillfeather-aaaaaa'}); // ids of an older page
  let raw = first; for (let i = 0; i < 3; i++) { const p = open(raw, mine); raw = change(raw, p).compose().raw; assert.equal(raw.people.filter(p => p.name === 'Wren Quillfeather').length, 1); assert.deepEqual(open(raw, mine).says, []); } assert.doesNotMatch(JSON.stringify(raw), /added-wren|added-kit/);
  const late = {people: [...mine.people, {...add('Pip Quillfeather', ['added-kit-quillfeather-aaaaaa']), id: 'added-pip-quillfeather-bbbbbb'}], notes: [], gone: []}; assert.deepEqual(open(raw, late).says, ['Pip Quillfeather < Kit Quillfeather']); // a child added later still finds a settled parent
  const c = change(raw); c.set({mode: 'living'}, 'x'); const none = c.compose().raw; assert.doesNotMatch(JSON.stringify(none), /Wren|Kit/); assert.deepEqual(open(none, mine).says, []);
});
test('somebody who was taken out stays out, in this file and the next', async () => {
  const first = make(await v1()).compose().raw, nora = idOf(first, 'Nora Quillfeather'); for (const id of ['added-pim-quillfeather-4k2j9x', addedId()]) {
    const mine = drawer({...add('Pim Quillfeather', [nora]), id}), c = change(first, open(first, mine)); c.takeOut(c.s.people.find(p => p.name.startsWith('Pim')).id); let raw = c.compose().raw; assert.doesNotMatch(JSON.stringify(raw), /pim/i); assert.deepEqual(open(raw, mine), {placed: [], waiting: [], notes: [], says: []});
    raw = change(raw, open(raw, mine)).compose().raw; assert.deepEqual(open(raw, mine).says, []); assert.deepEqual(open(raw, mine, mine).says, []); c.undo(); assert.deepEqual(c.compose().raw.people.filter(p => p.name === 'Pim Quillfeather').length, 1); assert.equal(c.compose().raw.config.settled?.[hash(id)] || 'kept', id.includes('pim') ? c.s.people.find(p => p.name.startsWith('Pim')).id : 'kept'); }
  const kit = drawer(add('Kit Quillfeather', [nora])), c = change(first, undefined, [kit.people[0].id]); assert.deepEqual(open(c.compose().raw, kit).says, []); // taken off with Remove, before the change
});
test('two tabs: nobody is written over, and what one removes stays removed', () => {
  const a = add('Ash', ['p1']), b = add('Birch', ['p1']), c = add('Cy', [a.id]); assert.deepEqual(mergeAdded(drawer(a), drawer(b)).people.map(p => p.name), ['Ash', 'Birch']); const m = mergeAdded({...drawer(b), gone: [a.id]}, drawer(a, c)); assert.deepEqual(m.people.map(p => p.name), ['Birch', 'Cy']); assert.deepEqual(place(m.people, i => i === 'p1').placed.map(p => p.name), ['Birch']);
  assert.deepEqual(readAdded('{"people":5,"notes":[{"id":1}]}'), {people: [], notes: [], gone: []}); assert.deepEqual(readAdded('{'), {people: [], notes: [], gone: []}); const x = add('X', ['y']), y = add('Y', [x.id]); x.parents = [y.id]; assert.equal(place([x, y], i => i === 'p1').placed.length, 0);
});
test('two copies of one tree are brought together', async () => {
  const first = make(await v1()).compose().raw, g = n => idOf(first, n + ' Quillfeather'), w = change(first), copy = (people, notes = []) => readTree(json(first), people, notes), juno = add('Juno Quillfeather', [g('Owen')]), pip = add('Pip Quillfeather', [g('Owen')]), kid = add('Kid Quillfeather', [pip.id]);
  w.join(copy([juno], [note])); w.join(copy([pip, kid, juno], [note, {...note, id: 'note-2'}])); let raw = w.compose().raw; assert.equal(raw.people.length, first.people.length + 3); assert.deepEqual(raw.people.find(p => p.id === kid.id).parents, [pip.id]); assert.equal(raw.notes.length, 2); assert.deepEqual(open(raw, drawer(juno, pip, kid)).says, []);
  // the same cousin added by two people is one cousin, and links to either still hold
  const twin = add('Pip Quillfeather', [g('Owen')]), low = add('Low Quillfeather', [twin.id]); w.join(copy([twin, low])); raw = w.compose().raw; assert.equal(raw.people.filter(p => p.name === 'Pip Quillfeather').length, 1); assert.deepEqual(raw.people.find(p => p.id === low.id).parents, [pip.id]); assert.deepEqual(open(raw, drawer(add('Tam', [twin.id]))).says, ['Tam < Pip Quillfeather']);
  w.takeOut(juno.id); const r = w.look(copy([juno, add('Juno Quillfeather', [g('Owen')])])); assert.deepEqual(r.joined, []); assert.deepEqual(r.left.map(p => p.name), ['Juno Quillfeather']); const later = change(w.compose().raw); assert.deepEqual(later.look(copy([juno])).joined, []);
  const nobody = w.look({...copy([]), people: [...first.people, add('Lone Hill', ['p99'])]}); assert.deepEqual([nobody.joined.length, nobody.rest.length], [0, 1]);
});
test('a copy from an older page that numbered everyone again never gives a wrong parent', async () => {
  const first = make(await v1()).compose().raw, w = change(first), t = await v2(), moved = make(t).compose().raw, nora = idOf(moved, 'Nora Quillfeather'); assert.notEqual(nameOf(first, nora), 'Nora Quillfeather'); // p7 there is p5 here
  const r = w.join(readTree(json(moved), [add('Wren Quillfeather', [nora]), add('Zed Hill', [idOf(moved, 'Oda Marrowby')])])); assert.deepEqual(r.rest.map(p => p.name), ['Zed Hill']); assert.deepEqual(w.s.people.find(p => p.name === 'Wren Quillfeather').parents.map(w.nameOf), ['Nora Quillfeather']);
});

test('names of people left out or taken out are still recognised in the notes', async () => {
  const rows = [['A', 'Orla /Fenwick/', 'F', '1930', '2012', '\n1 NOTE Orla kept hens. Imogen has two sons in Leeds. Priya Nand, her nurse, was treated for a fever. Orla sang.'], ['B', 'Imogen /Fenwick/', 'F', '1960', ''], ['C', 'Priya /Nand/', 'F', '1980', '']], w = make(await ged(rows, [['', 'A', 'B']]), {notes: true}), orla = w.s.people[0].id, bio = () => w.compose().raw.people.find(p => p.id === orla).bio;
  assert.equal(bio(), 'Orla kept hens. Orla sang.'); assert.deepEqual(w.compose().words, [orla]); w.takeOut(w.s.people[1].id); assert.equal(bio(), 'Orla kept hens. Orla sang.'); assert.equal(w.keeper.tell(orla, w.person(orla).x.note), 'Orla kept hens. Orla sang.'); w.undo(); assert.equal(w.s.out.length, 0);
  w.takeOut(w.s.people[1].id); w.begin(await ged(rows, [['', 'A', 'B']]), 'x', {}, {same: true}); assert.deepEqual(w.s.report.again, ['Imogen Fenwick']); assert.ok(!w.s.people.some(p => p.name === 'Imogen Fenwick')); w.set({notes: true}, 'x'); assert.equal(w.compose().raw.people.find(p => p.name === 'Orla Fenwick').bio, 'Orla kept hens. Orla sang.');
  w.begin(await other()); assert.equal(w.s.out.length + w.s.known.length, 0);
});
test('a title worked out from a living name goes when the names go', async () => {
  const rows = [['A', 'Wren /Halloran/', 'F', '1990', '']], raw = make(await ged(rows, [])).compose().raw; assert.equal(raw.config.title, 'The Halloran Tree'); const c = change(raw); assert.equal(c.auto.title, 'The Halloran Tree'); c.set({mode: 'living'}, 'x'); assert.doesNotMatch(JSON.stringify(c.compose().raw), /Halloran/);
  const own = change({...raw, config: {...raw.config, title: 'Our Halloran book'}}); own.set({mode: 'living'}, 'x'); assert.equal(own.compose().raw.config.title, 'Our Halloran book'); own.set({title: 'Wren Halloran and us'}, 'x'); assert.deepEqual(own.compose().titles, ['title']);
  const t = {...await ged(rows, []), title: 'Wren Halloran Family Tree'}, w = make(t); assert.equal(w.auto.family, 'Wren Halloran Family'); w.set({mode: 'living'}, 'x'); assert.equal(w.auto.family, 'Our family');
  const two = change({...raw, config: {...raw.config, title: 'The de la Cruz Tree'}, people: raw.people.map(p => ({...p, name: 'Wren de la Cruz'}))}); assert.equal(two.compose().raw.config.title, 'The de la Cruz Tree');
});
test('a film of the family’s own never goes without a word', async () => {
  const raw = make(await v1()).compose().raw, own = {...raw, story: {chapters: [{id: 'one', title: 'A pier', lines: ['It rained.'], focus: [raw.config.heart[0]]}]}, voice: {'one-0': ['data:audio/mp4;base64,AAAA', 1]}}; let c = change(own); assert.equal(c.compose().film, ''); assert.ok(c.compose().raw.story); c.set({mode: 'first'}, 'x'); assert.equal(c.compose().film, 'all'); c = change(own); c.begin(await v2()); assert.equal(c.compose().film, 'all'); assert.equal(change(raw).compose().film, '');
});
test('a tree of 5,000 meets its newer file quickly', () => {
  const line = Array.from({length: 5000}, (_, i) => ({id: 'p' + (i + 1), name: 'Ann' + (i % 70) + ' Moss' + (i % 40), sex: 'U', birth: i % 3 ? String(1500 + (i >> 4)) : '', death: '', parents: i ? ['p' + ((i >> 1) + 1)].filter(x => x !== 'p' + (i + 1)) : [], spouses: [], x: {}})), moved = line.map(p => ({...p, id: 'p' + (+p.id.slice(1) + 3), parents: p.parents.map(i => 'p' + (+i.slice(1) + 3))})), t0 = Date.now(), {to} = judge(line, moved); for (const [a, b] of to) assert.equal(+b.slice(1), +a.slice(1) + 3); assert.ok(to.size > 3000, String(to.size)); assert.ok(Date.now() - t0 < 4000);
});
test('a remark that was taken out of a name does not make somebody new', async () => {
  const names = [['Maren /Lane/ (Half Sister)', 'Maren Lane'], ['Callum /Lane/ (Adopted)', 'Callum Lane'], ['Ivy /Marsh/ (Stepdaughter)', 'Ivy Marsh'], ['Bo /Lane/', 'Bo Lane']], read = () => ged([['T', 'Tom /Lane/', 'M', '1901', '1970'], ['A', 'Ada /Moss/', 'F', '1903', '1980'], ...names.map(([n], i) => ['K' + i, n, 'F', String(1950 + i), ''])], [['T', 'A', ...names.map((_, i) => 'K' + i)]]);
  const w = make(await read()); w.set({people: [...w.s.people, ...names.map(([n], i) => ({...w.s.people.find(p => p.name.startsWith(n.split(' ')[0])), id: w.freshId(), name: 'Kit' + 'abcd'[i] + ' Lane', birth: '', parents: [w.s.people.find(p => p.name.startsWith(n.split(' ')[0])).id], spouses: [], x: {}}))]}, 'x');
  const raw = w.compose().raw, c = change(raw); c.begin(await read()); const next = c.compose().raw, r = c.s.report; assert.deepEqual([r.gone, r.fresh, r.apart], [[], [], []]); assert.equal(next.people.length, 10);
  names.forEach(([, n], i) => { assert.equal(idOf(next, n), idOf(raw, n), n); assert.deepEqual(next.people.find(p => p.name === 'Kit' + 'abcd'[i] + ' Lane').parents, [idOf(raw, n)]); });
});
test('a living sister never gets the place of a sister who died and had the same name', () => {
  const p = (id, name, o = {}) => ({id, name, sex: 'F', birth: '', death: '', parents: [], spouses: [], living: false, ...o}), up = [p('a', 'Tom Lane', {birth: '1 May 1901'})], died = {birth: '1930', death: '1931', parents: ['a']};
  const was = [...up, p('k1', 'Ida Lane', died), p('k2', 'Ida Lane', {parents: ['a'], living: true})], now = n => match(was, [...up, ...(n ? [p('q1', n, died)] : []), p('q2', 'Ida Lane', {parents: ['a']})]); // fresh from a file, nobody is marked as living yet
  assert.deepEqual([now('Ida Rose Lane').get('k1'), now('Ida Rose Lane').get('k2')], ['q1', 'q2']); for (const n of ['Ida Lane', 'Ada Lane', 'Ida Rose Lane', '']) { assert.notEqual(now(n).get('k1'), 'q2', n); assert.notEqual(now(n).get('k2'), 'q1', n); }
});
test('two people with one name and another remark stay two people', () => {
  const p = (id, name, o = {}) => ({id, name, sex: 'F', birth: '', death: '', parents: [], spouses: [], living: false, ...o}), up = [p('a', 'Tom Lane', {birth: '1 May 1901'})], kids = (x, living) => [p(x + 1, 'Maren Lane' + (living ? '' : ' (Adopted)'), {parents: ['a'], living}), p(x + 2, 'Maren Lane', {parents: ['a'], living})];
  const to = match([...up, ...kids('k', false)], [...up, ...kids('q', false)]); assert.deepEqual([to.get('k1'), to.get('k2')], ['q1', 'q2']); // the dead keep their remarks
  const not = match([...up, ...kids('k', true)], [...up, ...kids('q', false)]); assert.deepEqual([not.get('k1'), not.get('k2')], [undefined, undefined]); // nobody can tell which is which
  for (const n of ['Maren (Bob) Lane', 'Maren Lane Hill', 'Marit Lane', 'Lane Maren', 'Maren Moss']) assert.equal(match([...up, p('k', 'Maren Lane', {parents: ['a'], living: true}), p('z', 'Maren Lane (Bob)', {parents: ['a']})], [...up, p('q', n, {parents: ['a']})]).get('z'), undefined, n);
});

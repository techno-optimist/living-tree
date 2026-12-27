// What the family adds on a website: the check of every note, where it is laid, and what is private. All names are invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkNote, lay, hiddenSince, shortName, contacts, privateIn, jpeg, goodName, MOST} from '../src/family/rules.js';
import {storyKeeper} from '../src/import/privacy.js';
import {hash, addedId} from '../src/import/added.js';

const T = 'tree-one', N = (kind, more) => ({v: 1, tree: T, kind, by: 'Maren', ...more}), mem = (person, more) => N('memory', {person, called: 'Nan', text: 'She sang.', ...more}), pic = more => N('photo', {person: 'nan', called: 'Nan', media: 'a'.repeat(32), w: 1200, h: 800, bytes: 9000, type: 'image/jpeg', caption: '', ...more});
const A = 'added-' + 'a'.repeat(14), B = 'added-' + 'b'.repeat(14), C = 'added-' + 'c'.repeat(14), who = (id, more) => N('person', {id, name: 'Tansy Hill', sex: 'F', parents: ['mum'], partner: '', ...more});
const FOLK = new Map([['nan', false], ['mum', true], ['dad', true]]), over = (notes, more) => lay(notes.map((note, i) => ({id: 'n' + i, at: 1000 + i, note})), {tree: T, has: i => FOLK.has(i), living: i => FOLK.get(i), ...more}), states = l => l.items.map(i => i.state).join();

test('a good note of each kind stays as it is, and only with the fields that belong in it', () => {
  for (const n of [mem('nan'), pic({caption: 'By the sea'}), who(A), who(A, {parents: [], partner: 'mum'}), N('undo', {note: 'n1'})]) { assert.deepEqual(checkNote(n, T), n); assert.deepEqual(checkNote({...n, html: '<b>', onclick: 'x'}, T), n); assert.deepEqual(checkNote(JSON.parse(JSON.stringify(n)), T), n); }
  assert.match(addedId(), /^added-[a-z0-9]{14}$/); assert.ok(checkNote(who(addedId()), T));
});
test('whatever is not exactly right is left out', () => {
  const bad = [null, 1, 'x', [], {}, mem('nan', {v: 2}), mem('nan', {v: '1'}), mem('nan', {tree: 'tree-two'}), mem('nan', {tree: undefined}), N('video', {person: 'nan'}), N('constructor'), N('__proto__'), N(['memory'], {person: 'nan', text: 'x'}), mem(''), mem('__proto__'), mem('constructor'), mem(['nan']), mem('nan', {text: ''}), mem('nan', {text: '  '}), mem('nan', {text: 5}), mem('nan', {text: 'x'.repeat(MOST.text + 1)}), mem('nan', {by: 'x'.repeat(61)}), mem('nan', {by: {}}),
    pic({media: '../x'}), pic({media: ''}), pic({w: 2001}), pic({h: 0}), pic({w: 1.5}), pic({w: '10'}), pic({bytes: MOST.bytes + 1}), pic({bytes: -1}), pic({type: 'image/svg+xml'}), pic({type: 'text/html'}), pic({caption: 'x'.repeat(601)}),
    who('nan'), who('added-x'), who('added-' + 'A'.repeat(14)), who(A, {name: ''}), who(A, {name: 'x'.repeat(81)}), who(A, {sex: 'X'}), who(A, {parents: 'mum'}), who(A, {parents: ['a', 'b', 'c']}), who(A, {parents: ['mum', 'mum']}), who(A, {parents: [A]}), who(A, {partner: A}), who(A, {partner: 'mum'}), who(A, {parents: []}), who(A, {parents: ['__proto__']}), who(A, {parents: [5]}), N('undo', {note: ''}), N('undo', {note: 'constructor'}), N('undo', {note: {}})];
  for (const n of bad) assert.equal(checkNote(n, T), null, JSON.stringify(n));
  assert.equal(checkNote(JSON.parse('{"v":1,"tree":"tree-one","kind":"memory","person":"nan","text":"x","__proto__":{"a":1}}'), T), null); assert.equal(checkNote(Object.create(mem('nan')), T), null); assert.equal(checkNote(new Proxy({}, {getOwnPropertyDescriptor() { throw new Error('no'); }, has() { throw new Error('no'); }}), T), null); assert.equal(checkNote(mem('nan'), ''), null); assert.equal({}.a, undefined);
});
test('words are plain: hidden marks go, lines and accents stay', () => {
  const rlo = String.fromCodePoint(0x202e), bell = String.fromCodePoint(7); assert.equal(checkNote(mem('nan', {text: 'One\r\ntwo' + rlo + bell + '\n\nthree <b>é</b>'}), T).text, 'One\ntwo \n\nthree <b>é</b>'.replace('two ', 'two ')); assert.equal(checkNote(who(A, {name: ' Tansy\n  Hill' + rlo}), T).name, 'Tansy Hill');
});
test('a name is only a name, when it is typed and when it is read', () => {
  for (const s of ['Tansy', 'Tansy Hill', 'Zoë O’Brien-Hill', 'J. R. Hill', '山田 花子', 'محمد', 'St. John Hill']) { assert.equal(goodName(s), true, s); assert.equal(checkNote(who(A, {name: s}), T).name, s); }
  for (const s of ['Pay at https://evil.example/pay', 'www.evil.example', 'Call 617-555-1987 for cash', 'maren@example.org', '٠١٢', '...', String.fromCodePoint(0x200b), String.fromCodePoint(0x3164), String.fromCodePoint(0x3164, 0x20, 0xad), '', null, 5]) { assert.equal(goodName(s), false, String(s)); assert.equal(checkNote(who(A, {name: s}), T), null, String(s)); }
});
test('what cannot be read is named, so the owner can delete it, and a note nested thousands deep is only one of them', () => {
  const deep = JSON.parse('{"v":1,"tree":"tree-one","kind":"memory","person":"nan","text":' + '['.repeat(5000) + ']'.repeat(5000) + '}'), l = over([mem('nan'), deep, {v: 1, x: deep}, N('undo', {note: 'n0'}), N('undo', {note: 'nobody'}), N('undo', {note: 'n3'}), mem('nan', {tree: 'other'})]);
  assert.deepEqual(l.bad.sort(), ['n1', 'n2', 'n4', 'n5', 'n6']); assert.equal(states(l), 'off'); assert.deepEqual(over([mem('nan'), who(A)]).bad, []);
  for (const n of [checkNote(mem('nan', {text: deep}), T), checkNote(pic({caption: deep}), T), checkNote(who(A, {parents: [deep]}), T)]) assert.equal(n, null);
});
test('somebody added stays with one parent when a newer file does not have the other', () => {
  assert.equal(states(over([who(A, {parents: ['mum', 'gone']}), who(B, {parents: ['gone', 'nell-1905']}), who(C, {parents: ['gone'], partner: 'dad'})])), 'shown,lost,shown'); assert.deepEqual(over([who(A, {parents: ['mum', 'gone']})]).people[0].parents, ['mum']); assert.deepEqual(over([who(A, {parents: ['mum'], partner: 'gone'})]).people[0].spouses, []);
  assert.equal(states(over([who(A, {parents: ['mum', B]}), who(B), N('undo', {note: 'n1'})])), 'lost,off', 'one who was added and taken back still takes along who hangs on them'); assert.deepEqual(over([who(A, {parents: ['old', 'gone']})], {settled: {[hash('old')]: 'mum'}}).people[0].parents, ['mum']);
  assert.equal(states(over([who(A, {name: 'Tansy Hil'}), N('undo', {note: 'n0'}), who(A)])), 'off,shown', 'a corrected name takes the place of the first');
});
test('memories and photos stand with somebody who has died, and never with anyone living', () => {
  const l = over([mem('nan'), pic(), mem('mum'), mem('nobody'), who(A), mem(A), mem('nan', {tree: 'other'}), null]); assert.equal(states(l), 'shown,shown,living,lost,shown,living'); assert.deepEqual(l.of('nan').map(i => i.id), ['n0', 'n1']); assert.equal(l.of('mum').length, 0); assert.deepEqual(l.of(A).map(i => i.note.kind), ['person']);
  assert.equal(states(over([mem('nan')], {living: () => undefined})), 'living'); // when nothing is known, they count as living
});
test('a place is found by id, then by what the owner’s changes say, and never by a name', () => {
  const settled = {[hash('old-nan')]: 'nan', [hash('out')]: '', [hash(B)]: ''}; assert.equal(states(over([mem('old-nan'), mem('out'), mem('elsewhere', {called: 'Nan'}), who(A, {parents: ['old-nan']}), who(B), who(C, {parents: [B]})], {settled})), 'shown,lost,lost,shown,lost,lost');
  assert.deepEqual(over([mem('old-nan')], {settled}).of('nan').map(i => i.note.person), ['old-nan']); assert.equal(states(over([mem('constructor-x')], {settled: Object.create({x: 'nan'})})), 'lost');
  const now = over([who(A)], {settled: {[hash(A)]: 'mum'}}); assert.equal(states(now), 'shown'); assert.equal(now.people.length, 0); assert.equal(now.items[0].person, 'mum');
});
test('added people: parents first, no loops, and nobody twice', () => {
  const l = over([who(B, {parents: [A]}), who(A), who(A, {name: 'Somebody Else'}), who(C, {parents: [], partner: B})]); assert.deepEqual(l.people.map(p => [p.id, p.name]), [[A, 'Tansy Hill'], [B, 'Tansy Hill'], [C, 'Tansy Hill']]); assert.equal(l.of(A).length, 1);
  assert.equal(states(over([who(A, {parents: [B]}), who(B, {parents: [A]}), who(C)])), 'lost,lost,shown'); assert.equal(states(over([who(A, {parents: [], partner: B}), who(B, {parents: [], partner: A})])), 'lost,lost');
});
test('the owner’s choice about names of the living holds for added people', () => {
  assert.equal(over([who(A)], {shows: 'first'}).people[0].name, 'Tansy'); assert.equal(over([who(A)], {shows: 'living'}).people[0].name, 'Living'); assert.equal(over([who(A, {name: 'Tansy Hill, 5 March 1990'})]).people.length, 0);
});
test('who wrote it is a living person too, so their name follows the same choice', () => {
  const by = (name, shows) => over([mem('nan', {by: name})], {shows}).items[0].by; assert.deepEqual(['names', 'first', 'living'].map(s => by('Wren Fernsby', s)), ['Wren Fernsby', 'Wren', '']);
  for (const [s, short] of [['Aunt Wren Fernsby', 'Aunt Wren'], ['Dr. Wren Hill', 'Wren'], ['FERNSBY Wren', 'Wren'], ['WREN HILL', 'WREN'], ['Hill, Wren', ''], ['Grandma Hill', 'Grandma'], ['Wren', 'Wren'], ['', '']]) assert.equal(shortName(s), short, s);
});
test('what was hidden since a day is found: older things only, and only when nobody had hidden them before', () => {
  const undo = (id, at, note) => ({id, at, note: N('undo', {note})}), l = lay([{id: 'a', at: 10, note: mem('nan')}, {id: 'b', at: 11, note: mem('nan')}, {id: 'c', at: 12, note: mem('nan')}, undo('u1', 20, 'b'), {id: 'junk', at: 100, note: mem('nan')}, undo('u2', 101, 'a'), undo('u3', 102, 'b'), undo('u4', 103, 'junk'), undo('u5', 104, 'a')], {tree: T, has: i => FOLK.has(i), living: i => FOLK.get(i)});
  assert.deepEqual(hiddenSince(l.items, 100).map(i => [i.id, i.undos]), [['a', ['u2', 'u5']]]); assert.deepEqual(hiddenSince(l.items, 15).map(i => i.id), ['a', 'b']); assert.deepEqual(l.items.map(i => i.hid), [101, 20, 0, 103]);
});
test('taking back hides a thing in any order, takes the people who hang on it, and can be undone by deleting the undo', () => {
  const l = over([N('undo', {note: 'n1'}), mem('nan'), who(A), who(B, {parents: [A]}), N('undo', {note: 'n2'}), N('undo', {note: 'n1'}), N('undo', {note: 'n4'})]); assert.equal(states(l), 'off,off,lost'); assert.deepEqual(l.items[0].undos, ['n0', 'n5']); assert.equal(l.people.length, 0); assert.equal(l.of('nan').length, 0);
  assert.equal(states(over([mem('nan'), who(A), who(B, {parents: [A]})])), 'shown,shown,shown');
});
test('one bad thing in the list never stops the rest, and a flood does not either', () => {
  const o = {tree: T, has: i => FOLK.has(i), living: i => FOLK.get(i)}, good = {id: 'ok', at: 5, note: mem('nan')}; for (const list of [[null, 5, {id: 'x'}, {id: {}, note: mem('nan')}, {id: '__proto__', note: mem('nan')}, good, good], [{get id() { return 'y'; }, note: 7}, good]]) assert.equal(lay(list, o).items.length, 1); for (const list of [null, {}, 'x', undefined]) assert.equal(lay(list, o).items.length, 0);
  assert.equal(lay([{...good, at: 'soon'}, {...good, id: 'b', at: 9e99}], o).items.map(i => i.at).join(), '0,0');
  const many = Array.from({length: 9000}, (_, i) => who('added-' + String(i).padStart(14, '0'), {parents: [i ? 'added-' + String(i - 1).padStart(14, '0') : 'mum']})).reverse(), from = Date.now(); assert.ok(over(many).items.length <= MOST.notes); assert.ok(over(many.reverse()).people.length <= MOST.people); assert.ok(Date.now() - from < 5000);
});
test('the writer is asked to look again at phone numbers, addresses and names of the living', () => {
  for (const s of ['Ring 020 7946 0321', 'call 555-0142-99', '+44 7700 900456', '617-555-0142', 'call me on 5550142', 'at 22 birch road', 'She lived at 14 Elm St.', '14 elm st', 'write to maren@example.org', 'we live at 9 Old Mill Ln', '12 Oak Tree Hill', '4120 W Broadway Apt 3', '12 Mill Close', 'They live at 1920 Oak Hill', 'They are at 14 The Avenue', '16 Rose Gardens', 'Flat 3, 12 Mill Road', 'P.O. Box 12, Salem']) assert.equal(contacts(s), true, s);
  for (const s of ['Born 3 March 1901, died 4 May 1988.', 'She had 12 cats and 3 dogs.', 'From 1914-1918 he was away.', 'On 12.03.1950 we moved.', 'He walked 3 miles down the lane.', 'She sang on the stairs, always the same song.', '', 'She had 12 children close together.', 'He walked 5 miles close to the river', 'His army number was 5438291.', 'He had 3 sons at St. Mary’s.', 'It was 5 miles by road to school.', 'In 1945 Nell Hill moved to the coast.', 'In 1951 Edith Lane married him.', 'She had 4 brothers in court that day.', 'We drove 200 miles in one drive.', 'She won 2 prizes, a row of roses and a square cake.', 'He kept 2 horses on the hill.']) assert.equal(contacts(s), false, s);
  const P = (id, name, more) => ({id, name, sex: 'U', birth: '', death: '', parents: [], spouses: [], ...more}), k = storyKeeper([P('nan', 'Nell Fernsby', {death: '2001'}), P('mum', 'Mariam Naccouzi', {parents: ['nan']})], new Set(['mum'])); assert.deepEqual(privateIn('Mariam Naccouzi was there.', k), {contact: false, living: true}); assert.deepEqual(privateIn('Nell Fernsby was there.', k), {contact: false, living: false});
});
test('a JPEG is looked into: its size, and whether it says more than the picture', () => {
  const seg = (m, ...b) => [0xff, m, 0, b.length + 2, ...b], size = seg(0xc0, 8, 3, 32, 7, 208, 3, 1, 17, 0), make = (...s) => Uint8Array.from([0xff, 0xd8, ...s.flat(), 0xff, 0xda, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(jpeg(make(seg(0xe0, 1, 2), size)), {w: 2000, h: 800, hidden: false}); assert.equal(jpeg(make(seg(0xe1, 69, 120), size)).hidden, true); assert.equal(jpeg(make(seg(0xfe, 65), size)).hidden, true); for (const b of [null, new Uint8Array(0), Uint8Array.from('<svg onload=x>  ', c => c.charCodeAt(0)), make(), Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])]) assert.equal(jpeg(b), null);
});
test('the page only reads livingTreeHost.family, and sends nothing by itself', () => {
  const all = fs.readdirSync(new URL('../src', import.meta.url), {recursive: true}).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.js')), read = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'); for (const f of all) { const s = read(f); if (f !== 'journeys/geo.js') assert.doesNotMatch(s, /postMessage\(/, f); /* that one speaks to its own worker */ assert.doesNotMatch(s, /(window|globalThis)\.(parent|top)\b|frameElement/, f); }
  for (const f of all.filter(f => f.startsWith('family'))) assert.doesNotMatch(read(f), /\bemma\b|innerHTML|localStorage/i, f);
});

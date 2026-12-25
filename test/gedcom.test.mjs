// Every person in these files is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {parseGedcom, plainText} from '../src/import/gedcom.js';
import {unzip} from '../src/import/bytes.js';
import {createWork} from '../src/maker/work.js';
import {plainDate, yearSpan} from '../src/import/dates.js';
import {openFile, readTree} from '../src/import/open.js';
import {indexOf, suggestHearts, roots, branches, joined, nearest, breakLoops, sketch} from '../src/import/family.js';

const bytes = n => fs.readFileSync(new URL('./fixtures/' + n, import.meta.url)), read = n => parseGedcom(new Uint8Array(bytes(n))), one = (r, name) => r.people.find(p => p.name === name);
const asFile = (b, name) => new File([b], name);

test('dates become plain words', () => {
  const want = {'ABT 1850': 'about 1850', 'BEF 1900': 'before 1900', 'AFT MAR 1870': 'after Mar 1870', 'BET 1850 AND 1860': 'between 1850 and 1860', 'FROM 1900 TO 1910': 'from 1900 to 1910', 'EST 1700': 'about 1700', 'CAL 1701': 'about 1701', 'INT 12 MAR 1871 (Lady Day)': '12 Mar 1871', '12 FEB 1699/00': '12 Feb 1699/1700', '1750/51': '1750/1751', '@#DJULIAN@ 3 OCT 1582': '3 Oct 1582', '44 B.C.': '44 BC', '(Christmas 1850)': 'Christmas 1850', '(unknown)': '', '12 MAR 1871': '12 Mar 1871', '1871-03-12': '12 Mar 1871', 'March 12, 1871': '12 Mar 1871', c1850: 'about 1850', '1850?': 'about 1850', '1850-1860': 'between 1850 and 1860', '@#DFRENCH R@ 12 VEND 3': '3 Oct 1794', '@#DHEBREW@ 13 CSH 5650': '7 Nov 1889', '3/4/1871': '3/4/1871', '13/4/1871': '13 Apr 1871', 'JAN-FEB-MAR 1871': 'Jan to Mar 1871', '31 DEZEMBER 1800': '31 Dec 1800', DECEASED: '', '': ''};
  for (const [a, b] of Object.entries(want)) assert.equal(plainDate(a), b, a); assert.equal(plainDate('', 'The great frost, 1709'), 'The great frost, 1709');
  assert.deepEqual(yearSpan('between 1850 and 1860'), {min: 1850, max: 1860}); assert.equal(yearSpan('after 1900').max, Infinity); assert.equal(yearSpan('unknown'), null);
});

test('a usual 5.5.1 file', async () => {
  const r = await read('family-551.ged'), olaf = one(r, 'Olaf Thornquist'), ruth = one(r, 'Ruth Calloway'), nils = one(r, 'Nils Thornquist'), anders = one(r, 'Anders Olaf Thornquist Jr.');
  assert.equal(r.people.length, 7); assert.equal(r.title, 'Thornquist Family Tree'); assert.equal(r.encoding, 'utf-8'); assert.deepEqual(r.problems, []);
  assert.equal(olaf.birth, 'about 1902'); assert.equal(olaf.x.dead, true); assert.deepEqual(olaf.sources, [{title: 'Kaldvik parish book, a very long title that goes on over two lines, page 12', url: ''}]);
  assert.equal(ruth.deathPlace, 'Brindleford, Farmark'); assert.match(ruth.x.facts[0], /Also recorded as Ruth Thornquist/); assert.deepEqual(ruth.spouses, [{id: anders.id, married: '20 May 1978', place: 'Brindleford, Farmark', wed: true, ended: true}]);
  assert.equal(nils.birth, 'about 1869'); assert.equal(nils.birthPlace, ''); assert.match(nils.x.facts[0], /Christened on 12 Feb 1869, Kaldvik/); assert.equal(one(r, 'Unknown Dahl').sex, 'F'); assert.equal(anders.x.given, 'Anders Olaf');
  assert.deepEqual(one(r, 'Maren Elise Thornquist').parents, [anders.id, ruth.id]); assert.equal((await read('no-ending-crlf.ged')).people.length, 7);
});

test('old alphabets are read right', async () => {
  for (const [f, enc, a, b, place] of [['windows-1252.ged', 'windows-1252', 'José Müller', 'Zoë Lefèvre', 'Köln'], ['says-ansel-is-utf8.ged', 'utf-8', 'José Müller', 'Zoë Łuczak', 'Köln'], ['cyrillic-1251.ged', 'windows-1251', 'Петр Иванов', 'Анна Белова', 'Тверь'], ['utf16le.ged', 'utf-16le', '太郎 山田', 'Zoë Łuczak', '東京'], ['utf16be-no-mark.ged', 'utf-16be', '太郎 山田', 'Zoë Łuczak', '東京'], ['ansel.ged', 'ansel', 'José Müller-Strauß', 'Zoë Łuczak', 'Tromsø, Åland'], ['old-mac-lines.ged', 'utf-8', 'Abel Thorn', 'Bea Moss', 'Hill Farm']]) {
    const r = await read(f); assert.equal(r.encoding, enc, f); assert.deepEqual(r.people.map(p => p.name), [a, b], f); assert.equal(r.people[0].birthPlace, place, f); assert.equal(r.people[0].spouses[0].id, r.people[1].id, f);
  }
});

test('letters cut in half between two pieces are still read', async () => {
  const pad = '1 NOTE ' + 'é'.repeat(200) + '\n'; for (const enc of ['utf8', 'utf16le']) { const text = '0 HEAD\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME A /B/\n' + pad.repeat(3000) + '0 @I2@ INDI\n1 NAME Zoë /Łuczak/\n0 TRLR\n', b = enc === 'utf8' ? Buffer.from(text) : Buffer.concat([Buffer.from([255, 254]), Buffer.from(text, enc)]), r = await parseGedcom(new Uint8Array(b)); assert.equal(r.people[1].name, 'Zoë Łuczak'); assert.ok(!/[^é\n]/.test(r.people[0].x.note)); }
});

test('version 7, same-sex couples, two marriages, adoption, private records', async () => {
  const r = await read('version7.ged'), juno = one(r, 'Juno Vale'), ada = one(r, 'Ada Reed'), isla = one(r, 'Isla Fenn'), theo = one(r, 'Theo Reed');
  assert.equal(juno.sex, 'U'); assert.equal(juno.birth, '12 Feb 1650'); assert.equal(juno.death, 'The winter of the great frost, 1709'); assert.equal(juno.x.note, 'Kept bees & a diary.');
  assert.deepEqual(ada.spouses.map(s => s.id), [juno.id, isla.id]); assert.deepEqual(theo.parents, [ada.id, isla.id]); assert.deepEqual(theo.x.other, [juno.id]); assert.deepEqual(theo.x.otherKind, {[juno.id]: 'birth'}); assert.equal(theo.via, undefined); // the family that adopted him raised him, so they come first assert.equal(one(r, 'Quiet Reed').x.says, 'private');
});

test('broken files are forgiven, and said so', async () => {
  const r = await read('broken.ged'), names = r.people.map(p => p.name); assert.deepEqual(names, ['Loop One', 'Loop Two', 'Another Person', 'Self Parent', 'Unknown', 'One Side Only', 'Step Child', 'Late Wife Lone']);
  assert.equal(new Set(r.people.map(p => p.id)).size, 8); const a = r.people[0], b = r.people[1]; assert.deepEqual(a.parents, [b.id]); assert.deepEqual(b.parents, []); // the older one is the parent
  assert.deepEqual(one(r, 'Self Parent').parents, []); assert.match(one(r, 'Self Parent').x.note, /A note that\nfell onto a second line/); assert.deepEqual(one(r, 'One Side Only').parents, [b.id, r.people[7].id]); assert.deepEqual(one(r, 'Step Child').parents, [r.people[7].id]);
  assert.ok(r.problems.length >= 4); assert.equal(breakLoops(r.people), 0);
});

test('what is not a family file is turned away kindly', async () => {
  const code = async (b, n) => { try { await openFile(asFile(b, n)); return 'fine'; } catch (e) { return e.code; } };
  assert.equal(await code('Dear all, here is the picture.\n'.repeat(60), 'letter.ged'), 'not-gedcom'); assert.equal(await code('', 'a.ged'), 'blank'); assert.equal(await code('0 HEAD\n0 TRLR\n', 'a.ged'), 'empty'); assert.equal(await code('%PDF-1.7 abc', 'tree.pdf'), 'picture'); assert.equal(await code('{"a":1}', 'x.json'), 'not-tree'); assert.equal(await code('{"a":', 'x.json'), 'broken-tree'); assert.equal(await code('<!doctype html><p>hi', 'x.html'), 'page'); assert.equal(await code('zzzz', 'big.rmtree'), 'program');
});

test('a zip, a tree.json and a saved page all open', async () => {
  const b = bytes('family-551.ged'), name = Buffer.from('tree/family.ged'), z = zlib.deflateRawSync(b), local = Buffer.alloc(30), central = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50); local.writeUInt16LE(8, 8); local.writeUInt16LE(name.length, 26); central.writeUInt32LE(0x02014b50); central.writeUInt16LE(8, 10); central.writeUInt32LE(z.length, 20); central.writeUInt32LE(b.length, 24); central.writeUInt16LE(name.length, 28); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(30 + name.length + z.length, 16);
  assert.equal((await openFile(asFile(Buffer.concat([local, name, z, central, name, end]), 'x.zip'))).people.length, 7);
  const raw = {v: 1, config: {title: 'T', heart: ['a', 'zz'], made: 1}, people: [{id: 'a', name: 'Ann Moss', living: false}, {id: 'b', name: 'Bo Moss', parents: ['a', 'a', 'gone', 'b'], spouses: null}, null, {id: 'a', name: 'Twin'}], photos: {portraits: {a: 'javascript:alert(1)'}}}, t = await openFile(asFile(JSON.stringify(raw), 'tree.json'));
  assert.equal(t.people.length, 2); assert.deepEqual(t.people[1].parents, ['a']); assert.deepEqual(t.config.heart, ['a']); assert.deepEqual(t.photos.portraits, {}); assert.equal(t.trust, true);
  const page = '<!doctype html><script type="application/json" id="ui-added-people">{"people":[{"id":"added-cy","name":"Cy Moss","parents":["b"]}]}</script><script type="application/json" id="tree-data">' + JSON.stringify(raw) + '</script>', s = await openFile(asFile(page, 'x.html')); assert.equal(s.people.length, 3); assert.equal(s.people[2].living, true); assert.throws(() => readTree({people: []}));
});

test('hearts, roots, branches and very big families', async () => {
  const r = await read('family-551.ged'), x = indexOf(r.people), s = suggestHearts(r.people, {first: r.first}); assert.ok(s.length >= 2 && s[0].why === 'most'); assert.ok(s.some(h => h.why === 'first' && h.ids[0] === r.first)); const olaf = one(r, 'Olaf Thornquist').id, ingrid = one(r, 'Ingrid Solheim').id;
  assert.equal(roots(x, [olaf, ingrid]).size, 2); assert.equal(branches(x, [olaf, ingrid]).size, 2); assert.equal(joined(x, [olaf]).size, 7); assert.equal(nearest(x, [olaf], 3).size, 3); const k = sketch(x, [olaf, ingrid]); assert.equal(k.dots.length, 6); assert.ok(k.dots.every(d => Number.isFinite(d.x + d.y)));
  assert.deepEqual(suggestHearts([]), []); assert.equal(suggestHearts([{id: 'a', name: 'A', sex: 'U', parents: [], spouses: []}])[0].ids[0], 'a');
});

test('a very large file is read in short steps', async () => {
  let t = '0 HEAD\n1 CHAR UTF-8\n'; const n = 60000, rows = []; for (let i = 0; i < n; i++) rows.push('0 @I' + i + '@ INDI\n1 NAME Person' + i + ' /Bigfamily/\n1 SEX ' + 'MF'[i % 2] + '\n1 BIRT\n2 DATE ' + (1500 + (i % 450)) + '\n2 PLAC Some Town, Some County, Some Land\n1 NOTE ' + 'words and more words '.repeat(20) + '\n1 FAMC @F' + (i >> 1) + '@\n'); for (let i = 0; i < n / 2; i++) rows.push('0 @F' + i + '@ FAM\n1 HUSB @I' + (i * 2) + '@\n1 WIFE @I' + (i * 2 + 1) + '@\n' + [1, 2].map(k => i * 4 + k < n ? '1 CHIL @I' + (i * 4 + k) + '@\n' : '').join('')); t += rows.join('') + '0 TRLR\n';
  // processor time, not the clock on the wall, so a busy computer does not fail it
  const now = () => { const u = process.threadCpuUsage ? process.threadCpuUsage() : process.cpuUsage(); return (u.user + u.system) / 1000; };
  let turns = 0, last = now(), longest = 0; const r = await parseGedcom(new Uint8Array(Buffer.from(t)), {onProgress: p => { assert.ok(p.part >= 0 && p.part <= 1); }, rest: () => { turns++; longest = Math.max(longest, now() - last); return new Promise(ok => setTimeout(() => { last = now(); ok(); }, 0)); }});
  assert.equal(r.people.length, n); assert.ok(turns > 20, 'it stopped to breathe'); longest = Math.max(longest, now() - last); assert.ok(longest < 250, 'longest step ' + longest); await assert.rejects(parseGedcom(new Uint8Array(Buffer.from(t)), {signal: {aborted: true}}), {code: 'stopped'});
});
// The work is done in one go, so nothing in a strange file may take longer and longer as it grows.
test('no file can freeze the page', async () => {
  const quick = async (what, run) => { const c0 = process.cpuUsage(); await run().catch(() => {}); const c = process.cpuUsage(c0); assert.ok((c.user + c.system) / 1000 < 2500, what + ' took too long'); }, note = s => async () => { const t = await parseGedcom('0 HEAD\n1 GEDC\n0 @I1@ INDI\n1 NAME A /B/\n1 DEAT Y\n1 NOTE ' + s); const w = createWork(); w.begin(t); w.set({notes: true}, 'x'); w.compose(); };
  for (const [k, s] of Object.entries({angles: '<p>' + '<'.repeat(19e4), tags: '<p '.repeat(6e4), scripts: '<p>' + '<script>'.repeat(2e4) + '</style>', letters: 'a'.repeat(19990) + ' 1', dots: 'a.'.repeat(9e4) + '@', capitals: 'A. '.repeat(6e3)})) await quick(k, note(s));
  await quick('page', () => openFile(asFile('<html>' + '<script '.repeat(5e4), 'a.html'))); await quick('dates', async () => plainDate('a ' + '?'.repeat(8e4) + 'x')); await quick('phrase', async () => plainDate('', '?'.repeat(8e4) + 'x'));
  assert.equal(plainText('<p>One</p><script>two</script><style>x</style>three'), 'One\nthree');
});
test('a zip that lies about its size is let go', async () => {
  const z = (body, says) => { const name = Buffer.from('a.ged'), packed = zlib.deflateRawSync(body), a = Buffer.alloc(30), c = Buffer.alloc(46), e = Buffer.alloc(22); a.writeUInt32LE(0x04034b50, 0); a.writeUInt16LE(8, 8); a.writeUInt16LE(5, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(packed.length, 20); c.writeUInt32LE(says, 24); c.writeUInt16LE(5, 28); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 10); e.writeUInt32LE(51, 12); e.writeUInt32LE(35 + packed.length, 16); return new Uint8Array(Buffer.concat([a, name, packed, c, name, e])); };
  const big = Buffer.alloc(5e6, 48); assert.equal(await unzip(z(big, 100)), null); const ok = await unzip(z(big, 5e6)); assert.equal(ok.bytes.length, 5e6); assert.ok(ok.bytes.every(b => b === 48)); assert.equal(await unzip(z(big, 5e6), undefined, 1e6), null);
});

// ---- what families write down. ged(rows) is a small file, and find(name) is a person in it ----
const ged = async (...rows) => { const r = await parseGedcom('0 HEAD\n1 GEDC\n2 VERS 5.5.1\n' + rows.flat(9).join('\n') + '\n0 TRLR\n'); return {...r, find: n => one(r, n), ids: (...n) => n.map(x => one(r, x).id)}; };
const who = (id, name, birth, death, ...more) => ['0 @' + id + '@ INDI', '1 NAME ' + name, '1 BIRT', '2 DATE ' + birth, ...(death ? ['1 DEAT', '2 DATE ' + death] : []), ...more], fam = (id, a, b, ...more) => ['0 @' + id + '@ FAM', ...(a ? ['1 HUSB @' + a + '@'] : []), ...(b ? ['1 WIFE @' + b + '@'] : []), ...more];
const saved = (t, set = {}) => { const w = createWork(); w.begin(t); w.set({scope: 'all', ...set}, 'x'); const o = w.compose(); return {...o, w, of: n => o.raw.people.find(p => p.name === n)}; };

test('the family that raised a child comes first, however the file says it', async () => {
  const couples = [who('A', 'Otto /Brandt/', '1900', '1970', '1 SEX M'), who('B', 'Greta /Holm/', '1902', '1980', '1 SEX F'), who('C', 'Rolf /Tamm/', '1901', '1960', '1 SEX M'), who('D', 'Ilse /Kruse/', '1905', '1990', '1 SEX F')], way = {
    'PEDI on one side': [['1 FAMC @F1@', '2 PEDI adopted', '1 FAMC @F2@'], [], []], 'PEDI on both': [['1 FAMC @F2@', '2 PEDI birth', '1 FAMC @F1@', '2 PEDI adopted'], [], []], 'an event': [['1 ADOP', '2 FAMC @F1@', '3 ADOP BOTH', '1 FAMC @F1@', '1 FAMC @F2@'], [], []], 'an event alone': [['1 ADOP', '2 FAMC @F1@', '1 FAMC @F2@'], [], []], 'on the family': [[], ['2 _FREL Adopted', '2 _MREL Adopted'], ['2 _FREL Natural', '2 _MREL Natural']]};
  for (const [name, [own, f1, f2]] of Object.entries(way)) for (const death of ['1999', '']) {
    const t = await ged(...couples, who('L', 'Lena /Brandt/', death ? '1930' : '1990', death, ...own), fam('F2', 'C', 'D', '1 CHIL @L@', ...f2), fam('F1', 'A', 'B', ...(name === 'an event alone' ? [] : ['1 CHIL @L@', ...f1]))), l = t.find('Lena Brandt'), {raw, of} = saved(t), s = JSON.stringify(raw);
    assert.deepEqual(l.parents, t.ids('Otto Brandt', 'Greta Holm'), name); assert.deepEqual(l.x.other, t.ids('Rolf Tamm', 'Ilse Kruse'), name); assert.doesNotMatch(s, /adopt|otherKind/i); assert.equal(of('Lena Brandt').via, undefined);
    assert.equal(of('Lena Brandt').bio, death ? 'The records also name Rolf Tamm and Ilse Kruse as parents.' : ''); assert.equal(joined(indexOf(t.people), [t.find('Otto Brandt').id]).size, death ? 5 : 3, name); // a living child's other parents are not brought in
  }
  const lone = await ged(couples, who('L', 'Lena /Brandt/', '1930', '1999', '1 FAMC @F1@', '2 PEDI adopted', '1 FAMC @F2@', '2 PEDI birth'), fam('F1', 'A', '', '1 CHIL @L@'), fam('F2', '', 'D', '1 CHIL @L@')); assert.deepEqual(lone.find('Lena Brandt').parents, lone.ids('Otto Brandt')); // never one from each
  const step = await ged(couples, who('L', 'Lena /Tamm/', '1930', '1999'), fam('F2', 'C', 'D', '1 CHIL @L@'), fam('F1', 'A', 'D', '1 CHIL @L@', '2 _FREL Adopted', '2 _MREL Natural')); assert.deepEqual(step.find('Lena Tamm').parents, step.ids('Otto Brandt', 'Ilse Kruse')); // adopted by her mother's husband
});
test('step, foster and guardian homes are named for what they are, and only for people who have died', async () => {
  const pair = [who('A', 'Hal /Tarn/', '1890', '1970', '1 SEX M'), who('B', 'Edie /Marsh/', '1898', '1980', '1 SEX F'), who('C', 'Rolf /Eng/', '1895', '1960', '1 SEX M')], make = (death, birth = '1926') => ged(pair, who('N', 'Ned /Crisp/', birth, death, '1 FAMC @F1@', '2 PEDI foster'), who('V', 'Van /Hoole/', birth, death), who('T', 'Tilda /Tarn/', birth, death, '1 FAMC @F1@', '2 PEDI birth', '1 FAMC @F2@', '2 PEDI step'), fam('F1', 'A', 'B', '1 CHIL @N@', '1 CHIL @V@', '2 _FREL Step', '2 _MREL Step', '1 CHIL @T@'), fam('F2', 'C', 'B', '1 CHIL @T@'));
  const t = await make('1999'), {of, raw} = saved(t), [hal, edie] = t.ids('Hal Tarn', 'Edie Marsh'); assert.deepEqual(of('Ned Crisp').via, {[hal]: 'foster', [edie]: 'foster'}); assert.deepEqual(of('Van Hoole').via, {[hal]: 'step', [edie]: 'step'}); assert.equal(of('Tilda Tarn').via, undefined); assert.equal(of('Tilda Tarn').bio, 'The records also name Rolf Eng as a step-parent.');
  const again = readTree(JSON.parse(JSON.stringify(raw))), w = createWork(); w.begin(again); assert.deepEqual(w.compose().raw.people.find(p => p.name === 'Ned Crisp').via, {[hal]: 'foster', [edie]: 'foster'}); w.set({over: {[edie]: 'living'}}, 'x'); assert.deepEqual(w.compose().raw.people.find(p => p.name === 'Ned Crisp').via, {[hal]: 'foster'});
  assert.doesNotMatch(JSON.stringify(saved(await make('', '1990')).raw), /foster|step|"via"/);
});
test('a marriage that ended, one that never was, and one with no date', async () => {
  const two = d => [who('A', 'Basil /Corrie/', d ? '1900' : '1970', d), who('B', 'Hilda /Venn/', d ? '1902' : '1972', d)], of = async (d, ...more) => { const {raw, of} = saved(await ged(two(d), fam('F', 'A', 'B', ...more))), {id, ...s} = of('Basil Corrie').spouses[0]; assert.deepEqual(readTree(raw).people[0].spouses[0], {id, ...s}); return s; };
  assert.deepEqual(await of('1988', '1 MARR', '2 DATE 1923', '1 DIV', '2 DATE 1930'), {married: '1923', ended: true, wed: true}); for (const d of ['1 DIV Y', '1 DIV', '1 ANUL', '1 EVEN\n2 TYPE Divorce']) assert.equal((await of('1988', '1 MARR Y', d)).ended, true, d);
  assert.deepEqual(await of('1988', '1 MARR'), {wed: true}); assert.deepEqual(await of('1988'), {}); assert.deepEqual(await of('1988', '1 DIV N'), {}); assert.deepEqual(await of('1988', '1 MARR', '2 DATE 1923', '1 DIV', '2 DATE 1930', '1 MARR', '2 DATE 1935'), {married: '1923', wed: true}); // they married again
  for (const n of ['1 EVEN\n2 TYPE Never married', '1 _STAT Not Married', '1 NO MARR']) assert.deepEqual(await of('1988', n), {wed: false}, n);
  assert.deepEqual(await of('', '1 MARR', '2 DATE 1994', '1 DIV', '2 DATE 1999'), {}); assert.deepEqual(await of('1988', '1 MARR', '1 DIV Y', '2 RESN confidential'), {wed: true});
});
test('names with the family name first, and names that are not numbers', async () => {
  for (const [raw, name, given, first] of [['/Nguyễn/ Văn Hùng', 'Nguyễn Văn Hùng', 'Văn Hùng', true], ['/Kovács/ Iván', 'Kovács Iván', 'Iván', true], ['/Yang/ Xi', 'Yang Xi', 'Xi', true], ['/Trần/ Vi', 'Trần Vi', 'Vi', true], ['/Smith/ III', 'Unknown Smith III', '', undefined], ['/Smith/ Jr.', 'Unknown Smith Jr.', '', undefined], ['Ann /Moss/ III', 'Ann Moss III', 'Ann', undefined], ['Moss, Ann', 'Ann Moss', 'Ann', undefined], ['Ann Moss, Jr', 'Ann Moss, Jr', 'Ann Moss, Jr', undefined], ['MOSS Ann', 'MOSS Ann', 'Ann', true], ['Edward, Duke of Hill', 'Edward, Duke of Hill', 'Edward, Duke of Hill', undefined]]) {
    const p = (await ged('0 @A@ INDI', '1 NAME ' + raw)).people[0]; assert.equal(p.name, name); assert.equal(p.x.given, given, raw); assert.equal(p.familyFirst, first, raw);
  }
  const t = await ged(who('A', '/Phạm/ Ngọc Lan', '1990', '')), get = mode => saved(t, {mode}).raw.people[0]; assert.equal(get('names').familyFirst, true); assert.equal(get('living').familyFirst, undefined); assert.equal(get('first').familyFirst, undefined); assert.equal(get('first').name, 'Ngọc Lan'); const w = createWork(); w.begin(readTree(saved(t).raw)); assert.equal(w.compose().raw.people[0].familyFirst, true); w.set({mode: 'first'}, 'x'); assert.equal(w.compose().raw.people[0].name, 'Ngọc Lan');
});
test('nicknames and married names are kept', async () => {
  const of = async (...rows) => (await ged(who('A', 'Agnes May /Dorn/', '1900', '1980'), ...rows)).people[0].x, x = await of('1 NAME Agnes May /Dorn/', '2 NICK "Nessie"', '2 _AKA Granny Bun', '2 _MARNM Vell', '1 NAME Agnes /Vell/', '1 NAME Agnes May /Dorn/');
  assert.deepEqual(x.aka, ['Agnes Vell', 'Agnes May Vell', 'Nessie', 'Granny Bun']); assert.equal(x.facts[0], 'Also recorded as Agnes Vell, Agnes May Vell, Nessie, Granny Bun.'); assert.deepEqual((await of('1 NAME Agnes /Dorn/', '2 NICK May', '2 _MARNM Agnes /Vell/')).aka, ['Agnes Dorn', 'Agnes Vell']); assert.deepEqual((await of()).aka, []);
});
test('stories beside events and marriages come with the notes, never by themselves', async () => {
  const rows = d => [who('A', 'Ida /Wren/', '1892', '1970', '2 CAUS Heart failure', '2 NOTE She was singing.', '1 EVEN Drove an ambulance', '2 TYPE Service', '2 DATE 1917', '2 PLAC Rouen', '1 _MILT Third Foot', '1 EDUC Hill School', '1 EVEN secret thing', '2 RESN confidential', '1 EVEN ida@example.org', '2 TYPE Email', '1 CENS', '1 RESI', '1 RESI'), who('B', 'Paul /Moss/', d ? '1890' : '1930', d), fam('F', 'A', 'B', '1 MARR', '2 NOTE They married twice.')];
  const t = await ged(rows('1960')), on = saved(t, {notes: true}); assert.equal(saved(t).of('Ida Wren').bio, ''); assert.equal(on.of('Ida Wren').bio, 'Service: Drove an ambulance (1917, Rouen).\n\nMilitary service: Third Foot.\n\nSchool: Hill School.\n\nCause of death: Heart failure.\n\nShe was singing.\n\nThey married twice.'); assert.equal(on.of('Paul Moss').bio, 'They married twice.');
  assert.deepEqual(t.unused, [{text: 'Homes and addresses', count: 2}, {text: 'Census entries', count: 1}]); const l = saved(await ged(rows('')), {notes: true}); assert.doesNotMatch(JSON.stringify(l.raw), /twice/); assert.equal(l.w.keeper.tell('p1', l.w.person('p1').x.note), l.of('Ida Wren').bio); // what they read is what is saved
});
test('a long story ends after a whole sentence, and is named', async () => {
  const say = n => Array.from({length: n}, (_, i) => 'Entry ' + i + ' says that Paul went down to the harbour in the rain.').join(' '), of = async note => { const t = await ged(who('A', 'Paul /Moss/', '1850', '1920', '1 NOTE ' + note)), o = saved(t, {notes: true}); return [o.raw.people[0].bio, o.cut]; };
  const [a, c0] = await of(say(150)); assert.equal(a, say(150)); assert.deepEqual(c0, []); const [b, c1] = await of(say(600)); assert.ok(b.length > 19000 && b.length <= 20000); assert.match(b, /in the rain\.$/); assert.deepEqual(c1, ['p1']); const [c, c2] = await of('word '.repeat(9000)); assert.match(c, /word…$/); assert.deepEqual(c2, ['p1']);
});
test('notes hidden twice in web marks are cleaned once more', () => {
  assert.equal(plainText('&lt;p&gt;She sang &amp;amp; danced.&lt;/p&gt;&lt;p&gt;Often.&lt;/p&gt;'), 'She sang & danced.\nOften.'); assert.equal(plainText('<p>He wrote &lt;b&gt; on the page.</p>'), 'He wrote <b> on the page.'); assert.equal(plainText('5 &lt; 6 &amp;amp; 7'), '5 < 6 &amp; 7');
});
test('a baby who was stillborn is not counted as living', async () => {
  const b = (...rows) => ged('0 @A@ INDI', ...rows), dead = async (...rows) => saved(await b(...rows)).raw.people[0]; for (const rows of [['1 NAME Clara /Vogel/', '1 BIRT', '2 DATE 1981', '2 TYPE Stillborn'], ['1 NAME Clara /Vogel/', '1 BIRT', '2 DATE 1981', '2 NOTE Stillborn.'], ['1 NAME Clara /Vogel/', '1 BIRT', '2 DATE 1981', '1 EVEN', '2 TYPE Stillbirth', '2 DATE 1981'], ['1 NAME Clara /Vogel/', '1 BIRT', '2 DATE 1981', '1 DEAT', '2 TYPE stillborn'], ['1 NAME Stillborn /Vogel/', '1 BIRT', '2 DATE 1981']]) { const p = await dead(...rows); assert.equal(p.living, false, rows.join()); assert.equal(p.birth, '1981'); assert.equal(p.death, ''); }
  for (const rows of [['2 NOTE Her twin was stillborn'], ['2 NOTE Born after a stillborn brother.'], ['2 TYPE Not stillborn'], ['1 EVEN', '2 TYPE Stillbirth', '2 DATE 2009'], ['1 EVEN', '2 TYPE Stillbirth', '1 FAMS @F@']]) assert.equal((await dead('1 NAME Clara /Vogel/', '1 BIRT', '2 DATE 1981', ...rows)).living, true, rows.join());
});

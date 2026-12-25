// The build script: what it puts in the page, and what it keeps out. Everyone here is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'living-tree-')); test.after(() => fs.rmSync(dir, {recursive: true, force: true}));
const run = (script, ...a) => spawnSync(process.execPath, [path.join(root, 'scripts', script), ...a], {encoding: 'utf8'}), part = (html, id) => html.match(new RegExp('<script[^>]*id="' + id + '"[^>]*>([\\s\\S]*?)</script>'))[1];
const build = raw => { const from = path.join(dir, 'tree.json'), to = path.join(dir, 'page.html'); fs.rmSync(to, {force: true}); fs.writeFileSync(from, typeof raw === 'string' ? raw : JSON.stringify(raw)); const r = run('build.mjs', from, to), html = fs.existsSync(to) ? fs.readFileSync(to, 'utf8') : ''; return {...r, html, tree: html && JSON.parse(part(html, 'tree-data'))}; };
const jpg = 'data:image/jpeg;base64,AAAA', secret = {birth: '17 Sep 1988', birthPlace: 'Quillon', bio: 'A nurse at Quillon.', sources: [{title: 'Quillon list'}]};

test('nothing private about a living person is in the built page, however the file was written', () => {
  const {html, tree, stdout, status} = build({config: {heart: ['old', 'maren-1988']}, people: [
    {id: 'old', name: 'Olaf Moss', birth: '1900', death: '1970', bio: 'He kept bees.', spouses: [{id: 'maren-1988', married: '4 June 2011', place: 'Quillon'}]},
    {id: 'maren-1988', name: 'Maren Thornquist (1988)', parents: [], ...secret}, {id: 'tess', name: 'Tess Moss', living: true, parents: ['old', 'maren-1988'], ...secret}, {id: 'bo', name: 'Bo Moss', living: 'false', ...secret}, {id: 'cy', name: 'Cy Moss', death: 'still living', ...secret}],
    photos: {portraits: {'maren-1988': jpg, old: jpg}, gallery: [{id: 'g', src: jpg, caption: 'Quillon', people: ['tess']}]}, story: {chapters: [{id: 'one', title: 'Two', lines: ['They met.'], focus: ['old', 'maren-1988'], see: {0: ['maren-1988']}}]}, journeys: {places: {}, journeys: [], births: [{id: 'tess', place: 'Quillon'}]}});
  assert.equal(status, 0); assert.doesNotMatch(part(html, 'tree-data'), /1988|Quillon|2011|nurse/); assert.deepEqual(tree.people.map(p => p.living), [false, true, true, true, true]); assert.equal(tree.people[0].bio, 'He kept bees.');
  const id = tree.people[1].id; assert.equal(tree.people[1].name, 'Maren Thornquist'); assert.deepEqual(tree.config.heart, ['old', id]); assert.deepEqual(tree.people[2].parents, ['old', id]); assert.deepEqual(tree.people[0].spouses, [{id}]); assert.deepEqual(tree.story.chapters[0].focus, ['old', id]); assert.deepEqual(tree.story.chapters[0].see, {0: [id]}); assert.deepEqual(Object.keys(tree.photos.portraits), ['old']);
  assert.match(stdout, /4 may be living/); assert.match(stdout, /2 photos were left out/);
});
test('the build names the words that a person should read again', () => {
  const {stdout} = build({people: [{id: 'a', name: 'Olaf Moss', birth: '1850', death: '1920', bio: 'Tess Moss was his joy.'}, {id: 'b', name: 'Tess Moss', living: true}], story: {chapters: [{id: 'x', title: 'One', lines: ['Tess Moss was born in 1988.', 'Tess Moss sings.'], focus: ['a']}]}});
  assert.match(stdout, /read these stories again.*Olaf Moss/); assert.match(stdout, /Tess Moss was born in 1988/); assert.doesNotMatch(stdout, /sings/);
});
test('the example family goes in whole', () => {
  const to = path.join(dir, 'sample.html'), r = run('build.mjs', path.join(root, 'sample/tree.json'), to), was = JSON.parse(fs.readFileSync(path.join(root, 'sample/tree.json'), 'utf8')), now = JSON.parse(part(fs.readFileSync(to, 'utf8'), 'tree-data'));
  assert.equal(r.status, 0); assert.doesNotMatch(r.stdout, /left out|may be living/); assert.deepEqual(now.photos, was.photos); assert.deepEqual(now.book, was.book); assert.deepEqual(now.config, was.config);
  for (const [i, p] of was.people.entries()) for (const k of ['id', 'name', 'birth', 'birthPlace', 'death', 'deathPlace', 'burial', 'bio']) assert.equal(now.people[i][k] || '', p[k] || '', p.id + ' ' + k);
});
test('words in the data never take the place of the program, and cannot end its script', () => {
  const bio = 'He signed his letters /*APP*/ and /*NOTICES*/ always. </script><b>$& $1', {html, tree} = build({people: [{id: 'a', name: 'Olaf Moss', birth: '1850', death: '1920', bio}]});
  assert.equal(tree.people[0].bio, bio); assert.ok(html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].length > 1e5); assert.match(part(html, 'notices'), /The Living Tree contributors[\s\S]*Salamander/);
});
test('a file that is not a tree is refused in plain words', () => {
  for (const [raw, says] of [['{"people": [}', /comma or a quote mark/], ['[]', /no list called "people"/], ['null', /no list called "people"/]]) { const r = build(raw); assert.equal(r.status, 1); assert.match(r.stderr, says); assert.doesNotMatch(r.stderr, /    at /); assert.equal(r.html, ''); }
});
test('the example family is exactly what its script makes', () => {
  const to = path.join(dir, 'sample.json'); assert.equal(run('make-sample.mjs', to).status, 0); assert.equal(fs.readFileSync(to, 'utf8'), fs.readFileSync(path.join(root, 'sample/tree.json'), 'utf8'));
});
test('importing a file says what was left out, and never takes a living name for the tree', () => {
  const from = path.join(dir, 'a.ged'), to = path.join(dir, 'a.json'); fs.writeFileSync(from, '0 HEAD\n1 SOUR X\n2 _TREE Imogen Fenwick Family Tree\n1 GEDC\n0 @1@ INDI\n1 NAME Ruth /Fenwick/\n1 DEAT\n2 DATE 2012\n1 CENS\n1 NOTE Imogen sings. Ruth baked.\n1 FAMS @F@\n0 @2@ INDI\n1 NAME Imogen /Fenwick/\n1 FAMC @F@\n0 @3@ INDI\n1 NAME Bo /Moss/\n0 @F@ FAM\n1 WIFE @1@\n1 CHIL @2@\n0 TRLR\n');
  const r = run('import.mjs', from, to, '--living', 'none', '--notes'), s = fs.readFileSync(to, 'utf8'); assert.equal(r.status, 0, r.stderr); assert.doesNotMatch(s, /Imogen/); assert.match(s, /Ruth baked/); assert.match(r.stdout, /not joined to the heart: Bo Moss/); assert.match(r.stdout, /name of someone who may be living/); assert.match(r.stdout, /taken out of the stories of: Ruth Fenwick/); assert.match(r.stdout, /census entries \(1\)/);
});
test('notes for the time capsule go into the page once, and cannot end their script', () => {
  const n = {id: 'note-1', from: 'Willa', text: 'Bread. </script><b>', date: '2026'}, {html, tree} = build({people: [{id: 'a', name: 'Olaf Moss', birth: '1850', death: '1920'}], notes: [n, {id: 5}]}); assert.deepEqual(JSON.parse(part(html, 'ui-added-people')), {v: 1, people: [], notes: [n]}); assert.equal('notes' in tree, false);
  const left = build({people: [{id: 'a', name: 'Olaf Moss', birth: '1850', death: '1920'}], gone: ['1ab2cd']}); assert.deepEqual(JSON.parse(part(left.html, 'ui-added-people')), {v: 1, people: [], notes: [], gone: ['1ab2cd']}); assert.equal('gone' in left.tree, false); // notes that were left out stay out
});
test('the build keeps plain added ids, and what became of them', () => {
  const id = 'added-k3j9x2m4q812', {tree} = build({config: {settled: {ab1: id, cd2: 'tess-1990', ef3: 'gone'}}, people: [{id, name: 'Bo Moss', living: true}, {id: 'tess-1990', name: 'Tess Moss', living: true}]}); assert.equal(tree.people[0].id, id); assert.deepEqual(tree.config.settled, {ab1: id, cd2: tree.people[1].id, ef3: ''}); assert.doesNotMatch(JSON.stringify(tree), /1990/);
});

// Things that only went wrong in one browser, or on one size of screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {landRings, worldField} from '../src/journeys/geo.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('a browser that hands back false pictures is noticed, and a little noise is not', async () => {
  let n = 0; const ask = async bend => { // a small canvas that keeps what is painted on it
    const px = new Uint8ClampedArray(32 * 32 * 4), g = {fillRect(x, y, w, h) { const c = this.fillStyle.match(/\d+/g).map(Number); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px.set([...c, 255], (j * 32 + i) * 4); }, getImageData: (x, y, w, h) => ({data: Uint8ClampedArray.from({length: w * h * 4}, (_, k) => { const p = k >> 2; return bend(px[((y + (p / w | 0)) * 32 + x + p % w) * 4 + k % 4], k); })})};
    globalThis.document = {createElement: () => ({getContext: () => g})}; try { return (await import('../src/maker/picture.js?' + ++n)).canPaint(); } finally { delete globalThis.document; }
  };
  assert.equal(await ask(v => v), true); assert.equal(await ask((v, k) => v + (k % 3) - 1), true); assert.equal(await ask(() => 255), false); assert.equal(await ask((v, k) => k * 37 % 256), false);
  const pic = read('src/maker/picture.js'); assert.ok(pic.indexOf('if (!canPaint()) throw') > 0 && pic.indexOf('if (!canPaint()) throw') < pic.indexOf('createImageBitmap(file'), 'it is asked before a photo is opened'); assert.match(read('src/book.js'), /if \(!canPaint\(\)\) return;/);
});
test('land and sea are right without reading a picture back', () => { // there is no canvas here either
  const w = 720, d = worldField(landRings(), w, true).image.data, land = (lat, lon) => d[Math.floor((90 - lat) * 2) * w + Math.floor((lon + 180) * 2)] > 0x8000;
  for (const [a, b] of [[23, 10], [40, -100], [-25, 134], [60, 100], [-10, -55], [67, 179]]) assert.ok(land(a, b), 'land at ' + a + ' ' + b); for (const [a, b] of [[30, -40], [0, -150], [-30, 80], [42, 51], [35, 18]]) assert.ok(!land(a, b), 'sea at ' + a + ' ' + b);
});
test('a built page has the title of the family, and no title can break it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'living-tree-')), title = t => { const from = path.join(dir, 'a.json'), to = path.join(dir, 'a.html'); fs.writeFileSync(from, JSON.stringify({config: {title: t}, people: [{id: 'a', name: 'Olaf Moss', birth: '1850', death: '1920'}]})); assert.equal(spawnSync(process.execPath, [path.join(root, 'scripts/build.mjs'), from, to]).status, 0); return fs.readFileSync(to, 'utf8').match(/<title>([^<]*)<\/title>/)[1]; };
  try { assert.equal(title('The Wrenfield Tree'), 'The Wrenfield Tree'); assert.equal(title(undefined), 'The Living Tree'); assert.equal(title(' '), 'The Living Tree'); assert.equal(title('Moss & </title><b> $&'), 'Moss &#38; &#60;/title&#62;&#60;b&#62; $&#38;'); } finally { fs.rmSync(dir, {recursive: true, force: true}); }
});
test('names that were found are never under the words about the example', () => { // :has() is too new for some browsers, so the page says it with a class
  assert.match(read('src/ui.js'), /toggle\('ui-found', search\.el\.classList\.contains\('ui-open'\)\)/); assert.match(read('src/ui/style.js'), /\.ui-top\.ui-found~\.ui-sample\{visibility:hidden\}/);
});
test('the browser\'s own append() is never given a "false" to write down', () => {
  for (const f of ['src/ui.js', ...fs.readdirSync(path.join(root, 'src/ui')).map(n => 'src/ui/' + n)]) for (const [m] of read(f).matchAll(/\.append\(h\([^\n]*?\), !?[A-Z][\w.]* && /g)) assert.fail(f + ' ' + m.slice(0, 80));
});
test('nothing is drawn larger than the device can hold', () => {
  for (const f of ['src/engine.js', 'src/journeys.js']) assert.match(read(f), /\*adapt,MOST\/w,MOST\/h\)/, f);
});

// The plain page around the tree: what people see when it cannot grow.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the page says something kind when it cannot open', () => {
  const html = read('index.html'); assert.match(html, /<noscript>[\s\S]*Chrome, Edge, Firefox or Safari[\s\S]*<\/noscript>/); assert.match(html, /id="boot"[^>]*role="status"/);
  const net = html.search(/addEventListener\(['"]error/), app = html.search(/<script type="module"/); assert.ok(net > 0 && net < app, 'the small script that catches errors comes before the tree');
});
test('older browsers only miss decoration', () => { // a browser that does not know :has() throws the whole rule away
  for (const f of ['src/ui/style.js', 'src/maker/style.js']) for (const [, name, rule] of read(f).matchAll(/([^{}]*:has\([^{}]*)\{([^{}]*)\}/g)) assert.ok(!/visibility|display|opacity|pointer-events/.test(rule) && !name.replace(/\([^()]*(\([^()]*\))*[^()]*\)/g, '').includes(','), f + ' ' + name);
  assert.match(read('src/ui/style.js'), /\.ui-panel\.ui-on>\*\{visibility:visible\}/); // without this the panel now and then opened empty
});

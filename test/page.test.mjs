// The plain page around the tree: what people see when it cannot grow.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the page says something kind when it cannot open', () => {
  const html = read('index.html'); assert.doesNotMatch(html, /<noscript/); assert.match(html, /id="boot"[^>]*><p[^>]*>This is only a preview[^<]*Chrome, Edge, Firefox or Safari[^<]*<\/p><\/div><script>/); assert.match(html, /id="boot"[^>]*role="status"/);
  const net = html.search(/addEventListener\(['"]error/), app = html.search(/<script type="module"/); assert.ok(net > 0 && net < app, 'the small script that catches errors comes before the tree');
});
test('older browsers only miss decoration', () => { // a browser that does not know :has() throws the whole rule away
  for (const f of ['src/ui/style.js', 'src/maker/style.js']) for (const [, name, rule] of read(f).matchAll(/([^{}]*:has\([^{}]*)\{([^{}]*)\}/g)) assert.ok(!/visibility|display|opacity|pointer-events/.test(rule) && !name.replace(/\([^()]*(\([^()]*\))*[^()]*\)/g, '').includes(','), f + ' ' + name);
  assert.match(read('src/ui/style.js'), /\.ui-panel\.ui-on>\*\{visibility:visible\}/); // without this the panel now and then opened empty
});
test('a page saved with the browser starts new', () => { // the copies a page makes of itself are read as store.js loads, so the clearing must come before it
  const main = read('src/main.js'); assert.ok(main.indexOf("'./fresh.js'") > 0 && main.indexOf("'./fresh.js'") < main.indexOf("'./bus.js'"), 'fresh.js is first');
  const html = read('index.html'), fresh = read('src/fresh.js'); for (const i of fresh.match(/HOSTS = \[([^\]]*)\]/)[1].match(/\w+/g)) assert.ok(html.includes('id="' + i + '"'), i); assert.equal(html.split('</head>')[0].match(/<style/g).length, 1);
  assert.match(html, /if\(!b\)\{b=document\.createElement/); // the kind message finds a place even when the first words are gone
});
test('a saved tree says "Change this tree" everywhere, and only the example says "Make your own"', () => {
  const ui = read('src/ui.js'), intro = read('src/story/intro.js'); assert.match(ui, /const MAKE = CONFIG\.sample \? 'Make your own' : 'Change this tree'/); assert.equal(ui.match(/btn\('Make your own/g), null);
  assert.match(intro, /change = !CONFIG\.sample[^\n]*Change this tree[^\n]*This one stays as it is/); assert.match(read('src/maker/steps.js'), /'Change this tree'/);
});
test('the keyboard can scroll the book, a long journey and a half open card', () => {
  const book = read('src/book.js'); for (const k of ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']) assert.match(book, new RegExp(k + ': ')); assert.match(book, /else move\(e\)/);
  assert.match(read('src/journeys/panel.js'), /line\.tabIndex=0/); assert.match(read('src/ui/panel.js'), /\['PageDown', 'End'\]/);
});

// Opens a built page in Chrome, wide and at phone size. Fails on any page error, and on any try to reach the internet.
// Then it tries two things families do: the Back button of a phone, and the browser's own "Save page as".
// Usage: node scripts/check-page.mjs [page.html]   Set CHROME_PATH if Chrome is not in its usual place. SOFT=1 draws without a graphics card.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), page = path.resolve(process.argv[2] || path.join(root, 'dist/living-tree.html')), stop = m => { console.error(m); process.exit(1); };
if (!fs.existsSync(page)) stop('There is no page at ' + page + '. Run "npm run build" first.');
const soft = process.env.CI || process.env.SOFT, LOOKS = [['wide', {width: 1280, height: 800}], ['phone', {width: 390, height: 844, isMobile: true, hasTouch: true}]], WAYS = ['', 'explore', 'film', 'journeys', 'make'];
const chrome = await puppeteer.launch({...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'}), protocolTimeout: 300000, args: ['--mute-audio', ...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [])]}).catch(e => stop('Chrome did not start: ' + e.message));
const wrong = [], nap = ms => new Promise(r => setTimeout(r, ms)), kept = fs.mkdtempSync(path.join(os.tmpdir(), 'living-tree-')); // holds a copy of the page, and is always thrown away
try {
  for (const [look, size] of LOOKS) for (const way of WAYS) {
    const name = look + ' #' + way, note = m => wrong.push(name + ': ' + String(m).slice(0, 300)), own = await chrome.createBrowserContext(), tab = await own.newPage();
    tab.on('pageerror', e => note(e.message)); tab.on('console', m => m.type() === 'error' && note(m.text())); tab.on('request', r => /^(file|data|blob|about):/.test(r.url()) || note('tried to reach ' + r.url()));
    try { await tab.setViewport(size); await tab.goto(pathToFileURL(page) + (way && '#' + way), {timeout: 120000}); await tab.waitForFunction('window.__ready', {timeout: 120000}); await new Promise(r => setTimeout(r, 3000)); } catch (e) { note('did not open: ' + e.message); }
    await own.close(); console.log((wrong.some(w => w.startsWith(name + ':')) ? 'WRONG  ' : 'fine   ') + name);
  }
  const tryOut = async (name, size, work) => {
    const note = m => wrong.push(name + ': ' + String(m).slice(0, 300)), own = await chrome.createBrowserContext(), tab = await own.newPage(), open = async f => { await tab.goto(pathToFileURL(f) + '#explore', {timeout: 120000}); await tab.waitForFunction('window.__ready', {timeout: 120000}); await nap(2500); };
    tab.on('pageerror', e => note(e.message)); try { await tab.setViewport(size); await work(tab, note, open); } catch (e) { note(e.message); }
    await own.close(); console.log((wrong.some(w => w.startsWith(name + ':')) ? 'WRONG  ' : 'fine   ') + name);
  };
  const look = tab => tab.evaluate(() => document.querySelector('.ui') && ({panel: document.querySelector('.ui').dataset.panel, mode: document.documentElement.dataset.mode, book: !!document.querySelector('.lb:not(.lb-out)')})), back = async tab => { await tab.evaluate(() => { setTimeout(() => history.back()); }); await nap(soft ? 5000 : 1500); /* drawing without a graphics card is slow */ return tab.url() === 'about:blank' ? null : look(tab); };
  await tryOut('the Back button', LOOKS[1][1], async (tab, note, open) => {
    await tab.goto('about:blank'); await open(page); if (!await tab.evaluate(() => __app.data.PEOPLE.length)) return;
    await tab.touchscreen.tap(195, 40); const card = () => tab.evaluate(() => { __app.ui.openPerson(__app.data.PEOPLE[0].id); });
    await card(); await nap(1000); if ((await look(tab)).panel !== 'person') return note('the card did not open'); let now = await back(tab); if (!now) return note('it left the page while a card was open'); if (now.panel) note('the card stayed open');
    for (const [what, start, shut] of [['the book', () => __app.ui.hasBook && __app.ui.openBook(), s => !s.book], ['the journeys', () => __app.ui.hasJourneys && __app.bus.setMode('journeys'), s => s.mode !== 'journeys'], ['the film', () => __app.engine && __app.bus.setMode('film'), s => s.mode !== 'film']]) { if (!await tab.evaluate(start).then(v => v !== false && v !== null)) continue; await nap(1500); if (shut(await look(tab))) continue; now = await back(tab); if (!now) return note('it left the page from ' + what); if (!shut(now)) note(what + ' stayed open'); }
    await card(); await nap(1000); await tab.evaluate(() => __app.ui.close()); await nap(soft ? 4000 : 1000); if (await back(tab)) note('after closing a card with its own button, it took more than one press to leave');
  });
  for (const [look, size] of LOOKS) await tryOut('the words in every panel, ' + look, size, async (tab, note, open) => { // a word that no person wrote, alone on a line
    await open(page); for (const [name, show] of [['everyone', () => __app.ui.openList()], ['add', () => __app.ui.openAdd()], ['related', () => __app.ui.openConnect()], ['a card', () => { const p = __app.data.PEOPLE[0]; if (p) __app.ui.openPerson(p.id); }], ['help', () => { [...document.querySelectorAll('button')].filter(b => b.getAttribute('aria-label') === 'Help').find(b => b.checkVisibility())?.click(); }], ['credits', () => { [...document.querySelectorAll('.ui-panel button')].find(b => b.textContent === 'Credits and licences')?.click(); }]]) {
      await tab.evaluate(show); await nap(soft ? 2000 : 600); const word = await tab.evaluate(() => document.querySelector('.ui').innerText.split('\n').map(s => s.trim()).find(s => /^(undefined|null|false|true|NaN|\[object .*\])$/.test(s))); if (word) note('the word "' + word + '" stands in ' + name);
    }
  });
  await tryOut('saved by the browser, then opened', LOOKS[0][1], async (tab, note, open) => {
    let from = page; for (const n of [1, 2]) { // a copy of a copy must not pile up either
      await open(from); await tab.evaluate(() => { const p = __app.data.PEOPLE[0]; if (p) __app.ui.openPerson(p.id); }); await nap(800);
      from = path.join(kept, n + '.html'); fs.writeFileSync(from, '<!doctype html>' + await tab.evaluate(() => document.documentElement.outerHTML));
    }
    const count = () => ['#stage canvas', 'head style', '.ui', '.ui-panel.ui-on'].map(s => document.querySelectorAll(s).length).join(); await open(page); const first = await tab.evaluate(count); await open(from); const then = await tab.evaluate(count); if (first !== then) note('something was left over from before: ' + first + ' became ' + then);
  });
} finally { await Promise.race([chrome.close(), nap(20000).then(() => chrome.process()?.kill('SIGKILL'))]).catch(() => {}); /* on a busy computer Chrome now and then forgets to stop */ fs.rmSync(kept, {recursive: true, force: true}); }
if (wrong.length) stop('\n' + [...new Set(wrong)].join('\n'));
process.exit(0);

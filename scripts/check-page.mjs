// Opens a built page in Chrome, wide and at phone size. Fails on any page error, and on any try to reach the internet.
// Usage: node scripts/check-page.mjs [page.html]   Set CHROME_PATH if Chrome is not in its usual place. SOFT=1 draws without a graphics card.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), page = path.resolve(process.argv[2] || path.join(root, 'dist/living-tree.html')), stop = m => { console.error(m); process.exit(1); };
if (!fs.existsSync(page)) stop('There is no page at ' + page + '. Run "npm run build" first.');
const soft = process.env.CI || process.env.SOFT, LOOKS = [['wide', {width: 1280, height: 800}], ['phone', {width: 390, height: 844, isMobile: true, hasTouch: true}]], WAYS = ['', 'explore', 'film', 'journeys', 'make'];
const chrome = await puppeteer.launch({...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'}), protocolTimeout: 300000, args: ['--mute-audio', ...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [])]}).catch(e => stop('Chrome did not start: ' + e.message));
const wrong = [];
try {
  for (const [look, size] of LOOKS) for (const way of WAYS) {
    const name = look + ' #' + way, note = m => wrong.push(name + ': ' + String(m).slice(0, 300)), own = await chrome.createBrowserContext(), tab = await own.newPage();
    tab.on('pageerror', e => note(e.message)); tab.on('console', m => m.type() === 'error' && note(m.text())); tab.on('request', r => /^(file|data|blob|about):/.test(r.url()) || note('tried to reach ' + r.url()));
    try { await tab.setViewport(size); await tab.goto(pathToFileURL(page) + (way && '#' + way), {timeout: 120000}); await tab.waitForFunction('window.__ready', {timeout: 120000}); await new Promise(r => setTimeout(r, 3000)); } catch (e) { note('did not open: ' + e.message); }
    await own.close(); console.log((wrong.some(w => w.startsWith(name + ':')) ? 'WRONG  ' : 'fine   ') + name);
  }
} finally { await chrome.close(); }
if (wrong.length) stop('\n' + [...new Set(wrong)].join('\n'));

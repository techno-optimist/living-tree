// The gazetteer. Run with: node --test test/places.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { locate, within, countryOf } from '../src/journeys/places.js';

const km = (a, b, c, d) => { const r = Math.PI / 180, s = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); };
// text, lat, lon, how many km off is fine, and whether we should be sure of the town (null: either way)
const RIGHT = [
  ['Paris, Lamar, Texas, USA', 33.7, -95.6, 60, true], ['Paris, France', 48.9, 2.35, 30, true], ['Paris', 48.9, 2.35, 30, null],
  ['Cambridge, Cambridgeshire, England', 52.2, .12, 30, true], ['Cambridge, Middlesex, Massachusetts, USA', 42.4, -71.1, 30, true],
  ['Atlanta, Fulton, Georgia, USA', 33.75, -84.4, 40, true], ['Tbilisi, Georgia', 41.7, 44.8, 40, true], ['Savannah, Georgia', 32.1, -81.1, 40, true],
  ['Perth, Perthshire, Scotland', 56.4, -3.4, 40, true], ['Perth, Western Australia, Australia', -31.95, 115.9, 40, true],
  ['Birmingham, Warwickshire, England', 52.5, -1.9, 30, true], ['Birmingham, Jefferson, Alabama, USA', 33.5, -86.8, 40, true],
  ['Newcastle upon Tyne, Northumberland, England', 55, -1.6, 30, true], ['Newcastle, New South Wales, Australia', -32.9, 151.8, 40, true],
  ['Santiago, Chile', -33.45, -70.7, 40, true], ['Santiago de Compostela, Galicia, Spain', 42.9, -8.5, 60, null], ['Santiago de Cuba, Cuba', 20, -75.8, 60, true],
  ['Victoria, British Columbia, Canada', 48.4, -123.4, 40, true], ['Victoria, Australia', -37, 144.5, 350, false],
  ['of England', 52.6, -1.5, 300, false], ['<Boston>', 42.4, -71.1, 40, false], ['Boston, Lincolnshire, England', 53, 0, 60, null],
  ['Lagos, Nigeria', 6.5, 3.4, 40, true], ['Kyiv, Ukraine', 50.45, 30.5, 30, true], ['Kiev, Russian Empire', 50.45, 30.5, 30, null],
  ['Washington, D.C.', 38.9, -77, 30, true], ['London, Ontario, Canada', 43, -81.2, 60, null], ['Sydney, Nova Scotia', 46.1, -60.2, 60, null],
];
for (const [text, lat, lon, off, sure] of RIGHT) test('finds ' + text, () => { const p = locate(text); assert.ok(p, 'not found'); assert.ok(km(lat, lon, p.lat, p.lon) <= off, p.name + ' ' + p.lat + ',' + p.lon); if (sure !== null) assert.equal(p.exact, sure); });

test('says nothing rather than guess', () => { for (const t of ['', null, undefined, 42, 'Unknown', '???', ',,,', 'at sea', 'Qwertyville', 'A'.repeat(5000), '12', '-', '<>', 'constructor', '__proto__', 'toString, hasOwnProperty']) assert.equal(locate(t), null, String(t).slice(0, 30)); });
test('the larger place is never contradicted', () => { for (const [t, cc] of [['Smallville, Kansas, USA', 'US'], ['Nowhere, Bavaria, Germany', 'DE'], ['Kleindorf, Austria', 'AT'], ['Paris, Ontario, Canada', 'CA'], ['Birmingham, Ontario, Canada', 'CA'], ['Dublin, Georgia, USA', 'US'], ['Rome, New York, USA', 'US'], ['Athens, Ohio', 'US'], ['Moscow, Idaho, USA', 'US']]) { const p = locate(t); assert.ok(!p || p.country === cc, t + ' gave ' + p?.country); } });
test('close family can settle a name that many places share', () => { assert.equal(locate('Perth', ['AU'])?.country, 'AU'); const at = locate('Perth, Scotland').country; assert.equal(locate('Perth', [at])?.country, at); });
test('other alphabets and accents', () => { for (const [t, cc] of [['São Paulo, Brasil', 'BR'], ['Sao Paulo, Brazil', 'BR'], ['München, Bayern, Deutschland', 'DE'], ['Київ', 'UA'], ['广州, 广东, 中国', 'CN']]) assert.equal(locate(t)?.country, cc, t); });
test('every answer is a real point on the earth', () => { for (const [t] of RIGHT) { const p = locate(t); assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180); } });
test('one place inside another is not a move', () => { assert.ok(within(locate('Ireland'), locate('Galway, Ireland'))); assert.ok(!within(locate('France'), locate('Galway, Ireland'))); });
test('countries have names', () => { assert.equal(countryOf('IE').name, 'Ireland'); assert.equal(countryOf('??'), null); });
test('quick and small enough to carry', () => { const c0 = process.cpuUsage(); for (let i = 0; i < 400; i++) for (const [x] of RIGHT) locate(x + (i % 7 ? '' : ' ')); const c = process.cpuUsage(c0); assert.ok((c.user + c.system) / 1000 < 3000); assert.ok(fs.statSync(new URL('../src/journeys/places.js', import.meta.url)).size < 110e3); });

// Builds one offline web page. Usage: node scripts/build.mjs [tree.json] [out.html]
// Nothing private about a living person goes into the page: the same rule as the page itself, in src/import/privacy.js.
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readAdded} from '../src/import/added.js';
import {guard, nameFinder, PLAIN_ID, settledIn} from '../src/import/privacy.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), tree = process.argv[2] || path.join(root, 'sample/tree.json'), out = process.argv[3] || path.join(root, 'dist/living-tree.html');
const stop = m => { console.error(m); process.exit(1); }, read = f => fs.readFileSync(path.join(root, f), 'utf8'), list = v => Array.isArray(v) ? v : [];
if (!fs.existsSync(tree)) stop('There is no file called ' + tree); if (path.resolve(tree) === path.resolve(out)) stop('Please write to a different file than the one you read.');
let given; try { given = JSON.parse(fs.readFileSync(tree, 'utf8').trim()); } catch (e) { stop(tree + ' could not be read. There is most likely a comma or a quote mark missing.\n' + e.message); }
if (!Array.isArray(given?.people)) stop(tree + ' has no list called "people", so there is no tree in it.');

const {raw, living, blanked, photos} = guard(given, {now: given.config?.now});
// an id can give away a birth year ("ada-quill-1990"), so a living person whose id holds a number gets a plain one
const used = new Set(raw.people.map(p => String(p.id))), ids = new Map(); let n = 0; for (const p of raw.people) { const i = String(p.id); if (!living.has(i) || !/\d{2}/.test(i) || PLAIN_ID.test(i) || ids.has(i)) continue; let id; do id = 'living-' + ++n; while (used.has(id)); used.add(id); ids.set(i, id); }
const here = new Set(raw.people.map(p => String(p.id))); if (raw.config?.settled) raw.config = {...raw.config, settled: settledIn(raw.config.settled, i => here.has(i), i => ids.get(i) || i)};
const to = v => Array.isArray(v) ? v.map(to) : ids.get(String(v)) ?? v, swap = (o, ...keys) => o && typeof o === 'object' ? {...o, ...Object.fromEntries(keys.filter(k => o[k] != null).map(k => [k, to(o[k])]))} : o, each = (o, k, make) => { if (Array.isArray(o?.[k])) o[k] = o[k].map(make); };
if (ids.size) {
  raw.people = raw.people.map(p => ({...swap(p, 'id', 'parents'), spouses: list(p.spouses).map(s => swap(s, 'id'))})); raw.config = swap(raw.config, 'heart'); if (raw.config?.dedication?.photo) raw.config.dedication = swap(raw.config.dedication, 'photo');
  for (const k of ['photos', 'story', 'journeys']) if (raw[k] && typeof raw[k] === 'object') raw[k] = {...raw[k]}; each(raw.photos, 'gallery', g => swap(g, 'people')); each(raw.journeys, 'journeys', j => swap(j, 'who')); each(raw.journeys, 'births', b => swap(b, 'id'));
  each(raw.story, 'chapters', c => ({...swap(c, 'focus', 'near', 'way', 'ring', 'dark'), ...(c?.see && typeof c.see === 'object' && {see: Object.fromEntries(Object.entries(c.see).map(([k, v]) => [k, to(v)]))})}));
}

const {notes, gone} = readAdded({notes: raw.notes, gone: raw.gone}); delete raw.notes; delete raw.gone; // notes for the time capsule go where visitors' notes go, and so does the list of those that were left out
const r = await esbuild.build({entryPoints: [path.join(root, 'src/main.js')], bundle: true, minify: true, write: false, format: 'esm', target: 'es2022', outdir: '/x', absWorkingDir: root, nodePaths: [path.join(root, 'node_modules')], loader: {'.woff2': 'dataurl', '.jpg': 'dataurl', '.mp3': 'dataurl', '.json': 'json'}, logLevel: 'warning'});
const safe = s => s.replaceAll('</script', '<\\/script'), css = r.outputFiles.find(f => f.path.endsWith('.css'))?.text || '', [top, ...rest] = read('NOTICES.txt').split(/\n(?==+\n)/), rule = '='.repeat(72);
// every mark is filled in one pass, so words in the family's data can never take the place of another part
const fill = {NOTICES: safe([top, rule + '\n\nTHE LIVING TREE\n\n' + read('LICENSE'), ...rest].join('\n')), TREE: JSON.stringify(raw).replace(/</g, '\\' + 'u003c'), APP: safe(r.outputFiles.find(f => f.path.endsWith('.js')).text)};
const html = read('index.html').replace(/<title>[^<]*<\/title>/, () => '<title>' + (String(raw.config?.title ?? '').trim() || 'The Living Tree').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';') + '</title>').replace('</style>', () => css + '</style>').replace(/\/\*(NOTICES|TREE|APP)\*\//g, (m, k) => fill[k]).replace('<script type="text/plain" id="notices">', m => (notes.length || gone.length ? '<script type="application/json" id="ui-added-people">' + JSON.stringify({v: 1, people: [], notes, ...(gone.length && {gone})}).replace(/</g, '\\' + 'u003c') + '</' + 'script>' : '') + m);
fs.mkdirSync(path.dirname(path.resolve(out)), {recursive: true}); fs.writeFileSync(out, html); console.log('built', out, (html.length / 1e6).toFixed(2) + ' MB');

const some = l => l.slice(0, 12).join(', ') + (l.length > 12 ? ' and ' + (l.length - 12) + ' more' : '');
if (blanked.length) console.log(blanked.length + ' may be living, so only the name and family links are in the page: ' + some(blanked) + '. If someone here has died, write "living": false for them.');
if (photos) console.log(photos + (photos === 1 ? ' photo was' : ' photos were') + ' left out, because someone in it may be living.');
const speaks = nameFinder(raw.people, living), told = raw.people.filter(p => !living.has(String(p.id)) && typeof p.bio === 'string' && speaks(p.bio)).map(p => p.name || String(p.id)); if (told.length) console.log('Please read these stories again. They name someone who may be living: ' + some(told));
const film = list(raw.story?.chapters).flatMap(c => [c?.title, ...list(c?.lines), c?.quote?.text, ...list(c?.quotes).map(q => q?.text)]).filter(s => typeof s === 'string' && /\d/.test(s) && speaks(s)); if (film.length) console.log('Please read these words in the film again. They may say something private about someone living:\n  ' + film.slice(0, 12).join('\n  '));

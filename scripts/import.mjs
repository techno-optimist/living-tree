// Turns a GEDCOM file into tree.json, with the same rules as the page: nothing private about living people is written.
// Usage: node scripts/import.mjs family.ged [tree.json] [--living names|first|none] [--notes] [--all] [--heart "A name"] [--again]
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {openFile} from '../src/import/open.js';
import {createWork, MOST} from '../src/maker/work.js';

const HELP = `Usage: node scripts/import.mjs family.ged [tree.json]

  family.ged            your family file (a .zip with one inside is fine too)
  tree.json             where to write. The default is my-family/tree.json, a folder that git leaves alone

  --living names        living people keep their full names (the default)
  --living first        living people keep first names only
  --living none         living people have no names at all
  --notes               use the notes in the file as short stories, for people who have died. This takes in
                        notes beside events and marriages, military service, school, religion and cause of death
  --all                 also keep people who are not joined to the heart of the tree
  --heart "A name"      who stands at the heart. Without it, a good couple is chosen for you
  --again               write over a tree.json that is already there`;
const stop = m => { console.error(m); process.exit(1); };
let args; try { args = parseArgs({allowPositionals: true, options: {living: {type: 'string', default: 'names'}, notes: {type: 'boolean'}, all: {type: 'boolean'}, heart: {type: 'string'}, again: {type: 'boolean'}, help: {type: 'boolean', short: 'h'}}}); } catch (e) { stop(e.message + '\n\n' + HELP); }
const {values: o, positionals: [from, to = path.join('my-family', 'tree.json')]} = args, mode = {names: 'names', first: 'first', none: 'living'}[o.living];
if (o.help) { console.log(HELP); process.exit(0); } if (!from || !mode) stop(HELP);
if (!fs.existsSync(from)) stop('There is no file called ' + from); if (path.resolve(from) === path.resolve(to)) stop('Please write to a different file than the one you read.');
if (fs.existsSync(to) && !o.again) stop(to + ' is already there. Choose another name, or add --again to write over it.');

const WHY = {'not-gedcom': 'This does not look like a GEDCOM file.', 'not-tree': 'This is not a tree saved from The Living Tree.', 'broken-tree': 'This file is damaged and could not be read.', page: 'This web page is not a tree made here.', zip: 'This zip file could not be opened.', picture: 'That is a picture or a document, not a family file.', empty: 'The file opened, but there is nobody in it.', blank: 'That file is empty.', huge: 'That file is too big.', program: 'Open this file in the program that made it, and export a GEDCOM file.'};
const bytes = fs.readFileSync(from), t = await openFile({name: path.basename(from), size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)}).catch(e => stop(WHY[e.code] || e.stack));
const work = createWork(); work.begin(t); const s = {mode, notes: !!o.notes}; if (o.all) s.scope = 'all';
if (o.heart) { const plain = x => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim(), found = t.people.filter(p => plain(p.name) === plain(o.heart)); if (found.length !== 1) stop(found.length ? found.length + ' people are called ' + o.heart + '. Leave out --heart, then set config.heart in tree.json by hand.' : 'Nobody in the file is called ' + o.heart); s.heart = [found[0].id, ...work.x.mates(found[0].id).slice(0, 1)]; }
work.set(s, 'choices'); let made = work.compose(); const named = mode !== 'names' && made.titles.length > 0; if (named) { work.set({title: null, family: null, bookTitle: ''}, 'names'); made = work.compose(); } // the title in the file may be somebody's name
const hid = mode !== 'names' && t.title && (work.keeper.speaks(t.title) || work.keeper.calls(t.title) === 'sure'), {raw} = made, by = new Map(raw.people.map(p => [p.id, p.name])), some = l => l.slice(0, 12).join(', ') + (l.length > 12 ? ' and ' + (l.length - 12) + ' more' : ''), living = raw.people.filter(p => p.living).length, out = t.people.length - raw.people.length;
fs.mkdirSync(path.dirname(path.resolve(to)), {recursive: true}); fs.writeFileSync(to, JSON.stringify(raw, null, 1) + '\n');

console.log(raw.people.length + (raw.people.length === 1 ? ' person' : ' people') + ' written to ' + to + '. ' + living + ' of them may be living' + (living ? ', so only ' + {names: 'their names', first: 'their first names', living: 'their places in the family'}[mode] + ' and links were kept.' : '.'));
console.log('At the heart: ' + (raw.config.heart.map(i => raw.people.find(p => p.id === i).name).join(' and ') || 'nobody') + '.');
if (out) console.log(out + (out === 1 ? ' person was' : ' people were') + ' left out' + (raw.people.length >= MOST ? ', because a tree holds at most ' + MOST + '.' : ', because they are not joined to the heart: ' + some(t.people.filter(p => !work.shown.has(p.id)).map(p => p.name)) + '. Add --all to keep them.'));
if (named || hid) console.log('The name of the tree in your file held the name of someone who may be living, so a plain one was chosen: ' + raw.config.title + '.');
if (made.words.length) console.log('Sentences about people who may be living were taken out of the stories of: ' + some(made.words.map(i => by.get(i))) + '.');
if (made.tidy.length) console.log('Something that looked like an address, a phone number or another private number was taken out of the stories of: ' + some(made.tidy.map(i => by.get(i))) + '.');
if (made.cut.length) console.log('These stories were too long, so only the first part is in the tree: ' + some(made.cut.map(i => by.get(i))) + '.');
if (made.film === 'all') console.log('The film words and recordings in your file are not in this new one, so keep the old file too.');
const tag = i => work.nameOf(i) + ' (' + (made.renamed[i] || i) + ')', homes = work.homes.map(p => tag(p.id) + ', ' + work.homeOf(p, tag));
if (homes.length) console.log('Your file says how these people came to a home. Someone there may be living, so the tree does not tell it. It speaks of a son, daughter, brother or sister: ' + homes.slice(0, 12).join('; ') + (homes.length > 12 ? '; and ' + (homes.length - 12) + ' more' : '') + '. If you do not want that, take that home out of their "parents" in ' + to + '.');
for (const p of t.problems) console.log('Note: ' + p.text + ' (' + p.count + ')');
if (t.unused?.length) console.log('Not used, because the tree has no place for it: ' + t.unused.map(u => u.text.toLowerCase() + ' (' + u.count + ')').join(', ') + '.');
console.log('Next: node scripts/build.mjs "' + to + '" "' + path.join(path.dirname(to), 'our-tree.html') + '"');

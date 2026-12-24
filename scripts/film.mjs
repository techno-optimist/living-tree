// Your own film script and your own voice, put into tree.json.
//   node scripts/film.mjs write tree.json            copies the film the tree writes for itself into tree.json, so you can change the words
//   node scripts/film.mjs lines tree.json            lists every line to read aloud, with the file name for each recording
//   node scripts/film.mjs voice tree.json folder     puts your recordings (mp3, m4a or wav) into tree.json
import fs from 'node:fs';
import path from 'node:path';
const [, , job, file, folder] = process.argv, stop = m => { console.error(m); process.exit(1); }, again = process.argv.includes('--again');
if (!['write', 'lines', 'voice'].includes(job) || !file || (job === 'voice' && !folder)) stop('Usage:\n  node scripts/film.mjs write tree.json [--again]\n  node scripts/film.mjs lines tree.json\n  node scripts/film.mjs voice tree.json folder');
if (!fs.existsSync(file)) stop('There is no file called ' + file); let raw; try { raw = JSON.parse(fs.readFileSync(file, 'utf8').trim()); } catch (e) { stop(file + ' could not be read. There is most likely a comma or a quote mark missing.\n' + e.message); } const save = () => fs.writeFileSync(file, JSON.stringify(raw, null, 1) + '\n');
globalThis.__TREE__ = structuredClone(raw); const {STORY} = await import('../src/story/auto.js'), {quotesOf, quoteKey} = await import('../src/story/time.js');
const said = STORY.chapters.flatMap(c => [...c.lines.map((l, k) => [c.id + '-' + k, l]), ...quotesOf(c).map((q, i) => [quoteKey(c, i), q.text])]);

if (job === 'write') {
  if (raw.story?.chapters?.length && !again) stop('There is already a film in ' + file + '. Add --again to write over it with a fresh one.');
  raw.story = {chapters: STORY.chapters}; save(); console.log(STORY.chapters.length + ' chapters written to ' + file + '. Look for "story" in the file, and change the words of any line.');
}
if (job === 'lines') for (const [key, text] of said) console.log(key + '.m4a\t' + text);
if (job === 'voice') {
  if (!fs.existsSync(folder)) stop('There is no folder called ' + folder); if (!raw.story?.chapters?.length) raw.story = {chapters: STORY.chapters}; // the words must stay the ones that were read
  const keys = new Map(said), voice = {...raw.voice}, lost = []; let n = 0, size = 0;
  for (const f of fs.readdirSync(folder).sort()) {
    const m = f.match(/^(.+)\.(mp3|m4a|wav)$/i); if (!m || f.startsWith('.')) continue; if (!keys.has(m[1])) { lost.push(f); continue; }
    const b = fs.readFileSync(path.join(folder, f)), t = m[2].toLowerCase(), s = {mp3, m4a, wav}[t](b); if (!(s > 0)) stop('Could not tell how long ' + f + ' is. Please save it again as m4a, mp3 or wav.');
    voice[m[1]] = ['data:audio/' + {mp3: 'mpeg', m4a: 'mp4', wav: 'wav'}[t] + ';base64,' + b.toString('base64'), +s.toFixed(2)]; n++; size += b.length;
  }
  if (!n) stop('No recordings with the right names in ' + folder + '. Run "node scripts/film.mjs lines ' + file + '" to see the names.');
  raw.voice = voice; save(); console.log(n + ' recordings added, ' + (size * 4 / 3 / 1e6).toFixed(1) + ' MB. ' + said.filter(([k]) => !voice[k]).length + ' lines have no voice, which is fine: the words are always on the screen.'); if (lost.length) console.log('No line has these names: ' + lost.join(', '));
}

// ---------- how long a recording is, in seconds
function wav(b) { let rate = 0; for (let i = 12; i + 8 <= b.length;) { const n = b.readUInt32LE(i + 4), id = b.toString('latin1', i, i + 4); if (id === 'fmt ') rate = b.readUInt32LE(i + 16); if (id === 'data') return Math.min(n, b.length - i - 8) / rate; i += 8 + n + (n & 1); } return 0; }
function m4a(b) { const i = b.indexOf('mvhd', 0, 'latin1'); if (i < 0) return 0; const o = i + 4; return b[o] === 1 ? Number(b.readBigUInt64BE(o + 24)) / b.readUInt32BE(o + 20) : b.readUInt32BE(o + 16) / b.readUInt32BE(o + 12); }
function mp3(b) {
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0, s = 0;
  const R1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], R2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  while (i + 4 < b.length) { const v = b[i + 1] >> 3 & 3, layer = b[i + 1] >> 1 & 3, r = b[i + 2] >> 4, h = b[i + 2] >> 2 & 3; if (b[i] !== 255 || (b[i + 1] & 224) !== 224 || v === 1 || layer !== 1 || !r || r === 15 || h === 3) { i++; continue; } const hz = [44100, 48000, 32000][h] / (v === 3 ? 1 : v === 2 ? 2 : 4), per = v === 3 ? 1152 : 576; s += per / hz; i += Math.floor(per / 8 * (v === 3 ? R1 : R2)[r] * 1000 / hz) + (b[i + 2] >> 1 & 1); }
  return s;
}

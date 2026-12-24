// From the bytes of a file to plain text. Family files come in many old alphabets, so this looks before it reads.
// Pure: no page needed. Works in the browser and in Node.
const ANSEL = {0xA1: 'Ł', 0xA2: 'Ø', 0xA3: 'Đ', 0xA4: 'Þ', 0xA5: 'Æ', 0xA6: 'Œ', 0xA7: 'ʹ', 0xA8: '·', 0xA9: '♭', 0xAA: '®', 0xAB: '±', 0xAC: 'Ơ', 0xAD: 'Ư', 0xAE: 'ʼ', 0xB0: 'ʻ', 0xB1: 'ł', 0xB2: 'ø', 0xB3: 'đ', 0xB4: 'þ', 0xB5: 'æ', 0xB6: 'œ', 0xB7: 'ʺ', 0xB8: 'ı', 0xB9: '£', 0xBA: 'ð', 0xBC: 'ơ', 0xBD: 'ư', 0xBE: '□', 0xBF: '■', 0xC0: '°', 0xC1: 'ℓ', 0xC2: '℗', 0xC3: '©', 0xC4: '♯', 0xC5: '¿', 0xC6: '¡', 0xC7: 'ß', 0xC8: '€', 0xCD: 'e', 0xCE: 'o', 0xCF: 'ß'};
// In ANSEL the accent comes before its letter. In Unicode it comes after.
const MARKS = [0x309, 0x300, 0x301, 0x302, 0x303, 0x304, 0x306, 0x307, 0x308, 0x30C, 0x30A, 0xFE20, 0xFE21, 0x315, 0x30B, 0x310, 0x327, 0x328, 0x323, 0x324, 0x325, 0x333, 0x332, 0x326, 0x31C, 0x32E, 0xFE22, 0xFE23, 0x338, 0, 0x313].map(c => c ? String.fromCharCode(c) : '');
const DOS = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ';

function anselDecoder() {
  let marks = '';
  return {decode(bytes, o) {
    let out = '', from = 0; const ascii = (a, b) => { for (let i = a; i < b; i += 8192) out += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(b, i + 8192))); };
    for (let i = 0; i < bytes.length; i++) {
      const c = bytes[i]; if (c < 0x80 && !marks) continue; ascii(from, i); from = i + 1;
      if (c >= 0xE0 && c !== 0xFF) { marks += MARKS[c - 0xE0] || ''; continue; }
      if (c < 0x80) { out += c === 10 || c === 13 ? marks + String.fromCharCode(c) : String.fromCharCode(c) + marks; marks = ''; } else { out += (ANSEL[c] || '') + marks; marks = ''; }
    }
    ascii(from, bytes.length); if (!o?.stream && marks) { out += marks; marks = ''; } return out.normalize('NFC');
  }};
}
const dosDecoder = () => ({decode(bytes) { let out = ''; for (let i = 0; i < bytes.length; i += 8192) { const part = bytes.subarray(i, i + 8192); for (const c of part) out += c < 128 ? String.fromCharCode(c) : DOS[c - 128]; } return out; }});

const breathe = () => new Promise(r => setTimeout(r, 0));
// Is this UTF-8? Counts the letters that fit and the ones that cannot.
export async function looksUtf8(b, rest = breathe) {
  let good = 0, bad = 0, i = 0;
  while (i < b.length) {
    const stop = Math.min(b.length, i + 8e6);
    while (i < stop) { const c = b[i]; if (c < 0x80) { i++; continue; } const n = c >= 0xC2 && c < 0xE0 ? 1 : c >= 0xE0 && c < 0xF0 ? 2 : c >= 0xF0 && c < 0xF5 ? 3 : 0; let k = 0; while (k < n && (b[i + 1 + k] & 0xC0) === 0x80) k++; if (n && k === n) { good++; i += n + 1; } else { bad++; i++; } }
    if (i < b.length) await rest();
  }
  return {good, bad};
}
const LANG = [[/russ|ukrain|belarus|bulgar|serbian|macedon/i, 1251], [/polish|czech|slova|slovak|hungar|croat|romanian|bosnian|slovene/i, 1250], [/greek/i, 1253], [/turk/i, 1254], [/hebrew|yiddish/i, 1255], [/arabic|persian/i, 1256], [/eston|latvia|lithuan/i, 1257], [/vietnam/i, 1258]];
// Which alphabet is the file written in? What the header says is only a hint, because it is often wrong.
export async function detect(b, rest) {
  if (b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) return {name: 'utf-8', skip: 3};
  if (b[0] === 0xFF && b[1] === 0xFE) return {name: 'utf-16le', skip: 2};
  if (b[0] === 0xFE && b[1] === 0xFF) return {name: 'utf-16be', skip: 2};
  if (b[0] && !b[1] && b[2] && !b[3]) return {name: 'utf-16le', skip: 0};
  if (!b[0] && b[1] && !b[2] && b[3]) return {name: 'utf-16be', skip: 0};
  const head = String.fromCharCode(...b.subarray(0, 6000)), said = (head.match(/^\s*1 CHAR ([^\r\n]*)/m)?.[1] || '').trim().toUpperCase(), lang = head.match(/^\s*1 LANG ([^\r\n]*)/m)?.[1] || '';
  const {good, bad} = await looksUtf8(b, rest); if (!bad || good > bad * 3 || (/^UTF|UNICODE/.test(said) && good >= bad)) return {name: 'utf-8', skip: 0, said, bad};
  const page = said.match(/125\d/)?.[0] || LANG.find(l => l[0].test(lang))?.[1];
  if (/^ANSEL/.test(said)) return {name: 'ansel', skip: 0, said};
  if (/MAC/.test(said)) return {name: 'macintosh', skip: 0, said};
  if (/^(IBM|MS-?DOS|IBMPC|CP ?437|CP ?850|OEM)/.test(said) && !/WIN/.test(said)) return {name: 'dos', skip: 0, said};
  return {name: 'windows-' + (page || 1252), skip: 0, said};
}
export function decoderFor(name) { return name === 'ansel' ? anselDecoder() : name === 'dos' ? dosDecoder() : new TextDecoder(name); }
export async function decodeAll(bytes) { const e = await detect(bytes); return decoderFor(e.name).decode(bytes.subarray(e.skip)); }

// Ancestry and MyHeritage hand the file over inside a zip. This opens it here, so nobody has to.
export const isZip = b => b[0] === 0x50 && b[1] === 0x4B && (b[2] === 3 || b[2] === 5) && b[3] === b[2] + 1;
export async function unzip(b, want = /\.(ged|gedcom|json|html?)$/i, most = 6e8) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22; while (e >= 0 && e > b.length - 66000 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) return null;
  let n = v.getUint16(e + 10, true), at = v.getUint32(e + 16, true); const found = [];
  while (n-- && at + 46 <= b.length && v.getUint32(at, true) === 0x02014b50) {
    const nameLen = v.getUint16(at + 28, true), name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nameLen));
    if (want.test(name) && !/(^|\/)(__MACOSX|\._)/.test(name)) found.push({name, how: v.getUint16(at + 10, true), locked: v.getUint16(at + 8, true) & 1, packed: v.getUint32(at + 20, true), size: v.getUint32(at + 24, true), from: v.getUint32(at + 42, true)});
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  found.sort((a, c) => /\.ged/i.test(c.name) - /\.ged/i.test(a.name) || c.size - a.size); const f = found[0]; if (!f || f.locked || f.size > most || f.from + 30 > b.length) return null;
  const start = f.from + 30 + v.getUint16(f.from + 26, true) + v.getUint16(f.from + 28, true), body = b.subarray(start, start + f.packed);
  if (f.how === 0) return {name: f.name, bytes: body}; if (f.how !== 8) return null;
  // a zip says how big its file is, but it can lie, so this counts while it reads and stops in time
  const r = new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let size = 0;
  for (;;) { const {done, value} = await r.read(); if (done) break; size += value.length; if (size > most || size > f.size + 1024) { await r.cancel().catch(() => {}); return null; } parts.push(value); }
  const bytes = new Uint8Array(size); let o = 0; for (const p of parts) { bytes.set(p, o); o += p.length; } return {name: f.name, bytes};
}

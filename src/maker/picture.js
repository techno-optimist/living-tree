// Photos: made smaller here in the browser. Each one is drawn again from scratch, so the place, time and camera hidden in the file do not come along.
import {h, box, btn} from './parts.js';
const BAD = 'This browser cannot open that picture. If it came from an iPhone it may be a HEIC file: open it, save or export it as JPEG, then choose it again.';
// Some browsers are set to hand a page false pictures. A few known colours, painted and read back, show it; a little noise is fine. Only a yes is remembered: a no can be put right by allowing it.
let honest; export const canPaint = () => honest ||= (() => { try { const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}), T = [[230, 40, 40], [40, 200, 70], [50, 70, 220], [240, 230, 200]]; c.width = c.height = 32; T.forEach((t, i) => { g.fillStyle = 'rgb(' + t + ')'; g.fillRect(i % 2 * 16, (i >> 1) * 16, 16, 16); }); return T.every((t, i) => { const d = g.getImageData(i % 2 * 16 + 4, (i >> 1) * 16 + 4, 8, 8).data; let off = 0; d.forEach((v, k) => { off += Math.abs(v - (k % 4 < 3 ? t[k % 4] : 255)); }); return off / d.length < 12; }); } catch { return false; } })();
async function open(file) {
  if (!canPaint()) throw new Error('This browser is set to hide pictures from pages, so the photo cannot be added. Allow it for this page, or use another browser.');
  if (/svg|pdf/i.test(file.type) || (file.type && !/^image\//.test(file.type))) throw new Error('That file is not a photo. Please choose a JPEG or PNG picture.');
  try { return await createImageBitmap(file, {imageOrientation: 'from-image'}); } catch { /* try the older way */ }
  const u = URL.createObjectURL(file); try { const i = new Image(); i.src = u; await i.decode(); return i; } catch { throw new Error(BAD); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
}
const wide = p => p.naturalWidth || p.width, tall = p => p.naturalHeight || p.height;
function paint(pic, w, hh, sx, sy, sw, sh, q) { const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.imageSmoothingQuality = 'high'; g.drawImage(pic, sx, sy, sw, sh, 0, 0, w, hh); return c.toDataURL('image/jpeg', q); }
export async function shrink(file, most = 1500) { const p = await open(file), k = Math.min(1, most / Math.max(wide(p), tall(p))), w = Math.max(1, Math.round(wide(p) * k)), hh = Math.max(1, Math.round(tall(p) * k)), src = paint(p, w, hh, 0, 0, wide(p), tall(p), .84); p.close?.(); return {src, w, h: hh}; }

const CW = 400, CH = 512;
// A portrait: move and zoom until the face sits in the oval. Resolves to a small picture, or null.
export async function portrait(root, file, name) {
  const pic = await open(file), W = wide(pic), H = tall(pic), base = Math.max(CW / W, CH / H); let zoom = 1, x = W / 2, y = Math.min(H / 2, H * .42);
  return new Promise(ok => {
    const c = h('canvas', {class: 'mk-crop', width: CW, height: CH, tabindex: '0', role: 'img', 'aria-label': 'The photo in its frame. Drag it, or use the arrow keys, to move the face to the middle.'}), g = c.getContext('2d'), hold = new Map(); g.imageSmoothingQuality = 'high'; let spread = 0;
    const range = h('input', {type: 'range', min: '1', max: '5', step: '0.02', value: '1', 'aria-label': 'Closer', oninput: () => { zoom = +range.value; draw(); }});
    const view = () => { const k = base * zoom, w = CW / k, hh = CH / k; x = Math.max(w / 2, Math.min(W - w / 2, x)); y = Math.max(hh / 2, Math.min(H - hh / 2, y)); return [x - w / 2, y - hh / 2, w, hh]; }, draw = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, CW, CH); g.drawImage(pic, ...view(), 0, 0, CW, CH); };
    const apart = () => { const [a, b] = [...hold.values()]; return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; };
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); hold.set(e.pointerId, [e.clientX, e.clientY]); spread = apart(); });
    c.addEventListener('pointermove', e => { const q = hold.get(e.pointerId); if (!q) return; if (hold.size === 1) { const k = CW / c.clientWidth / (base * zoom); x -= (e.clientX - q[0]) * k; y -= (e.clientY - q[1]) * k; } hold.set(e.pointerId, [e.clientX, e.clientY]); if (hold.size === 2) { const n = apart(); if (spread) { zoom = Math.max(1, Math.min(5, zoom * n / spread)); range.value = zoom; } spread = n; } draw(); });
    for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, e => { hold.delete(e.pointerId); spread = apart(); });
    c.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(1, Math.min(5, zoom * Math.exp(-e.deltaY / 500))); range.value = zoom; draw(); }, {passive: false});
    c.addEventListener('keydown', e => { const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (!d) return; e.preventDefault(); const s = 14 / (base * zoom); x += d[0] * s; y += d[1] * s; draw(); });
    const end = v => { shut(); pic.close?.(); ok(v); }, shut = box(root, 'Put the face in the frame', [h('p', {class: 'mk-mute'}, 'Drag the photo to move it. Slide to come closer.'), h('div', {class: 'mk-face-in'}, c, h('label', {class: 'mk-field'}, h('span', null, 'Closer'), range)), h('div', {class: 'mk-acts mk-stay'}, btn('Use this photo', () => end(paint(pic, CW, CH, ...view(), .86)), {gold: true}), btn('Cancel', () => end(null)))], () => end(null)); draw();
  });
}

// The small tree beside the steps. It is drawn from the family itself: roots below, branches above, the heart at the ground.
import {sketch} from '../import/family.js';
const TONE = {root: [255, 170, 84], heart: [255, 226, 168], leaf: [214, 236, 208], alive: [132, 222, 206], dim: [150, 128, 96]};
export function createSapling(canvas, calm) {
  const g = canvas.getContext('2d'), sprites = {}; let pic = null, key = '', living = null, sparks = 0, t0 = 0, raf = 0, W = 0, H = 0, D = 1;
  const glow = name => sprites[name] ||= (() => { const c = document.createElement('canvas'), n = 64, [r, gr, b] = TONE[name], q = c.getContext('2d'), a = q.createRadialGradient(32, 32, 0, 32, 32, 32), k = o => 'rgba(' + r + ',' + gr + ',' + b + ',' + o + ')'; c.width = c.height = n; a.addColorStop(0, 'rgba(255,250,236,1)'); a.addColorStop(.12, k(.95)); a.addColorStop(.2, k(.42)); a.addColorStop(.36, k(.17)); a.addColorStop(.6, k(.05)); a.addColorStop(1, k(0)); q.fillStyle = a; q.fillRect(0, 0, n, n); return c; })();
  const fit = () => { D = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; if (canvas.width !== Math.round(W * D) || canvas.height !== Math.round(H * D)) { canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); } };
  function draw(now) {
    raf = 0; fit(); if (!W || !H) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); const t = calm ? 1 : Math.min(1, (now - t0) / 1500), dot = (n, x, y, s, a = 1) => { g.globalAlpha = a; g.drawImage(glow(n), x - s / 2, y - s / 2, s, s); g.globalAlpha = 1; };
    if (!pic) { // one small seed, and a spark for the people found so far
      const y = H * .7; ground(W / 2, y); dot('heart', W / 2, y - 6, 74); const n = Math.min(260, Math.round(sparks ** .72)); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 24 + Math.sqrt(i) * Math.min(W, H) * .029; dot(Math.sin(a) > 0 ? 'root' : 'leaf', W / 2 + Math.cos(a) * r, y - 6 + Math.sin(a) * r * .8, 13, .8); } return;
    }
    const {dots, lines, box} = pic, k = Math.min((W - 40) / box.w, (H - 40) / box.h, 2.3), ox = W / 2 - k * box.x, oy = H / 2 - k * box.y, deep = pic.deep, at = d => { const v = t * (deep + 1.4) - Math.abs(d); return v <= 0 ? 0 : v >= 1 ? 1 : v * (2 - v); };
    ground(ox, oy); g.lineCap = 'round';
    for (const [a, b, d] of lines) { const v = at(d); if (!v) continue; const x0 = ox + a[0] * k, y0 = oy + a[1] * k, x1 = ox + b[0] * k, y1 = oy + b[1] * k, mx = x0 + (x1 - x0) * .25, my = y0 + (y1 - y0) * .62; g.strokeStyle = d < 0 ? 'rgba(222,152,78,.62)' : 'rgba(206,196,142,.6)'; g.lineWidth = Math.max(.7, 5.4 / (Math.abs(d) + .4)); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x0 + (x1 - x0) * v, y0 + (y1 - y0) * v); g.stroke(); }
    g.strokeStyle = 'rgba(255,205,130,.75)'; g.lineWidth = 7; g.beginPath(); g.moveTo(ox, oy + 16 * k); g.lineTo(ox, oy - 16 * k); g.stroke();
    const s = Math.max(11, Math.min(30, 330 / Math.sqrt(dots.length + 4))); for (const p of dots) { const v = p.heart ? 1 : at(p.d); if (!v) continue; const alive = living?.has(p.id); dot(living ? (alive ? 'alive' : 'dim') : p.heart ? 'heart' : p.d < 0 ? 'root' : 'leaf', ox + p.x * k, oy + p.y * k, (p.heart ? 52 : s) * (.4 + .6 * v), v * (living && !alive ? .7 : 1)); }
    if (t < 1) raf = requestAnimationFrame(draw);
  }
  function ground(x, y) { const a = g.createLinearGradient(0, 0, W, 0), m = Math.max(.05, Math.min(.95, x / W)); a.addColorStop(0, 'rgba(255,205,130,0)'); a.addColorStop(m, 'rgba(255,205,130,.42)'); a.addColorStop(1, 'rgba(255,205,130,0)'); g.strokeStyle = a; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  const again = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const watch = new ResizeObserver(again); watch.observe(canvas);
  return {
    show(x, heart, live) { const k = heart.join('|'); if (!heart.length) { pic = null; key = ''; again(); return; } if (k !== key || pic?.x !== x) { const grow = k !== key; key = k; const p = sketch(x, heart), xs = p.dots.map(d => d.x), ys = p.dots.map(d => d.y), a = Math.min(-60, ...xs), b = Math.max(60, ...xs), c = Math.min(-60, ...ys), e = Math.max(60, ...ys); pic = {...p, x, deep: Math.max(1, ...p.dots.map(d => Math.abs(d.d))), box: {x: (a + b) / 2, y: (c + e) / 2, w: b - a + 20, h: e - c + 20}}; if (grow) t0 = performance.now(); } living = live; again(); },
    sparks(n) { if (!pic) { sparks = n; again(); } }, stop() { watch.disconnect(); cancelAnimationFrame(raf); }
  };
}

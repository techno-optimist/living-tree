// The river of time: narrow at the first of us, wide today. Its width is how many of us had been born.
import {everyone, NOW} from '../data.js';
import {START, tidyYears} from '../engine/time.js';
import * as bus from '../bus.js';
import {h, btn, icon} from './dom.js';
import {calledName} from './facts.js';

export const Y0 = START, Y1 = NOW; const PAD = 22, SPAN = Y1 - Y0;
export function createRiver({engine}) {
  let counts, births, total, playing = 0, year = Y1, wanted = null, frame = 0, rest = 0, capAt = 0, W = 0, curve, own = false, held = false;
  function tally() {
    counts = new Array(Y1 - Y0 + 1).fill(0); births = new Map(); const all = everyone(); total = all.length;
    for (const p of all) {
      counts[Math.min(Y1, Math.max(Y0, Math.round(p.year))) - Y0]++;
      if (!p.living && !p.added && !p.yearIsGuess && p.confidence !== 'low' && p.line !== 'side') { const o = births.get(p.year); if (!o || p.line === 'trunk') births.set(p.year, p); }
    }
    for (let i = 1; i < counts.length; i++) counts[i] += counts[i - 1];
    // The play button slows down where more people arrive.
    curve = [0]; for (let i = 1; i < counts.length; i++) curve[i] = curve[i - 1] + .5 / (counts.length - 1) + .5 * (counts[i] - counts[i - 1]) / (total - counts[0] || 1);
  }
  const about = n => (n > 20 ? 'About ' : '') + n.toLocaleString('en-US'); // small numbers are known, large ones are a fair guess
  // The water is drawn by hand: many fine strands, like the limbs of the tree, with small lights carried along to the lantern.
  const TOP = 32, TALL = 124, MID = TOP + 28, LANES = 11, HUES = [[0, '255,122,52'], [.45, '255,170,84'], [.67, '255,220,162'], [.85, '205,240,224'], [1, '150,224,204']];
  const water = h('canvas', {class: 'ui-water', 'aria-hidden': 'true'}), pen = water.getContext('2d'), full = document.createElement('canvas'), glint = document.createElement('canvas');
  const flow = []; let dpr = 1, last = 0; // flow: small lights, each {p: 0 to 1 along the river, lane, v, s}
  { glint.width = glint.height = 32; const g = glint.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); for (const [o, a] of [[0, 1], [.12, .9], [.26, .36], [.5, .1], [1, 0]]) q.addColorStop(o, 'rgba(255,246,222,' + a + ')'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }
  const range = h('input', {type: 'range', min: String(Y0), max: String(Y1), step: '1', class: 'ui-range', 'aria-label': 'Year. Move through time.'});
  const dot = h('div', {class: 'ui-dot'}, h('i')), ticks = h('div', {class: 'ui-ticks', 'aria-hidden': 'true'});
  const num = h('div', {class: 'ui-num'}, String(Y1)), count = h('div', {class: 'ui-count'}), born = h('div', {class: 'ui-born'});
  const play = btn('Watch us grow', () => toggle(), {icon: 'play', class: 'ui-play'});
  const read = h('div', {class: 'ui-year', 'aria-hidden': 'true'}, num, h('div', {class: 'ui-yl'}, count, born));
  const el = h('div', {class: 'ui-river'}, read, h('div', {class: 'ui-rrow'}, play, h('div', {class: 'ui-track'}, water, ticks, dot, range)));
  const track = el.querySelector('.ui-track'), X = y => PAD + (y - Y0) / (Y1 - Y0) * (W - PAD * 2);
  range.addEventListener('focus', () => track.classList.toggle('ui-ring', range.matches(':focus-visible'))); range.addEventListener('keydown', () => track.classList.add('ui-ring')); range.addEventListener('blur', () => track.classList.remove('ui-ring')); // the slider itself is not seen, so the river wears its ring
  // middle and half width of the river at x
  let near = []; const wide = y => { const i = Math.max(0, Math.min(near.length - 1, y - Y0)), k = Math.floor(i); return near[k] + ((near[k + 1] ?? near[k]) - near[k]) * (i - k); };
  const yearAt = x => Y0 + (x - PAD) / (W - PAD * 2) * (Y1 - Y0), midAt = x => { const y = yearAt(x); return MID + Math.sin((y - Y0) / SPAN * 20.7 + 4.6) * 4 * (1 - .5 * (y - Y0) / SPAN); }, halfAt = x => wide(yearAt(x));
  const lane = (x, k) => midAt(x) + halfAt(x) * (k * .93 + (1 - k * k) * (Math.sin(x * .011 + k * 5.3) * .17 + Math.sin(x * .027 - k * 9) * .07));
  // the glow around it: worked out point by point with a little noise, so it falls away without lines or steps
  const mist = document.createElement('canvas'), tint = HUES.map(([o, c]) => [o, c.split(',').map(Number)]);
  function halo() {
    const w = Math.max(1, Math.round(W / 3)), hh = Math.round(TALL / 2); mist.width = w; mist.height = hh; const m = mist.getContext('2d'), d = m.createImageData(w, hh), px = d.data;
    for (let i = 0; i < w; i++) {
      const x = (i + .5) * W / w, c = midAt(x), r = halfAt(x), t = Math.min(1, Math.max(0, (x - PAD) / (W - PAD * 2))); let n = 1; while (n < tint.length - 1 && t > tint[n][0]) n++; const [a, A] = tint[n - 1], [b, B] = tint[n], f = (t - a) / (b - a);
      for (let j = 0; j < hh; j++) { const y = (j + .5) * 2, far = Math.max(0, Math.abs(y - c) - r * .7), k = Math.max(0, 1 - far / 42), v = 66 * k * k * Math.exp(-far / 13), q = (j * w + i) * 4; for (let u = 0; u < 3; u++) px[q + u] = A[u] + (B[u] - A[u]) * f; px[q + 3] = v < .3 ? 0 : v + Math.random() - .5; }
    }
    m.putImageData(d, 0, 0);
  }
  function draw() {
    W = track.clientWidth; if (!W) return; dpr = Math.min(devicePixelRatio || 1, 2);
    const soft = Math.max(1, Math.round(SPAN / (total < 40 ? 16 : 68))), raw = counts.map(c => 1.2 + 18 * Math.pow(c / (total || 1), .8)); near = raw.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - soft); k <= Math.min(raw.length - 1, i + soft); k++) { s += raw[k]; n++; } return s / n; });
    for (const c of [water, full]) { c.width = Math.round(W * dpr); c.height = TALL * dpr; } water.style.width = W + 'px'; water.style.height = TALL + 'px';
    const g = full.getContext('2d'), end = X(Y1) + 12, shade = a => { const q = g.createLinearGradient(X(Y0), 0, X(Y1), 0); for (const [o, c] of HUES) q.addColorStop(o, 'rgba(' + c + ',' + a + ')'); return q; };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineJoin = 'round';
    const bed = () => { g.beginPath(); for (let x = PAD; x <= end; x += 3) g.lineTo(x, midAt(x) - halfAt(x)); for (let x = end; x >= PAD; x -= 3) g.lineTo(x, midAt(x) + halfAt(x)); g.closePath(); };
    halo(); g.drawImage(mist, 0, 0, W, TALL); g.fillStyle = shade(.3); bed(); g.fill();
    for (let i = 0; i < LANES; i++) { const k = i / (LANES - 1) * 2 - 1, edge = Math.abs(k) > .95; g.strokeStyle = shade(edge ? .95 : .4 + .4 * Math.abs(Math.sin(i * 2.7))); g.lineWidth = edge ? 1.5 : .8 + .7 * Math.abs(Math.cos(i * 1.9)); g.beginPath(); for (let x = PAD; x <= end; x += 3) g.lineTo(x, lane(x, k)); g.stroke(); }
    g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, W, 0); m.addColorStop(PAD / W, 'rgba(0,0,0,0)'); m.addColorStop((PAD + 46) / W, '#000'); m.addColorStop((end - 14) / W, '#000'); m.addColorStop(Math.min(1, end / W), 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, W, TALL); g.globalCompositeOperation = 'source-over';
    const many = bus.state.reduced ? 0 : Math.round(Math.min(56, W / 24)); flow.length = 0; for (let i = 0; i < many; i++) flow.push({p: Math.random(), lane: Math.random() * 1.7 - .85, v: .6 + Math.random() * .8, s: .6 + Math.random() * .9});
    ticks.replaceChildren(...tidyYears(Y0, Y1, Math.max(3, Math.min(6, Math.floor(W / 58)))).filter(y => X(y) > 18 && X(y) < W - 18).map(y => h('span', {style: 'left:' + X(y) + 'px'}, String(y)))); paint();
  }
  function ripple(dt = 0) {
    if (!W) return; const x = X(year), g = pen, cut = Math.max(0, Math.min(W, x)); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, water.width, water.height); g.globalAlpha = .3; g.drawImage(full, 0, 0);
    const px = Math.round(cut * dpr); if (px > 0) { g.globalAlpha = 1; g.drawImage(full, 0, 0, px, water.height, 0, 0, px, water.height); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'lighter'; const speed = el.classList.contains('ui-live') ? 74 : 26, len = Math.max(1, x - PAD);
    for (const f of flow) { f.p += speed * f.v * dt / (W - PAD * 2); if (f.p > 1) { f.p = 0; f.lane = Math.random() * 1.7 - .85; } const at = f.p * (W - PAD * 2); if (at > len) { if (f.p * (W - PAD * 2) > len + 2) f.p = Math.random() * .04; continue; } const fx = PAD + at, a = Math.min(1, at / 90, (len - at) / 26), z = 13 * f.s; if (a <= 0) continue; g.globalAlpha = a * .85; g.drawImage(glint, fx - z / 2, lane(fx, f.lane) - z / 2, z, z); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  // the water moves about thirty times a second, and only while somebody can see it
  const seen = () => bus.state.mode === 'explore' && !(innerWidth <= 900 && el.parentElement?.dataset.panel);
  function tide(t) { requestAnimationFrame(tide); if (t - last < 30 || !flow.length || !seen()) return; const dt = Math.min(.1, (t - last) / 1000); last = t; ripple(dt); }
  function paint() {
    const y = Math.round(year), n = counts[y - Y0]; num.textContent = y; range.value = y; if (!flow.length || !playing) ripple(); dot.style.transform = 'translateX(' + X(year) + 'px)';
    count.textContent = y >= Y1 ? total.toLocaleString('en-US') + ' of our family so far' : n ? about(n) + ' of our family had been born' : 'Before the first of us we know';
    range.setAttribute('aria-valuetext', y + '. ' + count.textContent);
    if (!el.classList.contains('ui-live')) return; const now = performance.now(), back = playing ? 4 : 9; // hold each name long enough to read while it plays
    if (playing && now - capAt < 900 && +born.textContent.slice(0, 4) <= y) return;
    let t = ''; for (let k = y; k > y - back && !t; k--) if (births.has(k)) t = k + ': ' + calledName(births.get(k)) + ' is born';
    if ((t || !playing || y - born.textContent.slice(0, 4) > 14 || +born.textContent.slice(0, 4) > y) && born.textContent !== t) { born.textContent = t; capAt = now; }
  }
  function live(on) { clearTimeout(rest); if (on) { if (!el.classList.contains('ui-live') && !playing && !bus.state.reduced) engine.shot('overview', {duration: 1.8}); // step back to see the whole tree
    el.classList.add('ui-live'); document.documentElement.classList.add('ui-time'); } else rest = setTimeout(() => { el.classList.remove('ui-live'); document.documentElement.classList.remove('ui-time'); born.textContent = ''; }, 1100); }
  function send(y) { wanted = y; if (!frame) frame = requestAnimationFrame(() => { frame = 0; const v = wanted; wanted = null; if (v == null) return; year = v; paint(); bus.state.year = v; engine.setYear(v); own = true; bus.emit('year', v); own = false; }); }
  function label() { play.replaceChildren(icon(playing ? 'pause' : 'play'), h('span', null, playing ? 'Pause' : 'Watch us grow')); }
  function stop() { if (!playing) return; cancelAnimationFrame(playing); playing = 0; label(); live(false); }
  function start() {
    if (year >= Y1 - 1) year = Y0; live(true); const from = curve[Math.round(year) - Y0], SEC = Math.max(12, Math.min(34, 10 + Math.sqrt(total))); let t0 = 0, i = 0;
    const step = t => { t0 ||= t; const p = from + (t - t0) / 1000 / SEC; while (i < curve.length - 1 && curve[i + 1] <= p) i++; const a = curve[i], b = curve[i + 1] ?? a, y = p >= 1 ? Y1 : Y0 + i + (b > a ? Math.min(1, (p - a) / (b - a)) : 0); send(Math.min(Y1, y)); if (p >= 1) { playing = 0; label(); live(false); } else playing = requestAnimationFrame(step); };
    playing = requestAnimationFrame(step); label();
  }
  const toggle = () => playing ? stop() : start();
  range.addEventListener('input', () => { stop(); live(true); send(+range.value); held || live(false); });
  range.addEventListener('pointerdown', () => { held = true; stop(); live(true); }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { if (held) { held = false; playing || live(false); } });
  bus.on('year', y => { if (!own && !playing) { year = Math.max(Y0, Math.min(Y1, y)); paint(); } });
  tally(); paint(); new ResizeObserver(draw).observe(track); if (!bus.state.reduced) requestAnimationFrame(tide);
  return {el, stop, toggle, refresh() { tally(); draw(); }, show(y) { stop(); year = y; paint(); },
    today() { stop(); if (year >= Y1) return; if (bus.state.reduced) return send(Y1); const a = year, t0 = performance.now(); const f = t => { const p = Math.min(1, Math.max(0, (t - t0) / 1300)); send(p === 1 ? Y1 : a + (Y1 - a) * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, get year() { return year; }};
}

// The opening: one ember in the dark, then all the years of the family, then a few choices.
import { STORY } from './auto.js';
import { Run, h, icon, show } from './run.js';
import { addStyle } from './style.js';
import { filmMinutes, HAS_VOICE, years } from './plan.js';
import { HAS_BOOK, BOOK_TITLE } from '../ui/facts.js';
import { canMake } from '../family/state.js';
import { inPlace, place, readDate } from './words.js';
import { TREE, CONFIG, BY_ID, HOME, childrenOf } from '../data.js';

const FIRST = STORY.chapters[0]?.focus[0] ?? HOME, NOW = TREE.now, FROM = Math.min(NOW - 1, Math.max(TREE.firstYear, STORY.chapters[0]?.year ?? TREE.firstYear)), LIT = Math.min(NOW, years[0]?.from ?? FROM);
const told = p => p && !p.living && !p.added && !p.loved;
// the years are counted only when the first of them is written down
const COUNTS = told(BY_ID.get(FIRST)) && !!(readDate(BY_ID.get(FIRST).birth) || readDate(BY_ID.get(FIRST).death));
// Where the family line was, from the first light down to today. The last word is the point of all of it.
const PLACES = (() => {
  const way = [...(STORY.chapters[0]?.way || [FIRST])], seen = new Set(way), out = []; for (let id = way.at(-1); id;) { const next = childrenOf(id).map(i => BY_ID.get(i)).filter(p => !seen.has(p.id) && told(p) && place(p.birthPlace)).sort((a, b) => childrenOf(b.id).length - childrenOf(a.id).length)[0]; if (!next || out.length > 60) break; seen.add(id = next.id); way.push(id); }
  const gap = (NOW - FROM) * .12, end = NOW - (NOW - FROM) * .07;
  for (const id of way) { const p = BY_ID.get(id), d = told(p) && p.confidence !== 'low' && readDate(p.birth); if (!d || !inPlace(p.birthPlace).startsWith('in ')) continue; const s = place(p.birthPlace).split(', '), name = s.length > 1 && (s[0] + s.at(-1)).length < 26 ? s[0] + ', ' + s.at(-1) : s[0].slice(0, 28), last = out.at(-1); if (last?.[1] === name || (last && d.y - last[0] < gap) || d.y > end - gap) continue; out.push([out.length ? d.y : Math.min(d.y, FROM), name]); }
  if (out.length && out[0][0] > FROM) out.unshift([FROM, '']); return [...(out.length ? out : [[FROM, '']]), [end, 'You']];
})();
const TONES = [[0, [255, 157, 74]], [.49, [255, 196, 107]], [.67, [255, 230, 180]], [.85, [222, 240, 222]], [1, [207, 238, 224]]];
const tone = y => { const u = (y - FROM) / Math.max(1, NOW - FROM); let i = 1; while (i < TONES.length - 1 && u > TONES[i][0]) i++; const [a, A] = TONES[i - 1], [b, B] = TONES[i], t = Math.min(1, Math.max(0, (u - a) / (b - a))); return 'rgb(' + A.map((v, k) => Math.round(v + (B[k] - v) * t)) + ')'; };
// the name of the tree, one word to a line, and smaller when it is long
const heading = () => { const w = String(CONFIG.title || 'The Living Tree').trim().split(/\s+/), the = /^(the|our|my)$/i.test(w[0]) && w.length > 1 ? w.shift() : '', rows = w.length > 3 ? [w.join(' ')] : w, k = Math.max(.34, Math.min(1, 7.4 / Math.max(...w.map(x => [...x].length)), w.length > 3 ? 12 / w.join(' ').length + .18 : 1)); return h('h1', { class: 'st-fell st-ray' + (w.length > 3 ? ' st-wide' : '') + (rows.slice(0, -1).some(x => /Q/.test(x)) ? ' st-deep' : '') + (rows.length > 2 ? ' st-three-up' : ''), style: '--k:' + k.toFixed(3) }, the && h('span', { class: 'st-the' }, the), the && ' ', rows.flatMap((x, i) => [i ? ' ' : '', h('span', null, x)])); };

// One ember, drawn by hand, with a few sparks. It becomes the first light of the tree.
function makeEmber(canvas) {
  const g = canvas.getContext('2d'), sparks = []; let w = 1, hh = 1, at = { x: .5, y: .4 }, from = null, t = 0, k = 0, size = 0, flare = 0, life = 1, dying = false, due = 0;
  const fitTo = () => { const d = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth || innerWidth; hh = canvas.clientHeight || innerHeight; canvas.width = w * d; canvas.height = hh * d; g.setTransform(d, 0, 0, d, 0, 0); };
  // The light is painted once, point by point, with a smooth fall to nothing and a grain of noise, so no ring or band can show.
  const N = 640, lamp = (() => { const c = document.createElement('canvas'); c.width = c.height = N; const p = c.getContext('2d'), d = p.createImageData(N, N), px = d.data, C = [[255, 252, 240], [255, 214, 150], [255, 158, 74], [226, 104, 40]];
    for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i += 4) { const r = Math.min(1, Math.hypot(k - N / 2 + .5, j - N / 2 + .5) / (N / 2)), edge = (1 - r * r) ** 2, a = edge * (1.5 * Math.exp(-((r / .021) ** 2)) + .6 * Math.exp(-r / .04) + .36 * Math.exp(-r / .15) + .12 * Math.exp(-r / .42)), q = Math.min(2.999, r < .015 ? 0 : r < .034 ? (r - .015) / .019 : r < .085 ? 1 + (r - .034) / .051 : 2 + (r - .085) / .4), m = Math.floor(q), f = q - m;
      for (let u = 0; u < 3; u++) px[i + u] = C[m][u] + (C[m + 1][u] - C[m][u]) * f; px[i + 3] = Math.max(0, Math.min(255, a * 255 + (r < .995 ? Math.random() + Math.random() - 1 : 0) * 1.4 * Math.min(1, edge * 4))); }
    p.putImageData(d, 0, 0); return c; })();
  const shine = (x, y, r, a) => { g.globalAlpha = Math.min(1, a); g.drawImage(lamp, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  const glow = (x, y, r, rgb, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); q.addColorStop(.35, 'rgba(' + rgb + ',' + a * .32 + ')'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const spark = n => { while (n-- > 0 && sparks.length < 90) sparks.push({ x: (Math.random() - .5) * 14, y: 0, vx: (Math.random() - .5) * (14 + flare * 90), vy: -(18 + Math.random() * 34) * (1 + flare * 1.6), a: 1, s: .6 + Math.random() * 1.5, p: Math.random() * 6 }); };
  fitTo();
  return {
    fitTo, light() { flare = 1; spark(46); },
    moveTo(p, seconds) { from = { ...at, to: { x: p.x / w, y: p.y / hh }, seconds }; k = 0; }, die() { dying = true; },
    draw(dt, calm) {
      if (life <= 0) return false; t += dt; size += (1 - size) * (1 - Math.exp(-dt * 1.1)); flare *= Math.exp(-dt * 1.25); if (dying) life = Math.max(0, life - dt / 1.3);
      if (from) { k = Math.min(1, k + dt / from.seconds); const e = k * k * (3 - 2 * k); at = { x: from.x + (from.to.x - from.x) * e, y: from.y + (from.to.y - from.y) * e }; if (k >= 1) from = null; }
      g.clearRect(0, 0, w, hh); g.globalCompositeOperation = 'lighter';
      const breathe = calm ? 1 : 1 + .10 * Math.sin(t * 1.7) + .05 * Math.sin(t * 5.3) + .03 * Math.sin(t * 13.1), x = at.x * w, y = at.y * hh, u = Math.min(w, hh) / 900, S = size * breathe * life;
      shine(x, y, (430 + flare * 700) * u * (.94 + .06 * breathe), S); if (flare > .02) shine(x, y, (900 + flare * 500) * u, flare * .75 * S);
      if (!calm && (due -= dt) < 0 && !dying) { due = .16 + Math.random() * .5; spark(1); }
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.a -= dt * .34; if (s.a <= 0) { sparks.splice(i, 1); continue; } s.x += (s.vx + Math.sin(t * 2 + s.p) * 9) * dt; s.y += s.vy * dt; s.vx *= 1 - dt * .5; s.vy *= 1 - dt * .22; glow(x + s.x * u, y + s.y * u, 5 * s.s * u + 1.5, '255,176,92', s.a * life * .9); }
      return true;
    },
  };
}

export function createIntro(host, app) {
  addStyle();
  const { engine, sound, bus, enter } = app, calm = !!bus.state.reduced;
  let run = null, endRise = null, state = 'gate', lastPlace = -1;
  const num = h('b', { class: 'st-fell' }, COUNTS ? String(FROM) : ''), spots = PLACES.map(([, n]) => h('em', { class: 'st-fell' }, n)), count = h('div', { class: 'st-count', 'aria-hidden': 'true' }, num, h('span', null, spots));
  const canvas = h('canvas', { 'aria-hidden': 'true' }), veil = h('div', { class: 'st-veil' });
  const light = h('button', { type: 'button', class: 'st-btn st-big st-gold', onclick: () => begin() }, 'Light the lantern');
  const gate = h('div', { class: 'st-gate' }, h('h1', { class: 'st-fell' }, 'Every family starts with one small light.'), light, h('p', null, HAS_VOICE ? 'There is a voice and music. Turn your sound up.' : 'There is music. Turn your sound up.'));
  const pick = (mode, main, label, small) => h('button', { type: 'button', class: 'st-btn st-big' + (main ? ' st-gold' : ''), onclick: () => leave(mode) }, main && icon('play'), h('span', null, label, h('small', null, small)));
  const story = pick('film', true, CONFIG.sample ? 'Play the story' : 'Play our story', 'A film, about ' + filmMinutes + (filmMinutes === 1 ? ' minute' : ' minutes'));
  const family = String(CONFIG.family || '').trim().replace(/[.\s]+$/, ''), picks = [story, pick('explore', false, 'Explore the tree', 'Touch any light to meet someone')];
  if (HAS_BOOK) picks.push(pick('book', false, BOOK_TITLE.length < 32 ? BOOK_TITLE : 'Open the book', 'A family story, to read'));
  if (CONFIG.sample) picks.push(pick('make', false, 'Make your own', 'A tree like this, for your family'));
  // whoever was given a saved tree sees this too, so it is quiet and says that nothing here is changed
  const change = !CONFIG.sample && canMake && h('button', { type: 'button', class: 'st-btn', style: '--i:4;display:block;width:100%;margin:8px 0 0;padding:6px 0;font-size:17px;line-height:1.3;text-align:inherit;color:#e6dfcb;text-shadow:0 0 8px #05080a,0 1px 3px #05080a', onclick: () => leave('make') }, h('span', { style: 'text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(255,196,107,.6)' }, 'Change this tree'), h('br'), 'It makes a new file. This one stays as it is.');
  const title = h('div', { class: 'st-title' }, heading(), h('p', null, family && h('span', null, family + '.'), family && ' ', h('span', null, CONFIG.sample ? 'A made-up family, to explore.' : 'Every light is one of us.')), h('div', { class: 'st-picks' + (picks.length % 2 ? '' : ' st-even') }, picks), change);
  const skip = h('button', { type: 'button', class: 'st-btn st-skip', onclick: () => finale(true) }, 'Skip');
  const root = h('div', { class: 'st st-intro' }, canvas, veil, count, title, gate, skip); host.replaceChildren(root);
  const ember = makeEmber(canvas);

  // the tree waits in the dark, already looking at its first light
  const insets = () => { const w = host.clientWidth || innerWidth, hh = host.clientHeight || innerHeight; return w > hh ? { top: hh * .03, bottom: hh * .03, right: -w * .34 } : { top: hh * .29, bottom: hh * (.295 + (Math.max(0, picks.length - 3) + (change ? .8 : 0)) * .085), right: 0 }; };
  engine.setInteractive(false); engine.setLabels('none'); engine.setOrbit(false); engine.setYear(LIT); engine.setInsets?.({ top: 0, bottom: 0, right: 0 }); engine.flyTo(FIRST, { duration: 0, close: true });
  const life = new Run((_, dt) => { if (!ember.draw(dt, calm) && canvas.isConnected) canvas.remove(); });
  life.go(async R => { await R.wait(1.2); if (state === 'gate') engine.pause(); });
  const fits = () => { title.classList.remove('st-over'); title.classList.toggle('st-over', title.offsetHeight > (host.clientHeight || innerHeight)); }; // a title too tall for the screen can be scrolled
  const resize = () => { fits(); if (canvas.isConnected) ember.fitTo(); if (state === 'gate') { engine.flyTo(FIRST, { duration: 0, close: true }); return; } engine.setInsets?.(insets()); if (state === 'title') engine.shot('overview', { duration: .5 }); };
  const key = e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (state === 'gate' && (e.key === 'Enter' || e.key === ' ') && document.activeElement !== skip) { e.preventDefault(); begin(); }
    else if (state === 'growing' && ['Escape', 'Enter', ' ', 'ArrowRight'].includes(e.key) || state === 'gate' && e.key === 'Escape') { e.preventDefault(); finale(true); }
  };
  addEventListener('resize', resize); addEventListener('keydown', key, true);
  life.onEnd(() => { removeEventListener('resize', resize); removeEventListener('keydown', key, true); });

  const paint = () => {
    const y = FROM + (engine.getYear() - LIT) * (NOW - FROM) / Math.max(1, NOW - LIT); if (COUNTS) num.textContent = String(Math.round(Math.min(NOW, Math.max(FROM, y)))); num.style.color = tone(y);
    let i = 0; while (i < PLACES.length - 1 && y >= PLACES[i + 1][0]) i++;
    if (i !== lastPlace) { lastPlace = i; spots.forEach((s, k) => s.classList.toggle('st-on', k === i)); sound.chime(-11 + i * 3.2); }
  };

  function begin() {
    if (state !== 'gate') return; state = 'growing';
    bus.emit('sound', true); sound.setMood('roots'); sound.lantern?.();
    engine.resume(); gate.classList.add('st-gone'); gate.inert = true; ember.light();
    const p = engine.screenPos(FIRST); ember.moveTo(p.visible ? p : { x: innerWidth / 2, y: innerHeight / 2 }, 1.7);
    run = new Run(() => { if (count.classList.contains('st-on')) paint(); });
    run.go(async R => {
      await R.wait(.9); root.classList.add('st-lit'); await R.wait(1.2); ember.die(); paint(); show(count); await R.wait(1);
      const T = calm ? 10 : 21; endRise = sound.rise?.(T - .4); engine.setInsets?.(insets()); if (calm) engine.shot('overview', { duration: .5 }); else { engine.setCalm?.(true); engine.shot('roots', { duration: 9 }); R.go(async () => { await R.wait(8); engine.shot('overview', { duration: T - 7.2 }); }); }
      await R.until(engine.growTo(NOW, T), T + 6); if (engine.getYear() < NOW) engine.setYear(NOW); paint(); await R.wait(1.5);
      finale(false);
    });
  }

  function finale(quick) {
    if (state === 'title' || state === 'left') return; const cold = state === 'gate'; state = 'title'; run?.end(); run = null; if (quick) engine.setCalm?.(false);
    root.classList.add('st-lit'); gate.classList.add('st-gone'); gate.inert = true; ember.die(); count.classList.remove('st-on'); skip.remove();
    if (quick) { endRise?.(); if (cold) engine.resume(); engine.setYear(NOW); engine.setInsets?.(insets()); engine.shot('overview', { duration: 1.8 }); }
    sound.setMood('trunk'); engine.setOrbit(true); fits(); show(veil); show(title); story.focus({ preventScroll: true, focusVisible: false });
  }

  function leave(mode) {
    if (state !== 'title') return; state = 'left'; engine.setCalm?.(false);
    if (mode === 'film' && !bus.state.sound) bus.emit('sound', true); if (mode === 'explore') sound.setMood('crown');
    title.inert = true; title.classList.remove('st-on'); veil.classList.remove('st-on');
    life.go(async R => { await R.wait(calm ? .1 : .55); life.end(); engine.setInsets?.(null); enter(mode); });
  }
  return { skip: () => finale(true), dispose() { engine.setCalm?.(false); run?.end(); life.end(); endRise?.(); } };
}

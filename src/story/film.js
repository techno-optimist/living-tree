// The film: short chapters, told by the tree itself, the family's photographs and the map.
import { Run, GONE, h, icon, show } from './run.js';
import { addStyle } from './style.js';
import { chapters, photos, plan, years, seconds, lineTime, yearText, cardYear, tickText, REST, TITLE } from './plan.js';
import { createDirector } from './direct.js';
import { BY_ID, CONFIG } from '../data.js';
import { HAS_BOOK, BOOK_TITLE } from '../ui/facts.js';
import { openMaker } from '../ui/make.js';
import { canJoin, canKeep } from '../family/state.js';

const J = () => document.getElementById('journeys');
const tidy = s => String(s || '').replace(/\s*-{2,}\s*/g, ', ').replace(/\s*—\s*/g, ', ');
// curly apostrophes, and words with a hyphen stay on one line
const curl = s => s.replace(/'/g, '’').replace(/(\d) (?=\p{L})/gu, '$1\xa0').replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d)/g, '$1\xa0$2'), setLine = s => curl(s).split(/(\S+-\S+)/).map((w, i) => i % 2 ? h('span', { class: 'st-word' }, w) : w);

export function createFilm(host, app) {
  const { engine, bus } = app, sound = () => app.sound, calm = () => !!bus.state.reduced;
  let drift = null, on = false, at = 0, run = null, paused = false, ui = null, mapUp = false, mapTimer = 0, lamp = null, idleTimer = 0, ended = false, held = false; const off = [];
  // names on the tree wait until the chapter title has gone, so words never sit on words
  // and on a phone, where a photograph fills the picture, they wait until it is gone too
  let wanted = 'none';
  const names = (m = wanted) => { wanted = m; if (!held) engine.setLabels(ui?.photo && portrait() ? 'none' : m); };

  // ---- the map
  async function mapOn(trip, c, R) {
    const el = J(); clearTimeout(mapTimer); mapTimer = 0;
    R.onEnd(() => { if (!mapUp && !mapTimer) app.journeys.hide(); }); // left before the map had come up
    // the trip lasts as long as the words that go with it
    const talk = c.lines.slice(trip.from, trip.to + 1).reduce((s, l, k) => s + lineTime(c, trip.from + k) + REST, 0);
    if (await R.until(app.journeys.show(trip.id, { ambient: true, seconds: Math.max(12, talk - 1.5) }), 6) === false || !el.childElementCount) return false;
    if (!mapUp) { mapUp = true; el.style.transition = 'none'; el.style.opacity = '0'; el.style.visibility = 'visible'; void el.offsetWidth; el.style.transition = 'opacity 2s ease-in-out'; el.style.opacity = '1'; R.go(async () => { await R.wait(2.1); if (mapUp) engine.pause(); }); }
    return true;
  }
  function mapOff(now) {
    const el = J(); if (!el) return;
    const clear = () => { mapTimer = 0; el.style.visibility = 'hidden'; el.style.opacity = el.style.transition = ''; app.journeys.hide(); };
    if (!mapUp) { if (now && mapTimer) { clearTimeout(mapTimer); clear(); } return; } // already fading: let it finish, or finish it at once
    clearTimeout(mapTimer); mapUp = false; engine.resume();
    if (now) clear(); else { el.style.transition = 'opacity 2s ease-in-out'; el.style.opacity = '0'; mapTimer = setTimeout(clear, 2100); }
  }

  // ---- the screen
  const portrait = () => host.clientWidth <= host.clientHeight;
  const picture = () => { const H = host.clientHeight || innerHeight, W = host.clientWidth || innerWidth, p = portrait(), top = ended ? 0 : H * (p ? .05 : .06), low = ended && !p ? (H <= 700 ? 84 : 104) : H * (p ? .29 : H <= 560 ? .31 : .20); return { W, H, p, top, low, h: H - top - low }; };
  const frameFor = photo => { const s = picture(); engine.setInsets?.({ top: s.top + s.h * .14, bottom: s.low + s.h * .05, right: photo && !s.p ? (typeof photo === 'number' ? photo : s.W * .5) : 0 }); };
  // where the prints really begin, so no name on the tree ends up behind one
  const edge = el => { const s = picture(); return Math.min(s.W * .62, s.W - Math.min(...[...el.children].map(f => f.offsetLeft + el.offsetLeft)) + s.W * .02); };
  function build() {
    addStyle();
    const tool = (name, label, f, extra = {}) => h('button', { type: 'button', class: 'st-btn', onclick: f, 'aria-label': extra.aria }, icon(name), h('span', null, label));
    const u = ui = {};
    u.tagYear = h('b', { class: 'st-fell' }); u.tagName = h('span', { class: 'st-fell' }); u.tag = h('div', { class: 'st-tag' }, u.tagYear, u.tagName);
    u.cap = h('div', { class: 'st-cap', 'aria-live': 'polite' }); u.fill = h('i'); u.stage = h('div');
    u.ticks = chapters.map((c, i) => h('button', { type: 'button', 'aria-label': [yearText(c), c.title].filter(Boolean).join('. '), title: c.title, onclick: () => go(i) }, tickText(c)));
    u.back = tool('back', 'Back', () => film.prev()); u.hold = tool('pause', 'Pause', () => film.pause()); u.next = tool('next', 'Next', () => film.next());
    u.sound = tool('sound', 'Sound', () => bus.emit('sound', !bus.state.sound)); u.close = tool('close', 'Close', close);
    u.root = h('section', { class: 'st st-film', tabindex: '-1', 'aria-label': 'Our story, the film' }, u.stage, h('div', { class: 'st-bar st-bar-top' }), h('div', { class: 'st-bar st-bar-low' }), u.tag, u.cap,
      h('nav', { class: 'st-time', 'aria-label': 'Chapters' }, h('div', { class: 'st-line' }, u.fill), h('div', { class: 'st-ticks' }, u.ticks)), h('div', { class: 'st-ctl' }, u.back, u.hold, u.next), h('div', { class: 'st-corner' }, u.sound, u.close));
    host.replaceChildren(u.root); paintSound(bus.state.sound);
    const listen = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); };
    listen(u.root, 'pointermove', awake); listen(u.root, 'focusin', awake);
    listen(u.root, 'click', e => { if (e.target.closest('button')) return; const was = u.wasAwake; awake(); if (e.pointerType === 'mouse' || was) film.pause(); });
    listen(u.root, 'pointerdown', () => { u.wasAwake = u.root.classList.contains('st-awake'); }, true);
    listen(window, 'keydown', keys, true); listen(document, 'visibilitychange', () => { if (!document.hidden) keepAwake(); });
    listen(window, 'resize', () => { if (ended) { clearTimeout(ui.turned); ui.turned = setTimeout(() => { if (ended && ui) { ui.fit?.(); engine.shot('overview', { duration: .9 }); } }, 300); } else if (run) { if (!mapUp) { frameFor(ui.photo); names(); } ui.size?.(); } });
    off.push(bus.on('sound', paintSound));
    show(u.root).classList.add('st-open'); u.root.focus({ preventScroll: true }); awake();
  }
  function paintSound(v) { if (!ui) return; ui.sound.firstChild.replaceWith(icon(v ? 'sound' : 'mute')); ui.sound.lastChild.textContent = v ? 'Sound on' : 'Sound off'; ui.sound.setAttribute('aria-pressed', String(!!v)); }
  function awake() {
    if (!ui) return; ui.root.classList.add('st-awake'); ui.root.classList.remove('st-idle'); clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (!ui || paused || ended || ui.root.querySelector('button:focus-visible')) return; ui.root.classList.remove('st-awake'); ui.root.classList.add('st-idle'); }, 3200);
  }
  function keys(e) {
    if (!on || e.metaKey || e.ctrlKey || e.altKey) return; const inButton = e.target.closest?.('.st-film button'); let did = true;
    if (e.key === 'ArrowRight') film.next(); else if (e.key === 'ArrowLeft') film.prev(); else if (e.key === 'Escape') close();
    else if (e.key === ' ' && !inButton) { if (!e.repeat) film.pause(); } else did = false;
    if (did) { e.preventDefault(); e.stopPropagation(); } if (on) awake();
  }
  // keeps a TV or laptop from going to sleep in the middle
  async function keepAwake() { try { if (!on || lamp || !navigator.wakeLock) return; const l = await navigator.wakeLock.request('screen'); if (!on) return void l.release(); lamp = l; l.addEventListener('release', () => { if (lamp === l) lamp = null; }); } catch { /* not every screen allows it */ } }
  function setPaused(v) { paused = v; if (run) run.paused = v; engine.freeze?.(v); if (mapUp) app.journeys[v ? 'pause' : 'resume']?.(); if (!ui) return; ui.root.classList.toggle('st-paused', v); ui.hold.firstChild.replaceWith(icon(v ? 'play' : 'pause')); ui.hold.lastChild.textContent = v ? 'Play' : 'Pause'; sound()?.duck(v); sound()?.hold?.(v); awake(); }
  const close = () => { if (bus.state.mode === 'film') bus.setMode('explore'); else film.stop(); };

  // ---- one chapter
  function go(i) {
    if (!on) return; run?.end(); drift = null; at = i = Math.max(0, Math.min(chapters.length - 1, i)); ended = false; ui.root.classList.remove('st-done');
    const c = chapters[i], p = plan[i], y = years[i], total = seconds[i], scene = h('div', { class: 'st-scene' }), u = ui;
    let shown = null; const long = c.when === undefined && (c.yearEnd ?? c.year) - c.year >= 40; // the year only counts up when a chapter covers a lifetime
    run = new Run(t => { const k = Math.min(1, t / total); u.fill.style.transform = 'scaleX(' + (i + k) / chapters.length + ')'; if (drift) { const e = Math.min(1, (t - drift.at) / drift.T); engine.setYear(drift.from + (drift.to - drift.from) * e); if (e >= 1) drift = null; } const v = long ? String(Math.round(c.year + (c.yearEnd - c.year) * Math.min(1, Math.max(0, (t - TITLE) / (total - TITLE - 1))))) : yearText(c); if (v !== shown) u.tagYear.textContent = shown = v; });
    u.tag.classList.toggle('st-long', long);
    if (paused) setPaused(false);
    u.stage.append(scene); u.photo = null; u.tag.classList.remove('st-on'); u.tagName.textContent = c.title; u.back.disabled = u.hold.disabled = false; u.next.disabled = i === chapters.length - 1;
    u.ticks.forEach((b, k) => { b.classList.toggle('st-was', k < i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    const R = run, clean = e => { e.classList.remove('st-on'); setTimeout(() => e.remove(), 900); };
    R.onEnd(() => { scene.classList.add('st-out'); setTimeout(() => scene.remove(), 800); for (const q of [...u.cap.children]) clean(q); sound()?.duck(false); sound()?.hush?.(); });
    const keepMap = mapUp && p.map?.from === 0; if (!keepMap) mapOff();
    engine.highlight(null); engine.setLabels('none'); held = true; wanted = 'none'; engine.setOrbit(!p.photos.some(q => q.from === 0));
    R.go(() => tell(R, { c, p, y, i, total, scene, clean })).then(v => { if (v !== GONE && R.alive && on && i < chapters.length - 1) go(i + 1); });
  }

  async function tell(R, { c, p, y, i, total, scene, clean }) {
    const say = p.mood, mood = k => { const m = typeof say === 'string' ? (k === 0 ? say : null) : say[k]; if (m) sound()?.setMood(m); }, cues = direct(c), last = c.lines.length - 1;
    const firstPics = p.photos.find(q => q.from === 0); mood(0);
    // the title, while time moves to the right year
    const card = h('div', { class: 'st-card' }, cardYear(c) && h('b', { class: 'st-fell' + (cardYear(c).length > 5 ? ' st-wordy' : '') }, cardYear(c)), h('h2', { class: 'st-fell' }, c.title)); scene.append(card); show(card);
    // each chapter dissolves in from the last, already in its own year, so nothing has to race to get there
    if (!mapUp) engine.dissolve(); const moved = Promise.resolve(engine.setYear(y.from));
    frameFor(!!firstPics); const mapFirst = p.map?.from === 0; let map = false;
    const look = async (shot, focus, time = 5) => { const ids = focus.filter(id => BY_ID.has(id)); if (shot === 'person') return engine.flyTo(ids[0], { duration: time, close: true }); if (shot === 'pair') return engine.frame(ids.slice(0, 2), { duration: time, apart: true }); if (shot === 'family' || shot === 'journey') return engine.frame(ids, { duration: time }); return engine.shot(shot, { duration: time + 1 }); };
    const S = { R, c, look };
    R.go(async () => {
      if (mapFirst && mapUp) return; await R.until(moved, 4);
      if (cues.open) await cues.open(S); else if (mapFirst) engine.flyTo(c.focus.find(id => BY_ID.has(id)), { duration: 4 }); else look(c.shot, c.focus);
      if (!cues.open && !mapFirst && ['person', 'pair', 'family', 'roots'].includes(c.shot)) { engine.highlight(c.focus); names('few'); }
    });
    await R.wait(mapFirst ? TITLE - 1.1 : TITLE - .5);
    if (mapFirst) map = await mapOn(p.map, c, R); clean(card); show(ui.tag);
    if (y.to > y.from) { if (calm()) engine.setYear(y.to); else if (!mapUp) { if (cues.grow) engine.growTo(y.to, cues.grow); else drift = { from: engine.getYear(), to: y.to, at: R.time, T: Math.max(2, total - R.time - 4) }; } }
    await R.wait(.6); held = false; ui.photo = firstPics || null; names();

    let pics = null, caption = null;
    for (let k = 0; k <= last; k++) {
      if (k) mood(k);
      const q = p.photos.find(f => k >= f.from && k <= f.to), waiting = k === 0 ? 0 : REST;
      if (caption) clean(caption);
      if (pics && pics.q !== q) { clean(pics.el); pics = null; }
      // into the map, or back out of it
      if (p.map && p.map.from === k && k > 0) { ui.photo = null; map = await mapOn(p.map, c, R); }
      if (map && k > p.map.to) { mapOff(); map = false; engine.setYear(y.to); frameFor(!!q); engine.highlight(c.focus); names('few'); if (!cues[k]) look(c.shot === 'pair' ? 'pair' : 'family', c.focus, 3.5); await R.wait(.7); }
      if (q && !pics) { ui.photo = q; pics = { q, el: hang(q, scene) }; if (!map) frameFor(edge(pics.el)); names(); } else if (!q && ui.photo) { ui.photo = null; names(); engine.setOrbit(true); if (!map) frameFor(false); }
      if (cues[k]) R.go(() => cues[k](S));
      if (waiting) await R.wait(waiting);
      caption = h('p', c.big?.includes?.(k) ? { class: 'st-bigcap st-fell' } : null, ...setLine(c.lines[k])); ui.cap.append(caption); show(caption);
      sound()?.say?.(c.id + '-' + k); await R.wait(lineTime(c, k));
      for (const s of p.quotes) if (s.after === k) {
        if (caption) clean(caption); caption = null; if (pics) { clean(pics.el); pics = null; ui.photo = null; }
        const el = h('div', { class: 'st-quote' }, h('blockquote', { class: 'st-fell' + (s.text.length > 110 ? ' st-long' : '') }, '“' + curl(s.text) + '”'), s.by && h('p', null, curl(s.by))); scene.append(el); show(el); const before = wanted; names('none'); sound()?.duck(true);
        await R.wait(1.1); sound()?.say?.(s.key); await R.wait(s.stay - 1.1); sound()?.duck(false); clean(el); if (!map) frameFor(false); if (k < last) names(before); await R.wait(.5);
      }
    }
    if (caption) clean(caption);
    if (i === chapters.length - 1) return finish(R, scene);
    if (cues.close) await cues.close(S); await R.wait(1.7);
  }

  // photographs: whole, never cropped, never larger than they can bear
  function hang(q, scene) {
    engine.setOrbit(false); const list = q.ids.map(id => photos.get(id)), n = list.length, el = h('div', { class: 'st-pics' }, list.map(g => h('figure', { class: 'st-pic' }, h('span', { class: 'st-print' }, h('img', { src: g.src, alt: tidy(g.caption), width: g.w, height: g.h, draggable: 'false' })), h('figcaption', null, curl(tidy((g.short || g.caption)))))));
    scene.append(el); const size = () => { if (!el.isConnected) return; // worked out again when the phone is turned
    el.style.alignItems = el.style.paddingTop = ''; const s = picture(), W = (s.p ? s.W - 44 - 22 * (n - 1) : s.W * (n > 1 ? .5 : .48) - s.W * .026 * (n - 1)) / n, H = s.h * (s.p ? .68 : .74);
    list.forEach((g, i) => { el.children[i].style.width = Math.round(g.w * Math.min(H / g.h, W / g.w, s.H > 1300 ? 3.4 : 2.5)) + 'px'; });
    if (n > 1) { const same = Math.min(...list.map(g => Math.min(H / g.h, W / g.w, s.H > 1300 ? 3.4 : 2.5) * g.h)); [...el.children].forEach((f, k) => { f.style.width = Math.round(list[k].w * same / list[k].h) + 'px'; }); el.style.alignItems = 'flex-start'; el.style.paddingTop = Math.round(Math.max(s.p ? 60 : 40, (s.h - same) / 2 - 24)) + 'px'; }
    // a phone on its side is short: the prints give up a little height so that every caption can be read
    if (!s.p && s.H <= 560) for (let i = 0; i < 4; i++) { const box = el.getBoundingClientRect(), over = Math.max(...[...el.children].map(f => f.offsetTop + f.offsetHeight)) - box.height + 8, lift = n > 1 ? 0 : over * 2; if (over <= 0) break; const tall = Math.max(...[...el.children].map(f => f.firstChild.offsetHeight)), k = Math.max(.5, 1 - (lift || over) / tall); for (const f of el.children) f.style.width = Math.round(f.offsetWidth * k) + 'px'; }
    }; ui.size = size; size();
    return show(el);
  }

  // the last picture: the whole tree, and a place for whoever is watching
  function finish(R, scene) {
    ended = ui.hold.disabled = true; ui.tag.classList.remove('st-on'); ui.root.classList.add('st-done');
    const b = (label, gold, f) => h('button', { type: 'button', class: 'st-btn st-big' + (gold ? ' st-gold' : ''), onclick: f }, label), add = (canJoin || canKeep) && b(canJoin ? 'Add a person' : 'Add yourself', true, () => { bus.setMode('explore'); if (app.ui?.openAdd) app.ui.openAdd(); else bus.emit('openAdd'); });
    const extra = CONFIG.sample ? b('Make your own tree', false, () => { bus.setMode('explore'); openMaker(app); }) : HAS_BOOK ? b(BOOK_TITLE.length < 28 ? BOOK_TITLE : 'Open the book', false, () => { bus.setMode('explore'); app.ui.openBook(); }) : null;
    const see = b('Explore the tree', !add, close), all = [add, extra, see, b('Watch it again', false, () => go(0))].filter(Boolean); // nobody is asked to add what would not be kept
    const el = h('div', { class: 'st-end' }, h('h2', { class: 'st-fell st-ray' }, canKeep ? 'The next light is yours.' : 'The tree is still growing.'), add && h('p', null, canJoin ? 'Add a person and watch their light join the tree.' : 'Add your name and watch it join the tree.'), h('div', { class: all.length % 2 ? 'st-three' : null }, all));
    scene.append(el); show(el);
    const fit = () => { const s = picture(); engine.setInsets?.(s.p ? { top: s.top + 64, bottom: s.H - s.top - el.offsetTop + 6, right: 0 } : { top: s.top + s.H * .07, bottom: s.low + 52, right: -s.W * .34 }); };
    fit(); engine.shot('overview', { duration: 4 }); ui.fit = fit; ui.root.classList.remove('st-idle'); awake(); (add || see).focus({ preventScroll: true, focusVisible: false });
  }

  const direct = createDirector({ engine, sound, names, calm });

  const film = {
    play(from) { if (!chapters.length) return void queueMicrotask(() => bus.setMode('explore')); if (on) { if (from === undefined) { if (paused) setPaused(false); } else go(from); return; } on = true; paused = false; engine.setCalm?.(true); if (!bus.state.sound) bus.emit('sound', true); engine.setInteractive(false); build(); keepAwake(); go(from || 0); },
    pause() { if (on && !ended) setPaused(!paused); },
    next() { if (on && at < chapters.length - 1) go(at + 1); },
    prev() { if (on) go(run && run.time > 6 ? at : at - 1); },
    stop() {
      if (!on) return; on = false; engine.freeze?.(false); engine.setCalm?.(false); run?.end(); run = null; paused = ended = false; clearTimeout(idleTimer); mapOff(true); off.splice(0).forEach(f => f()); lamp?.release().catch(() => {}); lamp = null;
      host.replaceChildren(); ui = null; engine.setInsets?.(null); engine.highlight(null); engine.setLabels('auto'); engine.setInteractive(true); engine.setOrbit(true); engine.shot('overview', { duration: 2.4 }); sound()?.duck(false); sound()?.setMood('crown');
    },
    get chapter() { return at; }, get time() { return run?.time ?? 0; }, get playing() { return on && !paused; },
  };
  return film;
}

// Everything you hear: the music, played live from score.js, a harp note for each person you touch,
// and the family's own recorded voices, if they added any. It is all inside this one page, so it works with no internet.
import { NOTES, TUNING } from './notes/index.js';
import { TREE } from './tree.js';
import { createHum } from './silent.js';
import { MOODS, buildDesk, buildScore, prepareNote } from './score.js';
const VOICE = TREE.voice || {};

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, LINES = Object.keys(VOICE);
const bytes = url => { const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
const small = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
// opened recordings, newest kept, oldest let go, so a phone never runs out of room
function shelf(room, open) {
  const have = new Map();
  return k => { let p = have.get(k); if (p) have.delete(k); else { p = open(k); p.catch(() => have.delete(k)); } have.set(k, p); while (have.size > room) have.delete(have.keys().next().value); return p; };
}
const decode = async (data, rate) => { const OC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; return new Promise((ok, no) => { new OC(1, 1, rate).decodeAudioData(data, ok, no)?.catch?.(no); }); };

export function createSound() {
  let ctx = null, on = false, mood = 'roots', turn = 0, timer = 0, lastChime = 0, bus = null, score = null, voice = null, line = 0, ready = false, waiting = null;
  const LEVEL = .9, AHEAD = 2, now = () => ctx.currentTime, notes = new Map(), hum = createHum();
  const ramp = (p, v, tau, at = now()) => { p.cancelScheduledValues(at); p.setTargetAtTime(v, at, tau); };
  const spoken = shelf(5, async k => decode(bytes(VOICE[k][0]), small() ? 24000 : 44100));
  // the notes are opened one at a time while the first screen waits
  setTimeout(async () => { for (const k of Object.keys(NOTES)) try { notes.set(k, prepareNote(await decode(bytes(NOTES[k]), 44100))); } catch { /* the others are enough */ } ready = true; tick(); waiting?.(); waiting = null; }, 300);

  function make() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return false;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only some phones have this */ }
    try { ctx = new AC({ latencyHint: 'playback' }); bus = buildDesk(ctx); score = buildScore(ctx, { notes, tuning: TUNING, out: bus.score, touch: bus.touch, small: small(), seed: (Date.now() ^ Math.random() * 2 ** 31) >>> 0 }); }
    catch { ctx?.close?.(); ctx = null; return false; } // the tree works without sound
    document.addEventListener('visibilitychange', wake);
    // after a phone call some phones leave the sound asleep until the next touch
    document.addEventListener('pointerup', () => { if (!on || document.hidden) return; hum(true); if (ctx.state !== 'running') ctx.resume()?.catch?.(() => {}); });
    return true;
  }
  // the one place that decides if sound runs: it fades in, or fades out and then sleeps. Asleep, the music's own clock stands still.
  function wake() {
    const mine = ++turn; if (!ctx) return;
    if (on && !document.hidden) { hum(true); ctx.resume()?.catch?.(() => {}); ramp(bus.master.gain, LEVEL, .6); clearInterval(timer); timer = setInterval(tick, 250); tick(); }
    else { clearInterval(timer); if (document.hidden) hum(false); ramp(bus.master.gain, 0, document.hidden ? .05 : .2); setTimeout(() => { if (mine !== turn) return; hum(false); ctx.suspend()?.catch?.(() => {}); }, document.hidden ? 350 : 1300); }
  }
  function tick() { if (!on || ctx?.state !== 'running') return; hum(!document.hidden); if (ready) score.advance(now() + AHEAD, now()); }

  // ---- the narrator
  function quietVoice() { line++; if (!voice) return; const v = voice; voice = null; ramp(v.g.gain, 0, .06); try { v.s?.stop(now() + .4); } catch { /* already over */ } ramp(bus.dip.gain, 1, 1.1); }
  function speak(buf, from) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = now() + .05; s.buffer = buf; s.connect(g).connect(bus.talk); s.start(t, from); const v = voice = { s, g, buf, t0: t - from, held: null };
    ramp(bus.dip.gain, .36, .28); s.onended = () => { if (voice === v && v.held === null) { voice = null; ramp(bus.dip.gain, 1, 1.3, now() + .5); } };
  }


  return {
    start() { if (on) return; if (!ctx && !make()) return; on = true; score.setMood(mood, now()); wake(); },
    stop() { if (!on) return; on = false; quietVoice(); waiting = null; wake(); },
    setMood(m) { if (!MOODS[m] || m === mood) return; mood = m; if (on) { score.setMood(m, now()); tick(); } },
    // speaks one line of the film, if the family recorded it. The words are always on the screen too.
    say(key) {
      if (!on || !VOICE[key]) return; quietVoice(); const me = line, next = LINES[LINES.indexOf(key) + 1];
      spoken(key).then(buf => { if (me === line && on) speak(buf, 0); if (next) spoken(next).catch(() => {}); }).catch(() => {});
    },
    hush() { if (ctx) quietVoice(); },
    // stops in the middle of a word when the film is paused, and goes on from there
    hold(v) { if (!voice || !ctx) return; const h = voice; if (v && h.held === null) { h.held = clamp(now() - h.t0, 0, h.buf.duration); ramp(h.g.gain, 0, .02); try { h.s.stop(now() + .15); } catch { /* already over */ } } else if (!v && h.held !== null) speak(h.buf, Math.max(0, h.held - .25)); },
    chime(gen = 0) { if (!on || !ready || ctx.state !== 'running' || performance.now() - lastChime < 55) return; lastChime = performance.now(); score.chime(gen, now() + .01); },
    duck(v) { if (ctx) ramp(bus.quiet.gain, v ? .6 : 1, .7); },
    lantern() { if (!on) return; const go = () => { if (on) score.lantern(now() + .05); }; if (ready) go(); else waiting = go; },
    // returns a function that lets the rise go early, for when someone skips
    rise(seconds = 13) { if (!on) return () => {}; tick(); const end = score.rise(now() + .05, Math.max(1, +seconds || 13)); return () => end(now()); },
    get playing() { return on && ctx?.state === 'running'; }, get speaking() { return !!voice; }, get piece() { return score ? score.mood : undefined; },
  };
}

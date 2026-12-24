// The music: written for this tree and played live, so there is no recording inside the page.
// The top half is the composer. It is pure (no page, no audio), so test/score.test.mjs can check every note.
// The lower half is the player: harp and piano notes from src/notes, a soft pad and a small room.
//
// One theme runs through all five moods. Everything is in the seven notes of D major, so any mood can melt into any other.
// Melodies are written as "step:beats", where step 0 is D, 1 is E, 2 is F sharp and so on, r is a rest, and | ends a bar.
// Under each bar are the chords that fit it. The composer picks one, so the same tune can come back in a new light.

const SCALE = [0, 2, 4, 5, 7, 9, 11], CHORDS = { D: [2, 6, 9], Em: [4, 7, 11], Fm: [6, 9, 1], G: [7, 11, 2], A: [9, 1, 4], Bm: [11, 2, 6] };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const pitch = (step, base) => base + 12 * Math.floor(step / 7) + SCALE[((step % 7) + 7) % 7];
export const chordTones = name => CHORDS[name];
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- the tunes. T is the shared theme: four phrases in four time, and the same shape in three time for the trunk.
const T1 = '2:1.5 4:.5 5:2 | 4:3 1:1 | 2:1.5 1:.5 0:2 | 1:4', T2 = '2:1.5 4:.5 5:2 | 4:2 7:2 | 5:1.5 4:.5 2:2 | 0:4', T3 = '4:1 5:1 7:2 | 8:3 7:1 | 5:1.5 4:.5 2:2 | 4:4', T4 = '2:1.5 4:.5 5:2 | 8:3 7:1 | 5:1 4:1 1:2 | 0:4';
const BRIGHT = { T1: [T1, 'D,Bm A Bm,D A,Em'], T2: [T2, 'D,Bm D Bm,G D,G'], T3: [T3, 'G,Bm A,Em Bm,D D,A'], T4: [T4, 'Bm,D Em,A A D,Bm'] };
export const MOODS = {
  roots: {
    bpm: 50, bar: 4, lead: [['piano', 50, 1], ['piano', 50, 1], ['harp', 62, .72]], pad: [45, 62, 3], tone: 620, level: 1.12, breath: ['Bm G', 'Em Bm', 'G Fm', 'Bm Em'], first: 'Bm,Em',
    tunes: {
      T1: [T1, 'Bm Fm,A Bm Em'], T2: [T2, 'Bm D,Bm Bm,G Bm,G'], T3: [T3, 'G,Bm Em Bm Fm,D'],
      a: ['-2:3 0:1 | 1:4 | 2:2 1:1 0:1 | -2:4', 'Bm Em,A Bm,D G,Bm'], b: ['0:2 1:1 2:1 | 1:3 -2:1 | 0:2 -3:2 | -2:4', 'Bm,D Em D Em,G'], c: ['5:3 4:1 | 2:4 | 1:2 2:1 1:1 | 0:4', 'G,Bm Bm,Fm Em,A Bm,G'],
      d: ['2:4 | 1:2 0:2 | -2:3 0:1 | 1:4', 'Bm Em G,Bm Em,A'], e: ['0:1 2:1 4:2 | 5:2 4:2 | 2:3 1:1 | 2:4', 'D Bm,G Bm,D Fm,Bm'], f: ['-3:2 -2:2 | 0:3 1:1 | 2:2 0:2 | 1:4', 'D,Fm G,Bm Bm A,Em'],
    },
  },
  journey: {
    bpm: 74, bar: 4, lead: [['harp', 62, .9], ['piano', 50, .95]], pad: [48, 66, 3], tone: 1000, level: 0.98, breath: ['D G', 'Bm A', 'G A', 'Bm G'], first: 'D,Bm,A',
    tunes: {
      T1: BRIGHT.T1, T2: BRIGHT.T2, T3: BRIGHT.T3, T4: BRIGHT.T4,
      a: ['4:1 2:.5 4:.5 5:2 | 7:1.5 5:.5 4:2 | 5:1 4:.5 2:.5 1:2 | 2:4', 'D,Bm G,D Em D,Bm'], b: ['0:.5 1:.5 2:1 4:2 | 5:1.5 4:.5 2:2 | 4:1 5:1 7:2 | 8:4', 'D Bm G A,Em'], c: ['8:1.5 7:.5 5:2 | 7:1 5:1 4:2 | 5:1 4:1 2:2 | 1:4', 'Em D,G Bm A,Em'],
      d: ['4:3 5:1 | 4:1.5 2:.5 1:2 | 2:1 4:1 5:2 | 4:4', 'D,Fm A Bm D,A'], e: ['r:1 4:1 5:1 7:1 | 8:2 9:2 | 8:1 7:1 5:2 | 4:4', 'Bm,G D Em,G D,A'], f: ['7:2 5:1 4:1 | 5:3 2:1 | 4:2 2:1 1:1 | 0:4', 'G,Bm Bm D G,Bm'],
      g: ['1:1 2:1 4:2 | 2:1.5 1:.5 0:2 | 1:1 2:1 5:2 | 4:4', 'D Bm Em A,D'],
    },
  },
  trunk: {
    bpm: 66, bar: 3, lead: [['harp', 62, .95], ['piano', 50, .95]], pad: [45, 64, 3], tone: 850, level: 0.97, breath: ['D G D A', 'G D Em A', 'Bm G D D'], first: 'D,Bm,G,A',
    tunes: {
      T1: ['2:1 4:.5 5:1.5 | 4:2 1:1 | 2:1 1:.5 0:1.5 | 1:3 | 2:1 4:.5 5:1.5 | 4:1 7:2 | 5:1 4:.5 2:1.5 | 0:3', 'D,Bm A Bm A,Em D,Bm D G,Bm D'], T3: ['4:.5 5:.5 7:2 | 8:2 7:1 | 5:1 4:.5 2:1.5 | 4:3 | 4:.5 5:.5 7:2 | 8:1 7:.5 5:1.5 | 4:1 2:.5 1:1.5 | 0:3', 'G,D Em,A Bm,D D,A G,Bm Em,G A D'],
      a: ['2:2 1:1 | 0:2 -2:1 | 0:1 1:1 2:1 | 1:3 | 2:2 4:1 | 5:2 4:1 | 2:1 1:1 2:1 | 0:3', 'D G,Bm D,Bm A,Em D G,Bm D,Bm G,D'], b: ['5:2 4:1 | 5:1 7:2 | 5:1 4:1 2:1 | 1:3 | 2:1 4:2 | 5:1 4:1 1:1 | 2:2 1:1 | 0:3', 'G,Bm G,Bm D,Bm A,Em D Em,A Bm,D G,D'],
      c: ['4:3 | 2:2 4:1 | 5:3 | 4:2 2:1 | 1:2 2:1 | 4:2 1:1 | 2:2 1:1 | 0:3', 'D Bm,D G,Em D Em,A A Bm,D G,D'], d: ['r:1 4:1 5:1 | 7:2 5:1 | 4:2 2:1 | 1:3 | 2:1 4:1 5:1 | 4:2 1:1 | 2:1 1:1 -2:1 | 0:3', 'Bm,D G,Bm D Em,A D,Bm A Bm D,G'],
      e: ['0:1 2:1 4:1 | 2:3 | 1:1 2:1 4:1 | 1:3 | 0:1 2:1 5:1 | 4:2 2:1 | 1:2 2:1 | 0:3', 'D Bm,D A Em,A G,Bm D Em,A D,G'], f: ['7:2 5:1 | 4:2 5:1 | 4:1 2:1 1:1 | 2:3 | 0:2 1:1 | 2:1 4:1 5:1 | 4:1 1:2 | 0:3', 'G,Bm D A,D Bm,D G,Bm D,Bm A,Em D,G'],
    },
  },
  quiet: {
    bpm: 53, bar: 4, lead: [['harp', 62, .8], ['piano', 50, .8], ['harp', 62, .72]], pad: [50, 67, 3], tone: 900, level: 1.2, breath: ['G D', 'Em G', 'Bm G'], first: 'G,Bm,D',
    tunes: {
      T1: ['2:3 4:1 | 5:4 | 4:3 1:1 | 2:4', 'Bm,D G,Bm A,D Bm,D'], T2: ['2:2 4:2 | 5:2 7:2 | 5:2 4:1 2:1 | 0:4', 'D G,Bm Bm,G G,D'], T3: ['4:2 5:2 | 7:4 | 5:2 4:2 | 2:4', 'D,G G,Bm Em,Bm Bm,D'],
      a: ['5:2 4:2 | 1:4 | 2:2 1:2 | 0:4', 'G,Bm A,Em D,Bm G,Bm'], b: ['7:3 5:1 | 4:4 | 5:2 2:2 | 1:4', 'G,Bm D Bm Em,A'], c: ['r:1 1:1 2:2 | 4:4 | r:1 5:1 4:2 | 2:4', 'D,Bm D,A D Bm,D'],
      d: ['4:2 2:2 | 5:4 | 4:2 1:2 | 0:4', 'D,Fm G,Em A Bm,G'], e: ['0:3 1:1 | 2:4 | 1:2 -2:2 | 0:4', 'G,Bm Bm,D Em G,D'],
    },
  },
  crown: {
    bpm: 66, bar: 4, lead: [['harp', 62, .9], ['harp', 62, .9], ['piano', 50, .95]], pad: [50, 71, 4], tone: 1500, level: 1.04, breath: ['D G', 'G A', 'D A', 'G D'], first: 'D,G,A,Bm',
    tunes: {
      T1: BRIGHT.T1, T2: BRIGHT.T2, T3: BRIGHT.T3, T5: ['9:1.5 11:.5 12:2 | 11:3 8:1 | 9:1.5 8:.5 7:2 | 8:4', 'D,Bm A D,Bm A,Em'],
      a: ['4:1 5:1 7:2 | 9:3 8:1 | 7:1.5 5:.5 4:2 | 5:4', 'G,D D,Bm D G,Em'], b: ['9:1.5 8:.5 7:2 | 8:3 5:1 | 7:1 8:1 9:2 | 11:4', 'D,Bm A,Em D A,D'], c: ['11:2 9:1 8:1 | 9:3 7:1 | 8:1.5 7:.5 5:2 | 4:4', 'D D,Bm Em D,A'],
      d: ['7:2 8:1 9:1 | 8:2 4:2 | 5:1 7:1 8:2 | 7:4', 'G,D A Em G,D'], e: ['2:1 4:1 5:1 7:1 | 8:4 | 9:1 8:1 5:2 | 7:4', 'D,Bm A,Em G,Em G,D'], f: ['5:3 7:1 | 8:2 7:2 | 9:2 8:1 7:1 | 4:4', 'G,Bm Em,G D D,A'],
    },
  },
};
const tuneOf = ([tune, under]) => ({ bars: tune.split('|').map(b => b.trim().split(/\s+/).map(w => { const [s, d] = w.split(':'); return { step: s === 'r' ? null : +s, d: +d }; })), under: under.split(' ').map(c => c.split(',')) });
export const tunes = mood => Object.fromEntries(Object.entries(MOODS[mood].tunes).map(([k, v]) => [k, tuneOf(v)]));

// ---- the composer. A section is one phrase with everything around it. ev = {b, d, k: piano|harp|pad, n, s, part}, b and d in beats.
const REPEAT = 96; // seconds before a phrase may be heard again in the same mood
export function createComposer(seed = 1) {
  const rand = rng(seed), book = {}, pick = a => a[Math.floor(rand() * a.length)];
  const state = m => book[m] ||= { tunes: tunes(m), used: {}, t: 0, i: 0, sinceTheme: 9, sinceBreath: 0, pad: null, lead: Math.floor(rand() * 2), seen: new Set() };
  const ladder = (tones, lo, hi) => { const out = []; for (let n = lo; n <= hi; n++) if (tones.includes(n % 12)) out.push(n); return out; };

  // neighbour notes rub, and close notes far down turn to mud
  const rubs = (a, b) => { const gap = Math.abs(a - b); return gap === 1 || gap === 13 || (gap > 0 && gap < 5 && Math.min(a, b) < 48); };
  // the smoothest way from the last chord to this one
  function voice(tones, [lo, hi, size], last, around) {
    const all = ladder(tones, lo, hi).filter(n => !around.some(m => rubs(m, n))); let best = null, cost = 1e9;
    const go = (from, got) => {
      if (got.length === size) { if (new Set(got.map(n => n % 12)).size < 3) return; const c = (last ? got.reduce((s, n, i) => s + Math.abs(n - last[i]), 0) : Math.abs(got[0] - lo - 4)) + rand() * 1.5; if (c < cost) { cost = c; best = got; } return; }
      for (let i = from; i < all.length; i++) { const gap = got.length ? all[i] - got[got.length - 1] : 5; if (gap > 12) break; if (gap >= (got[got.length - 1] < 52 ? 5 : 3)) go(i + 1, [...got, all[i]]); }
    };
    go(0, []); return best || all.filter((n, i) => !all.slice(0, i).some(m => n - m < 5)).slice(0, size);
  }

  function choose(S, theme) {
    const names = Object.keys(S.tunes), rested = k => S.used[k] === undefined || S.t - S.used[k] >= REPEAT, kind = names.filter(k => (k[0] === 'T') === theme && rested(k)), any = names.filter(rested), pool = kind.length ? kind : any;
    return pool.length ? pick(pool) : null;
  }

  function write(mood, entry, from) {
    const M = MOODS[mood], S = state(mood), B = M.bar, ev = [], long = B === 3 ? 2 : 1, chords = [];
    const theme = S.i === 0 || (entry && S.sinceTheme > 0) || S.sinceTheme >= 2;
    let name = !entry && S.sinceBreath >= 3 ? null : choose(S, theme); const tune = name && S.tunes[name];
    // the bars: a short way in, the tune, and now and then a bar to breathe in
    const before = entry ? long : 0, after = tune && rand() < .4 ? long : 0, plan = [], put = c => plan.push(c);
    // the way in starts on the chord that sits best with the one still ringing
    const rub = c => (from || []).reduce((s, x) => s + CHORDS[c].filter(y => [1, 11].includes((x - y + 12) % 12)).length, 0), door = M.first.split(',').reduce((a, c) => rub(c) < rub(a) ? c : a);
    for (let i = 0; i < before; i++) put(door);
    if (tune) for (const c of tune.under) { const last = plan[plan.length - 1]; put(c.length > 1 && (c[0] === last ? rand() < .75 : rand() < .35) ? c[1] : c[0]); } else pick(M.breath).split(' ').forEach(put);
    if (after) { const last = plan[plan.length - 1]; for (let i = 0; i < after; i++) put(last); }
    plan.forEach((c, i) => chords.push({ b: i * B, d: B, name: c, tones: CHORDS[c] })); const len = plan.length * B, at = b => chords[Math.min(chords.length - 1, Math.floor(b / B + 1e-6))];

    // nothing may rub: no neighbour notes at the same time, and nothing struck twice
    const clear = (n, b, d) => ev.every(e => e.b >= b + d - .01 || e.b + e.d <= b + .01 || (!rubs(e.n, n) && (e.part === 'pad' || ![0, 2].includes(Math.abs(e.n - n)))));
    const add = (k, b, d, n, s, part) => { d = Math.min(d, len - b); if (n === undefined || b < 0 || b >= len - .05 || !clear(n, b, d)) return false; ev.push({ b, d, k, n, s, part }); return true; };

    // the tune, a little different each time
    const high = tune ? Math.max(...tune.bars.flat().map(q => q.step ?? 0)) > 9 : false, [leadK, base, leadS] = high ? M.lead[0] : M.lead[S.lead++ % M.lead.length], held = []; let top = 0;
    if (tune) {
      const line = []; tune.bars.forEach((bar, i) => { let b = (before + i) * B; for (const q of bar) { if (q.step !== null) line.push({ b, d: q.d, step: q.step }); b += q.d; } });
      const out = [];
      line.forEach((q, i) => {
        const next = line[i + 1], c = at(q.b).tones, gap = next ? next.step - q.step : 0, mid = q.step + Math.sign(gap), pc = pitch(mid, 62) % 12, rub = c.some(t => [1, 11].includes((t - pc + 12) % 12)), roll = rand();
        const joined = next && Math.abs(next.b - q.b - q.d) < .01 && Math.floor(next.b / B) === Math.floor(q.b / B);
        if (joined && Math.abs(gap) === 2 && q.d >= 1.5 && !rub && roll < .3) out.push({ ...q, d: q.d - .5 }, { b: q.b + q.d - .5, d: .5, step: mid }); // a step between
        else if (i === line.length - 1 && q.d >= 3 && roll < .25) out.push({ ...q, b: q.b + .5, d: q.d - .5 }); // arrives late, like a breath
        else out.push({ ...q });
      });
      out.forEach((q, i) => { const p = i / Math.max(1, out.length - 1), swell = .82 + .18 * Math.sin(Math.PI * Math.min(1, p * 1.25)), weight = q.b % B === 0 ? 1 : .9; ev.push({ b: q.b, d: q.d, k: leadK, n: pitch(q.step, base), s: leadS * swell * weight * (.95 + rand() * .1), part: 'lead' }); if (q.d >= B - 1.1 && q.d >= 2) held.push(q); });
      top = Math.max(...ev.map(e => e.n));
    }

    // the lowest note, on the first beat
    const quietly = s => s * (.92 + rand() * .16), low = c => { const n = 36 + c.tones[0]; return n > 46 ? n - 12 : n; };
    const deep = mood === 'roots' ? .62 : mood === 'quiet' ? .4 : .5;
    chords.forEach((c, i) => { if (mood === 'quiet' && i % 2 && rand() < .5) return; const r = low(c); add('piano', c.b, B, r, quietly(deep), 'bass') || (r >= 45 && add('piano', c.b, B, r - 12, quietly(deep), 'bass')) || add('piano', c.b, 1, r, quietly(deep), 'bass'); });

    // the pad: a note shared by two chords is held through both
    const [pl, ph, size] = M.pad, open = new Map();
    for (const c of chords) { const v = S.pad = voice(c.tones, [pl, ph, size], S.pad?.length === size ? S.pad : null, ev.filter(e => e.part !== 'pad' && e.b < c.b + c.d && e.b + e.d > c.b).map(e => e.n)); for (const n of [...open.keys()]) if (!v.includes(n)) open.delete(n); v.forEach((n, i) => { const e = open.get(n); if (e && e.d < B * 3) e.d += c.d; else { const x = { b: c.b, d: c.d, k: 'pad', n, s: i ? .5 : .6, part: 'pad' }; ev.push(x); open.set(n, x); } }); }

    const other = leadK === 'piano' ? 'harp' : 'piano';
    chords.forEach((c, i) => {
      const inTune = tune && i >= before && i < before + tune.bars.length, b = c.b, root = low(c);
      if (mood === 'roots') {
        if (rand() < .45) add('piano', b + 2, 2, root + 12, quietly(.34), 'bass');
        if (!inTune || (rand() < .4 && leadK === 'piano')) { const up = ladder(c.tones, 62, 76), s = Math.floor(rand() * (up.length - 2)); add('harp', b + (inTune ? 2.5 : 1), 1.5, up[s], quietly(.36), 'fill'); if (!inTune) { add('harp', b + 2, 2, up[s + 1], .34, 'fill'); if (rand() < .6) add('harp', b + 3, 1, up[s + 2], .3, 'fill'); } }
      }
      if (mood === 'journey') {
        const k = other === 'piano' ? 'piano' : 'harp', up = k === 'piano' ? ladder(c.tones, 50, 64) : ladder(c.tones, 62, 80), shape = pick([[0, 1, 2, 3, 2, 1, 2, 1], [0, 2, 1, 2, 3, 2, 1, 2], [0, 1, 2, 1, 3, 2, 1, 0], [1, 0, 1, 2, 3, 2, 3, 2]]);
        shape.forEach((q, j) => { if (j === 0 && k === 'piano') return; if (rand() < (j % 2 ? .22 : .05)) return; const n = up[Math.min(q, up.length - 1)]; add(k, b + j / 2, 1, n, quietly(j % 4 === 0 ? .36 : .28), 'arp') || add(k, b + j / 2, 1, up[(q + 1) % up.length], .26, 'arp'); });
      }
      if (mood === 'trunk') {
        const k = other, up = k === 'piano' ? ladder(c.tones, 50, 62) : ladder(c.tones, 62, 78), s = Math.floor(rand() * 2), style = rand();
        if (style < .55) { add(k, b + 1, 1, up[s], quietly(.32), 'arp'); add(k, b + 2, 1, up[s + 1], quietly(.28), 'arp'); } else [0, 1, 2, 1].forEach((q, j) => add(k, b + 1 + j / 2, 1, up[s + q], quietly(.27), 'arp'));
      }
      if (mood === 'quiet') {
        if (!inTune) { const up = ladder(c.tones, 62, 79), s = Math.floor(rand() * 3); add('harp', b + 1, 3, up[s], .38, 'fill'); add('harp', b + 2.5, 1.5, up[s + 2], .32, 'fill'); }
      }
      if (mood === 'crown') {
        const up = leadK === 'harp' ? ladder(c.tones, 55, 86) : ladder(c.tones, 62, 86), s = Math.floor(rand() * 2), shape = pick([[0, 1, 2, 3, 4], [0, 2, 3, 4, 5], [0, 1, 2, 4, 3], [1, 2, 3, 4, 5, 6]]), off = pick([0, .5, .5]);
        shape.forEach((q, j) => add('harp', b + off + j / 2, 1.5, up[Math.min(s + q, up.length - 1)], quietly(.32 - j * .018), 'arp'));
      }
    });
    // while the tune holds a long note, the other instrument answers
    for (const q of held) { if (rand() > (mood === 'quiet' ? .55 : .5) || mood === 'journey') continue; const c = at(q.b), up = other === 'harp' ? ladder(c.tones, 66, 81) : ladder(c.tones, 50, 62), s = Math.floor(rand() * Math.max(1, up.length - 2)), way = rand() < .5 ? [2, 1, 0] : [0, 1, 2], n = mood === 'roots' || mood === 'quiet' ? 2 : 3; for (let j = 0; j < n; j++) add(other, q.b + q.d - (n - j) * .5 - (B === 3 ? 0 : .5), 1, up[s + way[j]], .34, 'answer'); }
    // no long emptiness: one soft harp note in the middle of it
    const struck = [...new Set(ev.filter(e => e.part !== 'pad').map(e => e.b)), len].sort((x, y) => x - y), far = 4 * M.bpm / 60;
    struck.forEach((b, i) => { const gap = b - (struck[i - 1] ?? 0); if (gap <= far) return; const m = Math.round(struck[i - 1] + gap / 2), up = ladder(at(m).tones, 62, 79); for (let q = 0, s = Math.floor(rand() * up.length); q < up.length; q++) if (add('harp', m, 2, up[(s + q) % up.length], .34, 'fill')) break; });
    ev.sort((a, b) => a.b - b.b || a.n - b.n);

    const s = { mood, name: name || 'breath', bpm: M.bpm * (.98 + rand() * .04), bar: B, len, ev: ev.filter(e => e.n), chords, top, from: before * B };
    return s;
  }

  return {
    // the next section of a mood. entry: we have just come from somewhere else, where the chord was from
    next(mood, entry = false, from = null) {
      const S = state(mood); let s, key; for (let i = 0; i < 6; i++) { s = write(mood, entry, from); key = s.name + s.ev.map(e => e.b + ',' + e.n).join(); if (!S.seen.has(key)) break; } // never the same twice
      S.seen.add(key); if (S.seen.size > 500) S.seen.delete(S.seen.values().next().value);
      if (s.name === 'breath') S.sinceBreath = 0; else { S.used[s.name] = S.t; S.sinceBreath++; S.sinceTheme = s.name[0] === 'T' ? 0 : S.sinceTheme + 1; }
      S.i++; S.t += length(s); return s;
    },
  };
}
// seconds from the start of a section to beat b. The last bar slows down a little, as a player would.
const EASE = .035;
export const timeOf = (s, b) => { const last = Math.max(0, b - (s.len - s.bar)); return 60 / s.bpm * (b + EASE * last * last); };
export const length = s => timeOf(s, s.len);

// ---- the player ----
const hz = n => 440 * 2 ** ((n - 69) / 12);
// finds where each note really begins and how loud it is, so that all of them start on time and match
export function prepareNote(buffer) {
  const x = buffer.getChannelData(0), rate = buffer.sampleRate; let peak = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > peak) peak = v; }
  let on = 0; while (on < x.length && Math.abs(x[on]) < peak * .02) on++; let sum = 0; const n = Math.min(x.length - on, Math.round(rate * .8)); for (let i = 0; i < n; i++) sum += x[on + i] ** 2;
  return { buffer, from: Math.max(0, on / rate - .004), gain: n > 0 && sum > 0 ? .1 / Math.sqrt(sum / n) : 0 };
}
// the desk that everything goes through, also used by the offline check
export function buildDesk(ctx) {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -6; stop.knee.value = 6; stop.ratio.value = 8; stop.attack.value = .005; stop.release.value = .25; stop.connect(ctx.destination);
  const master = gain(0, stop), dip = gain(1, master), quiet = gain(1, dip); return { master, dip, quiet, score: gain(.7, quiet), talk: gain(1.05, master), touch: gain(1, master) };
}
// a small wooden room: noise that fades and grows darker
function room(ctx, seconds) {
  const rate = ctx.sampleRate, n = Math.round(rate * seconds), b = ctx.createBuffer(2, n, rate), lead = rate * .014;
  for (let c = 0; c < 2; c++) { const x = b.getChannelData(c), r = rng(71 + c); let y = 0, z = 0; for (let i = 0; i < n; i++) { const p = i / n, k = .42 * (1 - p) ** 2 + .05; y += k * (r() * 2 - 1 - y); z += k * (y - z); x[i] = z * Math.min(1, Math.max(0, i - lead) / (rate * .02)) * Math.exp(-6.2 * p) * (1 - p); } }
  return b;
}

// notes: Map of 'h62' or 'p45' to prepareNote(...). out: where the music goes. touch: where single notes go.
export function buildScore(ctx, { notes, tuning = {}, out, touch = out, small = false, seed = 1, only = null }) { // only: one part by itself, for checking the balance
  const composer = createComposer(seed), rand = rng(seed ^ 0x5bd1e995), gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filt = (type, f, q = .5, db = 0) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.gain.value = db; return x; };
  const sum = gain(1.45), hall = ctx.createConvolver(), send = gain(.5), clean = filt('highpass', 38), clear = filt('peaking', 2000, .6, 2.5), swell = gain(1), padTone = filt('lowpass', 1000);
  hall.buffer = room(ctx, small ? 1.7 : 2.6); send.connect(hall).connect(sum); sum.connect(clean).connect(clear).connect(out);
  const wave = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, .34, .16, .07, .03, .012]));
  const side = (v, to) => { if (!ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(to); return p; };
  const keys = { harp: [], piano: [] }; const learn = () => { for (const k of notes.keys()) { const a = keys[k[0] === 'h' ? 'harp' : 'piano']; if (!a.includes(+k.slice(1))) a.push(+k.slice(1)); } };

  function pluck(t, k, n, vol, dur, to, { tone, pan = 0, tau = .3 } = {}) {
    if (keys[k].length + 0 === 0) learn(); if (!keys[k].length) return; const base = keys[k].reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a), id = (k === 'harp' ? 'h' : 'p') + base, q = notes.get(id);
    const s = ctx.createBufferSource(), f = filt('lowpass', tone, .3), g = gain(0), rate = 2 ** ((n - base - (tuning[id] || 0) / 100) / 12), end = Math.min(t + dur, t + (q.buffer.duration - q.from) / rate - .3), v = vol * q.gain;
    s.buffer = q.buffer; s.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setValueAtTime(v, Math.max(t + .01, end)); g.gain.setTargetAtTime(0, Math.max(t + .01, end), tau);
    s.connect(f).connect(g).connect(side(pan, to)); s.start(t, q.from); s.stop(Math.max(t + .02, end) + tau * 8);
  }
  function hum(t, n, s, dur, L) {
    const g = gain(0), up = Math.min(1.8, .5 + dur * .3), one = n < 50 || small, v = .045 * s * (one ? 1.35 : 1) * (n < 50 ? .85 : 1), end = t + Math.max(up + .1, dur), all = [];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setValueAtTime(v, end - .1); g.gain.setTargetAtTime(0, end - .1, .55); g.connect(side(clamp((n - 57) / 26, -.5, .5), L.pad));
    for (const c of one ? [0] : [-3.5, 3.5]) { const o = ctx.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = hz(n); o.detune.value = c; o.connect(g); o.start(t); o.stop(end + 4.5); all.push(o); }    L.voices = L.voices.filter(x => x.end > t); L.voices.push({ all, end: end + 4.5 });
  }

  let mood = 'roots', now0 = 0, S = null, at = 0, i = 0, L = null, lift = null, old = []; const heard = [];
  function layer(t, fade) {
    const g = gain(0), pad = filt('lowpass', MOODS[mood].tone, .3), padLevel = gain(1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MOODS[mood].level, t + fade); pad.connect(padLevel).connect(g); g.connect(sum); g.connect(send); return { g, pad, padLevel, tone: MOODS[mood].tone, voices: [], born: t };
  }
  function letGo(t) { if (!L) return; const o = L; o.g.gain.cancelScheduledValues(t); if (t < o.born + 1.5) o.g.gain.setTargetAtTime(0, t, .5); else { o.g.gain.setValueAtTime(MOODS[o.mood].level, t); o.g.gain.setTargetAtTime(0, t, 1.15); } for (const v of o.voices) for (const x of v.all) try { x.stop(Math.min(v.end, t + 8)); } catch { /* already over */ } o.end = t + 9; old.push(o); L = null; }
  function open(t, entry, from) {
    if (!L) { L = layer(t, entry ? 1.2 : .05); L.mood = mood; } S = composer.next(mood, entry, from); at = t; i = 0;
    for (const c of S.chords) heard.push({ from: t + timeOf(S, c.b), to: t + timeOf(S, c.b + c.d), tones: c.tones }); while (heard.length > 40) heard.shift();
  }
  const REST = 2.5; let want = null, changed = -9; // moods may be asked for faster than music can follow, so the last one asked for wins
  const chordAt = t => heard.findLast(c => c.from <= t + .05)?.tones || CHORDS.D;
  // moves a note a step if it would rub against the music just now
  const fit = (n, t) => { const c = chordAt(t), ok = q => !c.some(x => [1, 11].includes(((x - q) % 12 + 12) % 12)); if (ok(n)) return n; for (const d of [-2, 2, -1, 1, -3, 3]) if (ok(n + d) && SCALE.includes(((n + d - 2) % 12 + 12) % 12)) return n + d; return n; };

  const play = e => {
    if (only && !only.includes(e.part)) return;
    const t = Math.max(now0 + .01, at + timeOf(S, e.b) + (e.k === 'pad' ? 0 : (rand() - .4) * .016)), dur = timeOf(S, e.b + e.d) + at - t;
    if (e.k === 'pad') return hum(t, e.n, e.s, dur, L);
    const lead = e.part === 'lead', vol = e.s ** 1.3 * (e.k === 'piano' ? (e.part === 'bass' ? .95 : 1.05) : .8) * (e.n > 76 ? 1 - (e.n - 76) * .035 : 1), tone = e.k === 'piano' ? (e.part === 'bass' ? 800 : 1700) + 2300 * e.s : 2300 + 2700 * e.s + (mood === 'crown' ? 600 : 0);
    pluck(t, e.k, e.n, vol, dur, L.g, { tone, pan: lead ? (e.k === 'harp' ? .12 : -.1) : clamp((e.n - 62) / 45, -.4, .4), tau: lead ? .28 : e.part === 'bass' ? .45 : .5 });
  };

  // the old mood rings on and fades while the new one opens on its next beat
  function change(m, now) {
    const beat = 60 / S.bpm, wait = beat - (((now - at) % beat) + beat) % beat, t = now + (wait < .15 ? wait + beat : wait), from = chordAt(now); changed = now; want = null;
    letGo(now + .05); mood = m; for (let k = heard.length - 1; k >= 0; k--) { const c = heard[k]; if (c.from >= t) heard.splice(k, 1); else c.to = Math.min(c.to, t); } open(t, true, from);
  }

  return {
    // writes every note that starts before the given time. Call it often, a second or two ahead.
    advance(until, now = 0) {
      now0 = now; old = old.filter(o => o.end > now || (o.g.disconnect(), false)); if (!S) { changed = now; open(now + .12, true); } if (want && now - changed >= REST) change(want, now);
      for (let guard = 0; guard < 6000; guard++) {
        const e = S.ev[i], t = at + timeOf(S, e ? e.b : S.len); if (t > until) return;
        if (t < now - .03) { at += now + .08 - t; for (const c of heard) if (c.to > now) { c.from += now + .08 - t; c.to += now + .08 - t; } } // the page was busy: wait for it, never rush
        if (e) { i++; play(e); if (lift && e.part === 'bass') climb(e); } else open(at + length(S), false);
      }
    },
    setMood(m, now = 0) { if (!MOODS[m]) return; if (!S) { mood = m; return; } want = m === mood ? null : m; if (want && now - changed >= REST) change(m, now); },
    get mood() { return want || mood; }, get section() { return S; }, get start() { return at; }, get voices() { return (L ? [L, ...old] : old).reduce((n, l) => n + l.voices.length, 0); },
    chime(gen, t) { const steps = [0, 2, 4, 7, 9], q = Math.round((clamp(+gen || 0, -14, 7) + 14) * .6), n = fit(62 + 12 * Math.floor(q / 5) + steps[q % 5], t); pluck(t, 'harp', n, .5 - q * .012, 2.6, touch, { tone: 3600, pan: rand() * .6 - .3, tau: .5 }); },
    // the lantern catching: one warm piano chord, and a slow roll up the harp
    lantern(t) { [38, 45, 50, 57].forEach((n, k) => pluck(t + k * .09, 'piano', fit(n, t), .42, 4, touch, { tone: 1700, tau: .6 })); [62, 66, 69, 74, 78].forEach((n, k) => pluck(t + .4 + k * .17, 'harp', fit(n, t), .3, 3, touch, { tone: 3200, pan: k * .1 - .2, tau: .6 })); },
    // a long rise under the growing tree: the pad opens and the harp climbs with the harmony. Returns a way to end it early.
    rise(t, seconds) { const me = lift = { from: t, to: t + seconds }; if (L) { const o = L; o.pad.frequency.setValueAtTime(o.tone, t); o.pad.frequency.linearRampToValueAtTime(o.tone * 2, t + seconds); o.pad.frequency.setTargetAtTime(o.tone, t + seconds, 1.6); o.padLevel.gain.setValueAtTime(1, t); o.padLevel.gain.linearRampToValueAtTime(1.45, t + seconds); o.padLevel.gain.setTargetAtTime(1, t + seconds, 1.6); me.L = o; }
      return end => { if (lift === me) lift = null; if (me.L && end < me.to) for (const [p, v] of [[me.L.pad.frequency, me.L.tone], [me.L.padLevel.gain, 1]]) { const was = p.value; p.cancelScheduledValues(end); p.setValueAtTime(was, end); p.setTargetAtTime(v, end, .8); } }; },
  };
  function climb(e) {
    const t = at + timeOf(S, e.b); if (t > lift.to) { lift = null; return; } if (t < lift.from || e.d < S.bar) return; const p = (t - lift.from) / (lift.to - lift.from), tones = chordAt(t), up = []; for (let n = 60 + Math.round(p * 12); n < 90; n++) if (tones.includes(n % 12)) up.push(n);
    const busy = b => S.ev.filter(x => x.part !== 'pad' && x.b < b + 1 && x.b + x.d > b); for (let k = 0; k < 3; k++) { const b = e.b + 1.5 + k * .5; if (up[k] && !busy(b).some(x => [0, 1, 2, 13].includes(Math.abs(x.n - up[k])))) pluck(at + timeOf(S, b), 'harp', up[k], .1 + p * .08, 1.6, L.g, { tone: 2600, pan: k * .2 - .2, tau: .5 }); }
  }
}

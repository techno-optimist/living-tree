// Checks the written music, note by note. It cannot hear; it only makes sure that the rules of harmony, breath and variety are kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOODS, tunes, chordTones, createComposer, pitch, timeOf, length } from '../src/score.js';

const names = Object.keys(MOODS), D_MAJOR = new Set([2, 4, 6, 7, 9, 11, 1]);
// notes that sit well on each chord besides its own three: the sixth, seventh or ninth
const COLOUR = { D: [11, 4], Em: [2, 6, 9], Fm: [4, 11], G: [9, 4, 6], A: [11, 6], Bm: [9, 4] };
const play = (mood, seed, seconds) => { const c = createComposer(seed), out = []; let t = 0; while (t < seconds) { const s = c.next(mood, !out.length); out.push({ t, ...s }); t += length(s); } return out; };
const sounding = s => s.ev.map(e => ({ ...e, from: s.t + timeOf(s, e.b), to: s.t + timeOf(s, e.b + e.d) }));
export function clashes(notes) { const out = []; notes.sort((a, b) => a.from - b.from); notes.forEach((a, i) => { for (let j = i + 1; j < notes.length && notes[j].from < a.to - .02; j++) { const b = notes[j], gap = Math.abs(a.n - b.n), low = Math.min(a.n, b.n); if (gap === 1 || gap === 13) out.push(['rub', a, b]); else if (low < 48 && gap > 0 && gap < 5) out.push(['mud', a, b]); else if (gap === 2 && a.part !== 'pad' && b.part !== 'pad') out.push(['second', a, b]); } }); return out; }

test('there are five moods, and the shared theme is in all of them', () => {
  assert.deepEqual(names, ['roots', 'journey', 'trunk', 'quiet', 'crown']);
  for (const m of names) assert.equal(tunes(m).T1.bars[0].filter(q => q.step !== null)[0].step, 2, m);
});
test('every bar is full, every tune has a chord for each bar', () => {
  for (const m of names) for (const [k, t] of Object.entries(tunes(m))) { assert.equal(t.bars.length, t.under.length, m + ' ' + k); for (const b of t.bars) assert.equal(b.reduce((s, q) => s + q.d, 0), MOODS[m].bar, m + ' ' + k); }
});
test('long and first notes of each tune belong to every chord it may have', () => {
  const bad = []; for (const m of names) for (const [k, t] of Object.entries(tunes(m))) t.bars.forEach((bar, i) => { for (const c of t.under[i]) { let b = 0, own = 0; for (const q of bar) { if (q.step !== null) { const pc = pitch(q.step, 62) % 12, home = chordTones(c).includes(pc); if (home) own += q.d; if (!home && (q.d >= 1.5 || b === 0) && !COLOUR[c].includes(pc)) bad.push([m, k, i, c, q.step]); } b += q.d; } if (own < MOODS[m].bar * .3) bad.push([m, k, i, c, 'too little of the chord']); } });
  assert.deepEqual(bad, []);
});
test('tunes can be sung: no leap over an octave, few leaps over a fifth', () => {
  for (const m of names) for (const [k, t] of Object.entries(tunes(m))) { const s = t.bars.flat().filter(q => q.step !== null).map(q => q.step); let wide = 0; for (let i = 1; i < s.length; i++) { const d = Math.abs(s[i] - s[i - 1]); assert.ok(d <= 7, m + ' ' + k); if (d > 4) wide++; } assert.ok(wide <= 1, m + ' ' + k); }
});
for (const m of names) test(m + ': ten minutes, six players: in key, in range, no rubbing notes', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const all = play(m, seed, 600).flatMap(sounding);
    for (const e of all) { assert.ok(Number.isFinite(e.from) && e.d > 0 && e.s > 0 && e.s <= 1.1); assert.ok(D_MAJOR.has(e.n % 12)); assert.ok(e.k === 'harp' ? e.n >= 55 && e.n <= 88 : e.k === 'piano' ? e.n >= 33 && e.n <= 67 : e.n >= 45 && e.n <= 71, e.k + ' ' + e.n); }
    const c = clashes(all), show = c.slice(0, 5).map(([w, a, b]) => w + ' ' + a.part + a.n + ' ' + b.part + b.n);
    assert.equal(c.length, 0, 'seed ' + seed + ': ' + c.length + ' ' + show.join(', '));
  }
});
test('any mood can follow any chord: the way in has at most one note that rubs with the chord still ringing', () => {
  for (const m of names) for (const c of ['D', 'Em', 'Fm', 'G', 'A', 'Bm']) { const s = createComposer(3).next(m, true, chordTones(c)); let rub = 0; for (const a of chordTones(c)) for (const b of s.chords[0].tones) if ([1, 11].includes((a - b + 12) % 12)) rub++; assert.ok(rub <= 1, m + ' after ' + c); }
});
for (const m of names) test(m + ': a phrase rests for 90 seconds, and no section is ever the same twice', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const list = play(m, seed, 1800), last = {}, seen = new Set(); let theme = -1, longest = 0;
    for (const s of list) { const key = s.ev.map(e => e.b + ',' + e.n).join(); assert.ok(!seen.has(key)); seen.add(key); if (s.name !== 'breath') { if (last[s.name] !== undefined) assert.ok(s.t - last[s.name] >= 90, s.name); last[s.name] = s.t; } if (s.name[0] === 'T') { longest = Math.max(longest, s.t - Math.max(0, theme)); theme = s.t; } }
    assert.equal(list[0].name[0], 'T', 'the theme comes first'); assert.ok(longest < 150, 'theme away for ' + longest);
  }
});
for (const m of names) test(m + ': calm. Never busy, never a hole', () => {
  for (let seed = 1; seed <= 4; seed++) {
    const all = play(m, seed, 600).flatMap(sounding).filter(e => e.k !== 'pad').sort((a, b) => a.from - b.from); let hole = 0; for (let i = 1; i < all.length; i++) hole = Math.max(hole, all[i].from - all[i - 1].from);
    assert.ok(hole <= 5.2, 'hole ' + hole.toFixed(1)); let most = 0; for (let i = 0; i < all.length; i++) { let j = i; while (j < all.length && all[j].from < all[i].from + 2) j++; most = Math.max(most, j - i); } assert.ok(most <= 13, 'busy ' + most);
  }
});

// How long each part of the film stays up, and what each chapter asks of the music, the map and the photographs.
import { STORY } from './auto.js';
import { TREE, HOME, PARTNER, PEOPLE, BY_ID } from '../data.js';
import { JOURNEYS } from '../journeys/auto.js';
import { pathBetween } from '../kin.js';
import * as time from './time.js';
export { TITLE, REST } from './time.js';

const VOICE = TREE.voice || {}, spoken = key => VOICE[key]?.[1] || 0, known = new Set((JOURNEYS.journeys || []).map(j => j.id));
export const HAS_VOICE = Object.keys(VOICE).length > 0, COUPLE = [HOME, PARTNER].filter(Boolean);
export const photos = new Map(TREE.photos.gallery.filter(p => p?.id && p.src && p.w > 0 && p.h > 0).map(p => [p.id, p]));

// A chapter from a hand-written film may leave out its kind. The camera shot tells us enough.
const KIND = { person: 'person', pair: 'pair', family: 'family', journey: 'journey', roots: 'roots', trunk: 'trunk', crown: 'crown', overview: 'space' };
export const chapters = STORY.chapters.map((c, i, all) => {
  c = { ...c, focus: c.focus.filter(id => BY_ID.has(id)) }; if (!c.focus.length) c.focus = COUPLE; if (c.shot === 'journey' && !known.has(c.journey)) c.shot = 'family';
  c.kind ||= i === 0 && c.shot === 'person' ? 'first' : i === all.length - 1 && c.shot === 'overview' ? 'close' : KIND[c.shot]; if (c.kind === 'journey' && c.shot !== 'journey') c.kind = 'family';
  if (c.kind === 'first' && !c.acts && c.focus[0] !== HOME && c.lines.length > 1) { const way = pathBetween(c.focus[0], HOME), k = c.lines.length - 1; if (way?.length > 1) Object.assign(c, { way, acts: { [k]: 'pulse' }, hold: { [k]: Math.min(10, 1.4 + .62 * way.length) + 3.2, ...c.hold } }); }
  return c;
});

export const lineTime = (c, k) => time.lineTime(c, k, spoken(c.id + '-' + k));
export const quotes = c => time.quotesOf(c).map((q, i) => ({ ...q, after: Math.min(c.lines.length - 1, q.after ?? c.lines.length - 1), key: time.quoteKey(c, i), stay: time.quoteStay(q, spoken(time.quoteKey(c, i))) }));

// A light needs a little time on the tree to open fully, so each chapter runs a little past its last year.
const NOW = TREE.now, open = y => Math.min(NOW, TREE.toReal(TREE.toDrawn(y) + 3));
// No chapter starts earlier than the one before it, until the crown grows once more from the start. The map has its own years.
// Where lights are shown one after another, all of them are open from the beginning.
let top = 0;
const READY = ['children', 'two', 'lost', 'family', 'name', 'dark', 'close', 'space', 'ask'];
// The camera never arrives before the person it came to see, and the trunk is given time to close before we stand beside it.
const FULL = Math.min(NOW, TREE.toReal(TREE.toDrawn(TREE.heartYear) + 30)), bare = !PEOPLE.some(p => p.line === 'root');
export const earliest = c => c.kind === 'roots' || c.kind === 'journey' || (c.kind === 'gaps' && !bare) ? 0 : c.focus.some(id => COUPLE.includes(id)) ? FULL : open(Math.min(...c.focus.map(id => BY_ID.get(id).year)));
export const years = chapters.map((c, i) => { const last = open(c.yearEnd ?? c.year); if (c.kind === 'crown') top = 0; const from = Math.max(top, earliest(c), READY.includes(c.kind) ? last : i ? (c.from ? Math.min(last, open(c.from)) : c.year) : open(c.year)), to = c.kind === 'journey' ? from : Math.max(from, last); top = from; return { from, to }; });

const MOOD = { first: 'roots', roots: 'roots', gaps: 'quiet', journey: 'journey', words: 'quiet', lost: 'quiet', evening: 'quiet', two: 'quiet', crown: 'crown', close: 'trunk', space: 'quiet', ask: 'quiet' }, MOODS = ['roots', 'journey', 'trunk', 'quiet', 'crown'];
export const plan = chapters.map(c => {
  const n = c.lines.length, first = Math.min(n - 1, Object.values(c.acts || {}).includes('ring') ? 2 : 0), room = n - first, ids = (c.photos || []).filter(id => photos.has(id)).slice(0, room);
  const spread = ids.map((id, k) => ({ ids: [id], from: first + Math.floor(k * room / ids.length), to: first + Math.floor((k + 1) * room / ids.length) - 1 })); if (ids.length === 1 && room > 1) spread[0].to = first + 1;
  const mood = MOODS.includes(c.mood) ? c.mood : c.mood && typeof c.mood === 'object' ? c.mood : c.kind === 'dark' ? { 0: 'crown', 1: 'quiet', 3: 'trunk' } : MOOD[c.kind] || 'trunk';
  return { mood, photos: spread, quotes: quotes(c), map: c.shot === 'journey' ? { id: c.journey, from: 0, to: n - 1 } : null };
});
export const seconds = chapters.map(c => time.chapterTime(c, spoken));
export const filmMinutes = Math.max(1, Math.round(seconds.reduce((a, b) => a + b, 0) / 60));
// words for the year: '' when there is no year to tell
export const yearText = c => c.when ?? (c.yearEnd && c.yearEnd !== c.year ? c.year + ' to ' + c.yearEnd : String(c.year)), cardYear = c => c.when ?? String(c.year);
export const tickText = c => c.kind === 'crown' || c.kind === 'name' ? '' : c.when === undefined ? String(c.year) : (c.when.match(/\d{4}/) || [c.when.length < 8 ? c.when : ''])[0];

// How the tree acts, line by line. Each kind of chapter has its own direction, so any family can be shown.
// A direction is {open, grow, 0: ..., 1: ...}: what to do as the chapter opens, and on each line.
import { BY_ID, HOME, PARTNER, childrenOf } from '../data.js';
import { COUPLE } from './plan.js';
import { ringGap, ringSize, darkGap } from './auto.js';

const line = ids => { const all = new Set(), todo = [...ids]; while (todo.length) { const id = todo.pop(); if (all.has(id)) continue; all.add(id); todo.push(...childrenOf(id)); } return [...all]; };

export function createDirector({ engine, sound, names, calm }) {
  const see = (ids, time = 4) => { ids = ids.filter(id => BY_ID.has(id)); if (!ids.length) return; names('few'); engine.highlight(ids); return ids.length > 1 ? engine.frame(ids, { duration: time }) : engine.flyTo(ids[0], { duration: time, close: ids[0] !== PARTNER && ids[0] !== HOME }); };
  // the two at the heart, a little way off, so their names have room
  const beside = () => { names('few'); engine.highlight(COUPLE); return COUPLE.length > 1 ? engine.frame(COUPLE, { duration: 5 }) : engine.flyTo(HOME, { duration: 5 }); };
  const ring = async (R, ids, base, deep) => { const lit = [...base], gap = ringGap(ids.length); for (let k = 0, size = ringSize(ids.length); k < ids.length; k += size) { lit.push(...ids.slice(k, k + size)); engine.highlight(lit, { deep }); sound()?.chime(-6 + Math.min(11, k / size * .55)); await R.wait(gap); } };
  const whole = (time = 6) => { names('none'); return engine.shot('overview', { duration: time }); };

  const KINDS = {
    first: c => ({ open: () => { names('few'); engine.highlight(c.focus.slice(0, 1)); engine.flyTo(c.focus[0], { duration: 5, close: true }); sound()?.chime(-11); } }),
    // begin beside the mother and father, and draw slowly back as the roots spread
    roots: c => { const first = c.near || c.focus.slice(0, 3), wide = () => { if (c.focus.length > first.length) { names('few'); engine.highlight(c.focus); engine.shot('roots', { duration: 24 }); } }; return { open: async ({ R }) => { names('few'); engine.highlight(first); engine.frame(first, { duration: 4 }); if (c.lines.length < 2) { await R.wait(5); wide(); } }, 1: wide }; },
    gaps: c => ({ open: () => { names('none'); engine.highlight(c.focus); engine.shot('roots', { duration: 16 }); } }),
    pair: c => ({ open: () => c.focus.every(id => COUPLE.includes(id)) ? beside() : see(c.focus, 5), [c.lines.findIndex(l => /\bmarried\b/i.test(l))]: async ({ R }) => { await R.wait(1.2); sound()?.chime(-2); await R.wait(.5); sound()?.chime(1); } }),
    pairs: c => ({ open: () => { names('few'); engine.highlight(c.focus); return engine.frame(c.focus.slice(0, 2), { duration: 5, apart: true }); } }),
    words: c => ({ open: () => see(c.see?.[0] || c.focus, 5) }),
    evening: c => ({ open: () => { names('few'); engine.highlight(COUPLE); return engine.shot('trunk', { duration: 6 }); }, 0: () => sound()?.chime(-4), 1: () => sound()?.chime(-6) }),
    children: c => ({ open: () => { const base = c.focus.filter(id => !c.ring?.includes(id)); names('few'); engine.highlight(c.ring ? base : c.focus); engine.frame(c.focus.slice(0, 24), { duration: 6 }); } }),
    lost: c => ({ open: () => { if (c.shot === 'overview') { whole(8); engine.highlight(c.focus, { deep: true }); } else see(c.see?.[0] || c.focus, 5); }, 0: () => sound()?.chime(1), [c.lines.length - 1]: () => { sound()?.setMood('trunk'); sound()?.chime(5); } }),
    two: c => ({ open: () => see(c.see?.[0] || c.focus, 5) }),
    name: c => ({ open: () => { whole(7); engine.highlight(c.focus.slice(0, 1), { deep: true }); } }),
    // the tree grows up to today while we climb it
    crown: c => ({ grow: 20, open: async ({ R }) => { names('none'); engine.shot('trunk', { duration: 4 }); await R.wait(5); engine.shot('crown', { duration: calm() ? .5 : 19 }); }, [Math.max(0, c.lines.length - 2)]: async ({ R }) => { await R.wait(1.5); engine.highlight(line(COUPLE)); }, [c.lines.length - 1]: () => engine.highlight(null) }),
    dark: () => ({ open: () => whole() }), close: () => ({ open: () => whole(8) }), space: () => ({ open: () => whole(16) }),
    ask: () => ({ open: beside }), trunk: () => ({ open: () => { names('few'); return engine.shot('trunk', { duration: 6 }); } }),
  };

  const ACTS = {
    // a pulse of light climbs from the first of them to the heart of the tree
    pulse: c => () => { names('few'); engine.highlight(c.way, { path: true }); const y = Math.max(...COUPLE.map(id => BY_ID.get(id).year)); if (calm()) engine.setYear(y); else engine.growTo(y, 8.5); },
    ring: c => ({ R }) => { const wide = c.kind === 'name'; if (c.ring.length > 9 || wide) names('none'); return ring(R, c.ring, wide ? [] : c.focus.filter(id => !c.ring.includes(id)), wide); },
    // take one light away, and everyone who comes from it goes dark
    dark: c => async ({ R }) => { const gone = new Set(), gap = darkGap(c.dark.length); await R.wait(1.4); for (const step of c.dark) { step.forEach(id => gone.add(id)); names('none'); engine.highlight([...BY_ID.keys()].filter(id => !gone.has(id)), { deep: true }); await R.wait(gap); } },
    back: () => () => { engine.highlight(null); sound()?.chime(2); },
  };

  // what one chapter asks for: its kind first, then who it looks at on each line, then the acts written into it
  return c => {
    const own = KINDS[c.kind]?.(c) || {}, cues = { ...own }, on = (k, f) => { const was = cues[k]; cues[k] = was ? S => Promise.all([f(S), was(S)]) : f; };
    for (const [k, ids] of Object.entries(c.see || {})) if (+k || !own.open) on(k, () => { sound()?.chime(+k + 1); return see(ids); });
    for (const [k, act] of Object.entries(c.acts || {})) if (ACTS[act] && (act !== 'ring' || c.ring?.length) && (act !== 'dark' || c.dark?.length) && (act !== 'pulse' || c.way?.length > 1)) on(k, ACTS[act](c));
    return cues;
  };
}

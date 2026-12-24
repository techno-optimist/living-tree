// One Run is one stretch of show time: a chapter, or the opening.
// Every wait belongs to a Run. When a Run ends, all its waits stop at once and its clean-up is done,
// so nothing from an old chapter can reach into the next one.
export const GONE = Symbol('gone');

export class Run {
  constructor(onTick) { this.alive = true; this.paused = false; this.time = 0; this.waits = new Set(); this.undo = []; this.onTick = onTick; let last = performance.now(); const beat = now => { if (!this.alive) return; this.raf = requestAnimationFrame(beat); const dt = Math.min(.25, (now - last) / 1000); last = now; if (!this.paused) this.step(dt); }; this.raf = requestAnimationFrame(beat); }
  step(dt) { this.time += dt; this.onTick?.(this.time, dt); for (const w of [...this.waits]) if (w.left !== undefined && (w.left -= dt) <= 0) { this.waits.delete(w); w.yes(true); } }
  #hold(extra) { return new Promise((yes, no) => { if (!this.alive) return no(GONE); const w = { yes, no, ...extra }; this.waits.add(w); extra.with?.(w); }); }
  // seconds of show time. Stands still while paused or while the page is hidden.
  wait(seconds) { return this.#hold({ left: Math.max(0, seconds) }); }
  // waits for something else to finish, but never longer than the limit
  until(promise, limit = 30) { return this.#hold({ left: limit, with: w => Promise.resolve(promise).then(v => { if (this.waits.delete(w)) w.yes(v); }, () => { if (this.waits.delete(w)) w.yes(false); }) }); }
  go(work) { return Promise.resolve().then(() => { if (!this.alive) throw GONE; return work(this); }).catch(e => { if (e !== GONE) console.error('story', e); return e === GONE ? GONE : null; }); }
  onEnd(f) { if (this.alive) this.undo.push(f); else f(); }
  end() { if (!this.alive) return; this.alive = false; cancelAnimationFrame(this.raf); for (const w of this.waits) w.no(GONE); this.waits.clear(); for (const f of this.undo.splice(0).reverse()) try { f(); } catch (e) { console.error('story', e); } }
}

export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
}
const ICONS = {
  back: '<path d="M18 5v14L8 12zM6 5v14"/>', next: '<path d="M6 5v14l10-7zM18 5v14"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4.5v15l12-7.500z"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  sound: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
};
export function icon(name) { const s = h('span', { class: 'st-i', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>'; return s; }
// shows an element on the next frame so its fade can run
export const show = e => { void e.offsetWidth; e.classList.add('st-on'); return e; };

// One panel for everything: it comes out of the dark on the right, and is a sheet you can drag on phones.
import {h, btn, phone, sheet} from './dom.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function createPanel(root, onGone, onRoom = () => {}) {
  let name = '', opener = null, sy = 0, half = false, cleanup = null;
  const grab = h('button', {type: 'button', class: 'ui-grab', 'aria-label': 'Make this bigger or smaller', onclick: () => snap(!half)});
  const head = h('div', {class: 'ui-ph'}), scroll = h('div', {class: 'ui-scroll', tabindex: '-1'});
  const el = h('section', {class: 'ui-panel', role: 'region', 'aria-hidden': 'true'}, grab, head, scroll);
  const H = () => el.offsetHeight, place = y => { sy = y; el.style.setProperty('--sy', y + 'px'); };
  function snap(toHalf) { half = toHalf; el.classList.toggle('ui-half', half && sheet()); place(half ? H() - Math.round(innerHeight * .5) : 0); }
  const room = () => onRoom(!name ? null : phone() && !sheet() ? {top: 40, right: root.clientWidth - el.offsetLeft, bottom: 16} : phone() ? {top: 116, right: 0, bottom: Math.round(innerHeight * .5)} : {top: 78, bottom: 130, right: el.offsetWidth + 18});
  function open(n, {label, build, back, tall = false}) {
    const was = name; cleanup?.(); cleanup = null; if (!name) opener = document.activeElement;
    name = n; root.dataset.panel = n; room(); el.setAttribute('aria-label', label); el.setAttribute('aria-hidden', 'false'); el.inert = false;
    head.replaceChildren(...[back, btn('Close', () => close(), {icon: 'close', class: 'ui-close', hideLabel: true, aria: 'Close'})].filter(Boolean));
    head.classList.toggle('ui-hasback', !!back); scroll.replaceChildren(); el.classList.add('ui-on'); cleanup = build(scroll) || null; scroll.scrollTop = 0;
    if (!still()) scroll.animate([{opacity: 0, transform: 'translateY(' + (was ? 10 : 18) + 'px)'}, {opacity: 1, transform: 'none'}], {duration: was ? 320 : 450, delay: was ? 0 : 90, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards'});
    if (!was || tall) snap(sheet() && !tall); else if (sheet() && !half) snap(false);
    if (!scroll.contains(document.activeElement)) scroll.focus({preventScroll: true});
  }
  function close(quiet) {
    if (!name) return; const n = name; name = ''; room(); cleanup?.(); cleanup = null; root.dataset.panel = ''; el.classList.remove('ui-on', 'ui-half'); el.setAttribute('aria-hidden', 'true');
    const held = el.contains(document.activeElement); el.inert = true; if (held && opener?.isConnected) opener.focus({preventScroll: true}); if (!quiet) onGone(n);
  }
  // Dragging. In the half position the whole sheet moves; when it is tall only the top edge does.
  let d = null, moved = false;
  el.addEventListener('pointerdown', e => { if (!sheet() || !name || e.button) return; if (!half && !grab.contains(e.target) && !head.contains(e.target)) return; if (e.target.closest('input,select,textarea,.ui-results')) return; d = {y: e.clientY, t: performance.now(), s: sy, last: e.clientY, v: 0, id: e.pointerId}; moved = false; });
  el.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return; const dy = e.clientY - d.y; if (!moved && Math.abs(dy) < 7) return;
    if (!moved) { moved = true; el.setPointerCapture(d.id); el.classList.add('ui-drag'); }
    const now = performance.now(); d.v = .6 * d.v + .4 * (e.clientY - d.last) / Math.max(1, now - d.t); d.last = e.clientY; d.t = now; place(Math.max(0, d.s + dy));
  });
  const drop = () => { if (!d) return; const v = d.v; d = null; el.classList.remove('ui-drag'); if (!moved) return; setTimeout(() => moved = false, 60); const mid = H() - innerHeight * .5, aim = sy + v * 220; if (aim > (mid + H()) / 2) close(); else snap(aim > mid / 2); };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  el.addEventListener('wheel', () => { if (sheet() && half) snap(false); }, {passive: true});
  // Below the middle of the screen nobody can see where the keyboard is, so Tab and the scroll keys make the sheet tall. A finger never does.
  let tab = false; addEventListener('keydown', e => { if (e.key === 'Tab') { tab = true; setTimeout(() => { tab = false; }); } }, true);
  el.addEventListener('focusin', e => { if (!sheet() || !half) return; if (e.target.matches('input,textarea')) snap(false); else if (tab && e.target !== scroll && scroll.contains(e.target)) { snap(false); e.target.scrollIntoView({block: 'nearest'}); } });
  scroll.addEventListener('keydown', e => { if (sheet() && half && (['PageDown', 'End'].includes(e.key) || e.target === scroll && ['ArrowDown', ' '].includes(e.key))) snap(false); });
  // A phone's keyboard lies over the page without saying so. The box being typed in moves up, and its answers stop where the keyboard starts.
  const full = {}, eye = window.visualViewport, lift = () => { // some browsers make the whole page shorter instead, so the tallest height seen at this width is kept
    const t = document.activeElement, kb = (full[innerWidth] = Math.max(full[innerWidth] || 0, innerHeight)) - eye.height * eye.scale, up = kb > 120 && scroll.contains(t) && t.matches('input,textarea'), set = (k, v) => v ? el.style.setProperty(k, Math.round(v) + 'px') : el.style.removeProperty(k); set('--kb', up && scroll.clientHeight); if (!up) return set('--room');
    const top = el.offsetTop + scroll.offsetTop - scrollY, down = () => t.getBoundingClientRect().top - scroll.getBoundingClientRect().top; // where the sheet will be once it has slid up
    scroll.scrollTop += down() - Math.max(0, -top) - 28; set('--room', Math.max(120, eye.height - top - down() - t.offsetHeight - 18));
  };
  if (eye) { lift(); eye.addEventListener('resize', lift); el.addEventListener('focusin', () => setTimeout(lift, 60)); }
  addEventListener('resize', () => { if (name) { snap(sheet() && half); room(); } });
  el.inert = true; root.append(el);
  // Brings something inside the panel into view. In half height the panel goes on below the screen, so it is made tall first
  function show(e) { if (!name) return; snap(false); const a = scroll.getBoundingClientRect(), b = e.getBoundingClientRect(), top = a.top + 16, low = a.bottom - 24; if (b.top < top || b.height > low - top) scroll.scrollTop += b.top - top; else if (b.bottom > low) scroll.scrollTop += b.bottom - low; }
  return {el, open, close, show, tall: () => snap(false), half: () => { if (name && sheet()) { scroll.scrollTop = 0; snap(true); } }, get name() { return name; }};
}

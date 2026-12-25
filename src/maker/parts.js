// The small pieces every step is made of.
import {h, icon as base} from '../ui/dom.js';
export {h};
const MINE = {undo: '<path d="M8 5 4 9l4 4M4.500 9H14a5.500 5.500 0 0 1 0 11h-3"/>', file: '<path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4M12 17v-6M9.500 13.500 12 11l2.500 2.500"/>', guard: '<path d="M12 3.500c2.500 1.800 5 2.500 7.500 2.500 0 7-2.500 11.500-7.500 14.500C7 17.500 4.500 13 4.500 6 7 6 9.500 5.300 12 3.500zM9 11.800l2.200 2.200 4-4.500"/>'};
export function icon(n) { if (!MINE[n]) return base(n); const s = h('span', {class: 'ui-i', 'aria-hidden': 'true'}); s.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + MINE[n] + '</svg>'; return s; }
let count = 0; const id = () => 'mk-' + ++count;
export const plural = (n, one, many) => n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many || one + 's');
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
export const names = (l, most = 8) => l.length > most ? l.slice(0, most).join(', ') + ' and ' + (l.length - most).toLocaleString('en-US') + ' more' : and(l);
export const btn = (label, onclick, o = {}) => h('button', {type: 'button', class: 'mk-btn ' + (o.gold ? 'mk-gold ' : o.line ? 'mk-line ' : '') + (o.small ? 'mk-small ' : '') + (o.class || ''), onclick, 'aria-label': o.aria, disabled: !!o.disabled}, o.icon && icon(o.icon), h('span', null, label));
// max: the box takes no more, and says so. most and over: a longer text is kept whole, and over (a note, perhaps with a button) shows
export function field(label, value, oninput, o = {}) {
  const i = id(), max = o.max || (o.area ? 0 : 160), full = max > 0 && h('small', {role: 'status', hidden: true}, 'This box is full. It holds ' + max + ' letters.'), look = () => { if (o.over) o.over.hidden = e.value.length <= o.most; };
  const e = h(o.area ? 'textarea' : 'input', {id: i, ...(o.area ? {} : {type: 'text'}), placeholder: o.placeholder, maxlength: max ? String(max) : null, autocomplete: 'off', spellcheck: o.area ? 'true' : 'false', oninput: () => { if (full) full.hidden = e.value.length < max; look(); oninput(e.value); }, 'aria-describedby': o.hint ? i + 'h' : null});
  e.value = value || ''; look(); return h('div', {class: 'mk-field'}, h('label', {for: i}, label), e, full, o.over, o.hint && h('small', {id: i + 'h'}, o.hint));
}
export function options(name, list, now, pick) { const n = name + id(); return h('div', {class: 'mk-pick', role: 'radiogroup', 'aria-label': name}, list.map(o => h('label', {class: 'mk-opt'}, h('input', {type: 'radio', name: n, checked: o.value === now, onchange: () => pick(o.value)}), h('b', null, o.title), o.hint && h('span', {class: 'mk-hint'}, o.hint)))); }
export const tick = (label, on, pick, hint) => h('label', {class: 'mk-opt'}, h('input', {type: 'checkbox', checked: on, onchange: e => pick(e.target.checked)}), h('b', null, label), hint && h('span', {class: 'mk-hint'}, hint));
export function chips(label, list, now, pick) { const el = h('div', {class: 'mk-chips', role: 'radiogroup', 'aria-label': label}, list.map(([v, t]) => h('button', {type: 'button', class: 'mk-chip', role: 'radio', 'aria-checked': String(v === now), tabindex: v === now || (now == null && v === list[0][0]) || (now != null && !list.some(l => l[0] === now)) ? '0' : '-1', onclick: e => { for (const b of el.children) { const on = b === e.currentTarget; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; } pick(v); }}, t))); el.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!d) return; e.preventDefault(); const b = [...el.children], n = b[(b.indexOf(document.activeElement) + d + b.length) % b.length]; n.focus(); n.click(); }); return el; }
export function files(pick, many = false, accept = null) { const i = h('input', {type: 'file', multiple: many, accept, style: 'display:none', onchange: () => { const f = [...i.files]; i.remove(); if (f.length) pick(f); }}); (document.querySelector('.mk') || document.body).append(i); i.click(); }

const flat = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), words = new WeakMap(), of = p => { let w = words.get(p); if (!w) words.set(p, w = flat(p.name + ' ' + (p.x?.facts?.[0]?.startsWith('Also') ? p.x.facts[0].slice(17) : ''))); return w; };
export const yearsOf = p => { const y = s => (String(s || '').match(/\d{4}/) || [''])[0], b = y(p.birth), d = y(p.death); return b && d ? b + ' to ' + d : b ? 'born ' + b : d ? 'died ' + d : ''; };
export const about = p => [yearsOf(p), p.birthPlace].filter(Boolean).join(', ');
export function search(people, text, skip = () => false, most = 8) {
  const want = flat(text).split(/[\s,]+/).filter(Boolean); if (!want.length) return []; const out = [];
  for (const p of people) { const n = of(p); if (!want.every(w => n.includes(w)) || skip(p)) continue; out.push([p, want.reduce((a, w) => a + (n.startsWith(w) ? 3 : n.includes(' ' + w) ? 2 : 0), 0) - n.length / 200]); } return out.sort((a, b) => b[1] - a[1]).slice(0, most).map(o => o[0]);
}
// A box to find a person. create: also offers to add a new person with that name.
export function finder({label, placeholder = 'Type a name', people, skip, sub = about, pick, create, hint}) {
  const i = id(), ul = h('ul', {id: i + 'l', role: 'listbox', 'aria-label': label, hidden: true}); let rows = [], at = -1;
  const input = h('input', {id: i, type: 'text', role: 'combobox', placeholder, autocomplete: 'off', spellcheck: 'false', 'aria-expanded': 'false', 'aria-controls': i + 'l', 'aria-autocomplete': 'list', oninput: look, onfocus: look, onblur: () => setTimeout(() => document.activeElement !== input && close(), 180), onkeydown: key});
  function close() { ul.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); at = -1; }
  function mark(n) { at = n; [...ul.children].forEach((li, k) => li.setAttribute('aria-selected', String(k === n))); if (n >= 0) { input.setAttribute('aria-activedescendant', i + 'o' + n); ul.children[n]?.scrollIntoView({block: 'nearest'}); } }
  function take(r) { if (!r) return; input.value = ''; close(); r.go(); }
  function look() {
    const t = input.value.trim(); if (!t) return close(); const found = search(people(), t, skip); rows = found.map(p => ({a: p.name, b: sub(p), go: () => pick(p.id)})); if (create) rows.push({a: 'Add ' + t, b: 'as a new person', go: () => create(t)});
    ul.replaceChildren(...(rows.length ? rows.map((r, k) => h('li', {id: i + 'o' + k, role: 'option', 'aria-selected': 'false', onpointerdown: e => e.preventDefault(), onclick: () => take(r)}, r.a, r.b && h('small', null, r.b))) : [h('li', {class: 'mk-mute'}, 'Nobody by that name. Try only the first or the last name.')])); const shut = ul.hidden; ul.hidden = false; input.setAttribute('aria-expanded', 'true'); if (shut) { const b = ul.getBoundingClientRect(), m = document.querySelector('.mk-foot')?.getBoundingClientRect(); if (b.bottom > (m?.height ? m.top : innerHeight)) input.scrollIntoView({block: 'center'}); } mark(rows.length ? 0 : -1);
  }
  function key(e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ul.hidden) return look(); if (rows.length) mark((at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); } else if (e.key === 'Enter') { if (!ul.hidden && rows.length) { e.preventDefault(); take(rows[Math.max(0, at)]); } } else if (e.key === 'Escape' && !ul.hidden) { e.stopPropagation(); close(); } }
  return h('div', {class: 'mk-field'}, h('label', {for: i}, label), h('div', {class: 'mk-find'}, input, ul), hint && h('small', null, hint));
}
// A card on top of everything. Gives back the way to close it.
export function box(root, title, kids, done = null) {
  const onclose = () => (done || shut)(), from = document.activeElement, t = id(), under = [...root.children], head = h('h2', {id: t, tabindex: '-1'}, title), el = h('div', {class: 'mk-shade', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': t, onkeydown: e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.stopPropagation(); e.preventDefault(); onclose(); } }, onpointerdown: e => { if (e.target === el) onclose(); }}, h('div', {class: 'mk-box'}, head, kids));
  const shut = () => { el.remove(); under.forEach(u => { u.inert = false; }); if (from?.isConnected) from.focus({preventScroll: true}); }; under.forEach(u => { u.inert = true; }); root.append(el); head.focus({preventScroll: true}); return shut;
}

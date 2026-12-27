// Find a person by name, nickname, married name or year. Used in the top bar and in every "who?" question.
import {everyone, BY_ID, yr} from '../data.js';
import {alsoNamed} from '../story/words.js';
import {h, icon} from './dom.js';
import {pretty, toHeart, years, cap} from './facts.js';

const PLAIN = {ł: 'l', ø: 'o', đ: 'd', ð: 'd', þ: 'th', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i'}; // letters that do not come apart into a plain one and a mark
const norm = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[’'"“”().,]/g, '').toLowerCase().replace(/[łøđðþßæœı]/g, c => PLAIN[c]);
let index = null; export const stale = () => { index = null; };
const LINE = {trunk: 5, branch: 1.5, root: .8, side: 0};
export function find(q, limit = 8, skip) {
  index ||= everyone().map(p => ({p, words: norm(p.name).split(/[\s-]+/).filter(Boolean), also: p.living ? [] : norm(alsoNamed(p.bio).join(' ')).split(/[\s-]+/).filter(Boolean), y: p.living ? '' : yr(p.birth) + ' ' + yr(p.death)}));
  const t = norm(q).split(/[\s-]+/).filter(Boolean); if (!t.length) return [];
  const out = [];
  for (const e of index) {
    if (skip?.(e.p)) continue; let s = LINE[e.p.line] || 0, ok = true;
    t.forEach((w, i) => {
      if (!ok) return; let b = 0;
      const fits = x => x === w ? 4 : x.startsWith(w) ? 2.5 : (w.length > 2 || /[^\x00-\u{24f}]/u.test(w)) && x.includes(w) ? .8 : 0;
      for (const x of e.also) b = Math.max(b, fits(x) * .8); // a nickname or a married name, a little after the name itself
      e.words.forEach((x, j) => { const v = fits(x); b = Math.max(b, v && v + (i === 0 && j === 0 ? 1 : 0)); });
      if (!b && /^\d{3,4}$/.test(w) && e.y.includes(w)) b = 3;
      b ? s += b : ok = false;
    });
    if (ok) out.push([s, e.p]);
  }
  return out.sort((a, b) => b[0] - a[0] || a[1].year - b[1].year).slice(0, limit).map(x => x[1].id);
}
let n = 0;
// onPick(id). Arrow keys, Enter and Escape all work.
export function makeSearch({label, placeholder, onPick, skip, limit = 7, onEscape, clear = true}) {
  const lid = 'ui-find-' + (++n); let ids = [], at = -1;
  const input = h('input', {type: 'text', class: 'ui-input', role: 'combobox', 'aria-label': label, placeholder, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'search', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': lid});
  const list = h('ul', {class: 'ui-results', role: 'listbox', id: lid, 'aria-label': 'People found'}), say = h('div', {class: 'ui-sr', 'aria-live': 'polite'});
  const el = h('div', {class: 'ui-find'}, icon('search'), input, list, say);
  const mark = i => { at = i; [...list.children].forEach((c, j) => { if (c.getAttribute('role') !== 'option') return; c.setAttribute('aria-selected', String(j === i)); if (j === i) c.scrollIntoView({block: 'nearest'}); }); i >= 0 ? input.setAttribute('aria-activedescendant', lid + '-' + i) : input.removeAttribute('aria-activedescendant'); };
  const hide = () => { list.replaceChildren(); el.classList.remove('ui-open'); input.setAttribute('aria-expanded', 'false'); at = -1; };
  const choose = id => { hide(); input.value = clear ? '' : pretty(BY_ID.get(id).name); onPick(id); };
  const show = () => {
    const q = input.value.trim(); if (!q) return hide();
    ids = find(q, limit, skip);
    list.replaceChildren(...(ids.length ? ids.map((id, i) => h('li', {role: 'option', id: lid + '-' + i, 'aria-selected': 'false', onpointerdown: e => e.preventDefault(), onclick: () => choose(id)},
      h('span', {class: 'ui-r-name'}, pretty(BY_ID.get(id).name)), h('span', {class: 'ui-r-sub'}, years(id) + (toHeart(id) ? '. ' + cap(toHeart(id)) : '')))) : [h('li', {class: 'ui-none', role: 'presentation'}, 'No one by that name yet. Try fewer letters.')]));
    el.classList.add('ui-open'); input.setAttribute('aria-expanded', 'true'); say.textContent = ids.length ? ids.length + ' found' : 'No one found'; mark(ids.length ? 0 : -1);
  };
  input.addEventListener('input', show); input.addEventListener('focus', () => input.value && clear && show());
  input.addEventListener('blur', () => setTimeout(hide, 120));
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (ids.length && el.classList.contains('ui-open')) { e.preventDefault(); mark((at + (e.key === 'ArrowDown' ? 1 : ids.length - 1)) % ids.length); } }
    else if (e.key === 'Enter') { if (at >= 0 && el.classList.contains('ui-open')) { e.preventDefault(); choose(ids[at]); } }
    else if (e.key === 'Escape') { if (input.value || el.classList.contains('ui-open')) { e.stopPropagation(); input.value = ''; hide(); } else if (onEscape) { e.stopPropagation(); onEscape(); } }
  });
  return {el, input, set(v) { input.value = v; }};
}

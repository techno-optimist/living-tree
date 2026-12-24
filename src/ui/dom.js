// Tiny helpers. Text always goes in as text, never as HTML.
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids); return e;
}
export function add(e, kids) { for (const k of kids.flat(9)) if (k != null && k !== false && k !== '') e.append(k); return e; }
const I = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  ship: '<path d="M4 15h16l-2.5 4.5h-11zM12 15V3.5M12 5c4 1 6 4 6.5 7.5H12"/>', link: '<circle cx="5.5" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><circle cx="12" cy="5.5" r="2.5"/><path d="M10.8 7.8 6.7 15.7M13.2 7.8l4.1 7.9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', list: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.2"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  sprout: '<path d="M12 20.5v-9M12 13c0-4 2.500-7 8-7.500 0 5-2.700 7.500-8 7.500zM12 15.500c0-3-2-5.500-7.500-6 0 4 2.500 6 7.500 6z"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', next: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', help: '<path d="M8.8 9a3.3 3.3 0 1 1 4.7 3c-1 .6-1.5 1.2-1.5 2.5M12 18.3v.01" stroke-width="2.2"/>',
  sound: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>', mute: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>', star: '<path d="M12 3.5c.6 4.8 3.7 7.9 8.5 8.5-4.8.6-7.900 3.700-8.500 8.500-.6-4.800-3.700-7.900-8.500-8.500 4.800-.6 7.900-3.700 8.500-8.500z"/>', save: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>'
};
export function icon(n) { const s = document.createElement('span'); s.className = 'ui-i'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + I[n] + '</svg>'; return s; }
export const btn = (label, onclick, o = {}) => h('button', {type: 'button', class: 'ui-btn ' + (o.class || ''), onclick, 'aria-label': o.aria, 'aria-pressed': o.pressed, title: o.title}, o.icon && icon(o.icon), o.hideLabel ? null : h('span', null, label));
export const phone = () => matchMedia('(max-width: 900px)').matches;
// an upright phone gets a sheet to drag; on its side the card stands on the right, as on a big screen
export const sheet = () => matchMedia('(max-width: 900px) and (orientation: portrait), (max-width: 640px)').matches;

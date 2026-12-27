// The person card.
import {TREE} from '../tree.js'; const PH = TREE.photos;
import {PEOPLE, BY_ID, HOME, PARTNER, parentsOf, childrenOf, spousesOf, siblingsOf, shortDate} from '../data.js';
import {relation, bond} from '../kin.js';
import {h, btn} from './dom.js';
const shown = id => !BY_ID.get(id)?.living; // of the living, only a name and family links
import {pretty, ageLine, toBoth, toHeart, cap, yearsLabel, calledName, hearts, heartName} from './facts.js';

export const portrait = id => !shown(id) ? '' : PH.portraits?.[id] || '';
const photosOf = id => !shown(id) ? [] : (PH.gallery || []).filter(g => (g.people || []).includes(id));

export function chip(id, go, note) {
  const p = BY_ID.get(id), img = portrait(id);
  return h('button', {type: 'button', class: 'ui-chip', onclick: () => go(id)}, img && h('img', {src: img, alt: '', loading: 'lazy'}), h('span', null, h('bdi', null, pretty(p.name)), ' ', h('small', null, [yearsLabel(p), note].filter(Boolean).join(', '))));
}
const TRUST = {high: 'Well supported. Good records back this up.', medium: 'Likely. The records fit, but we are not certain.', low: 'We think so. This one is not proven.'};
// where there is no portrait, their light stands in for them, in the colour it has on the tree
const TONES = [[1600, '255,140,66'], [1780, '255,176,92'], [1875, '255,214,150'], [1940, '226,240,216'], [9999, '176,232,214']];
const spark = p => h('div', {class: 'ui-spark', 'aria-hidden': 'true', style: '--tone:' + TONES.find(t => p.year <= t[0])[1]});
const SURE = p => p.added ? 'Added by the family. It has not been checked against records.' : p.confidence === 'high' && !p.sources?.length ? 'No records are listed for this person yet.' : TRUST[p.confidence] || TRUST.medium;

export function personCard(id, {go, connect, zoom, remove, gifts}) { // gifts(id): what the family added, and the buttons to add more
  return box => {
    const p = BY_ID.get(id), img = portrait(id), pics = photosOf(id), fam = h('div', {class: 'ui-fam'}), quiet = p.living;
    const row = (title, ids, note) => ids.length && fam.append(h('div', null, h('h4', null, title), h('div', {class: 'ui-chips'}, ids.map(i => chip(i, go, note?.(i))))));
    const kids = childrenOf(id);
    const how = (i, link) => link ? relation(i, id)?.text || '' : '', of = (i, whose) => BY_ID.get(i).via?.[whose]; // 'foster father', when the records say so
    row(parentsOf(id).length > 1 ? 'Parents' : 'Parent', parentsOf(id), i => how(i, of(id, i)));
    // only what the records say: with no word about a wedding, the heading leaves it open
    const mates = {wed: [], '': [], not: [], ended: []}; for (const i of spousesOf(id)) mates[bond(id, i)].push(i);
    const when = i => { const y = !quiet && !BY_ID.get(i).living && shortDate(p.spouses.find(x => x.id === i)?.married); return y ? 'married ' + y : ''; }, one = mates[''].length === 1 && {M: 'Husband or partner', F: 'Wife or partner'}[BY_ID.get(mates[''][0]).sex];
    row('Married to', mates.wed, when); row(one || (mates[''].length > 1 ? 'Husbands, wives and partners' : 'Husband, wife or partner'), mates['']); row(mates.not.length > 1 ? 'Partners' : 'Partner', mates.not); row('Was married to', mates.ended, when);
    row(kids.length === 1 ? 'Child' : 'Children, ' + kids.length + ' in this tree', kids, i => how(i, of(i, id)));
    if ((quiet || p.loved) && !kids.length) row('Children in this family', spousesOf(id).flatMap(childrenOf).filter(i => BY_ID.get(i).living || BY_ID.get(i).loved));
    row('Brothers and sisters', siblingsOf(id).sort((a, b) => BY_ID.get(a).year - BY_ID.get(b).year), i => { const t = relation(i, id)?.text || ''; return /^half|^step|foster|guardian/.test(t) ? t : ''; });
    const facts = h('dl', {class: 'ui-facts'}), fact = (k, ...v) => { v = v.filter(Boolean); if (v.length) facts.append(h('dt', null, k), h('dd', null, v.map((t, i) => [i ? ', ' : '', h('bdi', null, t)]))); }; // each part keeps its own direction, so a date beside an Arabic or Hebrew name stays in order
    if (!quiet) { fact('Born', p.birth, p.birthPlace); fact('Died', p.death, p.deathPlace); fact('Buried', p.burial); for (const s of p.spouses) if (!BY_ID.get(s.id)?.living && (s.married || s.place)) fact('Married', calledName(BY_ID.get(s.id)), s.married, s.place); }
    const kin = toBoth(id).map(cap), age = ageLine(p);
    const aim = id === HOME ? (relation(id, PARTNER) ? PARTNER : null) : toHeart(id) ? HOME : null;
    box.append(
      h('div', {class: 'ui-hero'}, img && h('button', {type: 'button', class: 'ui-oval', 'aria-label': 'See the photo of ' + pretty(p.name) + ' larger', onclick: () => pics.length ? zoom(pics, Math.max(0, pics.findIndex(g => g.kind === 'portrait'))) : zoom([{src: img, caption: pretty(p.name), people: [id]}], 0)}, h('img', {src: img, alt: ''})), !img && spark(p),
        h('div', null, h('h2', {class: 'ui-h'}, pretty(p.name)), h('p', {class: 'ui-years'}, quiet && !p.added ? 'Private' : cap(yearsLabel(p))), age && h('p', {class: 'ui-age'}, age))),
      h('p', {class: 'ui-kin'}, (hearts.includes(id) ? ['At the heart of this tree', ...kin] : kin).map(k => h('b', null, k + '.'))),
      !quiet && p.bio ? h('p', {class: 'ui-story ui-bio' + (p.bio.length < 140 ? ' ui-short' : '')}, p.bio) : '',
      ...(gifts?.(id) || []),
      connect ? h('div', {class: 'ui-acts'}, aim && btn('Trace the light to ' + heartName(aim), () => connect(id, aim), {icon: 'star', class: 'ui-line'}), PEOPLE.length > 1 && btn('Compare with someone', () => connect(id, null), {icon: 'link', class: 'ui-line'})) : '',
      pics.length ? h('section', {class: 'ui-sec'}, h('h3', null, pics.length === 1 ? 'Photo' : 'Photos'), h('div', {class: 'ui-photos'}, pics.map((g, i) => h('button', {type: 'button', 'aria-label': 'See larger: ' + (g.caption || 'photo'), onclick: () => zoom(pics, i)}, h('img', {src: g.src, alt: '', loading: 'lazy'}))))) : '',
      fam.children.length ? h('section', {class: 'ui-sec'}, h('h3', null, 'Family'), fam) : '',
      facts.children.length ? h('section', {class: 'ui-sec'}, h('h3', null, 'What we know'), facts) : '',
      quiet && !p.added ? h('p', {class: 'ui-sec ui-mute'}, 'We only show names and family links for people who may be living.') : h('section', {class: 'ui-sec'}, h('h3', null, 'How sure are we?'), h('p', null, SURE(p))),
      !quiet && p.conflicts?.length ? h('section', {class: 'ui-sec'}, h('h3', null, 'Where the records disagree'), h('ul', {class: 'ui-src'}, p.conflicts.map(c => h('li', null, String(c))))) : '',
      !quiet && p.sources?.length ? h('details', {class: 'ui-sec'}, h('summary', null, 'Where this came from (' + p.sources.length + ')'), h('ul', {class: 'ui-src'}, p.sources.map(s => h('li', null, /^https?:\/\//.test(s.url || '') ? h('a', {href: s.url, target: '_blank', rel: 'noopener noreferrer'}, s.title || s.url) : s.title || s.url || String(s))))) : '',
      p.added && !p.family && remove ? h('div', {class: 'ui-acts'}, btn('Remove from the tree', () => remove(id), {class: 'ui-line'})) : '');
  };
}

export function lightbox(root, pics, at, go) { // full size photo, never altered
  const from = document.activeElement, img = h('img', {alt: ''}), cap_ = h('p'), who = h('div', {class: 'ui-chips'}), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let gone = false;
  // the print is lifted off the card, and laid back down where it came from
  const small = () => { const t = from?.isConnected && from.querySelector?.('img'), a = t && t.getBoundingClientRect(), b = img.getBoundingClientRect(); if (!a || !b.width || !a.width || a.bottom < 60 || a.top > innerHeight - 20) return null; const k = Math.max(a.width / b.width, a.height / b.height); return {transform: 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px) scale(' + k + ')', opacity: 0}; };
  const close = () => { if (gone) return; gone = true; removeEventListener('keydown', key, true); from?.isConnected && from.focus({preventScroll: true}); if (calm) return el.remove(); const s = at === start && small(); if (s) img.animate([{transform: 'none', opacity: 1}, s], {duration: 280, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards'}); el.classList.add('ui-bye'); setTimeout(() => el.remove(), 290); };
  const show = (i, way = 0) => { at = (i + pics.length) % pics.length; const g = pics[at]; img.src = g.src; img.alt = g.caption || ''; cap_.textContent = g.caption || ''; who.replaceChildren(...(g.people || []).filter(x => BY_ID.has(x)).map(x => chip(x, y => { close(); go(y); })));
    if (way && !calm) for (const e of [img, cap_, who]) e.animate([{opacity: 0, transform: 'translateX(' + (e === img ? 34 * way : 0) + 'px)'}, {opacity: 1, transform: 'none'}], {duration: 340, easing: 'cubic-bezier(.22,.8,.24,1)'}); };
  const start = at, x = btn('Close', close, {icon: 'close', class: 'ui-x', hideLabel: true, aria: 'Close photo'});
  const el = h('div', {class: 'ui-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Photo', onclick: e => { if (e.target === el || e.target.tagName === 'FIGURE') close(); }}, h('figure', null, img), h('div', {class: 'ui-cap'}, cap_, who), x,
    pics.length > 1 ? btn('', () => show(at - 1, -1), {icon: 'back', class: 'ui-l', hideLabel: true, aria: 'Photo before'}) : '', pics.length > 1 ? btn('', () => show(at + 1, 1), {icon: 'next', class: 'ui-r', hideLabel: true, aria: 'Next photo'}) : '');
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } else if (e.key === 'ArrowLeft') show(at - 1, -1); else if (e.key === 'ArrowRight') show(at + 1, 1); else if (e.key === 'Tab') { const f = [...el.querySelectorAll('button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } };
  addEventListener('keydown', key, true); root.append(el); show(at); x.focus({preventScroll: true, focusVisible: false});
  if (!calm) (img.decode?.() || Promise.resolve()).catch(() => {}).then(() => { const s = !gone && small(); if (s) img.animate([s, {transform: 'none', opacity: 1}], {duration: 420, easing: 'cubic-bezier(.22,.8,.24,1)'}); }); return close;
}

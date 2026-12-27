// "How are we related?" Pick two people, by name or by touching the tree.
import {PEOPLE, everyone, BY_ID, NOW, yr} from '../data.js';
import * as bus from '../bus.js';
import {relation, stepWord} from '../kin.js';
import {h, btn} from './dom.js';
import {makeSearch} from './search.js';
import {pretty, yearsLabel, cap, diedYoung, calledName} from './facts.js';

export function surprise() { // two people with a story worth tracing
  const pool = everyone().filter(p => p.confidence !== 'low' && !diedYoung(p) && !(+yr(p.death) > NOW - 7)), kin = pool.filter(p => p.line !== 'side' || p.added), near = kin.length ? kin : pool, one = a => a[Math.floor(Math.random() * a.length)]; let best = null, top = -1;
  if (pool.length < 2) return null;
  for (let i = 0; i < 40; i++) {
    const a = one(near).id, b = one(pool).id; if (a === b) continue; const r = relation(a, b); if (!r) continue; const n = r.path.length;
    const s = (r.blood ? 3 : 0) + (n > 3 && n < 13 ? 2 : 0) + (r.text.includes('cousin') ? 1 : 0) + (r.certain ? 1 : 0) - (r.text.startsWith('connected') ? 4 : 0) + Math.random() * 2;
    if (s > top) { top = s; best = [a, b]; }
  }
  return best;
}

export function createConnect({engine, fly, half = () => {}}) {
  let a = null, b = null, slot = 0, draw = () => {}, active = false;
  // The names in the panel light up one by one as the light in the tree passes each person.
  let turn = 0; const lit = k => { const li = document.querySelectorAll('.ui-chain li'); li.forEach((e, i) => i <= k && e.classList.add('ui-lit')); };
  function trace() {
    const me = ++turn; if (!a || !b) { engine.highlight(null); bus.emit('kin', null); return; }
    const r = relation(a, b); if (!r) { engine.highlight(null); bus.emit('kin', null); return; } // two islands
    Promise.resolve(engine.highlight(r.path, {path: true, onStep: (id, k) => me === turn && lit(k)})).then(() => me === turn && lit(1e3)); engine.frame(r.path, {duration: bus.state.reduced ? 0 : 2.4}); bus.emit('kin', {ids: r.path});
  }
  const set = (x, y) => { a = x; b = y; slot = !a ? 0 : 1; draw(); trace(); };
  return {
    get active() { return active; },
    pick(id) { if (slot === 0) { a = id; if (b === id) b = null; } else { b = id; if (a === id) a = null; } slot = !a ? 0 : 1; draw(); trace(); },
    build(x, y) {
      return box => {
        a = x || null; b = y || null; slot = !a ? 0 : 1; active = true;
        const title = h('h2', {class: 'ui-h'}, 'How are we related?'), lead = h('p', {class: 'ui-lead ui-mute'}, 'Pick two people. Type a name, or touch a light in the tree.'), slots = h('div', {class: 'ui-slots'}), out = h('div', {'aria-live': 'polite'});
        const again = btn('Surprise me', () => { const s = surprise(); s && set(...s); }, {icon: 'star', class: 'ui-line'});
        const swap = btn('Change people', () => { b = null; slot = 1; draw(); trace(); slots.querySelector('input')?.focus(); }), acts = h('div', {class: 'ui-acts'}, again, swap), names = h('div');
        box.append(title, lead, slots, out, acts, names);
        const one = (id, i) => {
          if (id) return h('div', {class: 'ui-slot'}, h('b', null, pretty(BY_ID.get(id).name), h('small', null, yearsLabel(BY_ID.get(id)))), btn('Change', () => { i ? b = null : a = null; slot = i; draw(); trace(); slots.querySelectorAll('input')[0]?.focus(); }, {aria: 'Change ' + pretty(BY_ID.get(id).name), class: 'ui-mute'}));
          const s = makeSearch({label: i ? 'Second person' : 'First person', placeholder: i ? 'And who else?' : 'Who first?', skip: p => p.id === (i ? a : b), onPick: v => { i ? b = v : a = v; slot = !a ? 0 : 1; draw(); trace(); (a && b ? again : slots.querySelector('input'))?.focus({preventScroll: true}); }});
          s.input.addEventListener('focus', () => { slot = i; }); return s.el;
        };
        draw = () => {
          slots.replaceChildren(one(a, 0), one(b, 1)); again.hidden = PEOPLE.length < 3; title.hidden = lead.hidden = slots.hidden = !!(a && b); swap.hidden = !(a && b); names.replaceChildren(); out.replaceChildren(); again.querySelector('span:last-child').textContent = a && b ? 'Surprise me again' : 'Surprise me'; if (!a || !b) return;
          if (document.activeElement?.matches?.('.ui-slots input, .ui-panel input')) document.activeElement.blur(); half(); // on a phone the sheet steps down, so the light between them can be seen
          const r = relation(a, b); if (!r) { out.append(h('div', {class: 'ui-answer'}, h('p', {class: 'ui-say'}, 'We have not found a link between them yet.'), h('p', {class: 'ui-lead'}, 'Nobody in this tree joins ' + calledName(BY_ID.get(a)) + ' to ' + calledName(BY_ID.get(b)) + '. One missing person could be all it takes.'))); return; }
          const i = r.sentence.lastIndexOf(r.text), top = r.blood ? r.common[0] : null;
          const rest = i >= 0 ? r.sentence.slice(i + r.text.length) : '', gold = i >= 0 && h('em', null, r.text), say = i < 0 ? [r.sentence] : [r.sentence.slice(0, i), ...(rest.length < 3 ? [h('span', {class: 'ui-gold'}, gold, rest)] : [gold, rest])]; // the full stop never leaves the gold words
          out.append(h('div', {class: 'ui-answer'}, h('p', {class: 'ui-say'}, say), r.detail && h('p', {class: 'ui-lead'}, r.detail), r.note && h('p', {class: 'ui-mute', style: 'margin-top:10px'}, r.note)));
          names.append(
            h('ol', {class: 'ui-chain', 'aria-label': 'The people between them'}, r.path.map((id, k) => h('li', {class: id === top && r.path.length > 2 && k && k < r.path.length - 1 ? 'ui-top1' : '', style: 'animation-delay:' + Math.min(1.8, .3 + k * .13) + 's'}, h('button', {type: 'button', onclick: () => fly(id)}, h('b', null, pretty(BY_ID.get(id).name)), h('small', null, k ? cap(stepWord(r.path[k - 1], id)) + '. ' + yearsLabel(BY_ID.get(id)) : yearsLabel(BY_ID.get(id))))))));
        };
        draw(); trace();
        return () => { active = false; turn++; draw = () => {}; engine.highlight(null); bus.emit('kin', null); };
      };
    }
  };
}

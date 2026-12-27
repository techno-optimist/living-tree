// Everyone, as a plain list. The way in for anyone who cannot use the tree.
import {everyone, BY_ID, HOME, PARTNER, childrenOf, parentsOf, spousesOf} from '../data.js';
import {h} from './dom.js';
import {find} from './search.js';
import {pretty, calledName, possessive, yearsLabel, diedYoung, hearts, heartName, heartNames} from './facts.js';

const byYear = (x, y) => BY_ID.get(x).year - BY_ID.get(y).year;
// The heart, then a group for each of their children, then one for each parent's side, then anyone left.
function groups() {
  const all = [], where = new Map(), group = label => { const g = {label, ids: []}; all.push(g); return g; }, near = id => [...parentsOf(id), ...childrenOf(id), ...spousesOf(id)];
  const spread = q => { for (let i = 0; i < q.length; i++) for (const n of near(q[i])) if (!where.has(n)) { where.set(n, where.get(q[i])); q.push(n); } };
  if (hearts.length) {
    const top = group(heartNames()); for (const i of hearts) where.set(i, top);
    const kids = [...new Set(hearts.flatMap(childrenOf))].filter(c => !where.has(c)).sort(byYear), grown = kids.filter(c => childrenOf(c).length || spousesOf(c).length), little = kids.filter(c => !grown.includes(c));
    const heads = grown.map(c => { const g = group(possessive(calledName(BY_ID.get(c))) + ' family'); where.set(c, g); return [c, g]; });
    if (little.length) { const g = group(little.every(c => diedYoung(BY_ID.get(c))) ? 'Their children who died young' : grown.length ? 'Their other children' : 'Their children'); for (const c of little) where.set(c, g); }
    for (const [c, g] of heads) { const q = [c]; for (let i = 0; i < q.length; i++) for (const n of [...spousesOf(q[i]), ...childrenOf(q[i])]) if (!where.has(n)) { where.set(n, g); if (parentsOf(n).includes(q[i])) q.push(n); } }
    const sides = []; for (const i of hearts) for (const p of parentsOf(i)) if (!where.has(p)) { const s = BY_ID.get(p).sex; where.set(p, group(possessive(heartName(i)) + ' ' + (s === 'M' ? 'father' : s === 'F' ? 'mother' : 'parent') + '’s side: ' + calledName(BY_ID.get(p)))); sides.push(p); }
    spread(sides); spread([...where.keys()]);
  }
  const rest = group('More family'); for (const p of everyone()) (where.get(p.id) || rest).ids.push(p.id);
  for (const g of all) g.ids.sort(byYear);
  return all.filter(g => g.ids.length);
}
export function buildList({go, gifts}) { // gifts: a button to what the family added, when a website keeps that
  return box => {
    const row = id => { const p = BY_ID.get(id); return h('li', null, h('button', {type: 'button', onclick: () => go(id)}, h('span', null, pretty(p.name)), h('small', null, yearsLabel(p)))); };
    const out = h('div', {style: 'margin-top:18px'}), say = h('p', {class: 'ui-mute', 'aria-live': 'polite', style: 'margin-top:12px'});
    const input = h('input', {type: 'search', class: 'ui-input', 'aria-label': 'Search everyone', placeholder: 'Search by name or year', autocomplete: 'off', spellcheck: 'false'});
    const all = groups(), count = everyone().length, few = count <= 24;
    const draw = () => {
      const q = input.value.trim();
      if (q) { const ids = find(q, 200); say.textContent = ids.length ? (ids.length === 200 ? 'The first 200 found' : ids.length + ' found') : 'No one by that name yet.'; out.replaceChildren(h('ul', {class: 'ui-rows'}, ids.map(row))); return; }
      say.textContent = count === 1 ? 'One person so far.' : count.toLocaleString('en-US') + ' people, by family line. Oldest first.';
      out.replaceChildren(...all.map(({label, ids}) => { const d = h('details', {class: 'ui-group'}, h('summary', null, h('span', null, label), h('small', null, String(ids.length)))), fill = () => { if (d.open && !d.querySelector('ul')) d.append(h('ul', {class: 'ui-rows'}, ids.map(row))); }; d.addEventListener('toggle', fill); if (few) { d.open = true; fill(); } return d; }));
    };
    input.addEventListener('input', draw); draw();
    box.append(h('h2', {class: 'ui-h'}, 'Everyone'), h('div', {style: 'margin-top:18px'}, input), gifts ? h('div', {class: 'ui-acts', style: 'margin-top:12px'}, gifts) : '', say, out);
  };
}

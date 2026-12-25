// The tree without the drawing: names, cards and the book, for a device that cannot draw it, or a tree with nobody in it yet.
import {PEOPLE, BY_ID, CONFIG} from '../data.js';
import {h, btn} from './dom.js';
import {CSS} from './style.js';
import {createPanel} from './panel.js';
import {buildList} from './list.js';
import {personCard, lightbox} from './person.js';
import {pretty, HAS_BOOK, BOOK_TITLE} from './facts.js';
import {openMaker} from './make.js';

export function createPlain(host, app, openBook) {
  if (!document.getElementById('ui-style')) document.head.append(h('style', {id: 'ui-style'}, CSS));
  const root = h('div', {class: 'ui ui-bare', 'data-panel': '', 'data-mode': 'explore'}), none = !PEOPLE.length; host.replaceChildren(root); host.style.display = '';
  const list = () => panel.open('list', {label: 'Everyone', build: buildList({go}), tall: true});
  const go = id => panel.open('person', {label: pretty(BY_ID.get(id).name), tall: true, build: personCard(id, {go, zoom: (pics, i) => lightbox(root, pics, i, go)}), back: btn('Everyone', list, {icon: 'back', class: 'ui-back'})});
  const say = h('main', {class: 'ui-calm'}, h('h1', {class: 'ui-h', style: 'margin:0'}, CONFIG.title),
    none ? h('p', {class: 'ui-lead'}, 'There is no one in this tree yet.') : [h('p', {class: 'ui-lead'}, 'This device cannot draw the tree of light. A newer phone, tablet or computer should.'), h('p', {class: 'ui-lead'}, 'You can still meet everyone here, by name.')],
    h('div', {class: 'ui-acts'}, !none && btn('See everyone', list, {icon: 'list', class: 'ui-main'}), HAS_BOOK && btn(BOOK_TITLE, () => openBook(app), {icon: 'star', class: 'ui-line'}), btn(none || CONFIG.sample ? 'Make your own' : 'Change this tree', () => openMaker(app), {icon: 'sprout', class: none ? 'ui-main' : 'ui-line'})));
  root.append(say); const panel = createPanel(root, () => {});
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !e.target.closest?.('[aria-modal=true]')) panel.close(); });
  return {openPerson: go, openList: list, openBook: () => HAS_BOOK && openBook(app), close: () => panel.close()};
}

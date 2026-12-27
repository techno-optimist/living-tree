// Explore mode: everything you can touch around the living tree.
import {PEOPLE, BY_ID, HOME, CONFIG, NOW, parentsOf, childrenOf} from './data.js';
import * as bus from './bus.js';
import {relation} from './kin.js';
import {CSS} from './ui/style.js';
import {h, btn, icon, phone} from './ui/dom.js';
import {makeSearch, stale} from './ui/search.js';
import {createPanel} from './ui/panel.js';
import {createRiver} from './ui/river.js';
import {personCard, lightbox} from './ui/person.js';
import {createConnect, surprise} from './ui/connect.js';
import {createAdd} from './ui/add.js';
import {buildList} from './ui/list.js';
import {youAre, calledName, firstName, pretty, hearts, heartName, heartNames, HAS_BOOK, HAS_JOURNEYS, BOOK_TITLE} from './ui/facts.js';
import {openMaker} from './ui/make.js';
import * as store from './ui/store.js';
import {openBook, openCapsule, hasCapsule} from './book.js';
import {createFamily} from './family/screens.js';
import {family, canJoin, canKeep, forgets, canMake} from './family/state.js';

const MAKE = CONFIG.sample ? 'Make your own' : 'Change this tree'; // the same words here, on the first page and in Make your own

export function createUI(host, app) {
  const {engine} = app, S = bus.state;
  document.head.append(h('style', {id: 'ui-style'}, CSS));
  const root = h('div', {class: 'ui', 'data-panel': '', 'data-mode': S.mode}); host.replaceChildren(root);
  let trailBack = [], showing = null, shut = null, party = null, star = null;

  const fly = (id, o = {}) => { const p = BY_ID.get(id); if (p && river.year < p.year) river.today(); return engine.flyTo(id, {duration: S.reduced ? 0 : 2.2, ...o}); };
  const go = id => bus.select(id);
  const zoom = (pics, i) => { shut = lightbox(root, pics, i, go); };

  // ---- panels ----
  const panel = createPanel(root, name => { if (['person', 'give', 'gave'].includes(name)) { showing = null; trailBack = []; if (S.selected) bus.select(null); } }, room => engine.setInsets?.(room));
  const river = createRiver({engine});
  const connect = createConnect({engine, fly, half: () => panel.half()});
  const openConnect = (a, b) => { doneHint(); endParty(); if (S.selected) bus.select(null); river.stop(); if (river.year < NOW) river.today(); panel.open('connect', {label: 'How are we related?', build: connect.build(a, b), tall: false}); };
  const add = createAdd({panel, go, welcome, changed: () => {}});
  // people who came from the family, or were taken back, while the tree is open
  const gifts = !family.on ? null : createFamily({panel, go, zoom, changed({came, left}) {
    if (left.includes(S.selected)) bus.select(null); if (left.includes(showing)) showing = null; trailBack = trailBack.filter(i => !left.includes(i)); for (const i of left) engine.hide(i);
    river.refresh(); if (came.length && river.year < NOW) river.today(); came.forEach((p, k) => { engine.hide(p.id, false); engine.addPerson(p, {fly: !k}); bus.emit('personAdded', p); });
  }});
  const openGifts = () => { doneHint(); endParty(); river.stop(); gifts.openAll(); }, openJoin = () => { doneHint(); endParty(); river.stop(); gifts.openJoin(); };
  const openAdd = () => { doneHint(); endParty(); river.stop(); if (river.year < NOW) river.today(); panel.open('add', {label: 'Add yourself', build: add.build, tall: true}); };
  const openList = () => { doneHint(); endParty(); panel.open('list', {label: 'Everyone', build: buildList({go, gifts: gifts?.button()}), tall: true}); };
  const openHelp = () => { doneHint(); endParty(); panel.open('help', {label: 'Help', build: help, tall: false}); };
  const openMake = () => { doneHint(); endParty(); river.stop(); panel.close(); openMaker(app); };
  const openCredits = () => panel.open('credits', {label: 'Credits and licences', tall: true, build: box => box.append(h('h2', {class: 'ui-h'}, 'Credits and licences'), h('pre', {tabindex: '0', style: 'white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:16px;line-height:1.5'}, document.getElementById('notices')?.textContent.trim() || 'Please see NOTICES.txt.'))});
  function help(box) {
    const ground = () => !hearts.length ? 'The oldest are the roots.' : heartNames() + (hearts.length > 1 ? ' are' : ' is') + ' at ground level.' + (hearts.some(i => parentsOf(i).length) ? ' The people before them are the roots.' : '') + (hearts.some(i => childrenOf(i).length) ? ' Everyone since is in the branches.' : '');
    const li = (a, b) => h('li', {style: 'margin-top:16px'}, h('b', null, a), h('br'), b);
    box.append(h('h2', {class: 'ui-h'}, 'How it works'), ...(CONFIG.sample || !canMake ? [] : [h('div', {class: 'ui-acts'}, btn(MAKE, openMake, {icon: 'sprout', class: 'ui-line'}), h('p', {class: 'ui-mute', style: 'flex:1 1 200px'}, typeof globalThis.livingTreeHost?.save === 'function' ? 'Nothing is changed until you save.' : 'It makes a new file. This one stays as it is.'))]), h('ul', {class: 'ui-story'}, li('Every light is a person.', 'Touch one to meet them.'), li('Up is newer, down is older.', ground()), li('Move around.', phone() ? 'Drag with one finger to turn. Pinch to come closer.' : 'Drag to turn. Scroll to come closer.'), li('Pull the river of time.', 'The tree shrinks back, then grows again.'), li('Faint lights are people we are less sure about.', 'Open one to see why.'), li('Would you rather have a list?', 'Everyone is there by name.'), gifts && li('What the family adds', family.canAdd ? 'Open someone’s card to add to it. Everyone with a link to this tree will see it.' : 'You will find it on their cards, under “From the family”.'), !canMake && family.owner && li('Changing the tree itself', 'Go back to your trees, and choose Change there.'), !gifts && !forgets && li('It is all in this one page.', (globalThis.livingTreeHost ? '' : 'It works with no internet, and nothing you type is sent anywhere. ') + 'People you add stay on this device until you save a copy.'), li('The music', 'It is played live from two recorded instruments: the Salamander Grand Piano by Alexander Holm (public domain), and the harp from VSCO 2 Community Edition by Versilian Studios (CC0).')), h('div', {class: 'ui-acts'}, CONFIG.sample && btn(MAKE, openMake, {icon: 'sprout', class: 'ui-main'}), btn('Open the list', openList, {icon: 'list', class: 'ui-line'}), gifts && gifts.button(), hasCapsule() && btn('The time capsule', () => openCapsule(app), {icon: 'star', class: 'ui-line'}), btn('Credits and licences', openCredits, {icon: 'list', class: 'ui-line'})));
  }
  function openPerson(id) {
    if (showing && showing !== id && panel.name === 'person') { trailBack.push(showing); if (trailBack.length > 30) trailBack.shift(); }
    showing = id; const prev = trailBack.at(-1);
    panel.open('person', {label: pretty(BY_ID.get(id).name), build: personCard(id, {go, connect: openConnect, zoom, gifts: gifts?.card, remove: i => { const box = panel.el.querySelector('.ui-scroll > .ui-acts:last-child'); box && add.ask(i, box); }}),
      back: prev && btn(calledName(BY_ID.get(prev)), () => { trailBack.pop(); showing = null; go(prev); }, {icon: 'back', class: 'ui-back', aria: 'Back to ' + pretty(BY_ID.get(prev).name)})});
  }
  bus.on('select', id => {
    if (S.mode !== 'explore') return;
    if (party && star && (!id || id === star)) { if (!id) queueMicrotask(() => party && star && bus.select(star)); return; } // the new light stays chosen while it is being welcomed
    if (!id) { if (panel.name === 'person') panel.close(); return; }
    if (!BY_ID.has(id)) return;
    doneHint(); river.stop(); seek(false);
    if (connect.active) { connect.pick(id); queueMicrotask(() => bus.select(null)); return; }
    if (panel.name === 'add') return; // finish one thing first
    const kept = gifts?.aside(); endParty(); openPerson(id); fly(id); kept?.(); // half a memory of somebody else is kept, and a word says so
    if (S.sound) app.sound?.chime?.(BY_ID.get(id).gen);
  });

  // ---- top bar ----
  const search = makeSearch({label: 'Search for a person', placeholder: 'Find someone', onPick: go, limit: 8, onEscape: () => { seek(false); search.input.blur(); }});
  const book = () => { if (!HAS_BOOK) return; doneHint(); endParty(); river.stop(); openBook(app); };
  const film = () => { endParty(); bus.setMode('film'); }, trips = () => { if (!HAS_JOURNEYS) return; endParty(); bus.setMode('journeys'); };
  const sounds = [];
  const soundBtn = cls => { const b = btn('Sound', () => bus.emit('sound', !S.sound), {icon: 'mute', class: cls, aria: 'Sound', pressed: String(!!S.sound)}); sounds.push(b); return b; };
  const paintSound = v => sounds.forEach(b => { b.setAttribute('aria-pressed', String(!!v)); b.title = v ? 'Sound is on' : 'Sound is off'; b.firstChild.replaceWith(icon(v ? 'sound' : 'mute')); if (b.lastChild.tagName === 'SPAN' && !b.lastChild.classList.contains('ui-i')) b.lastChild.textContent = v ? 'Sound on' : 'Sound off'; });
  const top = h('header', {class: 'ui-top'}, h('h1', {class: 'ui-title', style: 'margin-top:0;margin-bottom:0', title: CONFIG.title}, CONFIG.title), search.el,
    btn('Play the film', film, {icon: 'play', class: 'ui-main ui-desk'}), HAS_JOURNEYS && btn('Journeys', trips, {icon: 'ship', class: 'ui-desk'}), HAS_BOOK && btn(BOOK_TITLE, book, {icon: 'star', class: 'ui-desk ui-named', title: BOOK_TITLE}), PEOPLE.length > 1 && btn('How are we related?', () => openConnect(), {icon: 'link', class: 'ui-desk'}), canJoin ? btn('Add a person', openJoin, {icon: 'plus', class: 'ui-desk ui-k2', title: 'Add a person'}) : canKeep && btn('Add yourself', openAdd, {icon: 'plus', class: 'ui-desk ui-k2', title: 'Add yourself'}), btn('Everyone', openList, {icon: 'list', class: 'ui-desk ui-k2', title: 'Everyone'}), !CONFIG.sample && canMake && btn(MAKE, openMake, {icon: 'sprout', class: 'ui-desk ui-k1', title: MAKE}), soundBtn('ui-desk ui-ico'), btn('Help', openHelp, {icon: 'help', class: 'ui-desk ui-ico', hideLabel: true, aria: 'Help', title: 'Help'}),
    btn('Search', () => { seek(true); search.input.focus(); }, {icon: 'search', class: 'ui-mob', hideLabel: true, aria: 'Search'}), (() => { const b = btn('Sound', () => bus.emit('sound', !S.sound), {icon: 'mute', class: 'ui-mob', hideLabel: true, aria: 'Sound', pressed: String(!!S.sound)}); sounds.push(b); return b; })(), !CONFIG.sample && canMake && btn(MAKE, openMake, {icon: 'sprout', class: 'ui-mob', hideLabel: true, aria: MAKE}), btn('Help', openHelp, {icon: 'help', class: 'ui-mob', hideLabel: true, aria: 'Help'}), btn('Close', () => seek(false), {icon: 'close', class: 'ui-mob ui-unseek', hideLabel: true, aria: 'Close search'}));
  new MutationObserver(() => top.classList.toggle('ui-found', search.el.classList.contains('ui-open'))).observe(search.el, {attributes: true, attributeFilter: ['class']}); // names that were found lie over the words about the example
  const seek = v => { top.classList.toggle('ui-seek', v); if (v) doneHint(); };
  const bottom = h('nav', {class: 'ui-bot', 'aria-label': 'Main'}, btn('Film', film, {icon: 'play'}), HAS_JOURNEYS && btn('Journeys', trips, {icon: 'ship'}), HAS_BOOK && btn('Book', book, {icon: 'star', aria: BOOK_TITLE}), PEOPLE.length > 1 && btn('Related?', () => openConnect(), {icon: 'link', aria: 'How are we related?'}), canJoin ? btn('Add', openJoin, {icon: 'plus', aria: 'Add a person'}) : canKeep && btn('Add me', openAdd, {icon: 'plus', aria: 'Add yourself'}), (!(HAS_JOURNEYS && HAS_BOOK) || !canJoin && !canKeep) && btn('Everyone', openList, {icon: 'list'}));
  bottom.style.setProperty('--n', bottom.children.length);
  const sample = CONFIG.sample && h('aside', {class: 'ui-sample', 'aria-label': 'About this example'}, h('p', null, 'An example family. Everyone in it is made up.'), btn(MAKE, openMake, {icon: 'sprout', class: 'ui-main'}));
  const back = btn('Back to the tree', () => bus.setMode('explore'), {icon: 'back', class: 'ui-line ui-backtree'});
  root.prepend(top); root.append(...[river.el, bottom, back, sample].filter(Boolean));
  bus.on('sound', paintSound); paintSound(S.sound);

  // ---- first visit ----
  const HK = 'living-tree.hint.v1'; let hint = null, seen = false; try { seen = !!localStorage.getItem(HK); } catch { /* fine */ }
  function doneHint() { if (!hint) return; const x = hint; hint = null; root.classList.remove('ui-hinting'); x.style.opacity = 0;x.style.animation = 'none'; setTimeout(() => x.remove(), 500); try { localStorage.setItem(HK, '1'); } catch { /* fine */ } }
  function showHint() { if (seen || hint || panel.name || S.mode !== 'explore') return; seen = true; hint = h('div', {class: 'ui-hint', role: 'status'}, h('span', null, 'Every light is a person. Touch one, or pull the river of time.'), btn('Got it', doneHint, {class: 'ui-line'})); root.append(hint); root.classList.add('ui-hinting'); }
  river.el.addEventListener('pointerdown', doneHint);

  // ---- a new light ----
  function endParty() { if (party) { const id = star; root.classList.remove('ui-party'); party.remove(); party = star = null; if (id && S.selected === id) bus.select(null); engine.setLabels('auto'); engine.setInsets?.(null); } }
  function welcome(id, people) {
    const p = BY_ID.get(id); endParty();
    engine.setLabels('none'); engine.setInsets?.({top: 50, right: 0, bottom: Math.round(innerHeight * .46)});
    river.refresh(); if (river.year < NOW) river.show(NOW), engine.setYear(NOW);
    // Everyone above you arrives first, quietly. Then your light flies in, and whoever is beside you follows.
    const at = people.findIndex(n => n.id === id), after = people.slice(at + 1);
    people.slice(0, at).forEach(n => engine.addPerson(n, {fly: false}));
    Promise.resolve(engine.addPerson(p)).then(() => { after.forEach(n => engine.addPerson(n, {fly: false})); light(); });
    people.forEach(n => bus.emit('personAdded', n));
    if (S.sound) setTimeout(() => app.sound?.chime?.(p.gen), S.reduced ? 0 : 4100);
    party = h('section', {class: 'ui-welcome', role: 'dialog', 'aria-label': 'Welcome to the tree'}, h('h2', {tabindex: '-1'}, 'Welcome to the tree, ' + firstName(p)), h('p', null, youAre(id)), h('div', {class: 'ui-acts'}, relation(id, HOME) && btn('Trace my path to ' + heartName(HOME), () => openConnect(id, HOME), {icon: 'star', class: 'ui-main'}), add.saveBtn('ui-line'), btn('Add someone else', openAdd, {icon: 'plus', class: 'ui-line'}), btn('Done', () => { endParty(); go(id); })),
      h('p', {class: 'ui-mute', style: 'font-size:18px;max-width:46ch'}, store.remembers ? 'This stays on this device only, until you save a copy.' : 'This browser cannot remember it. Save a copy to keep it.'));
    const mine = party, name = h('div', {class: 'ui-newname', 'aria-hidden': 'true'}, pretty(p.name)); root.append(mine); root.classList.add('ui-party');
    // Once it has landed, the light gets the gold ring, everyone else steps back, and only this one name is shown.
    const room = () => ({top: 50, right: 0, bottom: Math.max(Math.round(innerHeight * .4), Math.round(innerHeight - mine.querySelector('h2').offsetTop + 20))}); engine.setInsets?.(room());
    function light() {
      if (party !== mine) return; star = id; mine.append(name); bus.select(id); engine.setInsets?.(room()); engine.flyTo(id, {duration: S.reduced ? 0 : 5, close: true});
      const follow = () => { if (party !== mine) return; const q = engine.screenPos(id), w = name.offsetWidth, x = Math.max(8, Math.min(innerWidth - w - 8, q.x - w / 2)); name.style.setProperty('--x', (q.x - x).toFixed(1) + 'px'); name.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (q.y + 38).toFixed(1) + 'px)'; name.classList.toggle('ui-on', q.visible); requestAnimationFrame(follow); }; follow();
    }
    setTimeout(() => party === mine && mine.querySelector('h2').focus({preventScroll: true}), S.reduced ? 0 : 4400);
  }

  // ---- modes and keys ----
  bus.on('mode', ({mode, from}) => {
    root.dataset.mode = mode;
    if (mode !== 'explore') { river.stop(); shut?.(); endParty(); panel.close(true); showing = null; trailBack = []; S.selected = null; seek(false); }
    else { if (from === 'film') river.show(NOW); else if (from === 'intro') river.show(engine.getYear?.() ?? NOW); setTimeout(showHint, 400); }
    if (mode === 'journeys') setTimeout(() => back.focus({preventScroll: true}), 50);
  });
  addEventListener('keydown', e => {
    if (e.target.closest?.('[aria-modal=true]') && !root.contains(e.target)) return; // the book or the maker is open on top
    const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range';
    if (S.mode === 'journeys' && e.key === 'Escape' && !e.defaultPrevented) return bus.setMode('explore');
    if (S.mode !== 'explore') return;
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); if (phone()) seek(true); search.input.focus(); }
    else if (e.key === 'Escape') { if (party) endParty(); else if (panel.name) panel.close(); else if (hint) doneHint(); else river.stop(); }
  });

  return {openBook: book, openPerson: go, openConnect, openAdd: canJoin ? openJoin : canKeep ? openAdd : () => {}, openList, openGifts: gifts && openGifts, openMaker: openMake, hasBook: HAS_BOOK, hasJourneys: HAS_JOURNEYS, close: () => panel.close(), river, copyHTML: store.copyHTML, buildPage: store.buildPage, surprise: () => openConnect(...(surprise() || []))};
}

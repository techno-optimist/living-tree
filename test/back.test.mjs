// The Back button of a phone: it closes one thing at a time, and never takes the reader away from a page that hosts the tree.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBack} from '../src/back.js';

// a small stand-in for a browser: steps in the history, and a stack of open things
function phone(o = {}) {
  const steps = [null, null], open = []; let at = 1, back;
  const go = d => { at = Math.max(0, Math.min(steps.length - 1, at + d)); if (at > 0) back.popped(); back.sync(); };
  const history = {get state() { return steps[at]; }, pushState(s) { if (o.refuse) throw new Error('not here'); steps.splice(++at, 9, s); }, back: () => go(-1)};
  back = createBack({history, open: () => open.length > 0, shut: () => open.pop(), ...o});
  return {open, steps, go, start(x) { open.push(x); back.sync(); }, close() { open.pop(); back.sync(); }, get at() { return at; }}; // at 0 the reader has left the tree
}

test('Back closes the top thing first, and leaves only when nothing is open', () => {
  const p = phone(); p.start('card'); p.start('photo'); assert.equal(p.steps.length, 3); // never more than one extra step
  p.go(-1); assert.deepEqual(p.open, ['card']); p.go(-1); assert.deepEqual(p.open, []); assert.equal(p.at, 1); p.go(-1); assert.equal(p.at, 0);
});
test('closing with the button on the screen takes the extra step away', () => {
  const p = phone(); for (let i = 0; i < 5; i++) { p.start('card'); p.close(); } assert.equal(p.at, 1); p.go(-1); assert.equal(p.at, 0);
});
test('forward opens nothing, and Back still works after it', () => {
  const p = phone(); p.start('card'); p.go(-1); p.go(1); assert.deepEqual(p.open, []); p.start('book'); p.go(-1); assert.deepEqual(p.open, []); assert.ok(p.at > 0);
});
test('inside another website the tree never goes back by itself', () => {
  let went = 0; const p = phone({framed: true}), go = p.go; p.start('card'); const at = p.at; p.close(); went = at - p.at; assert.equal(went, 0);
  p.start('book'); assert.equal(p.at, at); assert.equal(p.steps.length, 3); go(-1); assert.deepEqual(p.open, []); assert.equal(p.at, 1);
});
test('a browser that says no changes nothing', () => {
  const p = phone({refuse: true}); p.start('card'); p.close(); assert.equal(p.at, 1);
  const q = phone({ready: () => false}); q.start('card'); assert.equal(q.steps.length, 2); q.close(); assert.equal(q.at, 1);
  const none = createBack({history: {get state() { throw new Error('no'); }}, open: () => true, shut() {}}); none.sync(); none.popped();
});

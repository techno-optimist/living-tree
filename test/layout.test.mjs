// Where everyone stands in the drawing. The family is invented. Run with: node --test test/layout.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

// a village where everyone who marries comes from the same couple: four people in every generation, for twelve generations
const people = [{id: 'a', name: 'Ada Quill', birth: '1500', death: '1560', spouses: [{id: 'b'}]}, {id: 'b', name: 'Bram Quill', birth: '1500', death: '1560'}];
for (let g = 1; g <= 12; g++) for (let i = 0; i < 4; i++) people.push({id: 'g' + g + '-' + i, name: 'Person ' + g + ' ' + i, birth: String(1500 + g * 28 + i), death: String(1560 + g * 28), parents: g === 1 ? ['a', 'b'] : ['g' + (g - 1) + '-' + (i < 2 ? 0 : 1), 'g' + (g - 1) + '-' + (i < 2 ? 2 : 3)], spouses: [{id: 'g' + g + '-' + (i + 2) % 4}]});
globalThis.__TREE__ = {config: {heart: ['a', 'b'], now: 2026}, people};
const {buildLayout} = await import('../src/engine/layout.js'), L = buildLayout();

test('where relatives marry, nobody is counted twice and no limb swells', () => {
  for (const p of people.slice(2)) assert.ok(L.descN[L.idx.get(p.id)] <= people.length / 2 + 1, p.id + ' carries ' + L.descN[L.idx.get(p.id)]);
  assert.ok(Math.max(...L.limbs.filter(l => !l.rf).map(l => l.r1)) < .6);
});
test('everyone has a place, and every line is a real one', () => { assert.ok(L.pos.flat().every(Number.isFinite)); assert.ok(L.limbs.every(l => l.pts.flat().every(Number.isFinite))); });

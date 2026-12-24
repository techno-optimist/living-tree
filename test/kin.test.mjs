// How two people are related, in families where cousins marry. Everyone here is invented.
import test from 'node:test';
import assert from 'node:assert/strict';

// Ada and Bram had Cora and Dan. Cora married Eli. Dan's daughter Fay married Gus, who is Eli's grandson. Dan's granddaughter Lea married Ned, who is Gus's brother.
const p = (id, name, sex, parents = [], mates = []) => ({id, name, sex, birth: '1850', death: '1900', parents, spouses: mates.map(id => ({id}))});
globalThis.__TREE__ = {config: {heart: ['ada', 'bram']}, people: [p('ada', 'Ada Quill', 'F', [], ['bram']), p('bram', 'Bram Quill', 'M'), p('cora', 'Cora Quill', 'F', ['ada', 'bram'], ['eli']), p('dan', 'Dan Quill', 'M', ['ada', 'bram'], ['deb']), p('deb', 'Deb Tarn', 'F'), p('eli', 'Eli Moss', 'M'),
  p('hal', 'Hal Moss', 'M', ['eli', 'cora'], ['ivy']), p('ivy', 'Ivy Fenn', 'F'), p('gus', 'Gus Moss', 'M', ['hal', 'ivy']), p('jo', 'Jo Moss', 'F', ['hal', 'ivy']), p('fay', 'Fay Quill', 'F', ['dan', 'deb'], ['gus']), p('ned', 'Ned Moss', 'M', ['hal', 'ivy'], ['lea']), p('kit', 'Kit Quill', 'M', ['dan', 'deb']), p('lea', 'Lea Quill', 'F', ['kit'])]};
const {relation} = await import('../src/kin.js');

test('an aunt’s husband is an uncle by marriage, however many other ways round there are', () => {
  const r = relation('eli', 'fay'); assert.equal(r.text, 'uncle by marriage'); assert.deepEqual(r.path, ['eli', 'cora', r.path[2], 'dan', 'fay']); assert.equal(r.sentence, 'Eli Moss is Fay Quill’s uncle by marriage.'); assert.equal(r.blood, false);
});
test('when two people are related twice, both are said', () => {
  const r = relation('jo', 'lea'); assert.equal(r.text, 'sister-in-law and also 2nd cousin'); assert.equal(r.sentence, 'Jo Moss is Lea Quill’s sister-in-law and also 2nd cousin.'); assert.equal(relation('jo', 'fay').text, '1st cousin, once removed');
  assert.equal(relation('cora', 'fay').text, 'aunt'); assert.equal(relation('ada', 'fay').text, 'grandmother'); assert.match(relation('gus', 'fay').detail, /is also/);
});

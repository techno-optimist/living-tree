import test from 'node:test';
import assert from 'node:assert/strict';
import { silentWav, isApplePhone, createHum } from '../src/silent.js';

test('the silent recording is a whole, valid and truly silent WAV', () => {
  const b = silentWav(), v = new DataView(b.buffer), text = (a, z) => String.fromCharCode(...b.slice(a, z));
  assert.equal(text(0, 4), 'RIFF'); assert.equal(text(8, 16), 'WAVEfmt '); assert.equal(text(36, 40), 'data');
  assert.equal(v.getUint32(4, true), b.length - 8); assert.equal(v.getUint32(40, true), b.length - 44);
  assert.equal(v.getUint32(28, true), v.getUint32(24, true) * v.getUint16(32, true));
  assert.ok(b.slice(44).every(x => x === 128));
});

test('only iPhones and iPads need it', () => {
  assert.ok(isApplePhone({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)', platform: 'iPhone', maxTouchPoints: 5 }));
  assert.ok(isApplePhone({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }), 'an iPad that says it is a Mac');
  assert.ok(!isApplePhone({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 }));
  assert.ok(!isApplePhone({ userAgent: 'Mozilla/5.0 (Linux; Android 16)', platform: 'Linux armv8l', maxTouchPoints: 5 }));
  assert.ok(!isApplePhone(null));
  assert.doesNotThrow(() => createHum()(true));
});

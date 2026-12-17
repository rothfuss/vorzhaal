import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/engine/rng.js';

test('same seed gives same sequence', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});
test('different seeds differ', () => {
  assert.notEqual(createRng(1).next(), createRng(2).next());
});
test('state save and restore replays the sequence', () => {
  const r = createRng(7);
  for (let i = 0; i < 10; i++) r.next();
  const st = r.getState();
  const expect = Array.from({ length: 20 }, () => r.next());
  r.setState(st);
  assert.deepEqual(Array.from({ length: 20 }, () => r.next()), expect);
});
test('int is inclusive and in range; chance extremes', () => {
  const r = createRng(3);
  const seen = new Set();
  for (let i = 0; i < 2000; i++) { const v = r.int(1, 6); assert.ok(v >= 1 && v <= 6); seen.add(v); }
  assert.equal(seen.size, 6);
  assert.ok(Array.from({ length: 100 }, () => r.chance(100)).every(Boolean));
  assert.ok(Array.from({ length: 100 }, () => r.chance(0)).every((x) => !x));
});
test('shuffle keeps elements', () => {
  const r = createRng(9);
  assert.deepEqual(r.shuffle([1, 2, 3, 4, 5]).sort(), [1, 2, 3, 4, 5]);
});

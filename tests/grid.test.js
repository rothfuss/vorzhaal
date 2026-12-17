import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGrid, findPath, reachable, hasLineOfSight, walkableShare } from '../src/engine/grid.js';
import { validateMaps } from '../tools/validate-data.js';

const g = (rows) => parseGrid(rows);

test('parse rejects ragged rows and unknown tiles', () => {
  assert.throws(() => g(['...', '..']));
  assert.throws(() => g(['.?.']));
});
test('path goes around walls', () => {
  const grid = g(['P.#..', '..#..', '....E']);
  const r = findPath(grid, { x: 0, y: 0 }, { x: 4, y: 2 });
  assert.equal(r.cost, 6);
  assert.ok(r.path.every((p) => grid.rows[p.y][p.x] !== '#'));
});
test('rubble and shallow water cost 2', () => {
  const grid = g(['P.R.E']);
  assert.equal(findPath(grid, { x: 0, y: 0 }, { x: 4, y: 0 }).cost, 5);
});
test('deep water blocks; no path returns null', () => {
  assert.equal(findPath(g(['P~E']), { x: 0, y: 0 }, { x: 2, y: 0 }), null);
});
test('reachable respects the Step budget', () => {
  const r = reachable(g(['P....']), { x: 0, y: 0 }, 3);
  assert.equal(r.size, 4);
  assert.ok(!r.has('4,0'));
});
test('occupied tiles block movement', () => {
  const grid = g(['P.E']);
  assert.equal(findPath(grid, { x: 0, y: 0 }, { x: 2, y: 0 }, new Set(['1,0'])), null);
});
test('line of sight blocked by walls, not by trees', () => {
  assert.equal(hasLineOfSight(g(['P#E']), { x: 0, y: 0 }, { x: 2, y: 0 }), false);
  assert.equal(hasLineOfSight(g(['PTE']), { x: 0, y: 0 }, { x: 2, y: 0 }), true);
});
test('walkable share', () => {
  assert.equal(walkableShare(g(['P#', '#E'])), 0.5);
});
test('all authored combat maps pass validation', () => {
  const { count, errors } = validateMaps();
  assert.equal(count, 26);
  assert.deepEqual(errors, []);
});

import { validateDungeons } from '../tools/validate-data.js';
test('dungeon room graphs are connected and well formed', () => {
  const { count, errors } = validateDungeons();
  assert.ok(count >= 1);
  assert.deepEqual(errors, []);
});

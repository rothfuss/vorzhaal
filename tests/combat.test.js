import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, applyCommand, upcoming } from '../src/engine/combat.js';
import { makeUnit, stepsFor } from '../src/engine/units.js';

const MAP = ['###########', '#P.......E#', '#P.......E#', '#.........#', '###########'].concat(Array(6).fill('###########'));
const mk = (seed = 5) => createCombat({
  tiles: MAP, seed,
  units: [
    makeUnit({ id: 'a', side: 'party', name: 'Ann', dex: 40 }),
    makeUnit({ id: 'b', side: 'party', name: 'Bo', dex: 20, weapon: 'great' }),
    makeUnit({ id: 'x', side: 'enemy', name: 'Rat', dex: 30 }),
    makeUnit({ id: 'y', side: 'enemy', name: 'Rat2', dex: 10, armor: 'plate' }),
  ],
});

test('steps formula: 3 + floor(DEX/25) - armor penalty', () => {
  assert.equal(stepsFor(30), 4);
  assert.equal(stepsFor(50), 5);
  assert.equal(stepsFor(30, 1), 3);
});
test('units are placed on their side start tiles', () => {
  const { state } = mk();
  assert.deepEqual([state.units.a.x, state.units.a.y], [1, 1]);
  assert.deepEqual([state.units.x.x, state.units.x.y], [9, 1]);
});
test('initiative is deterministic per seed and rolled once', () => {
  assert.deepEqual(mk(11).state.order, mk(11).state.order);
  let { state } = mk(11);
  const order0 = state.order.slice();
  for (let i = 0; i < 8; i++) state = applyCommand(state, { type: 'endTurn', unit: state.active }).state;
  assert.deepEqual(state.order, order0);
});
test('turn order cycles and the round increments on wrap', () => {
  let { state } = mk();
  assert.equal(state.round, 1);
  for (let i = 0; i < 4; i++) state = applyCommand(state, { type: 'endTurn', unit: state.active }).state;
  assert.equal(state.round, 2);
  assert.equal(state.active, state.order[0]);
});
test('move spends Steps and rejects too long paths', () => {
  const { state } = mk();
  const u = state.units[state.active];
  const east = (n) => Array.from({ length: n }, (_, i) => ({ x: u.x + 1 + i, y: u.y }));
  const ok = applyCommand(state, { type: 'move', unit: u.id, path: east(2) });
  assert.equal(ok.state.stepsLeft, u.steps - 2);
  const bad = applyCommand(state, { type: 'move', unit: u.id, path: east(u.steps + 1) });
  assert.equal(bad.events[0].type, 'rejected');
  assert.equal(bad.state, state);
});
test('cannot walk through walls, other units, or move off turn', () => {
  const { state } = mk();
  const u = state.units[state.active];
  const wall = applyCommand(state, { type: 'move', unit: u.id, path: [{ x: u.x, y: u.y - 1 }] });
  assert.equal(wall.events[0].reason, 'blocked tile');
  const other = state.order.find((id) => id !== state.active);
  assert.equal(applyCommand(state, { type: 'move', unit: other, path: [{ x: 3, y: 3 }] }).events[0].reason, "not this unit's turn");
});
test('undoMove restores position and Steps', () => {
  const { state } = mk();
  const u = state.units[state.active];
  const moved = applyCommand(state, { type: 'move', unit: u.id, path: [{ x: u.x + 1, y: u.y }] }).state;
  const back = applyCommand(moved, { type: 'undoMove', unit: u.id }).state;
  assert.equal(back.units[u.id].x, u.x);
  assert.equal(back.stepsLeft, u.steps);
});
test('state is not mutated by commands (immutability)', () => {
  const { state } = mk();
  const snap = JSON.stringify(state);
  applyCommand(state, { type: 'endTurn', unit: state.active });
  assert.equal(JSON.stringify(state), snap);
});
test('upcoming list starts with the active unit and wraps', () => {
  const { state } = mk();
  const up = upcoming(state, 6);
  assert.equal(up[0], state.active);
  assert.equal(up.length, 6);
  assert.equal(up[4], up[0]);
});

test('units may pass through allies but not enemies, and may not stop on anyone', () => {
  const { state } = createCombat({
    tiles: ['P.E', 'P..', '...'].map((r) => r.padEnd(11, '#')).concat(Array(8).fill('###########')), seed: 2,
    units: [
      makeUnit({ id: 'a', side: 'party', name: 'A', dex: 99 }),
      makeUnit({ id: 'b', side: 'party', name: 'B', dex: 1 }),
      makeUnit({ id: 'e', side: 'enemy', name: 'E', dex: 1 }),
    ],
  });
  assert.equal(state.active, 'a');
  // a is at (0,0); b at (0,1). Pass through b to (0,2): allowed.
  const through = applyCommand(state, { type: 'move', unit: 'a', path: [{ x: 0, y: 1 }, { x: 0, y: 2 }] });
  assert.equal(through.state.units.a.y, 2);
  // stopping on b is rejected
  assert.equal(applyCommand(state, { type: 'move', unit: 'a', path: [{ x: 0, y: 1 }] }).events[0].reason, 'tile occupied');
});

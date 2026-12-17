import test from 'node:test';
import assert from 'node:assert/strict';
import { toHitPct, damage, evasion, critPct, maxHpFor } from '../src/engine/formulas.js';
import { createCombat, applyCommand } from '../src/engine/combat.js';
import { makeUnit } from '../src/engine/units.js';
import { autoBattle } from '../tools/simulate.js';
import { readFileSync } from 'node:fs';

const MAP = JSON.parse(readFileSync(new URL('../src/data/maps/03_plains_with_boulders.json', import.meta.url))).tiles;

test('to-hit formula and clamp (doc 14)', () => {
  assert.equal(toHitPct({ mastery: 1, attackerDex: 10, targetEvasion: 5 }), 66);
  assert.equal(toHitPct({ mastery: 1, attackerDex: 10, targetEvasion: 5, flank: true }), 76);
  assert.equal(toHitPct({ mastery: 15, attackerDex: 99, targetEvasion: 0 }), 95);
  assert.equal(toHitPct({ mastery: 1, attackerDex: 10, targetEvasion: 200 }), 5);
});
test('damage: stat, mastery, flank, crit, armor, minimum 1', () => {
  assert.equal(damage({ base: 10, stat: 10, mastery: 0 }), 10);
  assert.equal(damage({ base: 10, stat: 20, mastery: 0 }), 15);
  assert.equal(damage({ base: 10, stat: 10, mastery: 0, crit: true }), 20);
  assert.equal(damage({ base: 10, stat: 10, mastery: 0, flank: true }), 13);
  assert.equal(damage({ base: 3, armor: 50 }), 1);
});
test('evasion, crit and HP derived formulas', () => {
  assert.equal(evasion(10), 5);
  assert.equal(evasion(30), 15);
  assert.equal(critPct({ flank: true }), 15);
  assert.equal(maxHpFor(14, 1), 53); // matches the Warrior L1 row in doc 14
});

const duel = (seed) => createCombat({
  tiles: MAP, seed,
  units: [
    makeUnit({ id: 'a', side: 'party', name: 'A', dex: 40, hp: 30, weaponBase: 12, str: 14 }),
    makeUnit({ id: 'x', side: 'enemy', name: 'X', dex: 1, hp: 5, armor: 'light' }),
  ],
});

test('attack must be in range and on a living enemy', () => {
  const { state } = duel(1);
  const far = applyCommand(state, { type: 'attack', unit: 'a', target: 'x' });
  assert.equal(far.events[0].reason, 'out of range');
  assert.equal(applyCommand(state, { type: 'attack', unit: 'a', target: 'a' }).events[0].reason, 'invalid target');
});
test('a unit can act only once per turn', () => {
  let { state } = duel(1);
  state.units.x.x = state.units.a.x + 1; state.units.x.y = state.units.a.y;
  state.units.x.hp = 999;
  const r1 = applyCommand(state, { type: 'attack', unit: 'a', target: 'x' });
  const r2 = applyCommand(r1.state, { type: 'attack', unit: 'a', target: 'x' });
  assert.equal(r2.events[0].reason, 'already acted');
});
test('victory when all enemies are Downed; defeat is the party lost', () => {
  let { state } = duel(1);
  state.units.x.x = state.units.a.x + 1; state.units.x.y = state.units.a.y;
  state.units.x.hp = 1;
  let ended = null;
  for (let i = 0; i < 30 && !ended; i++) {
    const r = applyCommand(state, { type: 'attack', unit: 'a', target: 'x' });
    state = r.state;
    ended = r.events.find((e) => e.type === 'combatEnd');
    if (!ended) state = applyCommand(state, { type: 'endTurn', unit: 'a' }).state;
  }
  assert.equal(ended.result, 'victory');
  assert.equal(state.units.x.down, true);

  let s2 = duel(1).state;
  s2.units.a.hp = 1; s2.units.x.hp = 999; s2.units.a.x = 5; s2.units.a.y = 5; s2.units.x.x = 6; s2.units.x.y = 5;
  s2.active = 'x'; s2.units.x.weaponBase = 99; s2.units.x.mastery = 15; s2.units.x.dex = 99;
  let res = null;
  for (let i = 0; i < 40 && !res; i++) {
    const r = applyCommand(s2, { type: 'attack', unit: 'x', target: 'a' });
    s2 = r.state; res = r.events.find((e) => e.type === 'combatEnd');
    if (!res) { s2.active = 'x'; s2.acted = false; }
  }
  assert.equal(res.result, 'defeat');
});

const squad = () => [
  makeUnit({ id: 'p1', side: 'party', name: 'W', dex: 14, hp: 90, str: 16, weaponBase: 8, armor: 'heavy', armorReduction: 4 }),
  makeUnit({ id: 'p2', side: 'party', name: 'R', dex: 18, hp: 60, str: 12, weaponBase: 6, weapon: 'dagger' }),
  makeUnit({ id: 'e1', side: 'enemy', name: 'g', dex: 14, hp: 40, weaponBase: 5 }),
  makeUnit({ id: 'e2', side: 'enemy', name: 'g', dex: 12, hp: 40, weaponBase: 5 }),
  makeUnit({ id: 'e3', side: 'enemy', name: 'a', dex: 14, hp: 30, weaponBase: 6, range: 4, ai: 'archer' }),
];
test('AI battle finishes and replays identically from the same seed', () => {
  const a = autoBattle({ tiles: MAP, units: squad(), seed: 77 });
  const b = autoBattle({ tiles: MAP, units: squad(), seed: 77 });
  assert.ok(a.state.over, 'battle ended');
  assert.deepEqual(a.events, b.events);
  assert.equal(JSON.stringify(a.state), JSON.stringify(b.state));
});
test('different seeds can produce different fights', () => {
  const rs = new Set();
  for (let s = 1; s <= 12; s++) rs.add(autoBattle({ tiles: MAP, units: squad(), seed: s }).rounds);
  assert.ok(rs.size > 1);
});

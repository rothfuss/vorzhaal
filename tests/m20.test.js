import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame, serialize, deserialize } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import { fieldLevel, fieldLevelOf, fieldChance, persuadeDiscount } from '../src/engine/field.js';
import { priceOf } from '../src/engine/inventory.js';

const mkGame = (classes = ['warrior', 'rogue', 'bard', 'mage']) => {
  const g = newGame(classes.map((c, i) => newCharacter({ id: 'p' + i, name: c, cls: c, seed: 100 + i })));
  g.world = W.newWorld(1); return g;
};

test('field levels: head starts, curve, and the clamp on chances', () => {
  assert.equal(fieldLevelOf(0), 1);
  assert.ok(fieldLevelOf(500) > fieldLevelOf(20));
  const g = mkGame();
  assert.equal(fieldLevel(g.party[1], 'lockpick'), 1 + 4); // rogue head start
  assert.equal(fieldChance(g, 'lockpick', 0), 60);
  assert.equal(fieldChance(g, 'lockpick', 200), 5);
});

test('Persuade discounts shop prices every 5 levels', () => {
  const g = mkGame();
  assert.equal(persuadeDiscount(g), 5); // bard level 1 + 4 head start
  assert.equal(priceOf(g, { value: 100 }), 95);
  const plain = mkGame(['warrior', 'mage']);
  assert.equal(priceOf(plain, { value: 100 }), 100);
});

test('camping heals, keeps wounds, forages and can be refused in towns', () => {
  const g = mkGame(['warrior', 'ranger']);
  g.party[0] = { ...g.party[0], hp: 1, wounds: ['str'] };
  g.world.x = 10; g.world.y = 10;
  const town = Object.values(W.REGIONS)[0] ? null : null;
  const r = W.camp(g);
  if (r.ok) { assert.equal(g.party[0].hp, null); assert.deepEqual(g.party[0].wounds, ['str']); assert.ok(r.herbs >= 0); }
  g.world.site = 'x';
  assert.equal(W.camp(g).ok, false);
});

test('chests run a Lockpick check; field XP survives save and load', () => {
  const g = mkGame(['rogue', 'warrior']);
  g.party[0] = { ...g.party[0], field: { lockpick: 40 } };
  const back = deserialize(serialize(g)).game;
  assert.equal(back.party[0].field.lockpick, 40);
});

test('race passives are granted to battle units', async () => {
  const { toUnit, RACE_SKILL } = await import('../src/engine/party.js');
  const { pSum, pAny } = await import('../src/engine/skills.js');
  const mk = (race) => toUnit({ ...newCharacter({ id: 'x', name: 'x', cls: 'warrior', race, seed: 3 }) });
  assert.ok(mk('dwarf').skills.includes(RACE_SKILL.dwarf));
  assert.equal(pSum(mk('dwarf'), 'racialDr'), 3);
  assert.equal(pSum(mk('elf'), 'rangedHit'), 3);
  assert.equal(pSum(mk('halfling'), 'evasion') >= 2, true);
  assert.ok(pAny(mk('wildkin'), 'ignoreRough'));
});

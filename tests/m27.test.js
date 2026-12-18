import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame, masteryLevel } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import { fieldLevelOf } from '../src/engine/field.js';

const mkGame = () => { const g = newGame([newCharacter({ id: 'p0', name: 'A', cls: 'warrior', seed: 1 })]); g.world = W.newWorld(1); g.world.gold = 2000; return g; };

test('Training Tome adds weapon mastery XP; Field Manual adds field XP; both cost gold', () => {
  const g = mkGame();
  const r = W.buyTome(g, 'p0'); assert.ok(r.ok);
  assert.equal(g.world.gold, 2000 - W.TOME_PRICE);
  assert.equal(g.party[0].mastery[r.weapon], W.TOME_XP); assert.ok(masteryLevel(W.TOME_XP) > 1);
  assert.ok(W.buyManual(g, 'p0', 'lockpick').ok);
  assert.equal(g.party[0].field.lockpick, W.MANUAL_XP); assert.ok(fieldLevelOf(W.MANUAL_XP) > 1);
  assert.equal(W.buyManual(g, 'p0', 'nonsense').ok, false);
});

test('prices make potions a real sink', () => {
  assert.ok(W.POTION_PRICE.minor >= 100); assert.ok(W.POTION_PRICE.grand > W.POTION_PRICE.greater);
  const g = mkGame(); g.world.gold = 10;
  assert.equal(W.buyTome(g, 'p0').ok, false);
});

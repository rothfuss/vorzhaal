import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame, deserialize, serialize, skillCap } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';

const mkGame = () => {
  const g = newGame(['warrior', 'mage', 'cleric', 'ranger'].map((c, i) => newCharacter({ id: 'p' + i, name: c, cls: c, seed: 100 + i })));
  g.world = W.newWorld(1); return g;
};

test('a stone breaks through a level-15 skill of its family, and only that', () => {
  const g = mkGame();
  g.world.stones = { bulwark: 1, arcane: 1 };
  g.party[0] = { ...g.party[0], skills: [...g.party[0].skills, 'guard'], skillLv: { guard: 15 } };
  assert.equal(W.useStone(g, 'arcane', 'p0', 'guard').ok, false);
  assert.equal(skillCap(g.party[0], 'guard'), 15);
  assert.equal(W.useStone(g, 'bulwark', 'p0', 'guard').ok, true);
  assert.equal(skillCap(g.party[0], 'guard'), 20);
  assert.equal(g.world.stones.bulwark, 0);
  assert.equal(W.useStone(g, 'bulwark', 'p0', 'guard').ok, false);
});

test('stone refuses a skill below level 15', () => {
  const g = mkGame(); g.world.stones = { bulwark: 1 };
  g.party[0] = { ...g.party[0], skills: [...g.party[0].skills, 'guard'], skillLv: { guard: 9 } };
  assert.equal(W.useStone(g, 'bulwark', 'p0', 'guard').ok, false);
  assert.equal(g.world.stones.bulwark, 1);
});

test('shop sells one stone per region; gold is spent once', () => {
  const g = mkGame(); g.world.gold = 5000;
  assert.equal(W.buyStone(g, 'wild').ok, true);
  assert.equal(g.world.gold, 5000 - W.STONE_PRICE);
  assert.equal(W.buyStone(g, 'light').ok, false);
  assert.equal(g.world.stones.wild, 1);
});

test('trainer trials: a trial encounter, a stone on victory, once only', () => {
  const g = mkGame();
  assert.ok(W.trainersIn('dawnwatch').length === 1);
  const r = W.startTrial(g, 'old_guard'); assert.ok(r.ok);
  assert.equal(r.encounter.canFlee, false);
  const state = { units: {}, useXp: {}, over: 'victory' };
  for (const m of g.party) state.units[m.id] = { id: m.id, side: 'party', down: false, hp: 10, mp: 0, maxHp: 10, level: m.level };
  for (const f of W.foesFor(r.encounter)) state.units[f.id] = { ...f, side: 'enemy', down: true };
  const first = W.afterBattle(g, r.encounter, state);
  assert.ok(first.events.some((e) => e.type === 'stone' && e.family === 'bulwark'));
  assert.equal(g.world.stones.bulwark, 1);
  assert.equal(W.startTrial(g, 'old_guard').ok, false);
});

test('stones survive save and load', () => {
  const g = mkGame(); g.world.stones = { song: 2 };
  assert.equal(deserialize(serialize(g)).game.world.stones.song, 2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import * as R from '../src/engine/roster.js';

const fresh = () => { const g = A.newParty(); g.world = W.newWorld(1); return g; };
const chest = W.OVERWORLD.chests[0];

test('stepping on a hidden chest opens it once: gold plus a Fine+ item', () => {
  const g = fresh(); g.inventory = [];
  const [cx, cy] = chest.at; g.world.x = cx - 1; g.world.y = cy; g.world.sinceFight = 0;
  const g0 = g.world.gold, ev = W.step(g, 'right');
  const c = ev.find((e) => e.type === 'chest');
  assert.ok(c, JSON.stringify(ev.map((e) => e.type)));
  assert.equal(g.world.gold - g0 >= chest.gold, true); assert.equal(g.inventory.length, 1);
  assert.notEqual(g.inventory[0].rarity, 'common');
  g.world.x = cx; g.world.sinceFight = 0; W.step(g, 'left'); const again = W.step(g, 'right');
  assert.ok(!again.some((e) => e.type === 'chest'));
});

test('only an upgraded Sera reveals chests within 4 tiles', () => {
  const g = fresh(); g.world.x = chest.at[0]; g.world.y = chest.at[1] - 2;
  assert.equal(W.visibleChests(g).length, 0);
  R.recruit(g, 'sera'); const sera = [...g.party, ...g.reserve].find((m) => m.companion === 'sera');
  g.party = [...g.party.slice(0, 5), sera]; assert.equal(W.visibleChests(g).length, 0);
  sera.upgraded = true; assert.ok(W.visibleChests(g).some((c) => c.id === chest.id));
  g.world.y = chest.at[1] - 6; assert.ok(!W.visibleChests(g).some((c) => c.id === chest.id));
});

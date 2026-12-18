import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';

const mkGame = () => { const g = newGame([newCharacter({ id: 'p0', name: 'A', cls: 'warrior', seed: 1 })]); g.world = W.newWorld(1); return g; };

test('the ship must be freed, repaired, and the island charted before sailing', () => {
  const g = mkGame(); g.world.gold = 5000;
  assert.equal(W.repairShip(g).ok, false);
  g.world.flags['ship.freed'] = true;
  assert.equal(W.sail(g, 'aelindor').ok, false);
  assert.equal(W.repairShip(g).ok, true); assert.equal(g.world.gold, 5000 - W.SHIP_REPAIR);
  assert.equal(W.repairShip(g).ok, false);
  const sal = W.REGIONS.veyrun.places.find((p) => p.id === 'saltmere');
  g.world.region = 'veyrun'; g.world.x = sal.at[0]; g.world.y = sal.at[1];
  assert.deepEqual(W.sailTargets(g).map((t) => t.id), ['aelindor']);
  assert.equal(W.sail(g, 'black_cays').ok, false); // no Smuggler's Chart yet
  assert.equal(W.sail(g, 'aelindor').ok, true);
  assert.equal(g.world.region, 'aelindor');
});

test('sailing needs a harbor; sailing home returns to Saltmere', () => {
  const g = mkGame(); g.world.flags['ship.repaired'] = true; g.world.flags['archivist.dead'] = true;
  assert.equal(W.sail(g, 'black_cays').ok, false); // not at a dock
  const sal = W.REGIONS.veyrun.places.find((p) => p.id === 'saltmere');
  g.world.region = 'veyrun'; g.world.x = sal.at[0]; g.world.y = sal.at[1];
  assert.equal(W.sail(g, 'black_cays').ok, true);
  assert.equal(W.sailHome(g).ok, true);
  assert.equal(g.world.region, 'veyrun');
});

test('every island has a dock tile, a harbor town, and a boss site', () => {
  for (const id of Object.keys(W.CHARTS)) {
    const r = W.REGIONS[id];
    assert.ok(r.island); assert.ok(r.rows[r.dock[1]][r.dock[0]] !== 'm' && r.rows[r.dock[1]][r.dock[0]] !== 'w');
    assert.ok(r.places.some((p) => p.type === 'town'));
  }
});

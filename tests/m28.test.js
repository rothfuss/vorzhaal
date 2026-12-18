import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame, serialize, deserialize, migrate } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';

const mkGame = () => { const g = newGame([newCharacter({ id: 'p0', name: 'A', cls: 'warrior', seed: 1 })]); g.world = W.newWorld(1); return g; };

test('an old save missing newer fields loads and gets defaults', () => {
  const g = mkGame(); const raw = JSON.parse(serialize(g));
  for (const m of raw.party) { delete m.field; delete m.mastery; delete m.wounds; delete m.breakthrough; }
  delete raw.world.stones; delete raw.world.visited; delete raw.world.relics;
  const r = deserialize(JSON.stringify(raw));
  assert.ok(r.ok, r.reason);
  assert.deepEqual(r.game.party[0].field, {}); assert.deepEqual(r.game.world.stones, {}); assert.deepEqual(r.game.world.visited, []);
});

test('damaged and hostile saves are refused, never thrown', () => {
  for (const bad of ['', '{', 'null', '[]', '{"version":1}', '{"version":1,"party":[null]}', '{"version":1,"party":[{"id":"x","cls":"warrior","level":1,"sp":0,"skillLv":{"guard":"x"}}]}', JSON.stringify({ version: 1, party: [{ id: 1 }] })]) {
    const r = deserialize(bad); assert.equal(r.ok, false, bad);
  }
  assert.equal(deserialize('{"version":99,"party":[]}').ok, false);
});

test('a save pointing at an unknown region falls back to Greenmarch', () => {
  const g = mkGame(); g.world.region = 'atlantis'; g.world.x = 99; g.world.y = 99;
  const w = W.ensureWorld(g);
  assert.equal(w.region, 'greenmarch'); assert.ok(w.x < 40 && w.y < 40);
});

test('every region and the whole game survive a serialize round trip', () => {
  const g = mkGame();
  for (const id of Object.keys(W.REGIONS)) { g.world.region = id; const back = deserialize(serialize(g)); assert.ok(back.ok, id); assert.equal(back.game.world.region, id); }
  assert.ok(typeof migrate({}) === 'object');
});

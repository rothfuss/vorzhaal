import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import { spawnEnemy } from '../src/engine/bestiary.js';

const V = W.REGIONS.veyrun;

test('Veyrun data: every place has site data, every place is reachable, zone enemies exist', () => {
  for (const p of V.places) { assert.ok('TD'.includes(V.rows[p.at[1]][p.at[0]]), p.id); assert.ok(W.SITE_DATA[p.id], p.id); }
  const q = [V.start], seen = new Set([V.start.join()]);
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [x + dx, y + dy]; if (!seen.has(n.join()) && !'wm'.includes(V.rows[n[1]][n[0]])) { seen.add(n.join()); q.push(n); } } }
  for (const p of V.places) assert.ok(seen.has(p.at.join()), p.id);
  const ids = [...V.zones.flatMap((z) => z.table.flatMap((t) => t.enemies)), ...V.roamers.flatMap((r) => r.enemies), ...['sunken_chapel', 'fenwick_undercellars', 'serpents_reach', 'maelthras_lagoon'].flatMap((id) => W.SITE_DATA[id].fights.flatMap((f) => f.enemies))];
  for (const id of ids) assert.doesNotThrow(() => spawnEnemy(id, { uid: 'x', level: 5 }), id);
});

test('crossing the bridge both ways keeps the party, switches maps and brings Veyrun roamers to life', () => {
  const g = A.newParty(); g.world = W.newWorld(1); const w = g.world;
  w.flags['bridge.open'] = true; w.x = 23; w.y = 13;
  const ev = W.step(g, 'right'); assert.equal(ev[0].type, 'region');
  assert.equal(w.region, 'veyrun'); assert.equal(w.x, 2); assert.ok(w.roamers.some((r) => r.region === 'veyrun'));
  assert.equal(W.step(g, 'left')[0].type, 'region'); assert.equal(w.region, 'greenmarch'); assert.equal(w.x, 23);
});

test('Veyrun sites chain: Chapel, then Undercellars, then Reach, then the Lagoon needs the key', () => {
  const g = A.newParty(); g.world = W.newWorld(1);
  assert.equal(W.enterSite(g, 'fenwick_undercellars').ok, false);
  assert.equal(W.enterSite(g, 'maelthras_lagoon').ok, false);
  g.world.flags['sunken_chapel.cleared'] = true; assert.ok(W.enterSite(g, 'fenwick_undercellars').ok);
  g.world.flags['lagoon.key'] = true; assert.ok(W.enterSite(g, 'maelthras_lagoon').ok);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/engine/world.js';
import SITES from '../src/data/overworld/sites.json' with { type: 'json' };
import ENEMIES from '../src/data/enemies.json' with { type: 'json' };
import { readdirSync } from 'node:fs';

const BLOCK = new Set(['m', 'w']);
const maps = new Set(readdirSync(new URL('../src/data/maps/', import.meta.url)));

test('every region: shape, places reachable from the start, gates land on walkable tiles', () => {
  for (const [id, r] of Object.entries(W.REGIONS)) {
    assert.equal(r.rows.length, r.height, id); for (const row of r.rows) assert.equal(row.length, r.width, id);
    const at = (x, y) => r.rows[y]?.[x]; assert.ok(r.island || r.gates.length, id);
    const start = r.island ? r.dock : r.gates[0].at; const seen = new Set(), q = [start]; seen.add(start.join());
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, t = at(nx, ny);
        if (!t || BLOCK.has(t) || seen.has(nx + ',' + ny)) continue; seen.add(nx + ',' + ny); q.push([nx, ny]);
      }
    }
    for (const p of r.places) { assert.ok(seen.has(p.at.join()), `${id}:${p.id} unreachable`); assert.ok(SITES[p.id], `${p.id} missing from sites`); assert.equal(SITES[p.id].type === 'town' ? 'town' : 'dungeon', p.type); }
    for (const g of r.gates) {
      assert.equal(at(...g.at), 'G', `${id} gate tile`);
      if (g.to) { const dest = W.REGIONS[g.to.region]; assert.ok(dest, g.to.region); assert.ok(!BLOCK.has(dest.rows[g.to.at[1]][g.to.at[0]]), `${id} -> ${g.to.region} lands in rock`); }
    }
    for (const ch of Object.values(r.maps)) assert.ok(maps.has(ch), ch);
    for (const z of r.zones) for (const t of z.table) for (const e of t.enemies) assert.ok(ENEMIES.enemies[e], e);
    for (const c of r.chests) assert.ok(!BLOCK.has(at(...c.at)), `${id} chest ${c.id} in rock`);
  }
});

test('every site fight uses real enemies and maps; bosses are last', () => {
  for (const [id, s] of Object.entries(SITES)) {
    if (s.type !== 'site') continue;
    assert.ok(maps.has(s.map), id);
    for (const [i, f] of s.fights.entries()) {
      for (const e of f.enemies) assert.ok(ENEMIES.enemies[e] || ENEMIES.bosses[e], `${id}: ${e}`);
      if (f.boss) assert.equal(i, s.fights.length - 1, id);
    }
  }
});

test('the region chain is connected both ways from Greenmarch to Ashenmoor', () => {
  const reach = (from) => { const seen = new Set([from]), q = [from]; while (q.length) { const r = q.shift(); for (const g of W.REGIONS[r].gates.filter((x) => x.to)) if (!seen.has(g.to.region)) { seen.add(g.to.region); q.push(g.to.region); } } return seen; };
  assert.equal(reach('greenmarch').size, Object.values(W.REGIONS).filter((r) => !r.island).length);
  assert.equal(reach('ashenmoor').has('greenmarch'), true);
});

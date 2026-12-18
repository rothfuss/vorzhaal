import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import { spawnEnemy } from '../src/engine/bestiary.js';

const mkGame = () => { const g = newGame([newCharacter({ id: 'p0', name: 'A', cls: 'warrior', seed: 1 })]); g.world = W.newWorld(1); return g; };
const ALL = ['gravelmaw.dead', 'maelthra.dead', 'ignarax.dead', 'skathrel.dead', 'nyxiel.dead'];

test('the well opens only with the Ashen Key and all five Warden relics', () => {
  const g = mkGame();
  assert.equal(W.descend(g).ok, false);
  g.world.flags['ashen.key'] = true; ALL.slice(0, 4).forEach((f) => { g.world.flags[f] = true; });
  assert.equal(W.descend(g).ok, false);
  g.world.flags[ALL[4]] = true;
  assert.equal(W.descend(g).ok, true); assert.equal(g.world.region, 'hollow_deep');
  assert.equal(W.ascend(g).ok, true); assert.equal(g.world.region, 'greenmarch');
});

test('each relic removes one of Vorzhaal gimmicks', () => {
  const bare = spawnEnemy('vorzhaal', {}), full = spawnEnemy('vorzhaal', { relics: ['aegis', 'chalice', 'emberbrand', 'horn', 'lantern'] });
  assert.ok(bare.statuses.some((s) => s.id === 'plated')); assert.ok(!full.statuses.some((s) => s.id === 'plated'));
  assert.ok(bare.resist.includes('fire')); assert.ok(!full.resist.includes('fire'));
  const ph = (u, n) => u.phases.find((p) => p.name === n);
  assert.ok(ph(bare, 'Regenerating').statuses.length); assert.equal(ph(full, 'Regenerating').statuses.length, 0);
  assert.ok(ph(bare, 'Airborne').statuses.length); assert.equal(ph(full, 'Airborne').statuses.length, 0);
  assert.ok(ph(bare, 'Illusory').spawn.length); assert.equal(ph(full, 'Illusory').spawn.length, 0);
});

test('boss encounters carry the relics held; the epilogue tells what changed', () => {
  const g = mkGame(); g.world.flags['gravelmaw.dead'] = true; g.world.flags['skathrel.dead'] = true;
  g.world.siteStep = 2; const enc = W.siteEncounter(g.world, 'vorzhaal_throne');
  assert.deepEqual(enc.relics, ['aegis', 'horn']);
  g.world.flags['redtide.dead'] = true;
  const lines = W.epilogue(g);
  assert.ok(lines[0].includes('Vorzhaal')); assert.ok(lines.some((l) => l.startsWith('Greenmarch'))); assert.ok(lines.some((l) => l.includes('Black Cays')));
});

test('the Hollow Deep chain is gated: Sea needs Cindermaw, Throne needs the Lich Queen', () => {
  const g = mkGame();
  assert.equal(W.enterSite(g, 'hollow_sea').ok, false);
  assert.equal(W.enterSite(g, 'vorzhaal_throne').ok, false);
  g.world.flags['cindermaw.dead'] = true; assert.equal(W.enterSite(g, 'hollow_sea').ok, true);
});

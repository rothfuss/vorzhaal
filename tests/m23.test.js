import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';

const mkGame = () => { const g = newGame([newCharacter({ id: 'p0', name: 'A', cls: 'warrior', seed: 1 })]); g.world = W.newWorld(1); return g; };

test('Warden relics follow the general-dead flags', () => {
  const g = mkGame();
  assert.deepEqual(W.wardensHeld(g), []);
  g.world.flags['gravelmaw.dead'] = true; g.world.flags['maelthra.dead'] = true;
  assert.deepEqual(W.wardensHeld(g), ['aegis', 'chalice']);
});

test('Aegis of Roots reveals nearby hidden chests in Greenmarch', () => {
  const g = mkGame(); const c = W.regionOf(g.world).chests[0];
  g.world.x = c.at[0] + 6; g.world.y = c.at[1];
  assert.equal(W.visibleChests(g).length, 0);
  g.world.flags['gravelmaw.dead'] = true;
  assert.ok(W.visibleChests(g).some((q) => q.id === c.id));
});

test('Horn fast travel: needs the relic, a visited town, and a rest between uses', () => {
  const g = mkGame();
  assert.equal(W.fastTravel(g, 'oakenford').ok, false);
  g.world.flags['skathrel.dead'] = true;
  assert.equal(W.fastTravel(g, 'oakenford').ok, false); // not visited
  g.world.visited = ['oakenford', 'reedhaven'];
  assert.equal(W.fastTravel(g, 'reedhaven').ok, true);
  assert.equal(g.world.region, 'veyrun');
  assert.equal(W.fastTravel(g, 'oakenford').ok, false); // used
  g.world.x = 0; g.world.y = 0;
  W.camp(g);
  assert.equal(g.world.hornUsed, false);
  assert.equal(W.fastTravel(g, 'oakenford').ok, true);
  assert.equal(g.world.region, 'greenmarch');
});

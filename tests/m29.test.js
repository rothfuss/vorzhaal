import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import * as J from '../src/engine/journal.js';
import SITES from '../src/data/overworld/sites.json' with { type: 'json' };

const mkGame = () => { const g = newGame([newCharacter({ id: 'p0', name: 'A', cls: 'warrior', seed: 1 })]); g.world = W.newWorld(1); return g; };

test('every main step points at a real place whose done flag matches its site', () => {
  const g = mkGame();
  for (const s of J.mainSteps(g)) {
    assert.ok(s.region, s.at);
    const site = SITES[s.at]; assert.ok(site, s.at);
    if (site.type === 'site' && !['ship.repaired'].includes(s.flag)) assert.equal(site.done, s.flag, s.at);
  }
});

test('next step follows the flags in order and ends in a done state', () => {
  const g = mkGame();
  assert.equal(J.nextStep(g).place, 'Hollow Barrow');
  g.world.flags['barrow.cleared'] = true;
  assert.equal(J.nextStep(g).place, 'Whisperwood Grove');
  for (const s of J.mainSteps(g)) g.world.flags[s.flag] = true;
  assert.equal(J.nextStep(g).done, true);
  assert.equal(J.progress(g).done, J.progress(g).total);
});

test('side quests and notes report state', () => {
  const g = mkGame(); g.world.flags['sunken_chapel.cleared'] = true;
  const q = J.sideQuests(g).find((x) => x.id === 'V01'); assert.ok(q.ready);
  g.world.flags['gravelmaw.dead'] = true; g.world.stones = { song: 1 };
  const n = J.notes(g); assert.ok(n.relics.find((r) => r.name === 'Aegis of Roots').held); assert.deepEqual(n.stones, ['Stone of Song x1']);
  assert.equal(J.prologue().length, 3);
});

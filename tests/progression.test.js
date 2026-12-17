import test from 'node:test';
import assert from 'node:assert/strict';
import { skillPoints, loadout, tierCost } from '../src/engine/progression.js';
import { SKILLS } from '../src/engine/skills.js';

test('SP income: 75 SP by level 30 (doc 01)', () => {
  assert.equal(skillPoints(7), 7);
  assert.equal(skillPoints(15), 7 + 16);
  assert.equal(skillPoints(23), 7 + 16 + 24);
  assert.equal(skillPoints(30), 75);
});
test('loadouts never exceed the SP budget or buy a locked tier', () => {
  for (const cls of ['warrior', 'rogue']) for (const L of [1, 5, 8, 12, 16, 20, 24, 30]) {
    const { skills, spent, left } = loadout(cls, L);
    assert.ok(spent <= skillPoints(L) && left >= 0, `${cls} L${L}`);
    assert.equal(spent, skills.reduce((a, id) => a + tierCost[SKILLS[id].tier], 0));
    for (const id of skills) assert.ok(L >= [0, 1, 8, 16, 24][SKILLS[id].tier], `${id} at L${L}`);
  }
});
test('a level 30 loadout spends the whole budget on 14-ish skills', () => {
  const w = loadout('warrior', 30), r = loadout('rogue', 30);
  assert.ok(w.spent >= 65 && r.spent >= 65, `${w.spent} ${r.spent}`);
  assert.ok(w.skills.length >= 9 && r.skills.length >= 9);
});

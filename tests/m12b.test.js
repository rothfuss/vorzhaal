import test from 'node:test';
import assert from 'node:assert/strict';
import { ENRAGE_ROUND } from '../src/engine/combat.js';
import { planTurn } from '../src/engine/ai.js';
import { mk, arrange, hero, dummy, applyCommand } from './helpers.js';

test('enemies enrage from round 30: one event, multiplier grows each round', () => {
  let s = arrange(mk([hero('warrior', 'w', { level: 30 }), dummy('d')], 1), { w: [1, 1], d: [9, 9] }, 'w');
  s = { ...s, round: ENRAGE_ROUND - 1 };
  const events = [];
  for (let i = 0; i < 6; i++) { const r = applyCommand(s, { type: 'endTurn', unit: s.active }); s = r.state; events.push(...r.events); }
  assert.equal(events.filter((e) => e.type === 'enrage').length, 1);
  assert.ok(s.units.d.enrage > 1);
});

test('a healer plans a Raise on a Downed ally', () => {
  const c = hero('cleric', 'c', { level: 12 }), w = { ...hero('warrior', 'w'), hp: 0, down: true };
  const s = arrange(mk([c, w, dummy('d')], 5), { c: [3, 5], w: [4, 5], d: [9, 9] }, 'c');
  const cmds = planTurn(s);
  assert.ok(cmds.some((x) => x.type === 'cast' && x.target === 'w'), JSON.stringify(cmds));
});

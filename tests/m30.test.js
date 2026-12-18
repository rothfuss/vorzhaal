import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/engine/skills.js';
import { zocExtra } from '../src/engine/combat.js';
import { mk, arrange, hero, dummy, applyCommand } from './helpers.js';

const setup = (hSkills, dSkills = []) => arrange(mk([hero('rogue', 'h', { skills: hSkills }), dummy('d', { skills: dSkills })]), { h: [5, 5], d: [6, 5] }, 'h');

test('hold_the_line and deft_defense are live passives', () => {
  assert.ok(!SKILLS.hold_the_line.stub && SKILLS.hold_the_line.passive.zocPlus === 1);
  assert.ok(!SKILLS.deft_defense.stub && SKILLS.deft_defense.passive.zocReduce === 1);
});

test('leaving a foe adjacency costs +1; moving along it is free', () => {
  const s = setup([]);
  const z = zocExtra(s, s.units.h);
  assert.equal(z(5, 5, 4, 5), 1);
  assert.equal(z(5, 5, 5, 4), 1, 'diagonal-ish step off the foe still leaves adjacency');
  assert.equal(z(5, 4, 5, 3), 0, 'not adjacent to start: no penalty');
});

test('a move command is charged the penalty', () => {
  const s = setup([]);
  const before = s.stepsLeft;
  const r = applyCommand(s, { type: 'move', unit: 'h', path: [{ x: 4, y: 5 }] });
  assert.equal(before - r.state.stepsLeft, 2);
});

test('Hold the Line makes it +2; Deft Defense trims 1; both cancel to +1', () => {
  const s = setup([], ['hold_the_line']);
  assert.equal(zocExtra(s, s.units.h)(5, 5, 4, 5), 2);
  const s2 = setup(['deft_defense']);
  assert.equal(zocExtra(s2, s2.units.h)(5, 5, 4, 5), 0);
  const s3 = setup(['deft_defense'], ['hold_the_line']);
  assert.equal(zocExtra(s3, s3.units.h)(5, 5, 4, 5), 1);
});

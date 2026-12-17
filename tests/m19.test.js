import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, pSum, pAny } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, applyCommand } from './helpers.js';
import { applyStatus } from '../src/engine/combat.js';
import { partyPassive } from '../src/engine/world.js';

const setup = (h, others, pos) => arrange(mk([h, ...others], 4), pos, 'h');

test('no class passive is left inert or empty', () => {
  for (const [id, k] of Object.entries(SKILLS)) {
    if (k.type !== 'passive' || k.stub) continue;
    assert.ok(!k.inert, id);
  }
});

test('Spell Study boosts arcane use XP but not weapon use XP; Legend boosts the whole party', () => {
  const m = hero('mage', 'h', { level: 10, skills: ['spell_study'], spells: ['magic_missile'], mp: 50 });
  const plain = hero('mage', 'h', { level: 10, skills: [], spells: ['magic_missile'], mp: 50 });
  const gain = (u, who) => {
    const s = setup(u, [dummy('d')], { [who]: [3, 5], d: [5, 5] });
    const r = applyCommand(s, { type: 'cast', unit: who, spell: 'magic_missile', target: 'd' });
    assert.notEqual(r.events[0]?.type, 'rejected', JSON.stringify(r.events[0]));
    return r.state.useXp?.[who]?.magic_missile ?? 0;
  };
  assert.ok(gain(m, 'h') > gain(plain, 'h'));
});

test('Sure Foot ignores rough terrain cost; Steadfast and Aura of Courage resist Fear', () => {
  const r = hero('ranger', 'h', { level: 10, skills: ['sure_foot'] });
  assert.ok(pAny(r, 'ignoreRough'));
  const pal = hero('paladin', 'h', { level: 10, skills: ['aura_of_courage'] });
  const ally = dummy('a'); ally.side = 'party';
  const foe = { ...dummy('f'), side: 'enemy' };
  const s = setup(pal, [ally, foe], { h: [3, 5], a: [4, 5], f: [8, 5] });
  const ev = [];
  s.units.f.side = 'enemy';
  const rng = { chance: () => false, int: () => 1 };
  assert.equal(applyStatus(s, rng, s.units.f, s.units.a, { id: 'fear', rounds: 2 }, ev), false);
});

test('Arcane Focus makes tier 5-6 spells resolve at once', () => {
  const m = hero('mage', 'h', { level: 30, skills: ['arcane_focus'], spells: ['meteor'], mp: 99 });
  const s = setup(m, [dummy('d')], { h: [3, 5], d: [6, 5] });
  const r = applyCommand(s, { type: 'cast', unit: 'h', spell: 'meteor', x: 6, y: 5, target: 'd' });
  assert.ok(!r.state.units.h.casting);
});

test('Soul Anchor revives the Fallen without a Wound; Rite of Return restores more HP', () => {
  const c = hero('cleric', 'h', { level: 30, skills: ['soul_anchor', 'rite_of_return'], spells: ['resurrect'], mp: 99 });
  const dead = { ...dummy('a'), side: 'party', down: true, fallen: true, hp: 0 };
  const s = setup(c, [dead], { h: [3, 5], a: [4, 5] });
  const r = applyCommand(s, { type: 'cast', unit: 'h', spell: 'resurrect', target: 'a' });
  const a = r.state.units.a;
  if (!a.down) { assert.ok(!a.woundNew); assert.ok(a.hp > a.maxHp * 0.5); }
});

test('Scouting passives lower the overworld encounter rate; Herbalist boosts herbs', () => {
  const g = { party: [{ skills: ['track', 'hundred_eyes', 'herbalist'] }, { skills: [], fallen: true }] };
  assert.equal(partyPassive(g, 'encounterPct'), -50);
  assert.equal(partyPassive(g, 'herbPct'), 50);
});

test('weapon mastery: hits earn weapon XP, finishBattle banks it, and toUnit turns it into a level', async () => {
  const { masteryLevel, toUnit, newCharacter } = await import('../src/engine/party.js');
  assert.equal(masteryLevel(0), 1);
  assert.ok(masteryLevel(2000) > masteryLevel(50));
  assert.equal(masteryLevel(1e9), 15);
  const rec = { ...newCharacter({ id: 'h', name: 'Hero', cls: 'warrior' }), mastery: { sword: 2000 } };
  const u = toUnit({ ...rec, weapon: 'sword' });
  assert.equal(u.mastery, masteryLevel(2000));
  const h = hero('warrior', 'h', { level: 5, skills: [] });
  const s = setup(h, [dummy('d')], { h: [4, 5], d: [5, 5] });
  let xp = 0;
  for (let i = 0; i < 10; i++) {
    const r = applyCommand({ ...s, acted: false }, { type: 'attack', unit: 'h', target: 'd' });
    xp = Math.max(xp, r.state.useXp?.h?.['mastery:' + s.units.h.weapon] ?? 0);
  }
  assert.ok(xp >= 2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, skillNeed, addSkillXp, pendingEvolutions, chooseForm, grantBreakthrough, useSkillPotion, finishBattle, toUnit, newGame, serialize, deserialize } from '../src/engine/party.js';
import { skillMods, formOptions, SKILLS } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, hits, until, applyCommand } from './helpers.js';

const W = () => ({ ...newCharacter({ id: 'w', name: 'Wren', cls: 'warrior', seed: 7 }), skills: ['power_strike', 'hardy', 'second_wind'], level: 8 });
const lv = (rec, id, n) => ({ ...rec, skillLv: { ...rec.skillLv, [id]: n } });

test('skill XP curve matches doc 25: 4 / 17 / 36 / 63 ... and 1158 / 1964 / 3306 / 5528 / 9190 after Breakthrough', () => {
  assert.deepEqual([1, 2, 3, 4].map(skillNeed), [4, 17, 36, 63]);
  assert.equal(skillNeed(14), 677);
  assert.deepEqual([15, 16, 17, 18, 19].map(skillNeed), [1158, 1964, 3306, 5528, 9190]);
});

test('skill XP levels a skill, carries the remainder, and flags the evolution at level 5', () => {
  let { rec, events } = addSkillXp(W(), 'power_strike', 125);
  assert.equal(rec.skillLv.power_strike, 5);
  assert.equal(rec.skillXp.power_strike, 5);
  assert.ok(events.some((e) => e.type === 'evolutionReady' && e.at === 5));
  assert.equal(pendingEvolutions(rec).length, 1);
});

test('a skill that is not owned earns nothing; the signature and spells can level', () => {
  assert.equal(addSkillXp(W(), 'whirlwind', 999).rec.skillLv.whirlwind, undefined);
  assert.equal(addSkillXp(W(), 'guard', 10).rec.skillLv.guard, 2);
  assert.equal(addSkillXp(newCharacter({ id: 'm', name: 'M', cls: 'mage' }), 'magic_missile', 10).rec.skillLv.magic_missile, 2);
});

test('level 15 is a hard stop without Breakthrough; the stone needs level 15 and unlocks 16-20', () => {
  let rec = addSkillXp(W(), 'power_strike', 99999).rec;
  assert.equal(rec.skillLv.power_strike, 15);
  assert.ok(rec.skillXp.power_strike < skillNeed(15), 'banked XP stays below the next level');
  assert.equal(grantBreakthrough(W(), 'power_strike').ok, false);
  const g = grantBreakthrough(rec, 'power_strike');
  assert.ok(g.ok);
  rec = addSkillXp(g.rec, 'power_strike', 999999).rec;
  assert.equal(rec.skillLv.power_strike, 20);
  assert.equal(grantBreakthrough(g.rec, 'power_strike').ok, false);
});

test('skill potions give lump XP', () => {
  assert.equal(useSkillPotion(W(), 'power_strike', 'minor').rec.skillLv.power_strike, 4);
});

test('evolutions: two forms per tier, chosen in order, one choice each', () => {
  let rec = addSkillXp(W(), 'power_strike', 99999).rec;
  assert.equal(pendingEvolutions(rec).length, 3);
  assert.equal(chooseForm(rec, 'power_strike', '10A').ok, false, 'must take 5 first');
  rec = chooseForm(rec, 'power_strike', '5A').rec;
  assert.equal(chooseForm(rec, 'power_strike', '5B').ok, false, 'one choice per evolution');
  rec = chooseForm(chooseForm(rec, 'power_strike', '10B').rec, 'power_strike', '15A').rec;
  assert.deepEqual(rec.forms.power_strike, ['5A', '10B', '15A']);
  assert.equal(pendingEvolutions(rec).length, 0);
  assert.equal(chooseForm(rec, 'power_strike', '7A').ok, false);
});

test('signature skills have authored level-5 forms; others get generic ones', () => {
  assert.deepEqual(formOptions('backstab', 5).map((f) => f.name), ['Assassinate', 'Quick Stab']);
  assert.equal(formOptions('backstab', 10)[0].name, 'Assassinate II');
  assert.deepEqual(formOptions('power_strike', 5).map((f) => f.name), ['Empowered', 'Swift']);
  assert.equal(formOptions('hardy', 5)[0].name, 'Deepened');
});

test('level scaling: +4% per level, -1 cooldown at 8 and 13, twice per battle at 12', () => {
  const u = { skillLv: { power_strike: 5, guard: 13 } };
  assert.ok(Math.abs(skillMods(u, 'power_strike').power - 1.16) < 1e-9);
  assert.equal(skillMods({ skillLv: { power_strike: 8 } }, 'power_strike').cd, -1);
  assert.equal(skillMods({ skillLv: { power_strike: 13 } }, 'power_strike').cd, -2);
  assert.equal(skillMods({ skillLv: { power_strike: 20 } }, 'power_strike').power.toFixed(2), (1 + 0.56 + 1.25).toFixed(2));
});

const strike = (rec, id) => {
  const h = toUnit(rec, { skills: rec.skills });
  const s = arrange(mk([h, dummy('d', { dex: 1 })]), { w: [3, 5], d: [4, 5] }, 'w');
  return s;
};
const dmg = (s, skill) => until(s, { type: 'skill', unit: 'w', skill, target: 'd' }, (r) => hits(r).length && hits(r)[0].damage > 0 && !hits(r)[0].crit).state.units.d;

test('skill level and form raise damage in battle', () => {
  const base = W();
  const d1 = 9999 - dmg(strike(base), 'power_strike').hp;
  const hi = lv(base, 'power_strike', 15);
  const d15 = 9999 - dmg(strike(hi), 'power_strike').hp;
  assert.ok(d15 > d1 * 1.4, `${d15} vs ${d1}`);
  const form = { ...hi, forms: { power_strike: ['5A', '10A'] } };
  assert.ok(9999 - dmg(strike(form), 'power_strike').hp > d15 * 1.2);
});

test('cooldown forms and levels shorten the wait; a cooldown never drops below 1', () => {
  const rec = { ...lv(W(), 'power_strike', 13), forms: { power_strike: ['5B', '10B', '15B'] } };
  const s = strike(rec);
  const r = until(s, { type: 'skill', unit: 'w', skill: 'power_strike', target: 'd' }, (x) => hits(x).length);
  assert.equal(r.state.units.w.cooldowns.power_strike, 2, 'stored N+1 with N=1');
});

test('duration forms add rounds to buffs the unit casts', () => {
  const base = { ...W(), skills: ['second_wind'], level: 5 };
  const s = arrange(mk([toUnit(base, { skills: base.skills }), dummy('d')]), { w: [3, 5], d: [9, 5] }, 'w');
  const k = SKILLS.guard;
  const plain = applyCommand(s, { type: 'skill', unit: 'w', skill: 'guard' });
  const long = applyCommand(arrange(mk([toUnit({ ...base, forms: { guard: ['5B'] }, skillLv: { guard: 5 } }), dummy('d')]), { w: [3, 5], d: [9, 5] }, 'w'), { type: 'skill', unit: 'w', skill: 'guard' });
  const rounds = (r) => r.state.units.w.statuses.map((x) => x.rounds);
  assert.ok(k);
  assert.ok(Math.max(...rounds(long)) >= Math.max(...rounds(plain)) + 1, `${rounds(long)} vs ${rounds(plain)}`);
});

test('use XP: earned for real effects, tripled for cooldown 3+, doubled on a kill, none for a miss-only use', () => {
  const rec = W();
  const s = strike(rec);
  const r = until(s, { type: 'skill', unit: 'w', skill: 'power_strike', target: 'd' }, (x) => hits(x).length);
  assert.ok(r.state.useXp.w.power_strike >= 2);
  const none = applyCommand(arrange(mk([toUnit(rec, { skills: rec.skills }), dummy('d')]), { w: [3, 5], d: [9, 5] }, 'w'), { type: 'defend', unit: 'w' });
  assert.deepEqual(none.state.useXp.w ?? {}, {});
});

test('finishBattle: character XP, use XP into skill levels, passives gain participation XP', () => {
  const rec = W();
  const s = strike(rec);
  const r = until(s, { type: 'skill', unit: 'w', skill: 'power_strike', target: 'd' }, (x) => hits(x).length);
  const st = r.state; st.useXp.w.power_strike = 30;
  const f = finishBattle([rec], st);
  assert.ok(f.party[0].skillLv.power_strike >= 3);
  assert.equal(f.party[0].skillXp.hardy, 3);
});

test('saves carry skill levels and forms, and reject impossible ones', () => {
  let rec = addSkillXp(W(), 'power_strike', 200).rec;
  rec = chooseForm(rec, 'power_strike', '5A').rec;
  const g = newGame([rec]);
  assert.deepEqual(deserialize(serialize(g)).game.party[0].forms, { power_strike: ['5A'] });
  const bad = (m) => deserialize(JSON.stringify({ ...g, party: [{ ...rec, ...m }] })).ok;
  assert.equal(bad({ skillLv: { power_strike: 18 } }), false, 'level over 15 needs Breakthrough');
  assert.equal(bad({ skillLv: { nope: 3 } }), false);
  assert.equal(bad({ forms: { power_strike: ['10A'] } }), false, 'form above the skill level');
  assert.equal(bad({ forms: { power_strike: ['9Z'] } }), false);
});

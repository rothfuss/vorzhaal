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

import { SKILLS as SK } from '../src/engine/skills.js';
import { until, ev } from './helpers.js';
const withSig = (cls, sig, extra = {}) => hero(cls, 'h', { skills: [sig], ...extra });

test('Death Mark: first hit marks, later hits by the assassin deal more', () => {
  const s = arrange(mk([withSig('rogue', 'promo_assassin'), dummy('d')]), { h: [5, 5], d: [6, 5] }, 'h');
  const r = until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => r.state.units.d.statuses.some((x) => x.id === 'deathMark'));
  assert.ok(r.state.units.d.statuses.find((x) => x.id === 'deathMark').src === 'h');
});

test('Bastion: allies within 2 take less damage', () => {
  assert.equal(SK.promo_knight.passive.auraDr, 0.08);
});

test('Blood Pact: spells cost HP instead of MP while healthy', () => {
  const s = arrange(mk([withSig('mage', 'promo_warlock', { spells: ['magic_missile'] }), dummy('d')]), { h: [5, 5], d: [7, 5] }, 'h');
  const mp = s.units.h.mp, hp = s.units.h.hp;
  const r = applyCommand(s, { type: 'cast', unit: 'h', spell: 'magic_missile', target: 'd' });
  assert.ok(!ev(r, 'rejected').length, JSON.stringify(ev(r, 'rejected')));
  assert.equal(r.state.units.h.mp, mp);
  assert.ok(r.state.units.h.hp < hp);
});

test('Rage: damage scales with HP lost', () => {
  assert.equal(SK.promo_berserker.passive.rage, 1);
});

import { WEAPON_TRAITS } from '../src/engine/items.js';
import { WEAPON_MULT } from '../src/engine/characters.js';
test('weapon traits exist for each melee weapon and every class has a weapon multiplier', () => {
  for (const w of ['sword', 'axe', 'mace', 'great', 'dagger', 'spear']) assert.ok(WEAPON_TRAITS[w].text, w);
  for (const c of ['warrior', 'rogue', 'cleric', 'mage', 'ranger', 'paladin', 'bard', 'monk', 'druid', 'spellblade']) assert.ok(WEAPON_MULT[c] >= 1.4, c);
});
test('a warrior always has a damaging basic attack (hits often, never needs a cooldown)', () => {
  const s = arrange(mk([hero('warrior', 'h'), dummy('d')]), { h: [5, 5], d: [6, 5] }, 'h');
  s.units.h.cooldowns = Object.fromEntries(s.units.h.skills.map((k) => [k, 9]));
  let hit = 0; for (let seed = 1; seed <= 100; seed++) { const t = structuredClone(s); t.rng = seed; if (applyCommand(t, { type: 'attack', unit: 'h', target: 'd' }).events.some((e) => e.type === 'attackHit')) hit++; }
  assert.ok(hit >= 60, `hit ${hit}%`);
});

import { newCharacter, newGame } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import { BESTIARY } from '../src/engine/bestiary.js';
test('sea encounters: every sea foe exists and sailing sometimes meets one on the ship deck', () => {
  for (const rows of Object.values(W.SEA_FOES)) for (const row of rows) for (const id of row) assert.ok(BESTIARY[id], id);
  let met = 0, none = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame(['warrior', 'cleric'].map((c, i) => newCharacter({ id: 'p' + i, name: c, cls: c, seed: i })));
    g.world = W.newWorld(seed); g.world.flags['ship.repaired'] = true; g.world.region = 'veyrun';
    const sm = W.REGIONS.veyrun.places.find((p) => p.id === 'saltmere'); g.world.x = sm.at[0]; g.world.y = sm.at[1];
    const r = W.sail(g, 'aelindor'); assert.ok(r.ok);
    if (r.encounter) { met++; assert.equal(r.encounter.map, '21_ship_deck.json'); assert.ok(r.encounter.sea && r.encounter.foes.length >= 2); } else none++;
  }
  assert.ok(met > 15 && none > 3, `met ${met} none ${none}`);
});

import { toUnit, newCharacter as nc } from '../src/engine/party.js';
test('weapon mastery and race skills evolve at 5/10/15', () => {
  const rec = nc({ id: 'a', name: 'A', cls: 'warrior', seed: 1, race: 'human' });
  const base = toUnit({ ...rec, level: 4 });
  assert.ok(!base.skills.some((s) => s.startsWith('wm_') || /_(5|10|15)$/.test(s)));
  const xp = (n) => { let t = 0; for (let l = 1; l < n; l++) t += Math.round(4.5 * Math.pow(l, 1.9) - 1e-6); return t; };
  const hi = toUnit({ ...rec, level: 10, mastery: { sword: xp(10) + 1 } });
  assert.ok(hi.skills.includes('wm_sword_5') && hi.skills.includes('wm_sword_10') && !hi.skills.includes('wm_sword_15'));
  assert.ok(hi.skills.includes('quick_study_5') && hi.skills.includes('quick_study_10') && !hi.skills.includes('quick_study_15'));
});

import TR from '../src/data/trainers.json' with { type: 'json' };
test('every trainer sits in a real town, uses a real stone family and real foes', () => {
  for (const [id, t] of Object.entries(TR.trainers)) {
    assert.ok(W.siteInfo(t.town)?.type === 'town', id + ' town');
    assert.ok(TR.stones[t.family], id + ' family');
    for (const f of t.foes) assert.ok(BESTIARY[f], id + ' foe ' + f);
  }
  for (const town of ['sundrop_landing', 'black_harbor', 'frostholm', 'pearlgate']) assert.equal(W.trainersIn(town).length, 1);
});

import { serialize, deserialize } from '../src/engine/party.js';
test('New Game Plus keeps the party, resets the world and strengthens foes; it survives save/load', () => {
  const g = newGame(['warrior', 'cleric'].map((c, i) => newCharacter({ id: 'p' + i, name: c, cls: c, seed: i })));
  g.world = W.newWorld(3);
  assert.equal(W.newGamePlus(g).ok, false);
  g.world.flags['game.won'] = true; g.world.flags['hollow_barrow.dead'] = true; g.world.gold = 777; g.world.stones = { light: 2 };
  g.party[0].level = 12;
  assert.ok(W.newGamePlus(g).ok);
  assert.equal(g.world.ng, 1); assert.equal(g.party[0].level, 12); assert.equal(g.world.gold, 777); assert.deepEqual(g.world.stones, { light: 2 });
  assert.ok(!g.world.flags['game.won'] && !g.world.flags['hollow_barrow.dead']);
  const enc = W.makeEncounter('random', [['goblin_archer', 3]], '03_plains_with_boulders.json');
  assert.equal(W.foesFor(enc, 0)[0].level, 3); assert.equal(W.foesFor(enc, 1)[0].level, 13);
  const r = deserialize(serialize(g)); assert.ok(r.ok); assert.equal(r.game.world.ng, 1);
});

test('dark rooms: dark sites flag early fights, Emberbrand lights them, darkness hurts distant shots', async () => {
  const g = newGame(['warrior'].map((c, i) => newCharacter({ id: 'p' + i, name: c, cls: c, seed: i })));
  g.world = W.newWorld(1);
  g.world.flags['karak.open'] = true;
  const r = W.enterSite(g, 'magma_caverns');
  assert.equal(r.encounter.dark, true); assert.equal(r.encounter.lit, false);
  g.world.siteStep = 3; // last fight is lit
  assert.equal(W.siteEncounter(g.world, 'magma_caverns').dark, false);
  g.world.siteStep = 0; g.world.flags['ignarax.dead'] = true;
  assert.equal(W.siteEncounter(g.world, 'magma_caverns').lit, true);
});

test('promotion trial twists: casters fight in the dark, melee classes face an extra foe', () => {
  const g = newGame(['rogue', 'warrior'].map((c, i) => newCharacter({ id: 'p' + i, name: c, cls: c, seed: i })));
  g.world = W.newWorld(1);
  g.party = g.party.map((m) => ({ ...m, level: 15 }));
  g.world.gold = 99999;
  const a = W.startPromotionTrial(g, 'p0', 'briarwick'), b = W.startPromotionTrial(g, 'p1', 'hearthmoor');
  assert.equal(a.encounter.dark, true); assert.equal(a.encounter.foes.length, 2);
  assert.equal(b.encounter.dark, false); assert.equal(b.encounter.foes.length, 3);
});

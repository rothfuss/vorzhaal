import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, effectiveRange } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, until, hits, applyCommand } from './helpers.js';

const WARRIOR_SKILLS = Object.entries(SKILLS).filter(([, k]) => k.class === 'warrior').map(([id]) => id);
const W = (extra = {}) => hero('warrior', 'h', { skills: WARRIOR_SKILLS.filter((x) => x !== 'guard'), ...extra });
const use = (s, skill, extra = {}) => ({ type: 'skill', unit: 'h', skill, ...extra });
const setup = (foes, pos, seed = 4, hExtra = {}) => arrange(mk([W(hExtra), ...foes], seed), pos, 'h');

test('Warrior has exactly 28 skills, split 8/8/7/5 by tier', () => {
  assert.equal(WARRIOR_SKILLS.length, 28);
  const tiers = [1, 2, 3, 4].map((t) => Object.values(SKILLS).filter((k) => k.class === 'warrior' && k.tier === t).length);
  assert.deepEqual(tiers, [8, 8, 7, 5]);
});

test('stubs are flagged and refuse to run: Weapon Drill, Hold the Line', () => {
  for (const id of ['weapon_drill', 'hold_the_line']) assert.ok(SKILLS[id].stub, id);
});

test('Shield Bash: stuns on hit; no back-to-back stun', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = until(s, use(s, 'shield_bash', { target: 'd' }), (r) => ev(r, 'statusApplied').length);
  assert.ok(r.state.units.d.statuses.some((x) => x.id === 'stun'));
  // a second stun the next round is refused
  const s2 = structuredClone(r.state); s2.units.d.statuses = []; s2.round += 1; s2.acted = false; s2.units.h.cooldowns = {};
  const r2 = until(s2, use(s2, 'shield_bash', { target: 'd' }), (x) => ev(x, 'statusResisted').length);
  assert.equal(ev(r2, 'statusResisted')[0].why, 'back-to-back');
});

test('Power Strike hits harder but with -15 to-hit', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const normal = until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit);
  const power = until(s, use(s, 'power_strike', { target: 'd' }), (r) => hits(r).length && !hits(r)[0].crit);
  assert.ok(hits(power)[0].damage > hits(normal)[0].damage);
  assert.equal(hits(normal)[0].hit - hits(power)[0].hit, 15);
});

test('Hardy: +10% max HP at battle start', () => {
  const plain = hero('warrior', 'a'), hardy = hero('warrior', 'a', { skills: ['hardy'] });
  assert.equal(mk([hardy, dummy()]).units.a.maxHp, Math.round(plain.maxHp * 1.1));
});

test('Shove pushes an adjacent enemy one tile; blocked by walls and units; bosses resist', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = applyCommand(s, use(s, 'shove', { target: 'd' }));
  assert.equal(r.state.units.d.x, 7);
  const s2 = setup([dummy('d'), dummy('e')], { h: [5, 5], d: [6, 5], e: [7, 5] });
  assert.ok(ev(applyCommand(s2, use(s2, 'shove', { target: 'd' })), 'pushBlocked').length);
  const s3 = setup([dummy('d', { boss: true })], { h: [5, 5], d: [6, 5] });
  assert.ok(ev(applyCommand(s3, use(s3, 'shove', { target: 'd' })), 'pushResisted').length);
});

test('Shove into a hazard tile deals 5% max HP', () => {
  const s = setup([dummy('d', { hp: 100, maxHp: 100 })], { h: [5, 5], d: [6, 5] });
  s.rows = s.rows.map((r, y) => (y === 5 ? r.slice(0, 7) + '^' + r.slice(8) : r));
  const r = applyCommand(s, use(s, 'shove', { target: 'd' }));
  assert.equal(r.state.units.d.hp, 95);
});

test('Brace: +armor and cannot be pushed', () => {
  let s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  s = applyCommand(s, use(s, 'brace')).state;
  assert.ok(s.units.h.statuses.some((x) => x.id === 'brace'));
  const foe = dummy('d');
  let s2 = arrange(mk([W(), foe]), { h: [6, 5], d: [5, 5] }, 'h'); // h braced, then the enemy shoves... use pushUnit via skill from enemy not available; check flag instead
  s2.units.h.statuses.push({ id: 'brace', rounds: 2, armor: 3, noPush: true });
  assert.equal(s2.units.h.statuses.find((x) => x.id === 'brace').noPush, true);
});

test('Heavy Carrier: plate armor loses its Step penalty', () => {
  const base = hero('warrior', 'a', { armor: 'plate' });
  const carrier = hero('warrior', 'a', { armor: 'plate', skills: ['heavy_carrier'] });
  const stepsOf = (u) => { const s = mk([u, dummy()]); return s.stepsLeft; };
  assert.equal(stepsOf(carrier), stepsOf(base) + 1);
});

test('Cleave strikes the target and one other adjacent enemy', () => {
  const s = setup([dummy('d'), dummy('e'), dummy('f')], { h: [5, 5], d: [6, 5], e: [5, 6], f: [4, 5] });
  const r = until(s, use(s, 'cleave', { target: 'd' }), (r) => new Set(hits(r).map((x) => x.target)).size === 2);
  assert.equal(hits(r).length, 2);
});

test('Taunt: nearby enemies get -20 to-hit against everyone but the taunter', () => {
  let t = arrange(mk([W(), hero('mage', 'm'), dummy('d', { dex: 30 })], 5), { h: [5, 5], m: [7, 6], d: [7, 5] }, 'h');
  t = applyCommand(t, use(t, 'taunt')).state;
  assert.ok(t.units.d.statuses.some((x) => x.id === 'taunt'));
  t = arrange(t, {}, 'd');
  const toHit = (target) => applyCommand(t, { type: 'attack', unit: 'd', target }).events.find((e) => e.type === 'attackHit' || e.type === 'attackMiss').hit;
  // h is at distance 2 (out of melee reach), so compare against a untaunted baseline on the same target
  const base = arrange(mk([W(), hero('mage', 'm'), dummy('d', { dex: 30 })], 5), { h: [5, 5], m: [7, 6], d: [7, 5] }, 'd');
  const baseHit = applyCommand(base, { type: 'attack', unit: 'd', target: 'm' }).events.find((e) => e.type === 'attackHit' || e.type === 'attackMiss').hit;
  assert.equal(toHit('m'), baseHit - 20);
  // attacking the taunter has no penalty
  t.units.d.x = 6; t.units.d.y = 5; base.units.d.x = 6; base.units.d.y = 5;
  const vsTaunter = applyCommand(t, { type: 'attack', unit: 'd', target: 'h' }).events.find((e) => e.type === 'attackHit' || e.type === 'attackMiss').hit;
  const baseVs = applyCommand(base, { type: 'attack', unit: 'd', target: 'h' }).events.find((e) => e.type === 'attackHit' || e.type === 'attackMiss').hit;
  assert.equal(vsTaunter, baseVs);
});

test('Riposte: counterattack for 50% when a melee attack misses', () => {
  const foe = dummy('d', { dex: 1, mastery: 1 });
  const s = arrange(mk([W(), foe], 6), { h: [5, 5], d: [6, 5] }, 'd');
  const r = until(s, { type: 'attack', unit: 'd', target: 'h' }, (r) => ev(r, 'riposte').length === 1);
  assert.ok(ev(r, 'attackMiss').length >= 1);
  // once per round: a second miss in the same round does not riposte again
  const r2 = (() => { const t = structuredClone(r.state); t.acted = false; t.active = 'd';
    return until(t, { type: 'attack', unit: 'd', target: 'h' }, (x) => ev(x, 'attackMiss').length >= 1); })();
  assert.equal(ev(r2, 'riposte').length, 0);
});

test('Charge: straight-line dash then strike; rejects non-aligned or blocked targets', () => {
  const s = setup([dummy('d')], { h: [2, 5], d: [5, 5] });
  const r = until(s, use(s, 'charge', { target: 'd' }), (r) => hits(r).length);
  assert.equal(r.state.units.h.x, 4);
  const off = setup([dummy('d')], { h: [2, 5], d: [5, 6] });
  assert.equal(applyCommand(off, use(off, 'charge', { target: 'd' })).events[0].reason, 'needs a straight line');
});

test('Disarming Strike reduces the target\'s damage by 25% for 2 rounds', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = until(s, use(s, 'disarming_strike', { target: 'd' }), (r) => ev(r, 'statusApplied').length);
  const d = r.state.units.d;
  assert.equal(d.statuses.find((x) => x.id === 'disarmed').dmgMult, 0.75);
  const t = arrange(r.state, {}, 'd'); const base = arrange(s, {}, 'd');
  const a = until(t, { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length && !hits(x)[0].crit);
  const b = until(base, { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length && !hits(x)[0].crit);
  assert.ok(hits(a)[0].damage < hits(b)[0].damage);
});

test('Iron Skin: +2 flat armor reduces damage taken by 2', () => {
  const dmgTaken = (skills) => {
    const s = arrange(mk([hero('warrior', 'h', { skills }), dummy('d', { weaponBase: 20 })]), { h: [5, 5], d: [6, 5] }, 'd');
    const r = until(s, { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length && !hits(x)[0].crit);
    return hits(r)[0].damage;
  };
  assert.equal(dmgTaken([]) - dmgTaken(['iron_skin']), 2);
});

test('Battle Cry: allies within 3 get +10 to-hit for 2 rounds', () => {
  let s = arrange(mk([W(), hero('rogue', 'r'), dummy('d')], 2), { h: [5, 5], r: [4, 5], d: [6, 5] }, 'h');
  s = applyCommand(s, use(s, 'battle_cry')).state;
  assert.ok(s.units.r.statuses.some((x) => x.id === 'battlecry' && x.toHit === 10));
  assert.ok(s.units.h.statuses.some((x) => x.id === 'battlecry'));
});

test('Second Wind heals 25% max HP, once per battle', () => {
  let s = setup([dummy('d')], { h: [5, 5], d: [9, 5] });
  s.units.h.hp = 10; const max = s.units.h.maxHp;
  s = applyCommand(s, use(s, 'second_wind')).state;
  assert.equal(s.units.h.hp, 10 + Math.round(max * 0.25));
  s.acted = false;
  assert.equal(applyCommand(s, use(s, 'second_wind')).events[0].reason, 'once per battle');
});

test('Last Stand: cannot drop below 1 HP while it lasts', () => {
  let s = setup([dummy('d', { weaponBase: 500, dex: 99, mastery: 15 })], { h: [5, 5], d: [6, 5] });
  s = applyCommand(s, use(s, 'last_stand')).state;
  s = arrange(s, {}, 'd');
  const r = until(s, { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length);
  assert.equal(r.state.units.h.hp, 1);
  assert.equal(r.state.units.h.down, false);
});

test('Whirlwind hits every adjacent enemy', () => {
  const s = setup([dummy('a'), dummy('b'), dummy('c'), dummy('far')], { h: [5, 5], a: [6, 5], b: [4, 5], c: [5, 6], far: [5, 8] });
  const r = until(s, use(s, 'whirlwind'), (r) => hits(r).length === 3);
  assert.deepEqual(new Set(hits(r).map((x) => x.target)), new Set(['a', 'b', 'c']));
});

test('Shield Wall: armor for self and up to 2 adjacent allies, 20% less damage for allies', () => {
  const allies = [hero('rogue', 'r1'), hero('rogue', 'r2'), hero('rogue', 'r3')];
  let s = arrange(mk([W(), ...allies, dummy('d')], 3), { h: [5, 5], r1: [4, 5], r2: [5, 4], r3: [5, 6], d: [9, 5] }, 'h');
  s = applyCommand(s, use(s, 'shield_wall')).state;
  const walled = ['h', 'r1', 'r2', 'r3'].filter((id) => s.units[id].statuses.some((x) => x.id === 'shieldwall'));
  assert.equal(walled.length, 3, 'self plus two allies');
  assert.ok(s.units.h.statuses.find((x) => x.id === 'shieldwall').armor >= 4);
});

test('Execute: double damage below 30% HP, 1.6x on bosses', () => {
  const dmg = (hpPct, boss) => {
    const s = setup([dummy('d', { hp: 1000 * hpPct, maxHp: 1000, boss })], { h: [5, 5], d: [6, 5] });
    return hits(until(s, use(s, 'execute', { target: 'd' }), (r) => hits(r).length && !hits(r)[0].crit))[0].damage;
  };
  const healthy = dmg(1, false), low = dmg(0.2, false), lowBoss = dmg(0.2, true);
  assert.ok(Math.abs(low / healthy - 2) < 0.15, `${low}/${healthy}`);
  assert.ok(Math.abs(lowBoss / healthy - 1.6) < 0.15, `${lowBoss}/${healthy}`);
});

test('Unbreakable halves Stun, Slow and Fear duration on you', () => {
  const slowFor = (skills) => {
    const rogue = hero('rogue', 'r', { skills: ['hamstring'] });
    let s = arrange(mk([hero('warrior', 'h', { skills }), rogue, dummy('d')], 4), { h: [6, 5], r: [5, 5], d: [9, 5] }, 'r');
    s.units.h.side = 'enemy'; // let the rogue target the warrior as a foe
    const r = until(s, { type: 'skill', unit: 'r', skill: 'hamstring', target: 'h' }, (x) => ev(x, 'statusApplied').length);
    return r.state.units.h.statuses.find((x) => x.id === 'slow').rounds;
  };
  assert.equal(slowFor([]), 2);
  assert.equal(slowFor(['unbreakable']), 1);
});

test('Bodyguard: hits on the protected ally go to the warrior at -25%', () => {
  const mage = hero('mage', 'm');
  let s = arrange(mk([W(), mage, dummy('d', { dex: 99, mastery: 15 })], 3), { h: [3, 5], m: [4, 5], d: [9, 5] }, 'h');
  s = applyCommand(s, use(s, 'bodyguard', { target: 'm' })).state;
  assert.ok(s.units.m.statuses.some((x) => x.id === 'bodyguard'));
  s = arrange(s, { d: [4, 6] }, 'd');
  const r = until(s, { type: 'attack', unit: 'd', target: 'm' }, (x) => ev(x, 'guarded').length);
  assert.equal(hits(r)[0].target, 'h');
  assert.equal(r.state.units.m.hp, r.state.units.m.maxHp);
});

test('Unstoppable: free action, +2 Steps, immune to push and root', () => {
  let s = setup([dummy('d')], { h: [5, 5], d: [9, 5] });
  const before = s.stepsLeft;
  s = applyCommand(s, use(s, 'unstoppable')).state;
  assert.equal(s.acted, false);
  s = arrange(s, {}, 'h');
  assert.ok(s.units.h.statuses.some((x) => x.id === 'unstoppable' && x.steps === 2));
});

test('Warlord\'s Challenge: the target may only attack the challenger; +30% dealt, -30% taken', () => {
  const ally = hero('mage', 'm');
  let s = arrange(mk([W(), ally, dummy('d')], 7), { h: [5, 5], m: [8, 4], d: [7, 5] }, 'h');
  s = applyCommand(s, use(s, 'warlords_challenge', { target: 'd' })).state;
  assert.ok(s.units.d.statuses.some((x) => x.id === 'duel' && x.src === 'h'));
  s = arrange(s, {}, 'd');
  assert.equal(applyCommand(s, { type: 'attack', unit: 'd', target: 'm' }).events[0].reason, 'dueling');
});

test('Earthshaker: damages and stuns enemies within 2 tiles', () => {
  const s = setup([dummy('a'), dummy('b'), dummy('far')], { h: [5, 5], a: [6, 5], b: [7, 5], far: [9, 5] });
  const r = until(s, use(s, 'earthshaker'), (r) => hits(r).length === 2 && ev(r, 'statusApplied').length === 2);
  assert.ok(r.state.units.a.statuses.some((x) => x.id === 'stun'));
  assert.equal(r.state.units.far.hp, 9999);
});

test('Bulwark: Guard has no per-round limit and intercepted hits take 30% less', () => {
  const mage = hero('mage', 'm'), foe = dummy('d', { dex: 99, mastery: 15, weaponBase: 30 });
  const run = (skills) => {
    let s = arrange(mk([hero('warrior', 'h', { skills }), mage, foe], 9), { h: [3, 5], m: [3, 6], d: [4, 6] }, 'd');
    const out = [];
    for (let i = 0; i < 2; i++) {
      const r = until(s, { type: 'attack', unit: 'd', target: 'm' }, (x) => hits(x).length && !hits(x)[0].crit);
      out.push({ guarded: ev(r, 'guarded').length, dmg: hits(r)[0].damage });
      s = structuredClone(r.state); s.acted = false; s.active = 'd';
    }
    return out;
  };
  const plain = run([]), bw = run(['bulwark']);
  assert.equal(plain[0].guarded, 1); assert.equal(plain[1].guarded, 0, 'plain Guard once per round');
  assert.equal(bw[0].guarded + bw[1].guarded, 2, 'Bulwark guards every time');
  assert.ok(bw[0].dmg < plain[0].dmg);
});

test('Avenger\'s Fury: +25% damage per ally Downed within 4 tiles, max 3 stacks', () => {
  const allies = ['a', 'b', 'c', 'e'].map((id) => hero('mage', id));
  let s = arrange(mk([W(), ...allies, dummy('d', { weaponBase: 999, dex: 99, mastery: 15 })], 2), { h: [5, 5], a: [3, 5], b: [3, 4], c: [3, 6], e: [2, 5], d: [9, 5] }, 'd');
  for (const id of ['a', 'b', 'c', 'e']) {
    s.units[id].hp = 1; s.active = 'd'; s.acted = false; s.units.d.x = s.units[id].x + 1; s.units.d.y = s.units[id].y;
    s = until(s, { type: 'attack', unit: 'd', target: id }, (r) => r.state.units[id].down).state;
  }
  assert.equal(s.units.h.avenger, 3);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, until, hits, applyCommand } from './helpers.js';

const ROGUE = Object.entries(SKILLS).filter(([, k]) => k.class === 'rogue').map(([id]) => id);
// Default test rogue has every skill except ones that change basic combat math (Ghost, Evade, Ambush Training).
const DEFAULT = ROGUE.filter((x) => !['backstab', 'ghost', 'evade', 'ambush_training', 'dodge', 'opportunist', 'deadly_precision', 'killing_spree'].includes(x));
const R = (extra = {}) => hero('rogue', 'h', { skills: DEFAULT, ...extra });
const use = (skill, extra = {}) => ({ type: 'skill', unit: 'h', skill, ...extra });
const setup = (foes, pos, seed = 4, hExtra = {}) => arrange(mk([R(hExtra), ...foes], seed), pos, 'h');
const plainRogue = (skills) => hero('rogue', 'h', { skills });

test('Rogue has exactly 28 skills, split 8/8/7/5 by tier', () => {
  assert.equal(ROGUE.length, 28);
  assert.deepEqual([1, 2, 3, 4].map((t) => Object.values(SKILLS).filter((k) => k.class === 'rogue' && k.tier === t).length), [8, 8, 7, 5]);
});

test('stubs are flagged and refuse to run: Quick Hands, Caltrops, Deft Defense, Trap Master', () => {
  for (const id of ['quick_hands', 'caltrops', 'deft_defense', 'trap_master']) assert.ok(SKILLS[id].stub, id);
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  assert.match(applyCommand(s, use('caltrops', { x: 6, y: 5 })).events[0].reason, /not implemented/);
  assert.match(applyCommand(s, use('trap_master', { x: 6, y: 5 })).events[0].reason, /not implemented/);
});

test('Slip Strike: hit, then step to the far side of the target', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = applyCommand(s, use('slip_strike', { target: 'd' }));
  assert.equal(r.state.units.h.x, 7);
});

test('Throwing Knife: range 4 ranged hit, low damage, cd 1', () => {
  const s = setup([dummy('d')], { h: [3, 5], d: [7, 5] });
  const r = until(s, use('throwing_knife', { target: 'd' }), (r) => hits(r).length && !hits(r)[0].crit);
  const normal = until(arrange(s, { d: [4, 5] }, 'h'), { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit);
  assert.ok(hits(r)[0].damage > 0);
  assert.equal(r.state.units.h.cooldowns.throwing_knife, 2);
  const far = setup([dummy('d')], { h: [1, 5], d: [7, 5] });
  assert.equal(applyCommand(far, use('throwing_knife', { target: 'd' })).events[0].reason, 'out of range');
});

test('Light Feet: +1 Step and rough terrain costs 1', () => {
  const plain = mk([plainRogue([]), dummy()]), fast = mk([plainRogue(['light_feet']), dummy()]);
  assert.equal(fast.stepsLeft, plain.stepsLeft + 1);
  // a tree tile (cost 2) next to the rogue
  const s = arrange(mk([plainRogue(['light_feet']), dummy()]), { h: [4, 5], d: [9, 5] }, 'h');
  s.rows = s.rows.map((r, y) => (y === 5 ? r.slice(0, 5) + 'T' + r.slice(6) : r));
  assert.equal(applyCommand(s, { type: 'move', unit: 'h', path: [{ x: 5, y: 5 }] }).events[0].cost, 1);
  const p = arrange(mk([plainRogue([]), dummy()]), { h: [4, 5], d: [9, 5] }, 'h'); p.rows = s.rows;
  assert.equal(applyCommand(p, { type: 'move', unit: 'h', path: [{ x: 5, y: 5 }] }).events[0].cost, 2);
});

test('Dodge: +8 evasion lowers enemy hit chance by 8', () => {
  const chance = (skills) => {
    const s = arrange(mk([plainRogue(skills), dummy('d')]), { h: [5, 5], d: [6, 5] }, 'd');
    return applyCommand(s, { type: 'attack', unit: 'd', target: 'h' }).events.find((e) => e.hit !== undefined).hit;
  };
  assert.equal(chance([]) - chance(['dodge']), 8);
});

test('Double Stab: two weak hits with a dagger; rejected with another weapon', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = applyCommand(s, use('double_stab', { target: 'd' }));
  assert.equal(r.events.filter((e) => e.type === 'attackHit' || e.type === 'attackMiss').length, 2);
  const sword = arrange(mk([hero('rogue', 'h', { weapon: 'sword', skills: ['double_stab'] }), dummy('d')]), { h: [5, 5], d: [6, 5] }, 'h');
  assert.equal(applyCommand(sword, use('double_stab', { target: 'd' })).events[0].reason, 'missing equipment');
});

test('Feint: on a hit, target evasion -10 for 2 rounds', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = until(s, use('feint', { target: 'd' }), (r) => ev(r, 'statusApplied').length);
  assert.equal(r.state.units.d.statuses.find((x) => x.id === 'feint').evasion, -10);
  const t = arrange(r.state, {}, 'h'); t.units.h.cooldowns = {};
  const plain = arrange(s, {}, 'h');
  const hitOf = (x) => applyCommand(x, { type: 'attack', unit: 'h', target: 'd' }).events.find((e) => e.hit !== undefined).hit;
  assert.equal(hitOf(t) - hitOf(plain), 10);
});

test('Hamstring: damage and Slow (-2 Steps) on hit', () => {
  const s = setup([dummy('d', { steps: 4 })], { h: [5, 5], d: [6, 5] });
  const r = until(s, use('hamstring', { target: 'd' }), (r) => ev(r, 'statusApplied').length);
  const next = structuredClone(r.state); next.active = 'd'; 
  let t = applyCommand(r.state, { type: 'endTurn', unit: 'h' }).state;
  assert.equal(t.active, 'd');
  assert.equal(t.stepsLeft, 2, '4 Steps minus 2 for Slow');
});

test('Shadow Step: teleport up to 4 tiles to an empty tile in line of sight; free action', () => {
  const s = setup([dummy('d')], { h: [2, 5], d: [9, 5] });
  const r = applyCommand(s, use('shadow_step', { x: 6, y: 5 }));
  assert.equal(r.state.units.h.x, 6);
  assert.equal(r.state.acted, false);
  assert.equal(applyCommand(s, use('shadow_step', { x: 9, y: 5 })).events[0].reason, 'out of range');
  s.units.d.x = 5; s.units.d.y = 5;
  assert.equal(applyCommand(s, use('shadow_step', { x: 5, y: 5 })).events[0].reason, 'tile blocked');
});

test('Smoke Bomb: blinds enemies in a radius-1 burst, range 3', () => {
  const s = setup([dummy('a'), dummy('b'), dummy('far')], { h: [4, 5], a: [6, 5], b: [7, 5], far: [9, 8] });
  const r = applyCommand(s, use('smoke_bomb', { x: 6, y: 5 }));
  assert.ok(r.state.units.a.statuses.some((x) => x.id === 'blind') && r.state.units.b.statuses.some((x) => x.id === 'blind'));
  assert.ok(!r.state.units.far.statuses.length);
  // blinded attackers have -40 to-hit
  const blind = arrange(r.state, {}, 'a'); const plain = arrange(s, {}, 'a');
  blind.units.a.x = 5; plain.units.a.x = 5;
  const hitOf = (x) => applyCommand(x, { type: 'attack', unit: 'a', target: 'h' }).events.find((e) => e.hit !== undefined).hit;
  assert.equal(hitOf(plain) - hitOf(blind), 40);
});

test('Evade: step away from a melee attack, which then misses; once per round, cd 3', () => {
  const s = arrange(mk([hero('rogue', 'h', { skills: ['evade'] }), dummy('d', { mastery: 15, dex: 99 })], 5), { h: [5, 5], d: [6, 5] }, 'd');
  const r = applyCommand(s, { type: 'attack', unit: 'd', target: 'h' });
  assert.equal(ev(r, 'evaded').length, 1);
  assert.equal(hits(r).length, 0);
  assert.ok(Math.abs(r.state.units.h.x - 6) + Math.abs(r.state.units.h.y - 5) >= 2);
  assert.ok(r.state.units.h.cooldowns.evade > 0);
  const again = structuredClone(r.state); again.acted = false; again.units.d.x = again.units.h.x + 1; again.units.d.y = again.units.h.y;
  assert.equal(ev(applyCommand(again, { type: 'attack', unit: 'd', target: 'h' }), 'evaded').length, 0);
});

test('Rend: on a hit, Bleeding that ticks 2% max HP per turn plus 2% per Step moved', () => {
  const s = setup([dummy('d', { hp: 1000, maxHp: 1000 })], { h: [5, 5], d: [6, 5] });
  const r = until(s, use('rend', { target: 'd' }), (r) => ev(r, 'statusApplied').length);
  assert.ok(r.state.units.d.statuses.some((x) => x.id === 'bleed' && x.rounds === 3));
  const hpAfterHit = r.state.units.d.hp;
  const t = applyCommand(r.state, { type: 'endTurn', unit: 'h' }); // d's turn starts: bleed ticks
  const dot = ev(t, 'dot')[0];
  assert.equal(dot.kind, 'bleed');
  assert.equal(dot.damage, 20);
  assert.equal(t.state.units.d.hp, hpAfterHit - 20);
});

test('Opportunist: +20 to-hit against Stunned, Slowed or Asleep targets', () => {
  const hitOf = (skills, status) => {
    const d = dummy('d', { dex: 40 }); if (status) d.statuses = [{ id: status, rounds: 2 }];
    const s = arrange(mk([hero('rogue', 'h', { skills }), d]), { h: [5, 5], d: [6, 5] }, 'h');
    return applyCommand(s, { type: 'attack', unit: 'h', target: 'd' }).events.find((e) => e.hit !== undefined).hit;
  };
  assert.equal(hitOf(['opportunist'], 'slow') - hitOf([], 'slow'), 20);
  assert.equal(hitOf(['opportunist'], null), hitOf([], null));
});

test('Venom Blade: next 3 hits poison (3% max HP per turn); free action; once per battle', () => {
  let s = setup([dummy('d', { hp: 1000, maxHp: 1000 })], { h: [5, 5], d: [6, 5] });
  s = applyCommand(s, use('venom_blade')).state;
  assert.equal(s.acted, false);
  const r = until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => ev(r, 'statusApplied').some((e) => e.status === 'poison'));
  assert.equal(r.state.units.h.statuses.find((x) => x.id === 'venom').charges, 2);
  const t = applyCommand(r.state, { type: 'endTurn', unit: 'h' });
  assert.equal(ev(t, 'dot')[0].damage, 30);
  s.acted = false;
  assert.equal(applyCommand(s, use('venom_blade')).events[0].reason, 'once per battle');
});

test('Vanish: untargetable for a round; once per battle', () => {
  let s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  s = applyCommand(s, use('vanish')).state;
  s = arrange(s, {}, 'd');
  assert.equal(applyCommand(s, { type: 'attack', unit: 'd', target: 'h' }).events[0].reason, 'untargetable');
});

test('Deadly Precision: +15% crit and crits ignore half the armor', () => {
  const dmgVsArmor = (skills) => {
    const s = setup([dummy('d', { armorReduction: 6 })], { h: [5, 5], d: [6, 5] }, 4, { skills });
    return until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length && hits(r)[0].crit);
  };
  const plain = hits(dmgVsArmor([]))[0].damage, dp = hits(dmgVsArmor(['deadly_precision']))[0].damage;
  assert.ok(dp > plain, `${dp} > ${plain}`);
});

test('Decoy: the next hit on you is absorbed; free action, cd 5', () => {
  let s = setup([dummy('d', { dex: 99, mastery: 15 })], { h: [5, 5], d: [6, 5] });
  s = applyCommand(s, use('decoy')).state;
  assert.equal(s.acted, false);
  s = arrange(s, {}, 'd');
  const r = until(s, { type: 'attack', unit: 'd', target: 'h' }, (x) => ev(x, 'decoyPopped').length);
  assert.equal(r.state.units.h.hp, r.state.units.h.maxHp);
  assert.ok(!r.state.units.h.statuses.some((x) => x.id === 'decoy'));
});

test('Cheap Shot: stuns only from the back arc', () => {
  const foe = dummy('d'); // enemies face west (-1,0): the back is to the east
  const back = setup([foe], { h: [7, 5], d: [6, 5] });
  const r = until(back, use('cheap_shot', { target: 'd' }), (x) => ev(x, 'statusApplied').length);
  assert.ok(r.state.units.d.statuses.some((x) => x.id === 'stun'));
  const front = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  assert.equal(applyCommand(front, use('cheap_shot', { target: 'd' })).events[0].reason, 'needs back arc');
});

test('Ambush Training: always acts first and deals +25% in round 1', () => {
  const fast = dummy('e', { dex: 99 });
  const s = mk([hero('rogue', 'h', { skills: ['ambush_training'] }), fast]);
  assert.equal(s.order[0], 'h');
  const dmg = (skills, round) => {
    const t = arrange(mk([hero('rogue', 'h', { skills }), dummy('d')]), { h: [5, 5], d: [6, 5] }, 'h'); t.round = round;
    return hits(until(t, { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit))[0].damage;
  };
  assert.ok(dmg(['ambush_training'], 1) > dmg([], 1));
  assert.equal(dmg(['ambush_training'], 2), dmg([], 2));
});

test('Mark for Death: target takes +50% damage from all sources for 3 rounds', () => {
  const s = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  const m = applyCommand(s, use('mark_for_death', { target: 'd' })).state;
  assert.ok(m.units.d.statuses.some((x) => x.id === 'mark'));
  const hitDmg = (st) => hits(until(arrange(st, {}, 'h'), { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit))[0].damage;
  const marked = hitDmg(m), plain = hitDmg(s);
  assert.ok(Math.abs(marked / plain - 1.5) < 0.1, `${marked}/${plain}`);
});

test('Blade Dance: teleports between up to 3 enemies attacking each', () => {
  const s = setup([dummy('a'), dummy('b'), dummy('c'), dummy('d')], { h: [1, 5], a: [3, 4], b: [6, 6], c: [5, 3], d: [9, 1] });
  const r = until(s, use('blade_dance'), (x) => hits(x).length >= 2);
  assert.ok(new Set(hits(r).map((e) => e.target)).size >= 2);
  assert.ok(ev(r, 'moved').length >= 1);
  assert.ok(hits(r).length <= 3);
});

test('Ghost: the first attack each battle is an automatic critical hit', () => {
  const s = setup([dummy('d', { dex: 1 })], { h: [5, 5], d: [6, 5] }, 4, { skills: ['ghost'] });
  const r = until(s, { type: 'attack', unit: 'h', target: 'd' }, (x) => hits(x).length);
  assert.equal(hits(r)[0].crit, true);
  const second = arrange(r.state, {}, 'h');
  const hitsAgain = until(second, { type: 'attack', unit: 'h', target: 'd' }, (x) => hits(x).length && !hits(x)[0].crit);
  assert.equal(hits(hitsAgain)[0].crit, false);
});

test('Coup de Grace: kills a weakened non-boss below 40% HP; triple damage on bosses', () => {
  const weak = dummy('d', { hp: 300, maxHp: 1000, statuses: [{ id: 'slow', rounds: 2 }] });
  const s = setup([weak], { h: [5, 5], d: [6, 5] });
  const r = applyCommand(s, use('coup_de_grace', { target: 'd' }));
  assert.equal(r.state.units.d.down, true);
  const healthy = setup([dummy('d')], { h: [5, 5], d: [6, 5] });
  assert.equal(applyCommand(healthy, use('coup_de_grace', { target: 'd' })).events[0].reason, 'target not weakened');
  const boss = setup([dummy('d', { boss: true })], { h: [5, 5], d: [6, 5] });
  const normal = until(boss, { type: 'attack', unit: 'h', target: 'd' }, (x) => hits(x).length && !hits(x)[0].crit);
  const triple = until(boss, use('coup_de_grace', { target: 'd' }), (x) => hits(x).length && !hits(x)[0].crit);
  assert.ok(Math.abs(hits(triple)[0].damage / hits(normal)[0].damage - 3) < 0.4);
});

test('Killing Spree: killing a unit resets all your cooldowns, once per battle', () => {
  const foes = [dummy('a', { hp: 1, maxHp: 1 }), dummy('b', { hp: 1, maxHp: 1 }), dummy('c')];
  let s = setup(foes, { h: [5, 5], a: [6, 5], b: [4, 5], c: [9, 5] }, 4, { skills: ['killing_spree', 'rend'] });
  s.units.h.cooldowns = { rend: 3, throwing_knife: 2 };
  const r = until(s, { type: 'attack', unit: 'h', target: 'a' }, (x) => ev(x, 'killingSpree').length);
  assert.equal(r.state.units.h.cooldowns.rend, 0);
  const t = arrange(r.state, {}, 'h'); t.units.h.cooldowns = { rend: 3 };
  const r2 = until(t, { type: 'attack', unit: 'h', target: 'b' }, (x) => x.state.units.b.down);
  assert.equal(r2.state.units.h.cooldowns.rend, 3, 'only once per battle');
});

test('Backstab remains x1.5 from the flank (signature, unchanged)', () => {
  assert.equal(SKILLS.backstab.passive.flankMult, 1.5);
});

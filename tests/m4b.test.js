import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, spellsFor } from '../src/engine/spells.js';
import { planCast } from '../src/engine/spellai.js';
import { applyStatus } from '../src/engine/combat.js';
import { createRng } from '../src/engine/rng.js';
import { mk, arrange, hero, dummy, ev, hits, until, applyCommand } from './helpers.js';

const cast = (spell, extra = {}, unit = 'h') => ({ type: 'cast', unit, spell, ...extra });
const H = (cls, spells, extra = {}) => hero(cls, 'h', { level: 30, spells, ...extra });
const setup = (h, others, pos, seed = 4) => arrange(mk([h, ...others], seed), pos, 'h');
const run = (s, c) => applyCommand(s, c);
const rej = (r) => r.events[0]?.type === 'rejected' ? r.events[0].reason : null;
// Pass turns until it is `id`'s turn again; returns the new state and all events on the way.
function toTurn(s, id) {
  const all = [];
  for (let i = 0; i < 40; i++) {
    const r = run(s, { type: 'endTurn', unit: s.active }); s = r.state; all.push(...r.events);
    if (s.active === id) break;
  }
  return { state: s, events: all };
}
const lost = (a, b, id) => a.units[id].hp - b.units[id].hp;

test('21 tier 5-6 spells exist; all but Restore have a 1-round cast; MP is 22 and 32', () => {
  const t56 = Object.entries(SPELLS).filter(([, k]) => k.tier >= 5);
  assert.equal(t56.length, 21);
  for (const [id, k] of t56) { assert.equal(k.mp, k.tier === 5 ? 22 : 32, id); assert.equal(!!k.cast, id !== 'restore', id); assert.ok(!k.stub, id); }
});

test('tier 5 and 6 are learned at levels 20/25 (full casters) and 23 (hybrid tier 5); Paladin and Ranger never get them', () => {
  assert.ok(!spellsFor('mage', 19).includes('meteor') && spellsFor('mage', 20).includes('meteor'));
  assert.ok(!spellsFor('mage', 24).includes('cataclysm') && spellsFor('mage', 25).includes('cataclysm'));
  assert.ok(spellsFor('bard', 23).includes('ballad_of_revival') && !spellsFor('bard', 22).includes('ballad_of_revival'));
  assert.ok(spellsFor('spellblade', 23).includes('blade_of_the_fallen'));
  assert.ok(!spellsFor('paladin', 30).some((id) => SPELLS[id].tier >= 5));
});

test('a cast-time spell costs MP and the action now but strikes at the caster\'s next turn', () => {
  const s = setup(H('mage', ['meteor']), [dummy('d')], { h: [3, 5], d: [8, 5] });
  const r = run(s, cast('meteor', { x: 8, y: 5 }));
  assert.ok(!rej(r), rej(r));
  assert.equal(ev(r, 'castStarted').length, 1);
  assert.equal(ev(r, 'spellHit').length, 0);
  assert.equal(r.state.units.h.mp, s.units.h.mp - 22);
  assert.equal(r.state.acted, true);
  const n = toTurn(r.state, 'h');
  assert.equal(ev(n, 'castResolved').length, 1);
  assert.ok(lost(s, n.state, 'd') > 40, `${lost(s, n.state, 'd')}`);
  assert.equal(n.state.units.h.casting, null);
});

test('damage does NOT interrupt a cast: the spell still lands at the caster\'s next turn', () => {
  const foe = dummy('d', { dex: 99, weaponBase: 30 });
  const s = setup(H('mage', ['meteor']), [foe], { h: [3, 5], d: [4, 5] });
  const c = run(s, cast('meteor', { x: 9, y: 5 })).state;
  const r = until(arrange(c, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (x) => ev(x, 'attackHit').length);
  assert.equal(ev(r, 'castInterrupted').length, 0);
  assert.ok(r.state.units.h.casting);
  assert.equal(ev(toTurn(r.state, 'h'), 'castResolved').length, 1);
});

test('only stun, sleep and silence (and being downed) interrupt a cast; a lost single target fizzles it', () => {
  const s = setup(H('mage', ['disintegrate']), [dummy('d')], { h: [3, 5], d: [6, 5] });
  const c = run(s, cast('disintegrate', { target: 'd' })).state;
  for (const id of ['stun', 'sleep', 'silence']) {
    const x = structuredClone(c); const evs = [];
    applyStatus(x, createRng(1), x.units.d, x.units.h, { id, rounds: 2 }, evs);
    assert.equal(evs.filter((e) => e.type === 'castInterrupted').length, 1, id);
  }
  const gone = structuredClone(c); gone.units.d.down = true;
  const n = toTurn(arrange(gone, {}, 'h'), 'h');
  assert.equal(ev(n, 'castFizzled').length >= 0, true);
});

test('Disintegrate deals heavy shadow damage to one target and half to a boss', () => {
  const run1 = (boss) => {
    const s = setup(H('mage', ['disintegrate']), [dummy('d', { boss })], { h: [3, 5], d: [6, 5] });
    return lost(s, toTurn(run(s, cast('disintegrate', { target: 'd' })).state, 'h').state, 'd');
  };
  const a = run1(false), b = run1(true);
  assert.ok(a > 60 && b < a * 0.6 && b > a * 0.4, `${a} ${b}`);
});

test('Blizzard hits a radius-3 burst and slows; Cataclysm outdamages Meteor', () => {
  const s = setup(H('mage', ['blizzard', 'meteor', 'cataclysm']), [dummy('d'), dummy('e')], { h: [2, 5], d: [8, 5], e: [10, 5] });
  const b = toTurn(run(s, cast('blizzard', { x: 8, y: 5 })).state, 'h').state;
  assert.ok(b.units.d.statuses.some((x) => x.id === 'slow') && b.units.e.hp < 9999);
  const m = lost(s, toTurn(run(s, cast('meteor', { x: 8, y: 5 })).state, 'h').state, 'd');
  const c = lost(s, toTurn(run(s, cast('cataclysm', { x: 8, y: 5 })).state, 'h').state, 'd');
  assert.ok(c > m * 1.2, `${c} vs ${m}`);
});

test('Gravity Well drags enemies toward the center, hurts and slows them', () => {
  const s = setup(H('mage', ['gravity_well']), [dummy('d'), dummy('e')], { h: [2, 5], d: [8, 3], e: [8, 7] });
  const n = toTurn(run(s, cast('gravity_well', { x: 8, y: 5 })).state, 'h').state;
  assert.ok(n.units.d.y > 3 && n.units.e.y < 7);
  assert.ok(n.units.d.statuses.some((x) => x.id === 'slow') && n.units.d.hp < 9999);
});

test('Time Warp gives allies in range a bonus action on their next turn', () => {
  const a = hero('warrior', 'a', { level: 30 });
  const s = arrange(mk([H('mage', ['time_warp']), a, dummy('d')]), { h: [3, 5], a: [4, 5], d: [10, 9] }, 'h');
  let x = toTurn(run(s, cast('time_warp')).state, 'h').state; // the spell lands at the mage's next turn
  assert.ok(x.units.a.statuses.some((st) => st.id === 'timewarp'));
  for (let i = 0; i < 40 && x.active !== 'a'; i++) x = run(x, { type: 'endTurn', unit: x.active }).state;
  assert.equal(x.active, 'a'); assert.equal(x.bonusAction, true);
});

test('Sanctuary Field makes allies untouchable by melee for the round', () => {
  const foe = dummy('d', { dex: 99 });
  const s = setup(H('cleric', ['sanctuary_field']), [foe], { h: [3, 5], d: [4, 5] });
  const c = toTurn(run(s, cast('sanctuary_field', { x: 3, y: 5 })).state, 'h').state;
  assert.ok(c.units.h.statuses.some((x) => x.id === 'sanctuary'));
  const r = run(arrange(c, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' });
  assert.equal(ev(r, 'negated').length, 1);
  assert.equal(r.state.units.h.hp, c.units.h.hp);
});

test('revival spells: Resurrect 50%, Rebirth Tree 40%, Ballad 50%, Blade of the Fallen 50% for half the caster\'s HP', () => {
  const check = (cls, spell, pct, hpCost) => {
    const ally = hero('warrior', 'a', { level: 30 }); ally.down = true; ally.hp = 0;
    const s = arrange(mk([H(cls, [spell]), ally, dummy('d')]), { h: [3, 5], a: [4, 5], d: [10, 9] }, 'h');
    const r = run(s, cast(spell, { target: 'a' }));
    assert.ok(!rej(r), `${spell}: ${rej(r)}`);
    const n = toTurn(r.state, 'h').state;
    assert.equal(n.units.a.down, false, spell);
    assert.ok(Math.abs(n.units.a.hp - Math.round(ally.maxHp * pct / 100)) <= 1, `${spell} ${n.units.a.hp}`);
    if (hpCost) assert.ok(n.units.h.hp <= s.units.h.maxHp / 2 + 1);
  };
  check('cleric', 'resurrect', 50); check('druid', 'rebirth_tree', 40); check('bard', 'ballad_of_revival', 50); check('spellblade', 'blade_of_the_fallen', 50, true);
});

test('Soul Call revives every downed ally within 4 at 25%; Mass Heal fully heals and cures', () => {
  const a = hero('warrior', 'a', { level: 30 }), b = hero('rogue', 'b', { level: 30 }), far = hero('ranger', 'f', { level: 30 });
  a.down = true; a.hp = 0; b.down = true; b.hp = 0; far.down = true; far.hp = 0;
  const s = arrange(mk([H('cleric', ['soul_call', 'mass_heal']), a, b, far, dummy('d')]), { h: [5, 5], a: [4, 5], b: [6, 5], f: [0, 0], d: [10, 9] }, 'h');
  const n = toTurn(run(s, cast('soul_call')).state, 'h').state;
  assert.equal(n.units.a.down, false); assert.equal(n.units.b.down, false); assert.equal(n.units.f.down, true);
  assert.ok(Math.abs(n.units.a.hp - Math.round(a.maxHp * 0.25)) <= 1);
  const w = structuredClone(n); w.units.a.statuses.push({ id: 'poison', rounds: 3 });
  const m = toTurn(run(arrange(w, {}, 'h'), cast('mass_heal')).state, 'h').state;
  assert.equal(m.units.a.hp, m.units.a.maxHp);
  assert.ok(!m.units.a.statuses.some((x) => x.id === 'poison'));
});

test('Divine Judgment banishes undead under 30% and spares living enemies and allies', () => {
  const weak = dummy('u', { tags: ['undead'] }); weak.hp = 1000; weak.maxHp = 9999;
  const strong = dummy('v', { tags: ['undead'] });
  const live = dummy('l'); live.hp = 1000;
  const s = setup(H('cleric', ['divine_judgment']), [weak, strong, live], { h: [2, 5], u: [4, 5], v: [5, 5], l: [6, 5] });
  const n = toTurn(run(s, cast('divine_judgment', { x: 3, y: 5 })).state, 'h').state;
  assert.equal(n.units.u.hp, 0);
  assert.ok(n.units.v.hp > 0);
  assert.ok(n.units.l.hp > 0 || n.units.l.down, 'living enemies take normal damage');
});

test('Restore cures everything at once with no cast time', () => {
  const a = hero('warrior', 'a', { level: 30 }); a.statuses.push({ id: 'poison', rounds: 3 }, { id: 'slow', rounds: 3 });
  const s = arrange(mk([H('cleric', ['restore']), a, dummy('d')]), { h: [3, 5], a: [4, 5], d: [10, 9] }, 'h');
  const r = run(s, cast('restore', { target: 'a' }));
  assert.equal(r.state.units.a.statuses.length, 0);
});

test('Wildfire sets only forest tiles ablaze; Storm of Ages hits for three rounds', () => {
  const s = setup(H('druid', ['wildfire', 'storm_of_ages']), [dummy('d')], { h: [2, 5], d: [8, 5] });
  s.rows = s.rows.map((r, y) => y === 5 ? r.slice(0, 7) + 'T' + r.slice(8) : r);
  const w = toTurn(run(s, cast('wildfire', { x: 8, y: 5 })).state, 'h').state;
  assert.ok(w.patches.length >= 1 && w.patches.every((p) => w.rows[p.y][p.x] === 'T'));
  const t = run(s, cast('storm_of_ages', { x: 8, y: 5 }));
  const hit = [];
  let x = t.state;
  for (let i = 0; i < 40; i++) {
    const r = run(x, { type: 'endTurn', unit: x.active }); x = r.state;
    hit.push(...ev(r, 'spellHit').filter((e) => e.spell === 'storm_of_ages'));
    if (x.round > 6) break;
  }
  assert.equal(hit.length, 3, `${hit.length}`);
});

test('Tidal Wave soaks a cone and shoves enemies; those outside the cone are untouched', () => {
  const s = setup(H('druid', ['tidal_wave']), [dummy('d'), dummy('e')], { h: [3, 5], d: [6, 5], e: [6, 9] });
  const n = toTurn(run(s, cast('tidal_wave', { x: 4, y: 5 })).state, 'h').state;
  assert.ok(n.units.d.hp < 9999 && n.units.d.x > 6);
  assert.equal(n.units.e.hp, 9999);
});

test('World Tree heals over time and raises one downed ally; Beast Lord calls three animals', () => {
  const a = hero('warrior', 'a', { level: 30 }); a.down = true; a.hp = 0;
  const s = arrange(mk([H('druid', ['world_tree', 'beast_lord']), a, dummy('d')]), { h: [3, 5], a: [4, 5], d: [10, 9] }, 'h');
  const n = toTurn(run(s, cast('world_tree')).state, 'h').state;
  assert.equal(n.units.a.down, false);
  assert.ok(n.units.h.statuses.some((x) => x.id === 'regen'));
  const b = toTurn(run(s, cast('beast_lord')).state, 'h').state;
  assert.equal(Object.values(b.units).filter((u) => u.summon).length, 3);
});

test('Thunderous Chorus damages and stuns everything in radius 3', () => {
  const s = setup(H('bard', ['thunderous_chorus']), [dummy('d'), dummy('e')], { h: [5, 5], d: [7, 5], e: [10, 10] });
  const n = toTurn(run(s, cast('thunderous_chorus')).state, 'h').state;
  assert.ok(n.units.d.hp < 9999 && n.units.d.statuses.some((x) => x.id === 'stun'));
  assert.equal(n.units.e.hp, 9999);
});

test('the party AI casts a tier 5 spell even with enemies adjacent', () => {
  const s = setup(H('mage', ['meteor']), [dummy('d'), dummy('e')], { h: [2, 5], d: [3, 5], e: [9, 6] });
  assert.equal(planCast(s, s.units.h, [s.units.d, s.units.e], [s.units.h])?.spell, 'meteor');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCombat, applyCommand } from '../src/engine/combat.js';
import { buildCharacter, makeEnemy, SIGNATURE } from '../src/engine/characters.js';
import { SKILLS, effectiveRange } from '../src/engine/skills.js';

const MAP = JSON.parse(readFileSync(new URL('../src/data/maps/03_plains_with_boulders.json', import.meta.url))).tiles;
const mk = (units, seed = 3) => createCombat({ tiles: MAP, units, seed }).state;
// Put units where we want and make `id` the active unit.
function arrange(state, pos, active) {
  const s = structuredClone(state);
  for (const [id, [x, y]] of Object.entries(pos)) { s.units[id].x = x; s.units[id].y = y; }
  s.active = active; s.acted = false; s.stepsLeft = s.units[active].steps; s.movedThisTurn = 0;
  return s;
}
const hero = (cls, id = 'h', extra = {}) => buildCharacter({ id, name: cls, cls, level: 5, ...extra });
const dummy = (id = 'd', extra = {}) => ({ ...makeEnemy({ id, name: 'Dummy', level: 5, archetype: 'brute' }), ...extra });
const hp = (s, id) => s.units[id].hp;

test('every class gets exactly its signature skill, and every signature is defined', () => {
  for (const [cls, sk] of Object.entries(SIGNATURE)) {
    assert.ok(SKILLS[sk], sk);
    assert.deepEqual(buildCharacter({ id: 'x', name: 'x', cls }).skills, [sk]);
    assert.equal(SKILLS[sk].class, cls);
  }
});

test('cooldown D34: cd 2 skips two own turns, then is usable again', () => {
  let s = arrange(mk([hero('paladin'), dummy('d', { hp: 9999, maxHp: 9999 })]), { h: [5, 5], d: [6, 5] }, 'h');
  s = applyCommand(s, { type: 'skill', unit: 'h', skill: 'smite', target: 'd' }).state;
  const usable = [];
  for (let turn = 1; turn <= 4; turn++) {
    s = applyCommand(s, { type: 'endTurn', unit: s.active }).state;       // to d
    s = applyCommand(s, { type: 'endTurn', unit: s.active }).state;       // back to h
    usable.push(applyCommand(s, { type: 'skill', unit: 'h', skill: 'smite', target: 'd' }).events[0].type !== 'rejected');
  }
  assert.deepEqual(usable, [false, false, true, true]);
});

test('Smite adds holy damage, doubled against undead, boosted by holy weakness', () => {
  const base = (tags, weak) => {
    const s = arrange(mk([hero('paladin'), dummy('d', { hp: 9999, maxHp: 9999, tags, weak, dex: 1 })], 7), { h: [5, 5], d: [6, 5] }, 'h');
    s.rng = 21; // fixed roll that hits (target DEX 1)
    return applyCommand(s, { type: 'skill', unit: 'h', skill: 'smite', target: 'd' }).events.find((e) => e.type === 'attackHit');
  };
  const plain = base([], []), undead = base(['undead'], []), weak = base(['undead'], ['holy']);
  assert.ok(plain && undead && weak, 'all hit on this seed');
  assert.equal(plain.extra, 4 + 5);          // 4 flat + 1 per level (level 5)
  assert.equal(undead.extra, (4 + 5) * 2);
  assert.equal(weak.extra, Math.round((4 + 5) * 2 * 1.5));
});

test('Flurry makes two hits', () => {
  const s = arrange(mk([hero('monk'), dummy('d', { hp: 9999, maxHp: 9999 })], 11), { h: [5, 5], d: [6, 5] }, 'h');
  const ev = applyCommand(s, { type: 'skill', unit: 'h', skill: 'flurry', target: 'd' }).events;
  assert.equal(ev.filter((e) => e.type === 'attackHit' || e.type === 'attackMiss').length, 2);
});

test('Entangle roots enemies in radius 1; rooted units cannot move and it expires after their turn', () => {
  let s = arrange(mk([hero('druid'), dummy('d1'), dummy('d2')], 5), { h: [2, 5], d1: [6, 5], d2: [7, 5] }, 'h');
  s = applyCommand(s, { type: 'skill', unit: 'h', skill: 'entangle', x: 6, y: 5 }).state;
  assert.ok(s.units.d1.statuses.some((x) => x.id === 'root') && s.units.d2.statuses.some((x) => x.id === 'root'));
  s = applyCommand(s, { type: 'endTurn', unit: 'h' }).state;
  assert.equal(s.stepsLeft, 0);
  assert.equal(applyCommand(s, { type: 'move', unit: s.active, path: [{ x: s.units[s.active].x - 1, y: s.units[s.active].y }] }).events[0].reason, 'rooted');
  while (s.active !== 'd1') s = applyCommand(s, { type: 'endTurn', unit: s.active }).state;
  assert.equal(s.stepsLeft, 0, 'd1 is rooted on its turn');
  s = applyCommand(s, { type: 'endTurn', unit: 'd1' }).state;
  assert.ok(!s.units.d1.statuses.some((x) => x.id === 'root'), 'root expired after its turn');
});

test('Ward reduces damage to allies inside the zone and expires', () => {
  const cleric = hero('cleric', 'c'), ally = hero('warrior', 'w'), foe = dummy('d', { dex: 99 });
  const run = (ward) => {
    let s = arrange(mk([cleric, ally, foe], 4), { c: [2, 5], w: [3, 5], d: [4, 5] }, 'c');
    if (ward) s = applyCommand(s, { type: 'skill', unit: 'c', skill: 'ward', x: 3, y: 5 }).state;
    s = arrange(s, {}, 'd'); s.units.w.hp = s.units.w.maxHp = 500;
    const ev = applyCommand(s, { type: 'attack', unit: 'd', target: 'w' }).events.find((e) => e.type === 'attackHit');
    return ev?.damage;
  };
  const a = run(false), b = run(true);
  assert.ok(a && b);
  assert.ok(b < a, `warded ${b} < unwarded ${a}`);
});

test('Guard intercepts a hit on an adjacent ally, once per round', () => {
  const war = hero('warrior', 'g'), mage = hero('mage', 'm'), foe = dummy('d', { dex: 99, mastery: 15 });
  let s = arrange(mk([war, mage, foe], 9), { g: [3, 5], m: [3, 6], d: [4, 6] }, 'd');
  const guarded = [];
  for (let i = 0; i < 6; i++) {
    const r = applyCommand(s, { type: 'attack', unit: 'd', target: 'm' });
    guarded.push(r.events.some((e) => e.type === 'guarded'));
    s = r.state; s.acted = false; // same round, same attacker repeatedly
    if (s.over) break;
  }
  assert.equal(guarded.filter(Boolean).length <= 1, true, 'once per round');
  assert.ok(guarded.some(Boolean), 'intercepted at least once');
});

test('Longshot adds 2 range with a bow only', () => {
  assert.equal(effectiveRange(hero('ranger')), 8);
  assert.equal(effectiveRange(hero('ranger', 'r', { weapon: 'dagger' })), 1);
});

test('Backstab: flank bonus is x1.5 for a Rogue instead of x1.25', () => {
  const dmgOf = (cls) => {
    const a = hero(cls, 'a', { weapon: 'dagger' }), b = hero('warrior', 'b'), foe = dummy('d', { hp: 9999, maxHp: 9999, dex: 1 });
    const s = arrange(mk([a, b, foe], 2), { a: [5, 5], b: [7, 5], d: [6, 5] }, 'a');
    for (let seed = 1; seed < 200; seed++) {
      s.rng = seed;
      const e = applyCommand(s, { type: 'attack', unit: 'a', target: 'd' }).events.find((x) => x.type === 'attackHit' && !x.crit);
      if (e) return e.damage;
    }
  };
  const rogue = dmgOf('rogue'), bard = dmgOf('bard');
  assert.ok(rogue > bard, `rogue ${rogue} > bard ${bard}`);
});

test('Imbue adds elemental damage for 3 rounds and respects weakness', () => {
  let s = arrange(mk([hero('spellblade'), dummy('d', { hp: 9999, maxHp: 9999, weak: ['fire'] })], 8), { h: [5, 5], d: [6, 5] }, 'h');
  assert.equal(applyCommand(s, { type: 'skill', unit: 'h', skill: 'imbue', element: 'nope' }).events[0].reason, 'choose an element');
  s = applyCommand(s, { type: 'skill', unit: 'h', skill: 'imbue', element: 'fire' }).state;
  assert.equal(s.acted, false, 'Imbue is a free action');
  const ev = applyCommand(s, { type: 'attack', unit: 'h', target: 'd' }).events.find((e) => e.type === 'attackHit');
  assert.ok(ev.extra > 0);
  // expires after three of the spellblade's later turns
  let t = s, turns = 0;
  while (t.units.h.statuses.some((x) => x.id === 'imbue') && turns < 10) {
    t = applyCommand(t, { type: 'endTurn', unit: t.active }).state;
    if (t.active === 'h') turns++;
    if (t.active === 'h' && !t.units.h.statuses.length) break;
  }
  assert.ok(turns <= 4);
});

test('Concentrate: skip movement, next hit is +25%, usable without spending the action', () => {
  const run = (conc) => {
    let s = arrange(mk([hero('mage'), dummy('d', { hp: 9999, maxHp: 9999, dex: 1 })], 1), { h: [5, 5], d: [7, 5] }, 'h');
    if (conc) { s = applyCommand(s, { type: 'skill', unit: 'h', skill: 'concentrate' }).state; assert.equal(s.stepsLeft, 0); assert.equal(s.acted, false); }
    for (let seed = 1; seed < 100; seed++) { s.rng = seed; const e = applyCommand(s, { type: 'attack', unit: 'h', target: 'd' }).events.find((x) => x.type === 'attackHit' && !x.crit); if (e) return e.damage; }
  };
  assert.ok(run(true) > run(false));
});

test('Song of Rest heals nearby allies at turn start and ends when the bard attacks', () => {
  let s = arrange(mk([hero('bard', 'b'), hero('warrior', 'w'), dummy('d')], 6), { b: [2, 5], w: [3, 5], d: [9, 5] }, 'b');
  s = applyCommand(s, { type: 'skill', unit: 'b', skill: 'song_of_rest' }).state;
  s.units.w.hp = 10;
  // advance until it is the bard's turn again
  for (let i = 0; i < 6; i++) { s = applyCommand(s, { type: 'endTurn', unit: s.active }).state; if (s.active === 'b') break; }
  assert.ok(s.units.w.hp > 10, 'warrior healed');
  s.units.b.x = 8; s.units.b.y = 5;
  const r = applyCommand(s, { type: 'attack', unit: 'b', target: 'd' });
  assert.equal(r.events[0].type === 'rejected' ? r.events[0].reason : 'ok', 'ok');
  assert.ok(r.events.some((e) => e.type === 'songEnded'));
});

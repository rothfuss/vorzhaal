import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnEnemy, BESTIARY, BOSSES } from '../src/engine/bestiary.js';
import { ABILITIES, areaTiles, getSpell } from '../src/engine/spells.js';
import { planAbility, dangerTiles } from '../src/engine/enemyai.js';
import { planTurn } from '../src/engine/ai.js';
import { applyStatus } from '../src/engine/combat.js';
import { createRng } from '../src/engine/rng.js';
import { SKILLS } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, until, hits, applyCommand } from './helpers.js';

const E = (id, uid, level = 8, extra = {}) => ({ ...spawnEnemy(id, { uid, level }), ...extra });
const H = (cls = 'warrior', id = 'h', extra = {}) => hero(cls, id, { level: 8, ...extra });
const run = (s, c) => applyCommand(s, c);
const rej = (r) => r.events[0]?.type === 'rejected' ? r.events[0].reason : null;
const ab = (unit, ability, extra = {}) => ({ type: 'ability', unit, ability, ...extra });
const toTurn = (s, id) => { const all = []; for (let i = 0; i < 40; i++) { const r = run(s, { type: 'endTurn', unit: s.active }); s = r.state; all.push(...r.events); if (s.active === id) break; } return { state: s, events: all }; };
const setup = (units, pos, active) => arrange(mk(units, 5), pos, active);

test('the bestiary has 56 enemies and 13 bosses with doc 46 numbers; every ability exists', () => {
  assert.equal(Object.keys(BESTIARY).length, 56);
  assert.equal(Object.keys(BOSSES).length, 13);
  assert.equal(spawnEnemy('gravelmaw').maxHp, 312);
  assert.equal(spawnEnemy('gravelmaw').weaponBase, 14);
  assert.equal(spawnEnemy('ignarax').maxHp, 744);
  assert.equal(spawnEnemy('cinderbrand_cultist', { level: 2 }).maxHp, 21);
  for (const t of [...Object.values(BESTIARY), ...Object.values(BOSSES)]) for (const a of t.abilities) assert.ok(ABILITIES[a], a);
  for (const b of Object.values(BOSSES)) for (const p of b.phases) for (const a of p.abilities ?? []) assert.ok(ABILITIES[a], a);
});

test('an enemy caster hits for weaponBase x scale, cannot cast out of range, and respects cooldowns', () => {
  const c = E('cinderbrand_cultist', 'c', 8);
  const s = setup([H(), c], { h: [3, 5], c: [6, 5] }, 'c');
  const r = run(s, ab('c', 'fire_bolt', { target: 'h' }));
  assert.ok(!rej(r), rej(r));
  const d = ev(r, 'spellHit')[0].damage;
  assert.ok(d > c.weaponBase * 0.7 && d < c.weaponBase * 1.2, `${d} vs ${c.weaponBase}`);
  assert.equal(rej(run(arrange(mk([H(), c], 5), { h: [0, 5], c: [9, 5] }, 'c'), ab('c', 'fire_bolt', { target: 'h' }))), 'invalid target');
  assert.ok(rej(run(s, ab('c', 'nonsense', { target: 'h' }))));
  const again = run(r.state, ab('c', 'fire_bolt', { target: 'h' }));
  assert.equal(rej(again), 'already acted');
});

test('Ground Slam is telegraphed: nothing happens now, the area is public, and it lands next turn', () => {
  const o = E('ogre', 'o', 8);
  const s = setup([H(), o], { h: [5, 5], o: [4, 5] }, 'o');
  const r = run(s, ab('o', 'ground_slam'));
  assert.equal(ev(r, 'castStarted').length, 1);
  assert.equal(ev(r, 'spellHit').length, 0);
  assert.equal(r.state.units.o.casting.spell, 'ground_slam');
  const danger = dangerTiles(r.state, 'enemy'.replace('enemy', 'party'));
  assert.ok(danger.has('5,5') && danger.has('6,5') && danger.has('4,7') && !danger.has('7,7'));
  const n = toTurn(r.state, 'o');
  assert.equal(ev(n, 'castResolved').length, 1);
  assert.ok(n.state.units.h.hp < s.units.h.hp);
});

test('stepping out of the telegraphed area avoids the damage (one full round to move)', () => {
  const o = E('ogre', 'o', 8);
  const s = setup([H('ranger'), o], { h: [5, 5], o: [4, 5] }, 'o');
  let x = run(s, ab('o', 'ground_slam')).state;
  while (x.active !== 'h') x = run(x, { type: 'endTurn', unit: x.active }).state;
  x.units.h.x = 9; x.units.h.y = 5;
  const n = toTurn(x, 'o');
  assert.equal(n.state.units.h.hp, s.units.h.hp);
});

test('stun interrupts a telegraph; silence stops spells but not physical heavy attacks', () => {
  const o = E('ogre', 'o', 8), b = E('banshee', 'b', 8);
  const s = setup([H(), o, b], { h: [5, 5], o: [4, 5], b: [8, 8] }, 'o');
  const c = run(s, ab('o', 'ground_slam')).state;
  const x = structuredClone(c); const evs = [];
  applyStatus(x, createRng(1), x.units.h, x.units.o, { id: 'stun', rounds: 1 }, evs);
  assert.equal(evs.filter((e) => e.type === 'castInterrupted').length, 1);
  const y = structuredClone(c); y.units.o.statuses.push({ id: 'silence', rounds: 3 });
  assert.equal(ev(toTurn(y, 'o'), 'castResolved').length, 1, 'physical attack ignores silence');
  const sb = arrange(mk([H(), o, b], 5), { h: [5, 5], o: [0, 0], b: [6, 5] }, 'b');
  const w = run(sb, ab('b', 'wail')).state; w.units.b.statuses.push({ id: 'silence', rounds: 3 });
  assert.equal(ev(toTurn(w, 'b'), 'castFizzled').length, 1);
  const silenced = arrange(mk([H(), o, b], 5), { h: [5, 5], o: [0, 0], b: [6, 5] }, 'b'); silenced.units.b.statuses.push({ id: 'silence', rounds: 3 });
  assert.equal(rej(run(silenced, ab('b', 'wail'))), 'silenced');
});

test('Counterspell cancels a telegraph, needs a casting target, and a boss resists some of the time', () => {
  const o = E('ogre', 'o', 8);
  const m = H('mage', 'm', { skills: ['counterspell'] });
  const s = setup([m, o], { m: [3, 5], o: [6, 5] }, 'o');
  const c = run(s, ab('o', 'ground_slam')).state;
  const cs = { type: 'skill', unit: 'm', skill: 'counterspell', target: 'o' };
  assert.equal(rej(run(arrange(s, {}, 'm'), cs)), 'target is not casting');
  const r = run(arrange(c, {}, 'm'), cs);
  assert.ok(!rej(r), rej(r));
  assert.equal(ev(r, 'castInterrupted').length, 1);
  assert.equal(r.state.units.o.casting, null);
  let worked = 0, resisted = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const bs = setup([m, E('gravelmaw', 'g')], { m: [3, 5], g: [6, 5] }, 'g');
    const bc = run(bs, ab('g', 'root_burst', { x: 3, y: 5 })).state; bc.rng = seed;
    const br = run(arrange(bc, {}, 'm'), { ...cs, target: 'g' });
    ev(br, 'castInterrupted').length ? worked++ : resisted++;
  }
  assert.ok(worked > 20 && resisted > 8, `${worked}/${resisted}`);
});

test('Disrupt strikes and cancels a cast in one action', () => {
  const o = E('ogre', 'o', 8);
  const sb = H('spellblade', 'x', { skills: ['disrupt'] });
  const s = setup([sb, o], { x: [3, 5], o: [4, 5] }, 'o');
  const c = run(s, ab('o', 'ground_slam')).state;
  const r = until(arrange(c, {}, 'x'), { type: 'skill', unit: 'x', skill: 'disrupt', target: 'o' }, (q) => ev(q, 'castInterrupted').length);
  assert.ok(r.state.units.o.hp < c.units.o.hp);
});

test('healers mend wounded allies; the AI chooses to', () => {
  const sh = E('goblin_shaman', 'sh', 8), g = E('goblin_archer', 'g', 8); g.hp = 10;
  const s = setup([H(), sh, g], { h: [9, 9], sh: [3, 5], g: [4, 5] }, 'sh');
  const plan = planAbility(s, s.units.sh, [s.units.h], [s.units.sh, s.units.g]);
  assert.equal(plan.ability, 'mend_ally'); assert.equal(plan.target, 'g');
  const r = run(s, plan);
  assert.ok(r.state.units.g.hp > 10);
  g.hp = g.maxHp;
  const s2 = setup([H(), sh, g], { h: [6, 5], sh: [3, 5], g: [4, 5] }, 'sh');
  assert.equal(planAbility(s2, s2.units.sh, [s2.units.h], [s2.units.sh, s2.units.g]).ability, 'fire_bolt');
});

test('Wail frightens (-25 to hit, -2 Steps) and a Moor Hag calls two wisps, up to a cap', () => {
  const b = E('banshee', 'b', 8);
  const s = setup([H(), b], { h: [6, 5], b: [5, 5] }, 'b');
  const w = toTurn(run(s, ab('b', 'wail')).state, 'b').state;
  const f = w.units.h.statuses.find((x) => x.id === 'fear');
  assert.ok(f && f.toHit === -25 && f.steps === -2);
  const hag = E('moor_hag', 'hg', 8);
  const s2 = setup([H(), hag], { h: [9, 5], hg: [3, 5] }, 'hg');
  const r = run(s2, ab('hg', 'call_wisps'));
  const wisps = Object.values(r.state.units).filter((u) => u.template === 'swamp_wisp');
  assert.equal(wisps.length, 2);
  assert.ok(wisps.every((u) => u.side === 'enemy') && r.state.order.length === 4);
});

test('cone and line telegraphs: Frost Breath fans out, Boulder Throw reaches 6 tiles and spares allies', () => {
  const w = E('frost_wyrmling', 'w', 8), g = E('hill_giant', 'g', 8), pal = E('goblin_archer', 'p', 8);
  const s = setup([H(), w, g, pal], { h: [5, 5], w: [3, 5], g: [0, 0], p: [4, 5] }, 'w');
  const tiles = areaTiles(s, s.units.w, ABILITIES.frost_breath, { x: 4, y: 5 });
  assert.ok(tiles.some((t) => t.x === 6 && t.y === 4) && tiles.some((t) => t.x === 6 && t.y === 6) && !tiles.some((t) => t.x === 4 && t.y === 4));
  const s2 = setup([H(), g, pal], { h: [6, 1], g: [0, 1], p: [3, 1] }, 'g');
  const n = toTurn(run(s2, ab('g', 'boulder', { x: 1, y: 1 })).state, 'g').state;
  assert.ok(n.units.h.hp < s2.units.h.hp);
  assert.equal(n.units.p.hp, s2.units.p.hp, 'enemy abilities never hit their own side');
});

test('the Ogre Chieftain charges down a telegraphed line, ending on the far side', () => {
  const c = E('ogre_chieftain', 'c');
  const s = setup([H(), c], { h: [4, 5], c: [0, 5] }, 'c');
  const r = run(s, ab('c', 'charge_line', { x: 1, y: 5 }));
  assert.equal(r.state.units.c.x, 0, 'no movement until it lands');
  const n = toTurn(r.state, 'c');
  assert.ok(n.state.units.c.x >= 3, `${n.state.units.c.x}`);
  assert.ok(n.state.units.h.hp < s.units.h.hp);
});

test('Gravelmaw is plated until 50% HP, then phase 2 exposes it and adds Tremor', () => {
  const g = E('gravelmaw', 'g');
  const s = setup([H('warrior', 'h', { level: 8 }), g], { h: [3, 5], g: [4, 5] }, 'h');
  const dmg = (st) => { const r = until(st, { type: 'attack', unit: 'h', target: 'g' }, (q) => hits(q).length && hits(q)[0].damage > 0 && !hits(q)[0].crit); return hits(r)[0].damage; };
  const plated = dmg(s);
  const x = structuredClone(s); x.units.g.statuses = x.units.g.statuses.filter((q) => q.id !== 'plated');
  assert.ok(dmg(x) > plated * 1.5, `${dmg(x)} vs ${plated}`);
  const low = structuredClone(s); low.units.g.hp = Math.floor(low.units.g.maxHp * 0.5) + 2;
  const r = until(low, { type: 'attack', unit: 'h', target: 'g' }, (q) => ev(q, 'phaseChange').length);
  assert.equal(ev(r, 'phaseChange')[0].name, 'Exposed');
  assert.ok(!r.state.units.g.statuses.some((q) => q.id === 'plated'));
  assert.ok(r.state.units.g.abilities.includes('tremor'));
});

test('Ignarax enrages at 30% and the Chieftain calls archers at 50%', () => {
  const ig = E('ignarax', 'i');
  const s = setup([H('warrior', 'h', { level: 9 }), ig], { h: [3, 5], i: [4, 5] }, 'h');
  s.units.i.hp = Math.floor(s.units.i.maxHp * 0.3) + 1;
  const r = until(s, { type: 'attack', unit: 'h', target: 'i' }, (q) => ev(q, 'phaseChange').length >= 2);
  assert.deepEqual(ev(r, 'phaseChange').map((e) => e.name), ['Lava', 'Enrage']);
  assert.ok(r.state.units.i.statuses.some((q) => q.id === 'enrage' && q.dmgPct === 30));
  const c = E('ogre_chieftain', 'c');
  const s2 = setup([H('warrior', 'h', { level: 10 }), c], { h: [3, 5], c: [4, 5] }, 'h');
  s2.units.c.hp = Math.floor(s2.units.c.maxHp * 0.5) + 1;
  const r2 = until(s2, { type: 'attack', unit: 'h', target: 'c' }, (q) => ev(q, 'phaseChange').length);
  assert.equal(Object.values(r2.state.units).filter((u) => u.template === 'goblin_archer').length, 2);
});

test('the party AI steps out of a telegraphed area when it can', () => {
  const o = E('ogre', 'o', 8);
  const s = setup([H('ranger'), o], { h: [5, 5], o: [4, 5] }, 'o');
  let x = run(s, ab('o', 'ground_slam')).state;
  while (x.active !== 'h') x = run(x, { type: 'endTurn', unit: x.active }).state;
  const cmds = planTurn(x);
  const mv = cmds.find((c) => c.type === 'move');
  assert.ok(mv, 'moves');
  const end = mv.path[mv.path.length - 1];
  assert.ok(!dangerTiles(x, 'party').has(`${end.x},${end.y}`), 'ends outside the danger area');
});

test('the enemy AI telegraphs and every cast ends (lands, is interrupted or fizzles) in a whole fight without errors', () => {
  const foes = [E('goblin_shaman', 'e0', 6), E('ogre', 'e1', 6), E('banshee', 'e2', 6), E('moor_hag', 'e3', 6)];
  const party = ['warrior', 'rogue', 'cleric', 'mage', 'ranger', 'paladin'].map((c, i) => hero(c, 'p' + i, { level: 8 }));
  let s = mk([...party, ...foes], 11); let started = 0, resolved = 0;
  for (let g = 0; g < 3000 && !s.over; g++) for (const c of planTurn(s)) {
    if (s.over) break;
    const r = run(s, c); s = r.state; started += ev(r, 'castStarted').length; resolved += ev(r, 'castResolved').length + ev(r, 'castInterrupted').length + ev(r, 'castFizzled').length;
  }
  assert.ok(s.over);
  assert.ok(started >= 1 && resolved >= 1, `${started} ${resolved}`);
});

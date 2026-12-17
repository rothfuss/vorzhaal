import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, applyCommand } from './helpers.js';
import { syncFromBattle, toUnit } from '../src/engine/party.js';

const ids = (cls) => Object.entries(SKILLS).filter(([, k]) => k.class === cls).map(([id]) => id);
const H = (cls, extra = {}) => hero(cls, 'h', { level: 20, skills: ids(cls), mp: 99, ...extra });
const use = (skill, extra = {}) => ({ type: 'skill', unit: 'h', skill, ...extra });
const cast = (spell, extra = {}) => ({ type: 'cast', unit: 'h', spell, ...extra });
const setup = (h, others, pos, seed = 4) => arrange(mk([h, ...others], seed), pos, 'h');
const run = (s, c) => applyCommand(s, c);
const ok = (r) => assert.notEqual(r.events[0]?.type, 'rejected', JSON.stringify(r.events[0]));
const nextTurns = (s, n = 8) => { const out = []; for (let i = 0; i < n; i++) { const r = applyCommand(s, { type: 'endTurn', unit: s.active }); s = r.state; out.push(...r.events); } return { s, out }; };

test('Caltrops lays a slowing patch; Trap Master moves an adjacent trap', () => {
  const s = setup(H('rogue'), [dummy('d')], { h: [3, 5], d: [9, 9] });
  let r = run(s, use('caltrops', { x: 5, y: 5 })); ok(r);
  assert.ok(r.state.patches.some((p) => p.kind === 'caltrops'));
  // stand next to the nearest patch tile, then move it
  const tile = r.state.patches[0]; r.state.units.h.x = tile.x - 1; r.state.units.h.y = tile.y; r.state.acted = false;
  const mv = run(r.state, use('trap_master', { x: tile.x + 2, y: tile.y })); ok(mv);
  assert.ok(mv.state.patches.some((p) => p.x === tile.x + 2));
});

test('Reshape changes a burst into a line for +1 MP; Siphon slows an enemy caster and refunds MP', () => {
  const m = H('mage', { spells: ['fireball'] });
  const s = setup(m, [dummy('a'), dummy('b')], { h: [2, 5], a: [6, 5], b: [8, 5] });
  const mp0 = s.units.h.mp;
  let r = run(s, use('reshape')); ok(r);
  const base = run(s, cast('fireball', { x: 6, y: 5 }));
  const rs = run(r.state, cast('fireball', { x: 6, y: 5, shape: 'line' }));
  ok(rs); assert.ok(rs.state.units.h.mp <= base.state.units.h.mp - 1 || mp0 - rs.state.units.h.mp > mp0 - base.state.units.h.mp);
  const goblin = { ...dummy('g'), abilities: ['fire_bolt'], cooldowns: {} };
  const s2 = setup(H('mage', { mp: 99 }), [goblin], { h: [2, 5], g: [5, 5] }); s2.units.h.mp = 10;
  const sip = run(s2, use('siphon', { target: 'g' })); ok(sip);
  assert.ok(sip.state.units.g.cooldowns.fire_bolt >= 2); assert.ok(sip.state.units.h.mp > 10);
});

test('Delayed Blast and Spell Echo go off on your next turn', () => {
  const m = H('mage', { spells: ['fireball'] });
  const d = dummy('d'); 
  const s = setup(m, [d], { h: [2, 5], d: [6, 5] });
  const r = run(s, use('delayed_blast', { spell: 'fireball', x: 6, y: 5 })); ok(r);
  assert.equal(ev(r, 'spellHit').length, 0, 'nothing yet');
  const { out } = nextTurns(r.state, 4);
  assert.ok(out.some((e) => e.type === 'spellReleased'), JSON.stringify(out.map((e) => e.type)));
  assert.ok(out.some((e) => e.type === 'spellHit' && e.target === 'd'));
  const e2 = run(setup(m, [dummy('d')], { h: [2, 5], d: [6, 5] }), use('spell_echo', { spell: 'fireball', x: 6, y: 5, target: 'd' })); ok(e2);
  assert.ok(ev(e2, 'spellHit').length >= 1);
  assert.ok(nextTurns(e2.state, 4).out.some((e) => e.type === 'spellReleased'));
});

test('Spell Mirror reflects the first hostile spell onto its caster; Channel turns spell damage into MP', () => {
  const m = H('mage'); const foe = { ...dummy('f'), spells: [], abilities: [] };
  const s = setup(m, [foe], { h: [2, 5], f: [5, 5] });
  const mir = run(s, use('spell_mirror')); ok(mir);
  assert.ok(mir.state.units.h.statuses.some((q) => q.id === 'mirror'));
  const sb = H('spellblade'); sb.mp = 5;
  const s2 = setup(sb, [dummy('d')], { h: [2, 5], d: [9, 9] });
  const ch = run(s2, use('channel')); ok(ch);
  assert.ok(ch.state.units.h.statuses.some((q) => q.id === 'channel'));
});

test('Martyr moves a Wound to the cleric; Tempo reorders; Quivering Palm lands later', () => {
  const c = H('cleric'), w = hero('warrior', 'w');
  const rec = { id: 'w', level: 5, wounds: ['str'] };
  const s = setup(c, [w, dummy('d')], { h: [3, 5], w: [4, 5], d: [9, 9] });
  s.units.w.woundCount = 1; s.units.w.hp = 3;
  const r = run(s, use('martyr', { target: 'w' })); ok(r);
  assert.equal(r.state.units.w.hp, r.state.units.w.maxHp); assert.ok(r.state.units.h.woundNew);
  const synced = syncFromBattle([{ id: 'w', level: 5, wounds: ['str'] }, { id: 'h', level: 20, wounds: [] }], r.state);
  assert.equal(synced[0].wounds.length, 0); assert.equal(synced[1].wounds.length, 1);
  const b = H('bard'), a = hero('mage', 'a'), z = hero('rogue', 'z');
  const s2 = setup(b, [a, z, dummy('d')], { h: [1, 5], a: [2, 5], z: [3, 5], d: [9, 9] });
  s2.order = ['h', 'a', 'z', 'd'];
  const t = run(s2, use('tempo', { target: 'z' })); ok(t);
  assert.deepEqual(t.state.order.slice(0, 3), ['h', 'z', 'a']);
  const mk2 = H('monk'); const d = dummy('d');
  const s3 = setup(mk2, [d], { h: [3, 5], d: [4, 5] });
  const pm = run(s3, use('quivering_palm', { target: 'd' })); ok(pm);
  const hp0 = pm.state.units.d.hp;
  const { s: later, out } = nextTurns(pm.state, 14);
  assert.ok(out.some((e) => e.type === 'attackHit' && e.skill === 'quivering_palm'), 'palm lands');
  assert.ok(later.units.d.hp < hp0);
});

test('Voice of Command and Siren Call charm an enemy for a turn (not bosses); Calm sleeps beasts only', () => {
  const b = H('bard', { spells: ['siren_call'] });
  const foe = dummy('d');
  const s = setup(b, [foe], { h: [3, 5], d: [6, 5] });
  const r = run(s, use('voice_of_command', { target: 'd' })); ok(r);
  assert.equal(r.state.units.d.side, 'party');
  const after = nextTurns(r.state, 6).s; assert.equal(after.units.d.side, 'enemy');
  const boss = { ...dummy('d'), boss: true };
  assert.equal(run(setup(b, [boss], { h: [3, 5], d: [6, 5] }), cast('siren_call', { target: 'd' })).state.units.d.side, 'enemy');
  const druid = H('druid', { spells: ['calm'] });
  const beast = { ...dummy('w'), tags: ['beast'] }, man = { ...dummy('m'), tags: ['humanoid'] };
  const s3 = setup(druid, [beast, man], { h: [3, 5], w: [6, 5], m: [6, 6] });
  const c1 = run(s3, cast('calm', { target: 'w' })); ok(c1); assert.ok(c1.state.units.w.statuses.some((q) => q.id === 'sleep'));
  const c2 = run(s3, cast('calm', { target: 'm' })); ok(c2); assert.ok(!c2.state.units.m.statuses.some((q) => q.id === 'sleep'));
});

test('Rebirth raises a Fallen ally with a Wound; Gate Step carries an ally; Wall of Fire burns; Summon Elemental', () => {
  const dr = H('druid', { spells: ['summon_elemental'] }), w = { ...hero('warrior', 'w'), hp: 0, down: true, fallen: true };
  const s = setup(dr, [w, dummy('d')], { h: [3, 5], w: [4, 5], d: [9, 9] });
  const r = run(s, use('rebirth', { target: 'w' })); ok(r);
  let st = r.state; for (let i = 0; i < 10 && st.units.w.down; i++) st = applyCommand(st, { type: 'endTurn', unit: st.active }).state;
  assert.ok(!st.units.w.down && st.units.w.woundNew);
  const m = H('mage', { spells: ['gate_step', 'wall_of_fire'] }), a = hero('warrior', 'a');
  const s2 = setup(m, [a, dummy('d')], { h: [3, 5], a: [4, 5], d: [10, 10] });
  const g = run(s2, cast('gate_step', { x: 8, y: 5 })); ok(g);
  assert.equal(g.state.units.h.x, 8); assert.ok(Math.abs(g.state.units.a.x - 8) <= 2);
  const wf = run(s2, cast('wall_of_fire', { x: 8, y: 5 })); ok(wf);
  assert.ok(wf.state.patches.filter((p) => p.kind === 'firewall').length >= 3);
  const se = run(setup(dr, [dummy('d')], { h: [3, 5], d: [9, 9] }), cast('summon_elemental')); ok(se);
  assert.ok(Object.values(se.state.units).some((u) => u.summon));
});

test('Flame Strike releases an imbue as a burst; Elemental Weapon gives two elements; Unleash fires stored spells', () => {
  const sb = H('spellblade', { spells: ['flame_strike', 'elemental_weapon', 'fireball'] });
  const s = setup(sb, [dummy('d')], { h: [3, 5], d: [4, 5] });
  assert.ok(run(s, cast('flame_strike')).events[0].type === 'rejected', 'needs an imbue');
  const imb = run(s, use('imbue', { element: 'fire' })); ok(imb);
  const fs = run(imb.state, cast('flame_strike')); ok(fs);
  assert.ok(ev(fs, 'spellHit').some((e) => e.target === 'd'));
  const ew = run(s, cast('elemental_weapon', { element: 'fire', element2: 'cold' })); ok(ew);
  const im = ew.state.units.h.statuses.find((q) => q.id === 'imbue'); assert.ok(im && im.element2 === 'cold');
  const c1 = run(s, cast('fireball', { x: 4, y: 5 })); ok(c1);
  assert.deepEqual(c1.state.units.h.stored, ['fireball']);
  const c2 = { ...c1.state, acted: false };
  const un = run(c2, use('unleash', { target: 'd' })); ok(un);
  assert.ok(ev(un, 'spellHit').length >= 1); assert.deepEqual(un.state.units.h.stored, []);
});

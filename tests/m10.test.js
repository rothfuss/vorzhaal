import test from 'node:test';
import assert from 'node:assert/strict';
import { formOptions, spellFx } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, applyCommand } from './helpers.js';

const withForms = (u, id, forms, lv = 15) => ({ ...u, forms: { [id]: forms }, skillLv: { [id]: lv } });
const mage = (forms) => withForms(hero('mage', 'm', { level: 20 }), 'magic_missile', forms);
const cast = (s, spell, extra) => applyCommand(s, { type: 'cast', unit: s.active, spell, ...extra });
const setup = (units, pos, active) => arrange(mk(units, 5), pos, active);

test('all 5 flagship spells offer authored forms at 5, 10 and 15', () => {
  for (const id of ['magic_missile', 'heal', 'thorn', 'lilt', 'fire_edge']) for (const at of [5, 10, 15]) {
    const o = formOptions(id, at);
    assert.equal(o.length, 2, id);
    assert.ok(o.every((f) => f.name && !['Empowered','Swift II','Perfected','Mastered'].includes(f.name)), `${id} ${at} authored`);
  }
});

test('Magic Missile: base is one dart; Twin makes two; Swarm adds two; Storm doubles', () => {
  const d = () => dummy('d');
  const count = (forms) => { const s = setup([mage(forms), d()], { m: [3, 5], d: [6, 5] }, 'm'); return ev(cast(s, 'magic_missile', { target: 'd' }), 'spellHit').length; };
  assert.equal(count([]), 1);
  assert.equal(count(['5A']), 2);
  assert.equal(count(['5A', '10B']), 4);
  assert.equal(count(['5A', '10B', '15A']), 8);
});

test('Twin Missiles can split between two targets; Storm spreads over three', () => {
  const s = setup([mage(['5A']), dummy('a'), dummy('b')], { m: [3, 5], a: [6, 5], b: [6, 4] }, 'm');
  const r = cast(s, 'magic_missile', { target: 'a', target2: 'b' });
  assert.deepEqual(ev(r, 'spellHit').map((e) => e.target), ['a', 'b']);
  const s3 = setup([mage(['5A', '10B', '15A']), dummy('a'), dummy('b'), dummy('c')], { m: [3, 5], a: [6, 5], b: [6, 4], c: [6, 6] }, 'm');
  const t = new Set(ev(cast(s3, 'magic_missile', { target: 'a' }), 'spellHit').map((e) => e.target));
  assert.equal(t.size, 3);
});

test('Piercing Darts hit the enemy behind the target; Arcane Lance is one heavy hit that can stun', () => {
  const s = setup([mage(['10A']), dummy('a'), dummy('b')], { m: [3, 5], a: [5, 5], b: [6, 5] }, 'm');
  assert.deepEqual(ev(cast(s, 'magic_missile', { target: 'a' }), 'spellHit').map((e) => e.target), ['a', 'b']);
  const L = setup([mage(['15B']), dummy('a')], { m: [3, 5], a: [6, 5] }, 'm');
  const base = setup([mage([]), dummy('a')], { m: [3, 5], a: [6, 5] }, 'm');
  const dl = ev(cast(L, 'magic_missile', { target: 'a' }), 'spellHit'), db = ev(cast(base, 'magic_missile', { target: 'a' }), 'spellHit');
  assert.equal(dl.length, 1);
  assert.ok(dl[0].damage > db[0].damage * 1.6);
});

const cleric = (forms) => withForms(hero('cleric', 'c', { level: 20 }), 'heal', forms);
const hurt = (id, hp = 10) => ({ ...hero('warrior', id, { level: 8 }), hp });

test('Heal: Soothing cures bleed, Radiant splashes to neighbours, Lasting adds regen, Life Surge raises the downed', () => {
  const bleeding = { ...hurt('w'), statuses: [{ id: 'bleed', rounds: 3 }] };
  let r = cast(setup([cleric(['5A']), bleeding], { c: [3, 5], w: [4, 5] }, 'c'), 'heal', { target: 'w' });
  assert.ok(ev(r, 'statusCured').some((e) => e.status === 'bleed'));
  r = cast(setup([cleric(['5A', '10A']), hurt('w'), hurt('x')], { c: [3, 5], w: [4, 5], x: [4, 6] }, 'c'), 'heal', { target: 'w' });
  assert.equal(ev(r, 'healed').length >= 2 || ev(r, 'heal').length >= 2 || r.state.units.x.hp > 10, true);
  r = cast(setup([cleric(['5A', '10B']), hurt('w')], { c: [3, 5], w: [4, 5] }, 'c'), 'heal', { target: 'w' });
  assert.ok(r.state.units.w.statuses.some((s) => s.id === 'regen'));
  const down = { ...hurt('w', 0), down: true };
  const plain = cast(setup([cleric([]), down], { c: [3, 5], w: [4, 5] }, 'c'), 'heal', { target: 'w' });
  assert.equal(plain.events[0].type, 'rejected');
  r = cast(setup([cleric(['5A', '10A', '15B']), down], { c: [3, 5], w: [4, 5] }, 'c'), 'heal', { target: 'w' });
  assert.ok(ev(r, 'revived').length === 1 && r.state.units.w.hp > 0);
});

test('Heal 15A Revitalize gives a shield', () => {
  const r = cast(setup([cleric(['5A', '10A', '15A']), hurt('w')], { c: [3, 5], w: [4, 5] }, 'c'), 'heal', { target: 'w' });
  assert.ok(r.state.units.w.statuses.some((s) => s.id === 'absorb'));
});

const druid = (forms) => withForms(hero('druid', 'd', { level: 20 }), 'thorn', forms);
test('Thorn: Barbed always bleeds; Entangling roots; Volley throws five; Heartroot drains', () => {
  let r = cast(setup([druid(['5A']), dummy('t')], { d: [3, 5], t: [6, 5] }, 'd'), 'thorn', { target: 't' });
  assert.ok(r.state.units.t.statuses.some((s) => s.id === 'bleed'));
  r = cast(setup([druid(['5A', '10A']), dummy('t')], { d: [3, 5], t: [6, 5] }, 'd'), 'thorn', { target: 't' });
  assert.ok(r.state.units.t.statuses.some((s) => s.id === 'root'));
  r = cast(setup([druid(['5A', '10A', '15A']), dummy('t')], { d: [3, 5], t: [6, 5] }, 'd'), 'thorn', { target: 't' });
  assert.equal(ev(r, 'spellHit').length, 5);
  const wounded = { ...druid(['15B']), hp: 20 };
  r = cast(setup([wounded, dummy('t')], { d: [3, 5], t: [6, 5] }, 'd'), 'thorn', { target: 't' });
  assert.ok(r.state.units.d.hp > 20);
});

const bard = (forms) => withForms(hero('bard', 'b', { level: 20 }), 'lilt', forms);
test('Lilt: Courage grants to-hit, Haste grants a Step, Renewal heals everyone in radius over time', () => {
  let r = cast(setup([bard(['10A']), hurt('w')], { b: [3, 5], w: [4, 5] }, 'b'), 'lilt', { target: 'w' });
  assert.ok(r.state.units.w.statuses.some((s) => s.id === 'courage' && s.toHit === 5));
  r = cast(setup([bard(['10B']), hurt('w')], { b: [3, 5], w: [4, 5] }, 'b'), 'lilt', { target: 'w' });
  assert.ok(r.state.units.w.statuses.some((s) => s.id === 'lilthaste' && s.steps === 1));
  r = cast(setup([bard(['5A', '10A', '15A']), hurt('w'), hurt('x')], { b: [3, 5], w: [4, 5], x: [5, 5] }, 'b'), 'lilt', { target: 'w' });
  assert.ok(r.state.units.w.statuses.some((s) => s.id === 'regen') && r.state.units.x.statuses.some((s) => s.id === 'regen'));
});

const fs = (forms, id = 's') => withForms(hero('spellblade', id, { level: 20 }), 'fire_edge', forms);
test('Fire Edge: Lasting runs 5 rounds, Scorching adds damage and burning, Inferno shares with adjacent allies', () => {
  const st = (r, id = 's') => r.state.units[id].statuses.find((x) => x.id === 'imbue');
  assert.equal(st(cast(setup([fs([])], { s: [3, 5] }, 's'), 'fire_edge', {})).rounds >= 3, true);
  const lasting = st(cast(setup([fs(['5A'])], { s: [3, 5] }, 's'), 'fire_edge', {}));
  const base = st(cast(setup([fs([])], { s: [3, 5] }, 's'), 'fire_edge', {}));
  assert.equal(lasting.rounds - base.rounds, 2);
  const sc = st(cast(setup([fs(['5B'])], { s: [3, 5] }, 's'), 'fire_edge', {}));
  assert.ok(sc.bonusPct > base.bonusPct && sc.burnChance === 25);
  const r = cast(setup([fs(['5B', '10A', '15A']), hero('warrior', 'w')], { s: [3, 5], w: [4, 5] }, 's'), 'fire_edge', {});
  assert.ok(st(r, 'w'));
});

test('spellFx merges chosen forms in level order', () => {
  const u = { forms: { magic_missile: ['15A', '5A', '10B'] } };
  assert.equal(spellFx(u, 'magic_missile').darts.length, 8);
});

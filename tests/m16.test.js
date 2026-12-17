import test from 'node:test';
import assert from 'node:assert/strict';
import { mk, arrange, hero, dummy, ev, applyCommand } from './helpers.js';
import { skillMods, capstoneOf } from '../src/engine/skills.js';

const lv = (u, id, n) => ({ ...u, skillLv: { [id]: n }, forms: {} });
const cast = (s, spell, extra) => applyCommand(s, { type: 'cast', unit: s.active, spell, ...extra });

test('capstones only exist at skill level 20', () => {
  const m = lv(hero('mage', 'm', { level: 25 }), 'magic_missile', 19);
  assert.equal(capstoneOf(m, 'magic_missile'), null);
  assert.equal(capstoneOf(lv(m, 'magic_missile', 20), 'magic_missile').name, 'Starfall');
  assert.ok(skillMods(lv(hero('warrior', 'w', { level: 25 }), 'guard', 20), 'guard').power > skillMods(lv(hero('warrior', 'w', { level: 25 }), 'guard', 19), 'guard').power + 0.4);
});

test('Starfall: ten darts spread over every enemy in reach', () => {
  const m = lv(hero('mage', 'm', { level: 25, mp: 99 }), 'magic_missile', 20);
  const s = arrange(mk([m, dummy('a'), dummy('b'), dummy('c')], 3), { m: [3, 5], a: [6, 5], b: [6, 6], c: [7, 4] }, 'm');
  const r = cast(s, 'magic_missile', { target: 'a' });
  const hits = ev(r, 'spellHit'); assert.equal(hits.length, 10);
  assert.deepEqual([...new Set(hits.map((h) => h.target))].sort(), ['a', 'b', 'c']);
});

test('Aria of Ages heals everyone 30%, cleanses and hastes; Divine Restoration fills the target and chains', () => {
  const b = lv(hero('bard', 'b', { level: 25 }), 'lilt', 20), w = hero('warrior', 'w'), x = hero('mage', 'x');
  let s = arrange(mk([b, w, x, dummy('d')], 3), { b: [3, 5], w: [4, 5], x: [5, 5], d: [9, 9] }, 'b');
  s.units.w.hp = 10; s.units.w.statuses = [{ id: 'poison', rounds: 3 }];
  let r = cast(s, 'lilt', { target: 'w' }); assert.notEqual(r.events[0].type, 'rejected', JSON.stringify(r.events[0]));
  const w2 = r.state.units.w; assert.ok(w2.hp >= 10 + Math.floor(w2.maxHp * 0.25));
  assert.ok(!w2.statuses.some((q) => q.id === 'poison') && w2.statuses.some((q) => q.id === 'haste'));
  const c = lv(hero('cleric', 'c', { level: 25 }), 'heal', 20);
  s = arrange(mk([c, w, x, dummy('d')], 3), { c: [3, 5], w: [4, 5], x: [5, 5], d: [9, 9] }, 'c');
  s.units.w.hp = 5; s.units.x.hp = 5; s.units.w.statuses = [{ id: 'poison', rounds: 3 }];
  r = cast(s, 'heal', { target: 'w' });
  assert.equal(r.state.units.w.hp, r.state.units.w.maxHp); assert.equal(r.state.units.x.hp, r.state.units.x.maxHp);
  assert.ok(!r.state.units.w.statuses.some((q) => q.id === 'poison'));
});

test('Briar Lance roots the enemies next to the target; Sunblade lasts the whole battle', () => {
  const d = lv(hero('druid', 'd', { level: 25 }), 'thorn', 20);
  const s = arrange(mk([d, dummy('a'), dummy('b')], 3), { d: [3, 5], a: [6, 5], b: [7, 5] }, 'd');
  const r = cast(s, 'thorn', { target: 'a' });
  assert.ok(r.state.units.b.statuses.some((q) => q.id === 'root'), JSON.stringify(r.events.map((e) => e.type)));
  const sb = lv(hero('spellblade', 's', { level: 25 }), 'fire_edge', 20);
  const s2 = arrange(mk([sb, dummy('a')], 3), { s: [3, 5], a: [9, 9] }, 's');
  const r2 = cast(s2, 'fire_edge', {});
  const im = r2.state.units.s.statuses.find((q) => q.id === 'imbue'); assert.ok(im && im.rounds >= 50, JSON.stringify(r2.events[0]));
});

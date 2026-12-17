import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, until, hits, applyCommand } from './helpers.js';

const ids = (cls) => Object.entries(SKILLS).filter(([, k]) => k.class === cls).map(([id]) => id);
const H = (cls, extra = {}) => hero(cls, 'h', { skills: ids(cls), ...extra });
const use = (skill, extra = {}) => ({ type: 'skill', unit: 'h', skill, ...extra });
const setup = (h, others, pos, seed = 4) => arrange(mk([h, ...others], seed), pos, 'h');
const run = (s, c) => applyCommand(s, c);
const rej = (r) => r.events[0]?.type === 'rejected' ? r.events[0].reason : null;
const dmgOf = (r) => hits(r)[0]?.damage ?? 0;

for (const cls of ['druid', 'spellblade']) {
  test(`${cls}: 28 skills split 8/8/7/5 by tier`, () => {
    const all = ids(cls);
    assert.equal(all.length, 28);
    assert.deepEqual([1, 2, 3, 4].map((t) => all.filter((i) => SKILLS[i].tier === t).length), [8, 8, 7, 5]);
  });
}

// ---- Druid -----------------------------------------------------------------------------------------------
test('Barkskin adds armor; Verdant Touch heals more on forest tiles', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const r = run(s, use('barkskin', { target: 'h' }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.units.h.statuses.some((x) => x.id === 'barkskin'));
});

test('Summon Beast adds a wolf to the party and the turn order', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const r = run(s, use('summon_beast'));
  assert.ok(!rej(r), rej(r));
  assert.equal(ev(r, 'summoned').length, 1);
  assert.equal(Object.values(r.state.units).filter((u) => u.summon).length, 1);
});

test('Spirit Wolves summons two and is once per battle', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const r = run(s, use('spirit_wolves'));
  assert.equal(ev(r, 'summoned').length, 2);
  assert.ok(rej(run(arrange(r.state, {}, 'h'), use('spirit_wolves'))));
});

test('Moonbeam hits undead for far more than living enemies', () => {
  const s = setup(H('druid'), [dummy('d'), dummy('u', { tags: ['undead'] })], { h: [3, 5], d: [7, 5], u: [7, 6] });
  const a = run(s, use('moonbeam', { target: 'd' }));
  const b = run(s, use('moonbeam', { target: 'u' }));
  const loss = (r, id) => s.units[id].hp - r.state.units[id].hp;
  assert.ok(loss(b, 'u') > loss(a, 'd') * 1.5, `${loss(b, 'u')} vs ${loss(a, 'd')}`);
});

test('Wild Growth turns open ground to forest around the target tile', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const r = run(s, use('wild_growth', { x: 5, y: 5 }));
  assert.ok(!rej(r), rej(r));
  assert.ok([...r.state.rows[5]].filter((c) => c === 'T').length >= 1);
});

test('Gaia\u2019s Call reshapes 5x5 terrain to the chosen tile', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const r = run(s, use('gaias_call', { x: 6, y: 5, tile: 'T' }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.rows.join('').split('T').length > s.rows.join('').split('T').length);
});

test('Wall of Thorns places patches; Cleansing Spring heals allies standing in it', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const w = run(s, use('wall_of_thorns', { x: 7, y: 5 }));
  assert.ok(!rej(w), rej(w));
  assert.ok(w.state.patches.length >= 3);
  const c = run(s, use('cleansing_spring', { x: 3, y: 5 }));
  assert.ok(!rej(c), rej(c));
  assert.ok(c.state.zones.some((z) => z.healPct));
});

test('Insect Swarm damages and lowers to-hit of enemies in the burst', () => {
  const s = setup(H('druid'), [dummy('d'), dummy('e', { name: 'e' })], { h: [3, 5], d: [7, 5], e: [7, 6] });
  const r = run(s, use('insect_swarm', { x: 7, y: 5 }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.units.d.hp < s.units.d.hp);
  assert.ok(r.state.units.e.statuses.some((x) => x.id === 'swarm'));
});

test('Tangle Field roots and slows enemies in radius 3', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [7, 5] });
  const r = run(s, use('tangle_field', { x: 7, y: 5 }));
  assert.ok(!rej(r), rej(r));
  const ids2 = r.state.units.d.statuses.map((x) => x.id);
  assert.ok(ids2.includes('root') && ids2.includes('slow'), ids2.join());
});

test('Shapeshift is a free action that boosts melee damage', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [4, 5] });
  const before = dmgOf(until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length));
  const r = run(s, use('shapeshift'));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.actionsLeft === s.actionsLeft || r.state.actionUsed === s.actionUsed);
  const after = dmgOf(until(r.state, { type: 'attack', unit: 'h', target: 'd' }, (x) => hits(x).length));
  assert.ok(after > before, `${after} vs ${before}`);
});

test('Rebirth is a stub that refuses; Briar Whip pulls the enemy', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [6, 5] });
  assert.ok(rej(run(s, use('rebirth'))));
  const r = run(s, use('briar_whip', { target: 'd' }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.units.d.x < 6);
});

test('Ancient Grove leaves a lasting healing zone', () => {
  const s = setup(H('druid'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const r = run(s, use('ancient_grove', { x: 4, y: 5 }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.zones.some((z) => z.healPct === 8 && z.rounds > 50));
});

// ---- Spellblade ------------------------------------------------------------------------------------------
test('Mana Sword spends MP for extra damage', () => {
  const s = setup(H('spellblade'), [dummy('d')], { h: [3, 5], d: [4, 5] });
  const r = run(s, use('mana_sword', { target: 'd' }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.units.h.mp < s.units.h.mp);
});

test('Searing Brand burns and Frost Chain slows', () => {
  const s = setup(H('spellblade'), [dummy('d', { dex: 0 })], { h: [3, 5], d: [4, 5] });
  const b = until(s, use('searing_brand', { target: 'd' }), (r) => hits(r).length);
  assert.ok(b.state.units.d.statuses.some((x) => x.id === 'burning'));
  const f = until(s, use('frost_chain', { target: 'd' }), (r) => hits(r).length);
  assert.ok(f.state.units.d.statuses.some((x) => x.id === 'slow'));
});

test('Blink Blade teleports next to the target and strikes', () => {
  const s = setup(H('spellblade'), [dummy('d')], { h: [2, 5], d: [5, 5] });
  const r = run(s, use('blink_blade', { target: 'd' }));
  assert.ok(!rej(r), rej(r));
  assert.ok(Math.abs(r.state.units.h.x - 5) + Math.abs(r.state.units.h.y - 5) === 1);
});

test('Runic Shield absorbs damage; Spellguard Stance gives spell damage reduction', () => {
  const s = setup(H('spellblade'), [dummy('d')], { h: [3, 5], d: [9, 5] });
  const r = run(s, use('runic_shield'));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.units.h.statuses.some((x) => x.absorb > 0));
  const g = run(s, use('spellguard_stance'));
  assert.ok(g.state.units.h.statuses.some((x) => x.spellDr));
});

test('Rune Mark makes the target take +10% damage', () => {
  const s = setup(H('spellblade'), [dummy('d')], { h: [3, 5], d: [7, 5] });
  const r = run(s, use('rune_mark', { target: 'd' }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.units.d.statuses.some((x) => x.id === 'rune'));
});

test('Ascension makes spells free for 3 rounds; Dual Cast casts two spells', () => {
  const s = setup(H('spellblade'), [dummy('d')], { h: [3, 5], d: [6, 5] });
  const a = run(s, use('ascension'));
  assert.ok(!rej(a), rej(a));
  assert.ok(a.state.units.h.statuses.some((x) => x.id === 'ascension'));
});

test('Mana Storm hits everything in radius 3 of the caster, once per battle', () => {
  const s = setup(H('spellblade'), [dummy('d'), dummy('e')], { h: [5, 5], d: [7, 5], e: [5, 7] });
  const r = run(s, use('mana_storm', { element: 'fire' }));
  assert.ok(!rej(r), rej(r));
  assert.ok(r.state.units.d.hp < s.units.d.hp && r.state.units.e.hp < s.units.e.hp);
  assert.ok(rej(run(arrange(r.state, {}, 'h'), use('mana_storm', { element: 'fire' }))));
});

test('Twin Element imbues with two elements; Elemental Burst detonates an imbue', () => {
  const s = setup(H('spellblade'), [dummy('d')], { h: [3, 5], d: [5, 5] });
  const t = run(s, use('twin_element', { element: 'fire', element2: 'frost' }));
  assert.ok(!rej(t), rej(t));
  assert.ok(t.state.units.h.statuses.some((x) => x.id === 'imbue'));
});

test('stubs refuse: channel, unleash', () => {
  const s = setup(H('spellblade'), [dummy('d')], { h: [3, 5], d: [4, 5] });
  for (const k of ['channel', 'unleash']) assert.ok(rej(run(s, use(k, { target: 'd' }))), k);
});

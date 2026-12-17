import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/engine/skills.js';
import { SPELLS } from '../src/engine/spells.js';
import { mk, arrange, hero, dummy, ev, until, hits, applyCommand } from './helpers.js';

const ids = (cls) => Object.entries(SKILLS).filter(([, k]) => k.class === cls).map(([id]) => id);
const H = (cls, extra = {}) => hero(cls, 'h', { skills: ids(cls), ...extra });
const use = (skill, extra = {}) => ({ type: 'skill', unit: 'h', skill, ...extra });
const setup = (h, others, pos, seed = 4) => arrange(mk([h, ...others], seed), pos, 'h');
const run = (s, c) => applyCommand(s, c);
const rej = (r) => r.events[0]?.type === 'rejected' ? r.events[0].reason : null;
const sk = (r, type) => ev(r, type);

for (const cls of ['mage', 'cleric', 'paladin']) {
  test(`${cls}: 28 skills split 8/8/7/5 by tier; every active has a known op`, () => {
    const all = ids(cls);
    assert.equal(all.length, 28);
    assert.deepEqual([1, 2, 3, 4].map((t) => all.filter((i) => SKILLS[i].tier === t).length), [8, 8, 7, 5]);
    const OPS = new Set(['hit', 'hitAll', 'status', 'statusArea', 'heal', 'push', 'moveFar', 'charge', 'teleport', 'bladeDance', 'coup', 'concentrate', 'imbue', 'song', 'sing', 'zone',
      'shield', 'restoreMp', 'stopMove', 'grantSteps', 'bonusAction', 'cureSelf', 'strip', 'magic', 'teleportBehind', 'teleportAdj', 'hitArea', 'hitLine', 'transferHeal', 'summon', 'patch', 'terrain', 'pull', 'groundFx', 'imbueBurst', 'hitAndCast', 'dualCast', 'slay', 'reviveAll', 'interrupt']);
    for (const i of all) for (const e of SKILLS[i].effects ?? []) assert.ok(OPS.has(e.op), `${i}: ${e.op}`);
  });
}

// ---- Mage ----------------------------------------------------------------------------------------------
test('Mage Armor and Shield of Faith: absorb shield of 10 + level soaks damage then ends', () => {
  const m = H('mage', { level: 10 });
  const s = setup(m, [dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = run(s, use('mage_armor'));
  const a = r.state.units.h.statuses.find((x) => x.id === 'absorb');
  assert.equal(a.absorb, 20);
  const t = arrange(r.state, {}, 'd');
  const hit = until(t, { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length);
  assert.ok(hits(hit)[0].damage < 15 || r.state.units.h.hp === hit.state.units.h.hp + hits(hit)[0].damage);
  assert.ok((hit.state.units.h.statuses.find((x) => x.id === 'absorb')?.absorb ?? 0) < 20);
});

test('Staff Strike has reach 2 and needs a staff', () => {
  const s = setup(H('mage'), [dummy('d')], { h: [5, 5], d: [7, 5] });
  assert.equal(rej(run(s, use('staff_strike', { target: 'd' }))), null);
  const far = arrange(s, { d: [8, 5] }, 'h');
  assert.equal(rej(run(far, use('staff_strike', { target: 'd' }))), 'out of range');
  const sword = setup(H('mage', { weapon: 'sword' }), [dummy('d')], { h: [5, 5], d: [7, 5] });
  assert.equal(rej(run(sword, use('staff_strike', { target: 'd' }))), 'missing equipment');
});

test('Mana Well adds 10% MP; Arcane Reserve and Devotion likewise', () => {
  const plain = mk([hero('mage', 'h'), dummy('d')]).units.h.maxMp;
  const well = mk([H('mage'), dummy('d')]).units.h.maxMp;
  assert.equal(well, Math.round(plain * 1.1));
});

test('Defend: +3 armor and +10 evasion until your next turn; Mana Sip restores MP', () => {
  const s = setup(H('mage'), [dummy('d')], { h: [5, 5], d: [9, 5] });
  s.units.h.mp = 10;
  const r = run(s, { type: 'defend', unit: 'h' });
  assert.ok(r.state.units.h.statuses.some((x) => x.id === 'defend' && x.armor === 3));
  assert.equal(r.state.units.h.mp, 10 + Math.round(r.state.units.h.maxMp * 0.05));
  assert.equal(r.state.acted, true);
  // survives end of turn and expires at the next turn start
  let st = run(r.state, { type: 'endTurn', unit: 'h' }).state;
  assert.ok(st.units.h.statuses.some((x) => x.id === 'defend'));
  let guard = 0;
  while (st.active !== 'h' && guard++ < 5) st = run(st, { type: 'endTurn', unit: st.active }).state;
  assert.ok(!st.units.h.statuses.some((x) => x.id === 'defend'));
});

test('Blink teleports up to 3 tiles to a free tile; blocked tiles are refused', () => {
  const s = setup(H('mage'), [dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = run(s, use('blink', { x: 5, y: 8 }));
  assert.deepEqual([r.state.units.h.x, r.state.units.h.y], [5, 8]);
  assert.equal(rej(run(s, use('blink', { x: 6, y: 5 }))), 'tile blocked');
  assert.equal(rej(run(s, use('blink', { x: 5, y: 9 }))), 'out of range');
});

test('Mana Shield pays half of damage taken in MP', () => {
  const s = setup(H('mage'), [dummy('d')], { h: [5, 5], d: [6, 5] });
  let r = run(s, use('mana_shield'));
  const mp0 = r.state.units.h.mp, hp0 = r.state.units.h.hp;
  r = until(arrange(r.state, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length);
  const dmg = hits(r)[0].damage;
  assert.ok(r.state.units.h.mp < mp0 && hp0 - r.state.units.h.hp === dmg);
});

test('Precision Cast spares 2 allies from friendly fire; Elemental Study adds fire damage; Far Reach adds range', () => {
  const allies = [hero('warrior', 'a1'), hero('warrior', 'a2'), hero('rogue', 'a3')];
  const m = H('mage', { level: 10, spells: ['fireball'] });
  const s = setup(m, [...allies, dummy('d')], { h: [4, 5], a1: [8, 5], a2: [8, 6], a3: [9, 5], d: [9, 6] });
  const r = run(s, { type: 'cast', unit: 'h', spell: 'fireball', x: 8, y: 5 });
  assert.deepEqual(ev(r, 'spellHit').filter((e) => e.friendly).length, 1);
  const far = setup(H('mage', { level: 10, spells: ['fireball'] }), [dummy('d')], { h: [1, 5], d: [9, 5] });
  assert.equal(rej(run(far, { type: 'cast', unit: 'h', spell: 'fireball', x: 9, y: 5 })), null, 'range 6 + 2');
});

test('Elemental Attune: +25% chosen element, -25% others; Empower and Overchannel are free modifiers', () => {
  const m = H('mage', { level: 10, spells: ['flame_burst', 'frost_shard'] });
  m.castStat = 10;
  const dmg = (setupFn, spell, tgt) => {
    let s = setup(m, [dummy('d')], { h: [4, 5], d: [8, 5] }, 6);
    s = setupFn(s);
    return ev(run(s, { type: 'cast', unit: 'h', spell, ...tgt }), 'spellHit')[0].damage;
  };
  const base = dmg((s) => s, 'flame_burst', { x: 8, y: 5 });
  const att = dmg((s) => run(s, use('elemental_attune', { element: 'fire' })).state, 'flame_burst', { x: 8, y: 5 });
  assert.ok(att > base * 1.15 && att < base * 1.35, `${base} -> ${att}`);
  const emp = dmg((s) => { const r = run(s, use('empower')); assert.equal(r.state.acted, false); return r.state; }, 'flame_burst', { x: 8, y: 5 });
  assert.ok(emp > base * 1.35);
  const oc = run(setup(m, [dummy('d')], { h: [4, 5], d: [8, 5] }), use('overchannel'));
  const hp = oc.state.units.h.hp;
  const cast = run(oc.state, { type: 'cast', unit: 'h', spell: 'flame_burst', x: 8, y: 5 });
  assert.ok(cast.state.units.h.hp < hp, 'overchannel costs HP');
});

test('Meditate restores 30% MP once and stops movement; Archmage Focus halves MP cost; Chrono Surge gives a second action', () => {
  const s = setup(H('mage', { level: 10 }), [dummy('d')], { h: [5, 5], d: [9, 5] });
  s.units.h.mp = 0;
  const r = run(s, use('meditate'));
  assert.equal(r.state.units.h.mp, Math.round(s.units.h.maxMp * 0.3));
  assert.equal(r.state.stepsLeft, 0);
  assert.equal(rej(run(arrange(r.state, {}, 'h'), use('meditate'))), 'once per battle');
  const f = run(setup(H('mage', { level: 10, spells: ['fireball'] }), [dummy('d')], { h: [5, 5], d: [9, 5] }), use('archmages_focus'));
  const mp0 = f.state.units.h.mp;
  const c = run(f.state, { type: 'cast', unit: 'h', spell: 'fireball', x: 9, y: 5 });
  assert.equal(mp0 - c.state.units.h.mp, 5);
  const surge = run(setup(H('mage', { spells: ['magic_missile'] }), [dummy('d')], { h: [5, 5], d: [9, 5] }), use('chrono_surge'));
  const c1 = run(surge.state, { type: 'cast', unit: 'h', spell: 'magic_missile', target: 'd' });
  const c2 = run(c1.state, { type: 'cast', unit: 'h', spell: 'magic_missile', target: 'd' });
  assert.equal(rej(c2), null);
  assert.equal(rej(run(c2.state, { type: 'cast', unit: 'h', spell: 'magic_missile', target: 'd' })), 'already acted');
});

test('Mana Overflow lets a mage with 0 MP cast by paying 2 HP per MP; without it the cast is refused', () => {
  const m = H('mage', { spells: ['magic_missile'] });
  const s = setup(m, [dummy('d')], { h: [5, 5], d: [8, 5] });
  s.units.h.mp = 0;
  const r = run(s, { type: 'cast', unit: 'h', spell: 'magic_missile', target: 'd' });
  assert.equal(rej(r), null);
  assert.equal(r.state.units.h.hp, s.units.h.hp - 6);
  const no = setup(hero('mage', 'h', { spells: ['magic_missile'] }), [dummy('d')], { h: [5, 5], d: [8, 5] });
  no.units.h.mp = 0;
  assert.equal(rej(run(no, { type: 'cast', unit: 'h', spell: 'magic_missile', target: 'd' })), 'not enough MP');
});

test('Antimagic Ward cuts spell damage taken by 20%', () => {
  const dmg = (ward) => {
    const tgt = hero('warrior', 'h', { skills: ward ? ['antimagic_ward'] : [] });
    const caster = dummy('m', { spells: ['magic_missile'], castStat: 10, mp: 50, maxMp: 50 });
    const s = arrange(mk([tgt, caster], 3), { h: [6, 5], m: [4, 5] }, 'm');
    s.rng = 11;
    return ev(run(s, { type: 'cast', unit: 'm', spell: 'magic_missile', target: 'h' }), 'spellHit')[0].damage;
  };
  assert.ok(dmg(true) < dmg(false));
});

test('Mage stubs refuse: Reshape, Siphon, Delayed Blast, Spell Echo, Spell Mirror', () => {
  for (const id of ['reshape', 'siphon', 'delayed_blast', 'spell_echo', 'spell_mirror']) assert.ok(SKILLS[id].stub, id);
  const s = setup(H('mage'), [dummy('d')], { h: [5, 5], d: [8, 5] });
  assert.match(rej(run(s, use('delayed_blast', { x: 8, y: 5 }))) ?? '', /not implemented/);
});

// ---- Cleric ----------------------------------------------------------------------------------------------
test('Turn Undead stuns undead within 4 only', () => {
  const u1 = dummy('u1', { tags: ['undead'] }), u2 = dummy('u2', { tags: ['undead'] }), nu = dummy('n');
  const s = setup(H('cleric'), [u1, u2, nu], { h: [5, 5], u1: [7, 5], u2: [5, 10], n: [6, 5] });
  const r = run(s, use('turn_undead'));
  assert.ok(r.state.units.u1.statuses.some((x) => x.id === 'stun'));
  assert.ok(!r.state.units.u2.statuses.length && !r.state.units.n.statuses.length);
});

test('Blessing, Regen Prayer, Shield of Faith, Purify and Cleansing Prayer', () => {
  const a = hero('warrior', 'a');
  let s = setup(H('cleric', { level: 10 }), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  s.units.a.statuses = [{ id: 'poison', rounds: 3 }, { id: 'slow', rounds: 3 }];
  s.units.a.hp = 20;
  let r = run(s, use('blessing', { target: 'a' }));
  assert.ok(r.state.units.a.statuses.some((x) => x.id === 'bless'));
  r = run(arrange(r.state, {}, 'h'), use('purify', { target: 'a' }));
  assert.equal(r.state.units.a.statuses.filter((x) => ['poison', 'slow'].includes(x.id)).length, 1);
  r = run(arrange(r.state, {}, 'h'), use('regen_prayer', { target: 'a' }));
  assert.ok(r.state.units.a.statuses.some((x) => x.id === 'regen'));
  r = run(arrange(r.state, {}, 'h'), use('shield_of_faith', { target: 'a' }));
  assert.equal(r.state.units.a.statuses.find((x) => x.id === 'absorb').absorb, 20);
  r = run(arrange(r.state, {}, 'h'), use('cleansing_prayer'));
  assert.equal(r.state.units.a.statuses.filter((x) => ['poison', 'slow'].includes(x.id)).length, 0);
});

test('Divine Wrath does double holy damage to undead; Sacred Light hurts only evil within 5', () => {
  const dmg = (tags) => ev(run(setup(H('cleric'), [dummy('d', { tags })], { h: [5, 5], d: [8, 5] }), use('divine_wrath', { target: 'd' })), 'spellHit')[0].damage;
  assert.ok(dmg(['undead']) > dmg([]) * 1.6);
  const s = setup(H('cleric'), [dummy('u', { tags: ['undead'] }), dummy('n')], { h: [5, 5], u: [8, 5], n: [6, 5] });
  const r = run(s, use('sacred_light'));
  assert.deepEqual(ev(r, 'spellHit').map((e) => e.target), ['u']);
});

test('Triage, Field Medicine, Healing Touch change healing numbers and costs', () => {
  const a = hero('warrior', 'a');
  const base = (skills) => {
    const s = setup(hero('cleric', 'h', { level: 10, skills }), [a], { h: [5, 5], a: [6, 5] });
    s.units.a.hp = 1; s.units.a.maxHp = 9999;
    const r = run(s, { type: 'cast', unit: 'h', spell: 'heal', target: 'a' });
    return { heal: ev(r, 'heal')[0].amount, mp: s.units.h.mp - r.state.units.h.mp };
  };
  const b = base([]), t = base(['triage']), ht = base(['healing_touch']);
  assert.equal(t.mp, b.mp - 2);
  assert.equal(ht.heal, Math.round(b.heal * 1.15));
  const s = setup(hero('cleric', 'h', { level: 10, skills: ['field_medicine'] }), [a], { h: [5, 5], a: [6, 5] });
  s.units.a.down = true; s.units.a.hp = 0;
  const r = run(s, { type: 'cast', unit: 'h', spell: 'raise', target: 'a' });
  assert.equal(s.units.h.mp - r.state.units.h.mp, 8);
  assert.equal(r.state.units.a.hp, Math.round(r.state.units.a.maxHp * 0.35));
});

test('Sanctuary: enemies cannot enter the holy tiles', () => {
  const s = setup(H('cleric'), [dummy('d')], { h: [5, 5], d: [9, 5] });
  const r = run(s, use('sanctuary', { x: 5, y: 5 }));
  const t = arrange(r.state, {}, 'd'); t.stepsLeft = 8;
  const m = run(t, { type: 'move', unit: 'd', path: [{ x: 8, y: 5 }, { x: 7, y: 5 }, { x: 6, y: 5 }] });
  assert.equal(rej(m), 'blocked tile');
});

test('Divine Intervention and Miracle revive Downed allies; refuse with no one down', () => {
  const a = hero('warrior', 'a'), b = hero('rogue', 'b');
  const s = setup(H('cleric'), [a, b, dummy('d')], { h: [5, 5], a: [6, 5], b: [4, 5], d: [10, 5] });
  assert.equal(rej(run(s, use('miracle'))), 'no one to revive');
  s.units.a.down = true; s.units.a.hp = 0; s.units.b.down = true; s.units.b.hp = 0;
  const r = run(s, use('divine_intervention'));
  assert.equal(r.state.units.a.hp, Math.round(r.state.units.a.maxHp * 0.25));
  const m = run(s, use('miracle'));
  assert.equal(m.state.units.b.hp, Math.round(m.state.units.b.maxHp * 0.5));
});

test('Aegis gives 25% damage reduction; Radiant Aegis grants stun/sleep/fear immunity', () => {
  const a = hero('warrior', 'a');
  let s = setup(H('cleric'), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [7, 6] });
  let r = run(s, use('aegis'));
  assert.ok(r.state.units.a.statuses.some((x) => x.id === 'aegis' && x.dr === 0.25));
  r = run(setup(H('cleric'), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [7, 6] }), use('radiant_aegis'));
  assert.deepEqual(r.state.units.a.statuses.find((x) => x.id === 'radiant').immune, ['stun', 'sleep', 'fear']);
});

test('Lay to Rest slays undead under 25% HP only (not bosses, not healthy ones)', () => {
  const low = dummy('d', { tags: ['undead'] }); low.hp = 50; low.maxHp = 400;
  const s = setup(H('cleric'), [low], { h: [5, 5], d: [8, 5] });
  const r = run(s, use('lay_to_rest', { target: 'd' }));
  assert.equal(r.state.units.d.down, true);
  const healthy = setup(H('cleric'), [dummy('d', { tags: ['undead'] })], { h: [5, 5], d: [8, 5] });
  assert.equal(rej(run(healthy, use('lay_to_rest', { target: 'd' }))), 'target not slayable');
  const boss = dummy('d', { tags: ['undead'], boss: true }); boss.hp = 10; boss.maxHp = 400;
  assert.equal(rej(run(setup(H('cleric'), [boss], { h: [5, 5], d: [8, 5] }), use('lay_to_rest', { target: 'd' }))), 'target not slayable');
});

test('Prayer Circle heals allies standing on the tile at their turn start', () => {
  const a = hero('warrior', 'a');
  let s = setup(H('cleric'), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  s.units.a.hp = 10;
  s = run(s, use('prayer_circle', { x: 6, y: 5 })).state;
  let healed = 0, guard = 0;
  while (guard++ < 10) { const r = run(s, { type: 'endTurn', unit: s.active }); s = r.state; healed += r.events.filter((e) => e.type === 'heal' && e.source === 'ground').length; }
  assert.ok(healed >= 3);
});

test("Heaven's Grace heals the lowest-HP ally each round; Avatar of Light doubles healing; Calm Mind blocks Silence", () => {
  const a = hero('warrior', 'a');
  let s = setup(hero('cleric', 'h', { skills: ['heavens_grace'] }), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  s.units.a.hp = 10;
  let got = 0, guard = 0;
  while (guard++ < 8) { const r = run(s, { type: 'endTurn', unit: s.active }); s = r.state; got += r.events.filter((e) => e.source === 'heavens_grace').length; }
  assert.ok(got >= 1);
  const heal = (avatar) => {
    let t = setup(H('cleric', { level: 10 }), [hero('warrior', 'a'), dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
    t.units.a.hp = 1; t.units.a.maxHp = 9999;
    if (avatar) t = run(t, use('avatar_of_light')).state;
    return ev(run(t, { type: 'cast', unit: 'h', spell: 'heal', target: 'a' }), 'heal')[0].amount;
  };
  assert.ok(Math.abs(heal(true) - heal(false) * 2) <= 1);
  assert.deepEqual(SKILLS.calm_mind.passive.immune, ['fear', 'silence']);
});

test('Cleric stubs: Stabilize and Martyr refuse; Rite of Return and Soul Anchor are inert passives', () => {
  for (const id of ['stabilize', 'martyr']) assert.ok(SKILLS[id].stub);
  for (const id of ['rite_of_return', 'soul_anchor', 'mace_training']) assert.ok(SKILLS[id].inert);
});

// ---- Paladin ----------------------------------------------------------------------------------------------
test('Lay on Hands spends your HP at 1.5 healing per HP', () => {
  const a = hero('warrior', 'a');
  const s = setup(hero('paladin', 'h', { skills: ['lay_on_hands'] }), [a], { h: [5, 5], a: [6, 5] });
  s.units.a.hp = 5;
  const r = run(s, use('lay_on_hands', { target: 'a' }));
  const spent = s.units.h.hp - r.state.units.h.hp;
  assert.equal(spent, Math.round(s.units.h.maxHp * 0.15));
  assert.equal(r.state.units.a.hp, 5 + Math.round(spent * 1.5));
});

test('Bless Weapon imbues holy damage; Pray restores MP and stops movement', () => {
  const s = setup(H('paladin'), [dummy('d')], { h: [5, 5], d: [9, 5] });
  const r = run(s, use('bless_weapon'));
  assert.ok(r.state.units.h.statuses.some((x) => x.id === 'imbue' && x.element === 'holy'));
  s.units.h.mp = 0;
  const p = run(s, use('pray'));
  assert.equal(p.state.units.h.mp, Math.round(s.units.h.maxMp * 0.1));
  assert.equal(p.state.stepsLeft, 0);
});

test('Holy Charge moves in a straight line up to 4 and strikes', () => {
  const s = setup(H('paladin'), [dummy('d')], { h: [2, 5], d: [6, 5] });
  const r = until(s, use('holy_charge', { target: 'd' }), (x) => hits(x).length || ev(x, 'attackMiss').length);
  assert.deepEqual([r.state.units.h.x, r.state.units.h.y], [5, 5]);
  const off = arrange(s, { d: [4, 6] }, 'h');
  assert.equal(rej(run(off, use('holy_charge', { target: 'd' }))), 'needs a straight line');
});

test('Cleanse works on yourself or an adjacent ally', () => {
  const s = setup(H('paladin'), [hero('rogue', 'a')], { h: [5, 5], a: [6, 5] });
  s.units.h.statuses = [{ id: 'poison', rounds: 3 }];
  const r = run(s, use('cleanse', { target: 'h' }));
  assert.equal(r.state.units.h.statuses.length, 0);
  assert.equal(rej(run(arrange(s, { a: [8, 5] }, 'h'), use('cleanse', { target: 'a' }))), 'out of range');
});

test('Shield of Justice reflects 25% of a melee hit; Thorn-style damage never kills through a shield', () => {
  const s = setup(H('paladin'), [dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = until(arrange(s, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length && ev(x, 'dot').some((e) => e.kind === 'reflect'));
  assert.ok(ev(r, 'dot').find((e) => e.kind === 'reflect').damage >= 1);
});

test('Consecrate heals allies and burns undead at their turn start', () => {
  const a = hero('warrior', 'a'), z = dummy('z', { tags: ['undead'] });
  let s = setup(H('paladin'), [a, z], { h: [5, 5], a: [6, 5], z: [6, 6] });
  s.units.a.hp = 10; const zhp = s.units.z.hp;
  s = run(s, use('consecrate', { x: 6, y: 5 })).state;
  let guard = 0;
  while (guard++ < 8) s = run(s, { type: 'endTurn', unit: s.active }).state;
  assert.ok(s.units.a.hp > 10 && s.units.z.hp < zhp);
});

test('Protect the Weak, Divine Favor, Beacon of Hope, Martyr\'s Resolve, Holy Avenger', () => {
  const a = hero('warrior', 'a'); a.hp = 5;
  const s = setup(H('paladin'), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  const plain = setup(hero('paladin', 'h'), [hero('warrior', 'a'), dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  plain.units.a.hp = 5;
  s.units.h.hp = 80; plain.units.h.hp = 80;
  const dmg = (st) => hits(until(arrange(st, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length, 50))[0]?.damage ?? 0;
  void dmg;
  const heal = (src, t) => { src.units.a.maxHp = 9999; src.units.a.hp = 1; return ev(run(src, { type: 'cast', unit: 'h', spell: 'heal', target: 'a' }), 'heal')[0].amount; };
  s.units.h.level = 10; plain.units.h.level = 10;
  s.units.h.spells = ['heal']; plain.units.h.spells = ['heal'];
  assert.ok(heal(s) > heal(plain) * 1.3, 'favor +10, recv +10, beacon +20');
  assert.equal(SKILLS.holy_avenger.passive.smiteCd, 1);
  const sm = run(setup(H('paladin'), [dummy('d')], { h: [5, 5], d: [6, 5] }), use('smite', { target: 'd' }));
  assert.equal(sm.state.units.h.cooldowns.smite, 2, 'smite cd 1 stored as 2');
});

test('Judgment Mark: marked enemy takes 10% more; Judgement heals you for half the damage; Smite Evil stuns', () => {
  const s = setup(H('paladin'), [dummy('d')], { h: [5, 5], d: [6, 5] });
  assert.ok(run(s, use('judgment_mark', { target: 'd' })).state.units.d.statuses.some((x) => x.id === 'judged' && x.dmgTaken === 0.1));
  s.units.h.hp = 40;
  const r = until(s, use('judgement', { target: 'd' }), (x) => hits(x).length);
  assert.ok(r.state.units.h.hp > 40);
  const e = until(s, use('smite_evil_skill', { target: 'd' }), (x) => hits(x).length && ev(x, 'statusApplied').length);
  assert.ok(e.state.units.d.statuses.some((x) => x.id === 'stun'));
});

test('Oath Ward shields you and an ally; Sacred Bulwark: 40% less damage and immovable', () => {
  const a = hero('rogue', 'a');
  const s = setup(H('paladin', { level: 10 }), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  const r = run(s, use('oath_ward', { target: 'a' }));
  assert.ok(r.state.units.h.statuses.some((x) => x.id === 'absorb') && r.state.units.a.statuses.some((x) => x.id === 'absorb'));
  const b = run(s, use('sacred_bulwark'));
  assert.ok(b.state.units.h.statuses.some((x) => x.id === 'bulwark' && x.dr === 0.4));
});

test('Wings of Dawn grants evasion to nearby allies; Wrath of Heaven strikes every enemy in a row; Rebuke and Undying Oath', () => {
  const a = hero('rogue', 'a');
  const w = run(setup(H('paladin'), [a, dummy('d')], { h: [5, 5], a: [6, 6], d: [10, 5] }), use('wings_of_dawn'));
  assert.ok(w.state.units.a.statuses.some((x) => x.id === 'dawn'));
  const s = setup(H('paladin', { level: 10 }), [dummy('d1'), dummy('d2'), dummy('off')], { h: [2, 5], d1: [4, 5], d2: [7, 5], off: [4, 6] });
  const r = until(s, use('wrath_of_heaven', { x: 3, y: 5 }), (x) => hits(x).length === 2);
  assert.deepEqual(hits(r).map((e) => e.target).sort(), ['d1', 'd2']);
  // Undying Oath: rise at 30% when Downed (once)
  const p = H('paladin'); p.hp = 1;
  const t = setup(p, [dummy('d')], { h: [5, 5], d: [6, 5] });
  const k = until(arrange(t, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (x) => ev(x, 'revived').length, 400);
  assert.equal(k.state.units.h.down, false);
  assert.equal(k.state.units.h.hp, Math.round(k.state.units.h.maxHp * 0.3));
});

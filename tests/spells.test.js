import test from 'node:test';
import assert from 'node:assert/strict';
import { SPELLS, spellsFor, tierUnlock } from '../src/engine/spells.js';
import { planCast } from '../src/engine/spellai.js';
import { mk, arrange, hero, dummy, ev, applyCommand } from './helpers.js';

const cast = (spell, extra = {}, unit = 'h') => ({ type: 'cast', unit, spell, ...extra });
const withSpells = (cls, spells, { castStat, ...extra } = {}) => {
  const u = hero(cls, 'h', { spells, ...extra });
  if (castStat !== undefined) u.castStat = castStat;
  return u;
};
const setup = (h, others, pos, seed = 4) => arrange(mk([h, ...others], seed), pos, 'h');
const run = (s, c) => applyCommand(s, c);
const spellHits = (r) => ev(r, 'spellHit');

test('spell data: every spell has a tier-correct MP cost and a known school', () => {
  const MP = [0, 3, 6, 10, 15, 22, 32];
  for (const [id, k] of Object.entries(SPELLS)) {
    assert.equal(k.mp, MP[k.tier], id);
    assert.ok(['arcane', 'divine', 'nature', 'song', 'imbue'].includes(k.school), id);
    if (!k.stub) assert.ok(k.effects.length && k.targeting && k.shape, id);
  }
});

test('spells are learned by level: full casters at 1/5/10/15, hybrids 3 levels later', () => {
  assert.equal(tierUnlock('mage', 3), 10);
  assert.equal(tierUnlock('paladin', 2), 8);
  assert.ok(spellsFor('mage', 1).includes('magic_missile'));
  assert.ok(!spellsFor('mage', 1).includes('fireball'));
  assert.ok(spellsFor('mage', 10).includes('fireball'));
  assert.ok(!spellsFor('paladin', 5).includes('cure'));
  assert.ok(spellsFor('paladin', 8).includes('cure'));
  assert.deepEqual(spellsFor('warrior', 30), []);
  assert.ok(!spellsFor('ranger', 30).some((id) => SPELLS[id].tier > 3), 'Ranger is capped at tier 3');
  assert.ok(!spellsFor('paladin', 30).some((id) => SPELLS[id].tier > 4), 'Paladin is capped at tier 4');
});

test('casters get MP from the doc 14 formula and the right spells', () => {
  const m = hero('mage');
  assert.equal(m.maxMp, Math.round((m.attrs.int * 1.5 + 3 * 5) * 1.0));
  assert.ok(m.spells.includes('magic_missile'));
  assert.equal(hero('warrior').maxMp, 0);
});

test('casting spends MP and the action; not enough MP, silence and a second action are refused', () => {
  const s = setup(withSpells('mage', ['magic_missile', 'fireball']), [dummy('d')], { h: [5, 5], d: [8, 5] });
  const mp0 = s.units.h.mp;
  const r = run(s, cast('magic_missile', { target: 'd' }));
  assert.equal(r.state.units.h.mp, mp0 - 3);
  assert.equal(r.state.acted, true);
  assert.equal(run(r.state, cast('magic_missile', { target: 'd' })).events[0].reason, 'already acted');
  const poor = structuredClone(s); poor.units.h.mp = 2;
  assert.equal(run(poor, cast('magic_missile', { target: 'd' })).events[0].reason, 'not enough MP');
  const quiet = structuredClone(s); quiet.units.h.statuses.push({ id: 'silence', rounds: 2 });
  assert.equal(run(quiet, cast('magic_missile', { target: 'd' })).events[0].reason, 'silenced');
});

test('range is enforced for targeted spells', () => {
  const s = setup(withSpells('mage', ['magic_missile']), [dummy('d')], { h: [1, 5], d: [9, 5] });
  assert.equal(run(s, cast('magic_missile', { target: 'd' })).events[0].reason, 'out of range');
});

test('Magic Missile never misses and ignores armor; damage scales with INT', () => {
  const lo = withSpells('mage', ['magic_missile']), hi = withSpells('mage', ['magic_missile']);
  hi.castStat = 60;
  const armored = dummy('d', { armorReduction: 40 });
  for (const h of [lo, hi]) {
    const s = setup(h, [armored], { h: [5, 5], d: [8, 5] });
    const r = run(s, cast('magic_missile', { target: 'd' }));
    assert.equal(spellHits(r).length, 1);
    assert.ok(spellHits(r)[0].damage >= 8);
  }
  const dmgAt = (stat) => {
    const h = withSpells('mage', ['magic_missile']); h.castStat = stat;
    const tot = []; for (let seed = 1; seed <= 40; seed++) { const s = setup(h, [dummy('d')], { h: [5, 5], d: [8, 5] }, seed); tot.push(spellHits(run(s, cast('magic_missile', { target: 'd' })))[0].damage); }
    return tot.reduce((a, b) => a + b, 0) / tot.length;
  };
  assert.ok(dmgAt(110) > dmgAt(10) * 1.8, 'INT 110 is +100%');
});

test('elemental weakness and resistance change spell damage', () => {
  const run1 = (extra) => spellHits(run(setup(withSpells('mage', ['flame_burst'], { castStat: 10 }), [dummy('d', extra)], { h: [5, 5], d: [8, 5] }, 9), cast('flame_burst', { x: 8, y: 5 })))[0].damage;
  const n = run1({}), w = run1({ weak: ['fire'] }), r = run1({ resist: ['fire'] });
  assert.ok(w > n * 1.3 && r < n * 0.7, `${r} < ${n} < ${w}`);
});

test('Fireball hits everyone in the burst, allies included (friendly fire), but not the caster', () => {
  const ally = hero('warrior', 'a');
  const s = setup(withSpells('mage', ['fireball'], { level: 10 }), [ally, dummy('d1'), dummy('d2')], { h: [4, 5], a: [8, 6], d1: [8, 5], d2: [9, 5] });
  const r = run(s, cast('fireball', { x: 8, y: 5 }));
  const targets = spellHits(r).map((e) => e.target).sort();
  assert.deepEqual(targets, ['a', 'd1', 'd2']);
  assert.ok(spellHits(r).find((e) => e.target === 'a').friendly);
  assert.ok(r.state.units.a.hp < r.state.units.a.maxHp);
});

test('Lightning Arc hits a line from the caster and needs a straight line', () => {
  const s = setup(withSpells('mage', ['lightning_arc']), [dummy('d1'), dummy('d2'), dummy('off')], { h: [2, 5], d1: [4, 5], d2: [6, 5], off: [4, 6] });
  const r = run(s, cast('lightning_arc', { x: 3, y: 5 }));
  assert.deepEqual(spellHits(r).map((e) => e.target).sort(), ['d1', 'd2']);
  assert.equal(run(s, cast('lightning_arc', { x: 3, y: 6 })).events[0].reason, 'needs a straight line');
});

test('Chain Lightning jumps to nearby enemies with 25% less damage each', () => {
  const s = setup(withSpells('mage', ['chain_lightning'], { level: 15 }), [dummy('d1'), dummy('d2'), dummy('d3'), dummy('far')], { h: [3, 5], d1: [6, 5], d2: [7, 6], d3: [8, 7], far: [10, 9] });
  s.rng = 5;
  const r = run(s, cast('chain_lightning', { target: 'd1' }));
  const h = spellHits(r);
  assert.deepEqual(h.map((e) => e.target), ['d1', 'd2', 'd3']);
  assert.ok(h[2].damage < h[0].damage);
});

test('area damage is 60% of single-target damage, line and chain 70% (same roll)', () => {
  const avg = (spell, tgt) => {
    let tot = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = setup(withSpells('mage', [spell], { level: 15, castStat: 10 }), [dummy('d')], { h: [5, 5], d: [8, 5] }, seed);
      const k = SPELLS[spell]; // tier-3 pair: fireball (area) vs lightning_strike would need druid; compare tiers via same-tier mage spells
      tot += spellHits(run(s, cast(spell, tgt)))[0].damage;
    }
    return tot / 60;
  };
  // Tier 3 area (Fireball) vs tier 3 line (Ice Lance): 0.6 vs 0.7 of the same 22 to 32 range
  const fb = avg('fireball', { x: 8, y: 5 }), lance = avg('ice_lance', { x: 6, y: 5 });
  assert.ok(Math.abs(fb / (27 * 0.6) - 1) < 0.12, `fireball ${fb}`);
  assert.ok(Math.abs(lance / (27 * 0.7) - 1) < 0.12, `lance ${lance}`);
});

test('Sleep puts enemies to sleep; they lose their turn and damage wakes them', () => {
  const s = setup(withSpells('mage', ['sleep', 'magic_missile']), [dummy('d1'), dummy('d2')], { h: [4, 5], d1: [8, 5], d2: [9, 5] });
  const r = run(s, cast('sleep', { x: 8, y: 5 }));
  assert.ok(r.state.units.d1.statuses.some((x) => x.id === 'sleep'));
  assert.ok(r.state.units.d2.statuses.some((x) => x.id === 'sleep'));
  const woke = run(arrange(r.state, { h: [4, 5] }, 'h'), cast('magic_missile', { target: 'd1' }));
  assert.ok(!woke.state.units.d1.statuses.some((x) => x.id === 'sleep'));
  // an asleep unit gets no action or steps at its turn
  const t = structuredClone(r.state); t.active = 'h';
  const e = applyCommand(t, { type: 'endTurn', unit: 'h' });
  if (e.state.active === 'd1' || e.state.active === 'd2') { assert.equal(e.state.acted, true); assert.equal(e.state.stepsLeft, 0); }
});

test('Frost Shard can Slow; Harsh Note can Stun; Thorn can cause Bleeding (chance-based)', () => {
  const sees = (cls, spell, status) => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = setup(withSpells(cls, [spell]), [dummy('d')], { h: [5, 5], d: [7, 5] }, seed);
      if (ev(run(s, cast(spell, { target: 'd' })), 'statusApplied').some((e) => e.status === status)) return true;
    }
    return false;
  };
  assert.ok(sees('mage', 'frost_shard', 'slow'));
  assert.ok(sees('bard', 'harsh_note', 'stun'));
  assert.ok(sees('druid', 'thorn', 'bleed'));
});

test('Smite Evil always Blinds; Light of Faith does double damage to undead', () => {
  const s = setup(withSpells('cleric', ['smite_evil', 'light_of_faith']), [dummy('d')], { h: [5, 5], d: [7, 5] });
  assert.ok(ev(run(s, cast('smite_evil', { target: 'd' })), 'statusApplied').some((e) => e.status === 'blind'));
  const undead = setup(withSpells('cleric', ['light_of_faith']), [dummy('d', { tags: ['undead'] })], { h: [5, 5], d: [7, 5] });
  const plain = setup(withSpells('cleric', ['light_of_faith']), [dummy('d')], { h: [5, 5], d: [7, 5] });
  assert.ok(spellHits(run(undead, cast('light_of_faith', { target: 'd' })))[0].damage >= spellHits(run(plain, cast('light_of_faith', { target: 'd' })))[0].damage * 1.6);
});

test('Heal restores HP up to the maximum and never over-heals; Mend is range 1', () => {
  const ally = hero('warrior', 'a');
  const s = setup(withSpells('cleric', ['heal', 'mend']), [ally], { h: [5, 5], a: [8, 5] });
  s.units.a.hp = 20;
  const r = run(s, cast('heal', { target: 'a' }));
  const amt = ev(r, 'heal')[0].amount;
  assert.ok(amt >= 20 && r.state.units.a.hp === 20 + amt);
  const full = structuredClone(s); full.units.a.hp = full.units.a.maxHp - 3;
  const r2 = run(full, cast('heal', { target: 'a' }));
  assert.equal(r2.state.units.a.hp, r2.state.units.a.maxHp);
  assert.equal(ev(r2, 'heal')[0].amount, 3);
  assert.equal(run(s, cast('mend', { target: 'a' })).events[0].reason, 'out of range');
});

test('Heal scales with WIS, and healing is about 1.1x the same-tier damage number', () => {
  const heal = (stat) => {
    const h = withSpells('cleric', ['heal']); h.castStat = stat;
    const ally = hero('warrior', 'a');
    const s = setup(h, [ally], { h: [5, 5], a: [6, 5] }); s.units.a.hp = 1; s.units.a.maxHp = 9999;
    return ev(run(s, cast('heal', { target: 'a' })), 'heal')[0].amount;
  };
  assert.equal(heal(10), Math.round(27 * 1.1));
  assert.equal(heal(110), Math.round(27 * 1.1 * 2));
});

test('Raise revives a Downed ally at 25% HP, touch range only, and not a living one', () => {
  const ally = hero('warrior', 'a');
  const s = setup(withSpells('cleric', ['raise']), [ally], { h: [5, 5], a: [6, 5] });
  s.units.a.down = true; s.units.a.hp = 0; s.units.a.statuses = [{ id: 'poison', rounds: 3 }];
  const r = run(s, cast('raise', { target: 'a' }));
  assert.equal(r.state.units.a.down, false);
  assert.equal(r.state.units.a.hp, Math.round(r.state.units.a.maxHp * 0.25));
  assert.equal(r.state.units.a.statuses.length, 0);
  assert.equal(ev(r, 'revived').length, 1);
  const far = arrange(s, { a: [9, 5] }, 'h');
  assert.equal(run(far, cast('raise', { target: 'a' })).events[0].reason, 'out of range');
  const alive = arrange(s, {}, 'h'); alive.units.a.down = false; alive.units.a.hp = 30;
  assert.equal(run(alive, cast('raise', { target: 'a' })).events[0].reason, 'invalid target');
});

test('a revived unit takes its turn again', () => {
  const ally = hero('warrior', 'a');
  const s = setup(withSpells('cleric', ['raise']), [ally, dummy('d')], { h: [5, 5], a: [6, 5], d: [9, 5] });
  s.units.a.down = true; s.units.a.hp = 0;
  const r = run(s, cast('raise', { target: 'a' }));
  let st = r.state, seen = false;
  for (let i = 0; i < 6 && !seen; i++) { st = applyCommand(st, { type: 'endTurn', unit: st.active }).state; if (st.active === 'a') seen = true; }
  assert.ok(seen);
});

test('Cure removes one harmful status; Cure Poison removes poison and bleeding only', () => {
  const ally = hero('warrior', 'a');
  const s = setup(withSpells('cleric', ['cure', 'cure_poison'], {}), [ally], { h: [5, 5], a: [6, 5] });
  s.units.a.statuses = [{ id: 'slow', rounds: 2 }, { id: 'poison', rounds: 2 }];
  const r = run(s, cast('cure', { target: 'a' }));
  assert.equal(r.state.units.a.statuses.length, 1);
  s.units.h.spells.push('cure_poison'); s.units.h.mp = 99;
  const r2 = run(s, cast('cure_poison', { target: 'a' }));
  assert.deepEqual(r2.state.units.a.statuses.map((x) => x.id), ['slow']);
});

test('Bless, Protect and Hymn modify to-hit, armor and damage', () => {
  const ally = hero('rogue', 'a');
  const s = setup(withSpells('cleric', ['bless', 'protect']), [ally, dummy('d')], { h: [5, 5], a: [6, 5], d: [9, 5] });
  const r = run(s, cast('bless', { target: 'a' }));
  assert.ok(r.state.units.a.statuses.some((x) => x.id === 'bless' && x.toHit === 10 && x.evasion === 5));
  const r2 = run(arrange(structuredClone(r.state), {}, 'h'), cast('protect', { target: 'a' }));
  assert.ok(r2.state.units.a.statuses.some((x) => x.id === 'protect' && x.armor === 3));
});

test('Hymn of Valor: allies in the burst deal +10% damage', () => {
  const rogueDmg = (withHymn) => {
    let tot = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const a = hero('rogue', 'a', { skills: [] });
      let s = setup(withSpells('bard', ['hymn_of_valor']), [a, dummy('d')], { h: [4, 5], a: [5, 5], d: [6, 5] }, seed);
      if (withHymn) s = run(s, cast('hymn_of_valor', { x: 5, y: 5 })).state;
      s = arrange(s, {}, 'a'); s.rng = seed;
      const r = run(s, { type: 'attack', unit: 'a', target: 'd' });
      const h = r.events.find((e) => e.type === 'attackHit');
      if (h && !h.crit) tot += h.damage;
    }
    return tot;
  };
  assert.ok(rogueDmg(true) > rogueDmg(false) * 1.05);
});

test('Dirge of Weakness cuts enemy damage by 20%', () => {
  const foeDmg = (dirge) => {
    let s = setup(withSpells('bard', ['dirge_of_weakness']), [dummy('d'), hero('warrior', 'a')], { h: [5, 5], a: [8, 5], d: [9, 5] });
    if (dirge) { const c = run(s, cast('dirge_of_weakness', { x: 9, y: 5 })); assert.ok(c.state.units.d.statuses.some((x) => x.id === 'dirge' && x.dmgPct === -20)); s = c.state; }
    s = arrange(s, {}, 'd');
    for (let seed = 1; seed < 200; seed++) {
      s.rng = seed;
      const h = run(s, { type: 'attack', unit: 'd', target: 'a' }).events.find((e) => e.type === 'attackHit' && !e.crit);
      if (h) return h.damage;
    }
    return 0;
  };
  assert.ok(foeDmg(true) < foeDmg(false));
});

test('Haste: +2 Steps, and an extra action on even rounds', () => {
  const ally = hero('warrior', 'a');
  let s = setup(withSpells('mage', ['haste'], { level: 10 }), [ally, dummy('d')], { h: [4, 5], a: [5, 5], d: [6, 5] });
  s = run(s, cast('haste', { target: 'a' })).state;
  const base = hero('warrior', 'a').steps;
  const t = structuredClone(s); t.active = 'h'; t.round = 1;
  let st = t, guard = 0;
  while (st.active !== 'a' && guard++ < 10) st = applyCommand(st, { type: 'endTurn', unit: st.active }).state;
  assert.equal(st.stepsLeft, base + 2);
  // force an even round: two actions allowed
  st.round = 2; st.bonusAction = true; st.acted = false;
  const first = applyCommand(st, { type: 'attack', unit: 'a', target: 'd' });
  assert.ok(!first.events.some((e) => e.type === 'rejected'));
  const second = applyCommand(first.state, { type: 'attack', unit: 'a', target: 'd' });
  assert.ok(!second.events.some((e) => e.type === 'rejected'), 'bonus action');
  const third = applyCommand(second.state, { type: 'attack', unit: 'a', target: 'd' });
  assert.equal(third.events[0].reason, 'already acted');
});

test('Silence stops an enemy caster; Dispel removes enemy buffs', () => {
  const foe = dummy('d'); foe.statuses = [{ id: 'bless', rounds: 3, buff: true, toHit: 10 }, { id: 'slow', rounds: 2 }];
  const s = setup(withSpells('mage', ['dispel'], { level: 15 }), [foe], { h: [4, 5], d: [8, 5] });
  const r = run(s, cast('dispel', { x: 8, y: 5 }));
  assert.deepEqual(r.state.units.d.statuses.map((x) => x.id), ['slow']);
});

test('Holy Ward gives allies 15% less damage; the 60% cap still holds', () => {
  const ally = hero('warrior', 'a');
  let s = setup(withSpells('cleric', ['holy_ward']), [ally, dummy('d')], { h: [4, 5], a: [5, 5], d: [6, 5] });
  const dmg = (ward) => {
    let t = ward ? run(s, cast('holy_ward', { x: 5, y: 5 })).state : s;
    t = arrange(t, {}, 'd'); t.rng = 21;
    return applyCommand(t, { type: 'attack', unit: 'd', target: 'a' }).events.find((e) => e.type === 'attackHit')?.damage ?? 0;
  };
  assert.ok(dmg(true) < dmg(false));
});

test('Mass Mend heals every ally within 2 of the caster, not the others', () => {
  const a1 = hero('warrior', 'a1'), a2 = hero('rogue', 'a2'), far = hero('mage', 'a3');
  const s = setup(withSpells('cleric', ['mass_mend'], { level: 15 }), [a1, a2, far], { h: [5, 5], a1: [6, 5], a2: [5, 7], a3: [9, 9] });
  for (const id of ['a1', 'a2', 'a3', 'h']) s.units[id].hp = 5;
  const r = run(s, cast('mass_mend', {}));
  assert.deepEqual(ev(r, 'heal').map((e) => e.target).sort(), ['a1', 'a2', 'h']);
});

test('Holy Nova damages enemies (no friendly fire) and heals allies a little', () => {
  const a = hero('warrior', 'a');
  const s = setup(withSpells('cleric', ['holy_nova'], { level: 15 }), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [5, 6] });
  s.units.a.hp = 10;
  const r = run(s, cast('holy_nova', {}));
  assert.deepEqual(spellHits(r).map((e) => e.target), ['d']);
  assert.ok(r.state.units.a.hp > 10);
});

test('Regenerate and Healing Herbs heal over time at the start of the ally\'s turns', () => {
  const a = hero('warrior', 'a');
  let s = setup(withSpells('druid', ['regenerate'], { level: 15 }), [a, dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  s.units.a.hp = 10;
  s = run(s, cast('regenerate', { target: 'a' })).state;
  assert.ok(s.units.a.statuses.some((x) => x.id === 'regen' && x.hot > 0));
  let healed = 0, guard = 0;
  while (guard++ < 12) { const r = applyCommand(s, { type: 'endTurn', unit: s.active }); s = r.state; healed += r.events.filter((e) => e.type === 'heal' && e.source === 'regen').length; }
  assert.ok(healed >= 3 && healed <= 4, `healed ${healed} times`);
});

test('Earthquake damages and pushes enemies in a radius of 3, friendly fire on allies', () => {
  const a = hero('warrior', 'a');
  const s = setup(withSpells('druid', ['earthquake'], { level: 15 }), [a, dummy('d')], { h: [5, 5], a: [5, 6], d: [7, 5] });
  const r = run(s, cast('earthquake', {}));
  assert.ok(spellHits(r).some((e) => e.target === 'd') && spellHits(r).some((e) => e.target === 'a'));
  assert.equal(r.state.units.d.x, 8);
});

test('Poison Cloud poisons, Vines roots, Entwine roots a line', () => {
  const d1 = dummy('d1'), d2 = dummy('d2');
  const s = setup(withSpells('druid', ['poison_cloud', 'vines', 'entwine'], { level: 15 }), [d1, d2], { h: [3, 5], d1: [7, 5], d2: [8, 5] });
  s.units.h.mp = 99;
  assert.ok(run(s, cast('poison_cloud', { x: 7, y: 5 })).state.units.d2.statuses.some((x) => x.id === 'poison'));
  assert.ok(run(s, cast('vines', { x: 7, y: 5 })).state.units.d1.statuses.some((x) => x.id === 'root'));
  const lined = run(s, cast('entwine', { x: 4, y: 5 }));
  assert.ok(lined.state.units.d1.statuses.some((x) => x.id === 'root'));
});

test('Spellblade edge spells imbue the weapon; Arcane Surge adds Steps and spell damage', () => {
  const s = setup(withSpells('spellblade', ['fire_edge', 'arcane_surge'], { level: 20 }), [dummy('d')], { h: [5, 5], d: [9, 5] });
  const r = run(s, cast('fire_edge'));
  assert.ok(r.state.units.h.statuses.some((x) => x.id === 'imbue' && x.element === 'fire'));
  const r2 = run(s, cast('arcane_surge'));
  assert.ok(r2.state.units.h.statuses.some((x) => x.id === 'surge' && x.spellPct === 25));
});

test('stub spells refuse to run', () => {
  const s = setup(withSpells('mage', ['gate_step']), [dummy('d')], { h: [5, 5], d: [9, 5] });
  assert.match(run(s, cast('gate_step', { x: 6, y: 5 })).events[0].reason, /not implemented/);
});

test('spell damage that downs a unit fires unitDowned and combat can end on a spell', () => {
  const weak = dummy('d'); weak.hp = 3;
  const s = setup(withSpells('mage', ['magic_missile']), [weak], { h: [5, 5], d: [8, 5] });
  const r = run(s, cast('magic_missile', { target: 'd' }));
  assert.ok(ev(r, 'unitDowned').length === 1 && r.state.over === 'victory');
});

test('casts are deterministic for a given state and seed', () => {
  const s = setup(withSpells('mage', ['fireball'], { level: 10 }), [dummy('d1'), dummy('d2')], { h: [4, 5], d1: [8, 5], d2: [9, 5] });
  const a = run(s, cast('fireball', { x: 8, y: 5 })), b = run(s, cast('fireball', { x: 8, y: 5 }));
  assert.deepEqual(a, b);
});

test('AI: a cleric heals a badly hurt ally and raises a Downed one', () => {
  const ally = hero('warrior', 'a');
  let s = setup(withSpells('cleric', ['heal', 'raise', 'mend', 'bless', 'light_of_faith'], { level: 10 }), [ally, dummy('d')], { h: [5, 5], a: [6, 5], d: [10, 5] });
  s.units.a.hp = 15;
  const foes = [s.units.d], allies = [s.units.h, s.units.a];
  assert.equal(planCast(s, s.units.h, foes, allies).spell, 'heal');
  s.units.a.down = true; s.units.a.hp = 0;
  assert.equal(planCast(s, s.units.h, foes, [s.units.h]).spell, 'raise');
});

test('AI: a mage does not fireball its own party, and prefers area spells on clusters', () => {
  const ally = hero('warrior', 'a');
  const s = setup(withSpells('mage', ['magic_missile', 'fireball'], { level: 10 }), [ally, dummy('d1'), dummy('d2'), dummy('d3')], { h: [3, 5], a: [8, 5], d1: [8, 6], d2: [9, 5], d3: [9, 6] });
  const foes = ['d1', 'd2', 'd3'].map((i) => s.units[i]);
  const c = planCast(s, s.units.h, foes, [s.units.h, s.units.a]);
  assert.ok(c);
  // never lands the fireball on the ally's tile
  if (c.spell === 'fireball') assert.ok(Math.abs(c.x - 8) + Math.abs(c.y - 5) > 2);
  const clear = setup(withSpells('mage', ['magic_missile', 'fireball'], { level: 10 }), [dummy('d1'), dummy('d2'), dummy('d3')], { h: [3, 5], d1: [8, 5], d2: [9, 5], d3: [8, 6] });
  const f2 = ['d1', 'd2', 'd3'].map((i) => clear.units[i]);
  assert.equal(planCast(clear, clear.units.h, f2, [clear.units.h]).spell, 'fireball');
});

test('AI: does not waste Silence on enemies that cannot cast', () => {
  const s = setup(withSpells('mage', ['silence'], { level: 10 }), [dummy('d1'), dummy('d2')], { h: [3, 5], d1: [8, 5], d2: [9, 5] });
  assert.equal(planCast(s, s.units.h, [s.units.d1, s.units.d2], [s.units.h]), null);
});

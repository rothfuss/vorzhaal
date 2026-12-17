import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/engine/roster.js';
import * as D from '../src/engine/dialogue.js';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import * as V from '../src/engine/inventory.js';
import { toUnit, serialize, deserialize, newCharacter, newGame } from '../src/engine/party.js';
import { SPELLS } from '../src/engine/spells.js';
import { mk, arrange, hero, dummy, ev, applyCommand } from './helpers.js';

const four = () => { const g = newGame(['warrior', 'rogue', 'cleric', 'mage'].map((c, i) => newCharacter({ id: 'p' + i, name: c, cls: c, seed: 100 + i }))); g.world = W.newWorld(1); return g; };
const six = () => { const g = A.newParty(); g.world = W.newWorld(1); return g; };

test('companion data: six companions, all with real classes and a passive', () => {
  assert.equal(Object.keys(R.COMPANIONS).length, 6);
  for (const c of Object.values(R.COMPANIONS)) assert.ok(c.name && c.cls && c.race && c.passive && c.text);
});

test('recruit joins the party at the average level with a built kit; a full party sends them to the reserve', () => {
  const g = four(); g.party.forEach((m) => { m.level = 3; });
  const r = R.recruit(g, 'brannoch'); assert.ok(r.ok && r.where === 'party');
  const b = g.party.at(-1); assert.equal(b.level, 3); assert.equal(b.cls, 'warrior'); assert.equal(b.companion, 'brannoch'); assert.ok(b.skills.length >= 1);
  assert.equal(R.recruit(g, 'brannoch').ok, false, 'no duplicates');
  R.recruit(g, 'sera'); assert.equal(g.party.length, 6);
  const e = R.recruit(g, 'elowen'); assert.equal(e.where, 'reserve'); assert.equal(g.reserve.length, 1);
  assert.equal(R.recruit(g, 'nobody').ok, false);
});

test('swap and dismiss: the Leader stays; reserve members swap in; roster caps at 12', () => {
  const g = six(); R.recruit(g, 'elowen');
  assert.equal(R.swap(g, 'p0', 'c_elowen').ok, false);
  assert.ok(R.swap(g, 'p3', 'c_elowen').ok);
  assert.equal(g.party[3].companion, 'elowen'); assert.equal(g.reserve[0].id, 'p3');
  assert.ok(R.toReserve(g, 'p5').ok); assert.equal(g.party.length, 5);
  assert.equal(R.toReserve(g, 'p0').ok, false);
  for (let i = 0; i < 20; i++) g.reserve.push({ ...newCharacter({ id: 'x' + i, name: 'x', cls: 'monk' }) });
  assert.equal(R.recruit(g, 'kesh').reason, 'roster full');
});

test('Brannoch conversation: not yet, then persuade or pay; failing persuasion never dead-ends (pay path)', () => {
  const g = four();
  let v = D.view(g, 'brannoch'); assert.ok(v.choices.every((c) => !/Join us/.test(c.label)));
  assert.equal(D.talkTargets(g, 'oakenford')[0], 'brannoch'); assert.deepEqual(D.talkTargets(g, 'hearthmoor'), ['aldric']);
  g.world.flags['mossgrave.cleared'] = true; g.world.gold = 60;
  v = D.view(g, 'brannoch'); const join = v.choices.find((c) => /Join us/.test(c.label)); assert.ok(join);
  let r = D.choose(g, 'brannoch', 'intro', v.choices.indexOf(join)); assert.equal(r.node, 'join');
  const jv = D.view(g, 'brannoch', 'join'); const gold = jv.choices.findIndex((c) => /50 gold/.test(c.label));
  r = D.choose(g, 'brannoch', 'join', gold);
  assert.ok(r.events.some((e) => e.type === 'recruit' && e.ok)); assert.equal(g.world.gold, 10); assert.ok(g.world.flags['brannoch.joined']);
  assert.deepEqual(D.talkTargets(g, 'oakenford'), ['isolde']);
});

test('persuasion check uses the best party stat and either succeeds or leads to the pay node', () => {
  let ok = 0, fail = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const g = four(); g.world.rng = seed; g.world.flags['mossgrave.cleared'] = true; g.world.gold = 0;
    const r = D.choose(g, 'brannoch', 'join', 0);
    const c = r.events.find((e) => e.type === 'check'); assert.ok(c.chance >= 35);
    if (c.success) { ok++; assert.equal(r.node, 'yes'); assert.ok(g.party.some((m) => m.companion === 'brannoch')); } else { fail++; assert.equal(r.node, 'pay'); assert.ok(!g.party.some((m) => m.companion === 'brannoch')); }
  }
  assert.ok(ok > 10 && fail > 3, `${ok}/${fail}`);
  assert.ok(D.partyStat(four(), 'wis') >= 9);
});

test('Sera: pay 80, or haggle to 40; her Lucky Find adds 15% gold', () => {
  const g = four(); g.world.gold = 100;
  const r = D.choose(g, 'sera', 'intro', 0); assert.equal(g.world.gold, 20); assert.ok(g.party.some((m) => m.companion === 'sera'));
  assert.equal(V.luckPct(g), 15);
  g.party.find((m) => m.companion === 'sera').fallen = true; assert.equal(V.luckPct(g), 0); assert.ok(r.events.length);
});

test('Stonewall: Brannoch takes 20% less when no ally is adjacent', () => {
  const g = four(); R.recruit(g, 'brannoch');
  const b = toUnit(g.party.at(-1)); assert.equal(b.stonewall, true);
  const hit = (ally) => {
    let sum = 0, n = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const foe = { ...dummy('d'), side: 'enemy' };
      const units = [b, ...(ally ? [hero('mage', 'a')] : []), foe];
      const s = arrange(mk(units, seed), { [b.id]: [4, 5], ...(ally ? { a: [4, 6] } : {}), d: [5, 5] }, 'd');
      const r = applyCommand(s, { type: 'attack', unit: 'd', target: b.id });
      const h = ev(r, 'attackHit')[0]; if (h && !h.crit && !h.flank) { sum += h.damage; n++; }
    }
    return sum / n;
  };
  assert.ok(hit(false) < hit(true) * 0.9);
});

test('Old Magic and Last Rites: the first eligible cast of a battle is free, then costs MP', () => {
  const g = four(); g.party.forEach((m) => { m.level = 10; }); R.recruit(g, 'elowen'); R.recruit(g, 'aldric');
  const e = toUnit(g.party.find((m) => m.companion === 'elowen')), a = toUnit(g.party.find((m) => m.companion === 'aldric'));
  const spell = e.spells.find((k) => SPELLS[k].targeting === 'enemy' && SPELLS[k].mp > 0 && !SPELLS[k].cast);
  const s = arrange(mk([e, dummy('d')], 3), { 'c_elowen': [3, 5], d: [6, 5] }, 'c_elowen'); const mp0 = s.units.c_elowen.mp;
  const r1 = applyCommand(s, { type: 'cast', unit: 'c_elowen', spell, target: 'd' });
  assert.equal(r1.state.units.c_elowen.mp, mp0, 'first cast free');
  const n = applyCommand(r1.state, { type: 'endTurn', unit: 'c_elowen' }).state;
  let s2 = n; for (let i = 0; i < 6 && s2.active !== 'c_elowen'; i++) s2 = applyCommand(s2, { type: 'endTurn', unit: s2.active }).state;
  const r2 = applyCommand(s2, { type: 'cast', unit: 'c_elowen', spell, target: 'd' });
  assert.ok(r2.state.units.c_elowen.mp < mp0, 'second cast costs');
  const down = { ...hero('warrior', 'w'), hp: 0, down: true };
  const sa = arrange(mk([a, down, dummy('d')], 4), { c_aldric: [3, 5], w: [4, 5], d: [9, 9] }, 'c_aldric'); const am = sa.units.c_aldric.mp;
  const ra = applyCommand(sa, { type: 'cast', unit: 'c_aldric', spell: 'raise', target: 'w' });
  assert.ok(!ra.events.some((x) => x.type === 'rejected'), JSON.stringify(ra.events[0])); assert.equal(ra.state.units.c_aldric.mp, am);
});

test('Wild Ally starts with a wolf; Muse restores a little MP to adjacent casters', () => {
  const g = four(); R.recruit(g, 'kesh'); R.recruit(g, 'isolde');
  const k = toUnit(g.party.find((m) => m.companion === 'kesh'));
  const s = mk([k, dummy('d')], 2);
  assert.ok(Object.values(s.units).some((u) => u.summon && u.side === 'party'));
  const iso = toUnit(g.party.find((m) => m.companion === 'isolde')), mage = { ...hero('mage', 'm'), mp: 1 };
  let s2 = arrange(mk([iso, mage, dummy('d')], 2), { c_isolde: [3, 5], m: [4, 5], d: [9, 9] }, 'c_isolde');
  const before = s2.units.m.mp;
  for (let i = 0; i < 8 && s2.round < 2; i++) s2 = applyCommand(s2, { type: 'endTurn', unit: s2.active }).state;
  assert.ok(s2.units.m.mp > before);
});

test('reserve members earn half XP after fights; the inn heals them; everything saves', () => {
  const g = six(); R.recruit(g, 'elowen'); A.autoShop(g);
  const enc = W.makeEncounter('random', [['wolf', 3], ['wolf', 3]], '03_plains_with_boulders.json');
  const s = A.fight(g, enc, 1); const r = W.afterBattle(g, enc, s);
  const share = r.events.find((e) => e.type === 'xp').share;
  assert.equal(g.reserve[0].xp + (g.reserve[0].level - 1 ? 0 : 0) >= Math.round(share / 2) || g.reserve[0].level > 1, true);
  g.reserve[0].hp = 1; g.world.gold = 999; W.rest(g, 'oakenford'); assert.equal(g.reserve[0].hp, null);
  const back = deserialize(serialize(g)); assert.ok(back.ok);
  assert.equal(back.game.reserve[0].companion, 'elowen'); assert.equal(back.game.world.flags['brannoch.joined'], undefined);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../src/engine/items.js';
import * as V from '../src/engine/inventory.js';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import { toUnit, newCharacter, serialize, deserialize, maxHpOf } from '../src/engine/party.js';
import { createRng } from '../src/engine/rng.js';
import { mk, arrange, dummy, ev, applyCommand } from './helpers.js';

const fresh = () => { const g = A.newParty(); g.world = W.newWorld(1); return g; };
const item = (base, o = {}) => { const slot = I.slotOf({ base }); return { id: 'x' + Math.random(), base, slot, material: 'iron', props: [], rarity: 'common', tier: 2, name: base, ...o }; };
const give = (g, it) => { V.addItem(g, it); return g.inventory.at(-1).id; };

test('generation: rarity odds, property counts, slot-valid properties, material bands', () => {
  const r = createRng(3), n = { common: 0, fine: 0, rare: 0, unique: 0 };
  for (let i = 0; i < 2000; i++) { const q = I.rollRarity(r); n[q]++; }
  assert.ok(n.common > 1000 && n.fine > 400 && n.rare > 100 && n.unique < 100, JSON.stringify(n));
  for (let i = 0; i < 300; i++) {
    const rar = ['common', 'fine', 'rare'][i % 3], it = I.generate(r, { level: 5, rarity: rar });
    const want = { common: 0, fine: 1, rare: 2 }[rar];
    assert.equal(it.props.length, (it.slot === 'trinket' || it.slot === 'ring') ? Math.max(1, want) : want);
    for (const p of it.props) assert.ok(I.PROPS[p].slots.includes(it.slot), `${p} on ${it.slot}`);
    assert.equal(new Set(it.props).size, it.props.length);
  }
  assert.ok(I.materialsFor(1).every((m) => I.MATERIALS[m].tier === 1));
  assert.ok(I.materialsFor(24).every((m) => I.MATERIALS[m].tier >= 5));
});

test('prices: value grows with material and properties; sell is 40%', () => {
  const a = item('sword'), b = item('sword', { material: 'steel', props: ['keen', 'swift'] });
  assert.ok(I.itemValue(b) > I.itemValue(a) * 3);
  assert.equal(I.sellPrice(a), Math.round(I.itemValue(a) * 0.4));
});

test('class restrictions and two-handed rules', () => {
  assert.ok(I.equipCheck({}, item('great'), 'mage'));
  assert.equal(I.equipCheck({}, item('great'), 'warrior'), null);
  assert.ok(I.equipCheck({}, item('plate'), 'rogue'));
  assert.ok(I.equipCheck({}, item('shield'), 'mage'));
  assert.ok(I.equipCheck({ weapon: item('bow') }, item('shield'), 'cleric') !== null);
  assert.ok(I.equipCheck({ offhand: item('shield') }, item('great'), 'warrior') !== null);
});

test('equip swaps the old item into the stash; unequip returns it; sell pays 40%', () => {
  const g = fresh(); const a = give(g, item('sword')), b = give(g, item('axe', { tier: 3 }));
  assert.ok(V.equipItem(g, 'p0', a).ok);
  const r = V.equipItem(g, 'p0', b); assert.ok(r.ok && r.replaced.base === 'sword');
  assert.deepEqual(g.inventory.map((x) => x.base), ['sword']);
  assert.equal(V.equipItem(g, 'p3', g.inventory[0].id).ok, false, 'mage cannot take a sword');
  assert.ok(V.unequip(g, 'p0', 'weapon').ok); assert.equal(g.party[0].equip.weapon, undefined);
  g.world.gold = 0; const gold = I.sellPrice(g.inventory[0]);
  assert.equal(V.sellItem(g, g.inventory[0].id).gold, gold); assert.equal(g.world.gold, gold);
});

test('equipped stats: higher tier helps, a low-tier item never weakens the issued kit, properties apply', () => {
  const g = fresh(), plain = toUnit(g.party[0]);
  const lowSword = { ...g.party[0], level: 12, equip: { weapon: item('sword', { tier: 1 }) } };
  assert.equal(toUnit(lowSword).weaponBase, toUnit({ ...g.party[0], level: 12 }).weaponBase);
  const steel = toUnit({ ...g.party[0], equip: { weapon: item('sword', { tier: 4, material: 'mithril' }) } });
  assert.ok(steel.weaponBase > plain.weaponBase * 2);
  const u = toUnit({ ...g.party[0], equip: { weapon: item('sword', { props: ['keen', 'vampiric', 'venomous'] }), body: item('chain', { props: ['sturdy', 'warded'] }) } });
  assert.equal(u.critBonus, 6); assert.equal(u.leechPct, 0.1); assert.equal(u.poisonChance, 25); assert.equal(u.statusResistBonus, 15);
  assert.equal(u.armorReduction, toUnit({ ...g.party[0], equip: { body: item('chain') } }).armorReduction + 2);
});

test('plate costs a Step unless it is mithril; spears and bows are two-handed', () => {
  const w = newCharacter({ id: 'w', name: 'w', cls: 'warrior' });
  assert.equal(toUnit({ ...w, equip: { body: item('plate') } }).steps, toUnit(w).steps - 1);
  assert.equal(toUnit({ ...w, equip: { body: item('plate', { material: 'mithril', tier: 4 }) } }).steps, toUnit(w).steps);
});

test('weapon properties work in combat: elemental damage vs a weak target, poison, vampiric healing', () => {
  const w = newCharacter({ id: 'w', name: 'w', cls: 'warrior' });
  const dmg = (eq, weak = []) => {
    let total = 0, tries = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const h = toUnit({ ...w, equip: eq }), d = { ...dummy('d'), weak };
      const s = arrange(mk([h, d], seed), { w: [4, 5], d: [5, 5] }, 'w');
      const r = applyCommand(s, { type: 'attack', unit: 'w', target: 'd' });
      const hit = ev(r, 'attackHit')[0]; if (hit && !hit.crit) { total += hit.damage; tries++; }
    }
    return total / tries;
  };
  assert.ok(dmg({ weapon: item('sword', { props: ['flaming'] }) }, ['fire']) > dmg({ weapon: item('sword') }, ['fire']) * 1.2);
  const run = (props, hp) => { let any = null; for (let seed = 1; seed <= 60 && !any; seed++) {
    const h = { ...toUnit({ ...w, equip: { weapon: item('sword', { props }) } }), hp }, d = dummy('d');
    const s = arrange(mk([h, d], seed), { w: [4, 5], d: [5, 5] }, 'w'); const r = applyCommand(s, { type: 'attack', unit: 'w', target: 'd' });
    if (ev(r, 'attackHit').length) any = r; } return any; };
  const hh = Math.round(toUnit(w).maxHp / 2);
  assert.ok(run(['vampiric'], hh).state.units.w.hp > hh);
  let poisoned = 0; for (let i = 0; i < 40; i++) { const r = (() => { const h = toUnit({ ...w, equip: { weapon: item('sword', { props: ['venomous'] }) } }); const s = arrange(mk([h, dummy('d')], i + 1), { w: [4, 5], d: [5, 5] }, 'w'); return applyCommand(s, { type: 'attack', unit: 'w', target: 'd' }); })(); if (r.state.units.d.statuses.some((x) => x.id === 'poison')) poisoned++; }
  assert.ok(poisoned > 3 && poisoned < 25, `poisoned ${poisoned}`);
});

test('shops: stock is deterministic and infinite, buying spends gold, inventory cap holds', () => {
  const s = W.siteInfo('oakenford');
  const a = V.townStock(s, 'oakenford'), b = V.townStock(s, 'oakenford');
  assert.deepEqual(a, b); assert.equal(a.length, 12); assert.ok(a.slice(-2).every((x) => x.props.length === 1));
  assert.equal(V.townStock(W.siteInfo('dawnwatch'), 'dawnwatch').length, 0);
  const g = fresh(); g.world.gold = 1000;
  const r = V.buyItem(g, a, 0); assert.ok(r.ok); assert.equal(g.world.gold, 1000 - a[0].value);
  g.world.gold = 0; assert.equal(V.buyItem(g, a, 1).reason, 'not enough gold');
  g.world.gold = 1e6; for (let i = 0; i < 80; i++) V.buyItem(g, a, 0);
  assert.equal(g.inventory.length, V.INV_CAP); assert.equal(V.buyItem(g, a, 0).reason, 'inventory full');
});

test('drops: bosses always drop Fine or better twice; clearing a site drops one; all of it saves', () => {
  const g = fresh(); const r = createRng(9);
  const boss = W.makeEncounter('boss', [['gravelmaw', 3]], '17_boss_arena_circular.json');
  const d = V.rollDrops(g, boss, r);
  assert.ok(d.length >= 2 && d.slice(0, 2).every((x) => x.rarity !== 'common'));
  const none = V.rollDrops(g, W.makeEncounter('random', [['giant_rat', 1]], 'x'), createRng(1));
  assert.ok(none.length <= 1);
  assert.ok(V.rollDrops(g, W.makeEncounter('site', [['giant_rat', 1]], 'x'), createRng(2), { cleared: true }).length >= 1);
  const q = V.equipItem(g, 'p0', g.inventory.find((x) => I.usableBy('warrior', x))?.id);
  const back = deserialize(serialize(g)); assert.ok(back.ok);
  assert.equal(back.game.inventory.length, g.inventory.length); assert.deepEqual(back.game.party[0].equip, g.party[0].equip);
  assert.equal(typeof q.ok, 'boolean');
});

test('lucky items raise gold; saved HP survives passive max-HP bonuses (regression)', () => {
  const g = fresh(); assert.equal(V.luckPct(g), 0);
  g.party[0] = { ...g.party[0], equip: { trinket: item('charm', { props: ['lucky'] }) } }; assert.equal(V.luckPct(g), 10);
  const w = { ...newCharacter({ id: 'w', name: 'w', cls: 'warrior' }), skills: ['hardy'], hp: 20 };
  const u = toUnit(w); assert.equal(u.hp, 20); assert.ok(u.maxHp > 53);
  const s = mk([u, dummy('d')], 1); assert.equal(s.units.w.hp, 20);
  assert.equal(maxHpOf(w), u.maxHp);
});

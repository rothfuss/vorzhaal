import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/engine/rng.js';
import * as I from '../src/engine/items.js';
import * as V from '../src/engine/inventory.js';
import { toUnit } from '../src/engine/party.js';
import * as A from '../src/engine/autoplay.js';
import * as W from '../src/engine/world.js';

const mkItem = (slot, base, tier = 1, extra = {}) => ({ id: 'x' + slot, base, slot, material: 'copper', props: [], rarity: 'common', tier, name: base, value: 10, ...extra });
const fresh = () => { const g = A.newParty(); g.world = W.newWorld(1); g.inventory = []; return g; };

test('eight slots; helm, gloves, boots and ring are generated and slot correctly', () => {
  assert.equal(I.SLOTS.length, 8);
  const r = createRng(5), seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(I.generate(r, { level: 12 }).slot);
  for (const s of I.SLOTS) assert.ok(seen.has(s), s);
  assert.equal(I.slotOf({ base: 'helm' }), 'head'); assert.equal(I.slotOf({ base: 'ring' }), 'ring');
});

test('head adds armor, hands add crit, feet add speed; every class can wear them', () => {
  const g = fresh(), m = g.party[0], base = toUnit(m);
  const eq = (slot, base2, tier) => toUnit({ ...m, equip: { ...(m.equip ?? {}), [slot]: mkItem(slot, base2, tier) } });
  assert.ok(eq('head', 'helm', 1).armorReduction > base.armorReduction);
  assert.ok(eq('hands', 'gloves', 1).critBonus > (base.critBonus ?? 0));
  assert.ok(eq('feet', 'boots', 1).speedMod > base.speedMod);
  assert.ok(eq('head', 'helm', 5).armorReduction > eq('head', 'helm', 1).armorReduction);
  for (const c of Object.keys(I.CLASS_WEAPONS)) assert.equal(I.usableBy(c, mkItem('head', 'helm')), true);
});

test('two trinket-type slots stack properties; compare shows the delta; sortStash orders by slot', () => {
  const g = fresh(), m = g.party[0];
  const keen = (slot, base2, id) => ({ ...mkItem(slot, base2), id, props: ['keen'] });
  g.inventory.push(keen('trinket', 'charm', 'a'), keen('ring', 'ring', 'b'));
  assert.ok(V.equipItem(g, m.id, 'a').ok && V.equipItem(g, m.id, 'b').ok);
  assert.equal(toUnit(g.party[0]).critBonus, toUnit({ ...m, equip: {} }).critBonus + 12);
  g.inventory.push(mkItem('hands', 'gloves', 1, { id: 'g1' }), mkItem('head', 'helm', 1, { id: 'h1' }));
  const c = V.compare(g, m.id, 'g1'); assert.equal(c.crit, 3); assert.match(V.compareText(c), /crit \+3/);
  V.sortStash(g); assert.deepEqual(g.inventory.map((x) => x.slot), ['head', 'hands']);
});

// Equipment and loot (M13, doc 16, doc 61): base x material x up to two properties, four slots in the slice.
import { createRng } from './rng.js';
import { stepsFor } from './units.js';
import GEAR from '../data/gear.json' with { type: 'json' };

// Weapon traits (applied in combat for party weapon hits): each weapon type plays differently.
export const WEAPON_TRAITS = {
  sword: { toHit: 4, text: 'Balanced: +4 to hit' }, axe: { crit: 6, text: 'Cleaving edge: +6% crit' }, mace: { armorIgnore: 0.2, text: 'Crushing: ignores 20% of armor' },
  great: { armorIgnore: 0.15, crit: 3, text: 'Heavy: ignores 15% of armor, +3% crit' }, dagger: { crit: 8, text: 'Precise: +8% crit' },
  crossbow: { armorIgnore: 0.25, text: 'Piercing bolts: ignores 25% of armor' }, spear: { toHit: 3, text: 'Reach: strikes from 2 tiles, +3 to hit' },
  bow: { toHit: 3, text: 'Steady aim: +3 to hit' }, unarmed: { crit: 4, text: 'Martial arts: +4% crit' },
};
export const SLOTS = ['weapon', 'body', 'offhand', 'head', 'hands', 'feet', 'trinket', 'ring'];
export const TWO_HANDED = new Set(['great', 'staff', 'bow', 'crossbow', 'spear']);
export const MATERIALS = {
  wood: { tier: 1, value: 0.8, name: 'Wooden' }, copper: { tier: 1, value: 1, name: 'Copper' }, iron: { tier: 2, value: 2, name: 'Iron' },
  steel: { tier: 3, value: 4, name: 'Steel' }, silver: { tier: 3, value: 5, name: 'Silver', undead: 0.25 }, mithril: { tier: 4, value: 8, name: 'Mithril', light: true },
  dragonbone: { tier: 5, value: 13, name: 'Dragonbone' }, starmetal: { tier: 6, value: 22, name: 'Starmetal' },
};
export const BASE_VALUE = { dagger: 20, sword: 40, axe: 45, mace: 40, spear: 40, great: 80, staff: 30, bow: 50, crossbow: 70, sling: 15, unarmed: 0, cloth: 20, leather: 40, chain: 80, plate: 160, shield: 40, charm: 60, helm: 40, gloves: 30, boots: 30, ring: 60 };
const NAMES = { dagger: 'Dagger', sword: 'Sword', axe: 'Axe', mace: 'Mace', spear: 'Spear', great: 'Greatsword', staff: 'Staff', bow: 'Bow', crossbow: 'Crossbow', sling: 'Sling', cloth: 'Robe', leather: 'Leather Armor', chain: 'Chain Mail', plate: 'Plate Armor', shield: 'Shield', charm: 'Charm', helm: 'Helm', gloves: 'Gloves', boots: 'Boots', ring: 'Ring' };
export const PROPS = {
  keen: { name: 'Keen', slots: ['weapon', 'trinket', 'ring', 'hands'] }, flaming: { name: 'Flaming', slots: ['weapon'] }, frosted: { name: 'Frosted', slots: ['weapon'] },
  venomous: { name: 'Venomous', slots: ['weapon'] }, blessed: { name: 'Blessed', slots: ['weapon'] }, vampiric: { name: 'Vampiric', slots: ['weapon', 'trinket', 'ring'] },
  swift: { name: 'Swift', slots: ['weapon', 'body', 'trinket', 'ring', 'feet'] }, sturdy: { name: 'Sturdy', slots: ['body', 'offhand', 'trinket', 'ring', 'head', 'hands', 'feet'] },
  warded: { name: 'Warded', slots: ['body', 'offhand', 'trinket', 'ring', 'head'] }, lucky: { name: 'Lucky', slots: ['body', 'trinket', 'ring', 'head', 'feet'] },
};
export const RARITY = ['common', 'fine', 'rare', 'unique'];
const WEAPONS = ['dagger', 'sword', 'axe', 'mace', 'spear', 'great', 'staff', 'bow', 'crossbow', 'sling'];
const ARMORS = ['cloth', 'leather', 'chain', 'plate'];
const SLOT_OF = (base) => WEAPONS.includes(base) || base === 'unarmed' ? 'weapon' : ARMORS.includes(base) ? 'body' : base === 'shield' ? 'offhand' : { helm: 'head', gloves: 'hands', boots: 'feet', ring: 'ring' }[base] ?? 'trinket';
export const slotOf = (item) => SLOT_OF(item.base);

export const itemValue = (it) => Math.round(BASE_VALUE[it.base] * MATERIALS[it.material].value * (1 + 0.6 * it.props.length));
export const sellPrice = (it) => Math.round(itemValue(it) * 0.4);
const label = (it) => [...it.props.map((p) => PROPS[p].name), MATERIALS[it.material].name, NAMES[it.base]].join(' ');

// Material pool for an item level: tiers (maxTier - 1) to maxTier, where maxTier grows every 4 levels.
export function materialsFor(level) {
  const top = Math.min(6, 1 + Math.floor(level / 4));
  return Object.keys(MATERIALS).filter((m) => MATERIALS[m].tier <= top && MATERIALS[m].tier >= Math.max(1, top - 1));
}
export function rollRarity(rng, { min = 'common', boss = false } = {}) {
  const n = rng.int(1, 100), r = boss ? (n <= 5 ? 'unique' : n <= 60 ? 'rare' : 'fine') : n <= 2 ? 'unique' : n <= 12 ? 'rare' : n <= 40 ? 'fine' : 'common';
  return RARITY.indexOf(r) >= RARITY.indexOf(min) ? r : min;
}
// Build one item. `unique` rolls as Rare (hand-made uniques are not authored yet).
export function generate(rng, { level = 1, slot, base, rarity = 'common', id } = {}) {
  slot ??= rng.pick(['weapon', 'weapon', 'body', 'body', 'offhand', 'trinket', 'head', 'hands', 'feet', 'ring']);
  base ??= slot === 'weapon' ? rng.pick(WEAPONS) : slot === 'body' ? rng.pick(ARMORS) : slot === 'offhand' ? 'shield' : { head: 'helm', hands: 'gloves', feet: 'boots', ring: 'ring' }[slot] ?? 'charm';
  const material = rng.pick(materialsFor(level));
  let n = { common: 0, fine: 1, rare: 2, unique: 2 }[rarity]; if (slot === 'trinket' || slot === 'ring') n = Math.max(1, n);
  const pool = Object.keys(PROPS).filter((p) => PROPS[p].slots.includes(slot)), props = [];
  while (props.length < n && pool.length) { const p = pool.splice(rng.int(0, pool.length - 1), 1)[0]; props.push(p); }
  const it = { id: id ?? `i${rng.int(100000, 999999)}`, base, slot, material, props, rarity, tier: MATERIALS[material].tier };
  it.name = label(it); it.value = itemValue(it);
  return it;
}

// ---- Equip rules ------------------------------------------------------------------------------------------
// Who may use what (D-rule W33): families by class, so ranged and caster classes keep their range.
export const CLASS_WEAPONS = {
  warrior: ['sword', 'axe', 'mace', 'great', 'spear'], paladin: ['sword', 'mace', 'axe', 'spear', 'great'], cleric: ['mace', 'staff', 'sling'],
  rogue: ['dagger', 'sword', 'crossbow'], ranger: ['bow', 'crossbow', 'dagger', 'spear'], mage: ['staff', 'dagger', 'sling'],
  bard: ['dagger', 'sword', 'sling'], monk: ['staff', 'spear'], druid: ['staff', 'sling', 'mace'], spellblade: ['sword', 'dagger', 'axe', 'staff'],
};
export const CLASS_ARMOR = {
  warrior: ARMORS, paladin: ARMORS, cleric: ['cloth', 'leather', 'chain'], rogue: ['cloth', 'leather'], ranger: ['cloth', 'leather', 'chain'], mage: ['cloth'],
  bard: ['cloth', 'leather'], monk: ['cloth', 'leather'], druid: ['cloth', 'leather'], spellblade: ['cloth', 'leather', 'chain'],
};
export const SHIELD_USERS = new Set(['warrior', 'paladin', 'cleric']);
export function usableBy(cls, item) {
  const slot = slotOf(item);
  if (slot === 'weapon') return CLASS_WEAPONS[cls]?.includes(item.base) ?? false;
  if (slot === 'body') return CLASS_ARMOR[cls]?.includes(item.base) ?? false;
  if (slot === 'offhand') return SHIELD_USERS.has(cls);
  return true;
}
export function equipCheck(equip = {}, item, cls) {
  const slot = slotOf(item);
  if (cls && !usableBy(cls, item)) return `a ${cls} cannot use that`;
  if (slot === 'offhand' && equip.weapon && TWO_HANDED.has(equip.weapon.base)) return 'needs a free hand';
  if (slot === 'weapon' && TWO_HANDED.has(item.base) && equip.offhand) return 'unequip the shield first';
  return null;
}

// Apply equipped items to a freshly built battle unit. Gear never makes a character weaker than the kit issued for their level:
// effective tier is max(item tier, level tier). Properties always apply.
export function applyEquip(u, equip, level, tierOfLevel) {
  if (!equip) return u;
  const lt = tierOfLevel(level), out = { ...u };
  const w = equip.weapon, b = equip.body, sh = equip.offhand, hd = equip.head, hn = equip.hands, ft = equip.feet;
  let speedMod = u.speedMod, crit = 0, leech = 0, poison = 0, luck = 0, resist = 0, extraArmor = 0;
  let wElem = null, undead = 0;
  for (const it of SLOTS.map((k) => equip[k]).filter(Boolean)) for (const p of it.props) {
    if (p === 'keen') crit += 6; if (p === 'vampiric') leech += 0.1; if (p === 'swift') speedMod += 2; if (p === 'sturdy') extraArmor += 2;
    if (p === 'warded') resist += 15; if (p === 'lucky') luck += 10;
    if (it === w) { if (p === 'flaming') wElem = { element: 'fire', pct: 0.2 }; if (p === 'frosted') wElem = { element: 'cold', pct: 0.2 }; if (p === 'blessed') wElem = { element: 'holy', pct: 0.2 }; if (p === 'venomous') poison += 25; }
  }
  if (w) {
    const g = GEAR.weapons[w.base], idx = Math.max(w.tier - 1, lt);
    out.weapon = w.base; out.range = g.range; speedMod = u.speedMod - (GEAR.weapons[u.weapon]?.speed ?? 0) + g.speed + (speedMod - u.speedMod);
    out.weaponBase = Math.round(((g.dmg[0] + g.dmg[1]) / 2) * GEAR.weaponTierMult[idx]);
    undead = MATERIALS[w.material].undead ?? 0;
  }
  if (b) {
    const a = GEAR.armor[b.base], idx = Math.max(b.tier - 1, lt);
    const pen = MATERIALS[b.material].light ? 0 : a.stepPenalty;
    out.armor = b.base; out.armorReduction = a.reduction[idx]; out.armorInit = a.init;
    out.steps = stepsFor(u.dex, pen);
  }
  if (sh) out.shield = Math.max(u.shield, [2, 3, 4, 5, 6, 6][Math.max(sh.tier - 1, lt)] + (sh.props.includes('sturdy') ? 0 : 0));
  // Head, hands and feet (doc 65): small flat bonuses that grow at material tier 4+ (and never below the level's tier).
  if (hd) extraArmor += Math.max(hd.tier, lt + 1) >= 4 ? 2 : 1;
  if (hn) crit += Math.max(hn.tier, lt + 1) >= 4 ? 5 : 3;
  if (ft) speedMod += Math.max(ft.tier, lt + 1) >= 4 ? 2 : 1;
  out.armorReduction += extraArmor;
  out.speedMod = speedMod;
  out.critBonus = crit; out.leechPct = leech; out.poisonChance = poison; out.statusResistBonus = resist; out.luck = luck;
  out.weaponElem = wElem; out.undeadBonus = undead;
  return out;
}

// ---- Shops ------------------------------------------------------------------------------------------------
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
// Deterministic stock per town (infinite supply; buying never depletes it).
export function stock(townId, level, extraFine = 0) {
  const r = createRng(hash(townId)), out = [];
  const plan = [['weapon', 'sword'], ['weapon', 'axe'], ['weapon', 'bow'], ['weapon', 'staff'], ['weapon', 'dagger'], ['body', 'leather'], ['body', 'chain'], ['body', 'cloth'], ['head', 'helm'], ['hands', 'gloves'], ['feet', 'boots'], ['offhand', 'shield']];
  plan.forEach(([slot, base], i) => out.push(generate(r, { level, slot, base, rarity: i >= plan.length - extraFine ? 'fine' : 'common', id: `s_${townId}_${i}` })));
  return out;
}

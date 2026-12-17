// Party inventory, equipping, selling, shops and loot drops (M13). Items are plain JSON so they save with the game.
import { persuadeDiscount } from './field.js';
import { createRng } from './rng.js';
import { toUnit } from './party.js';
import { generate, rollRarity, equipCheck, slotOf, sellPrice, stock, SLOTS } from './items.js';

export const INV_CAP = 60;
export const inv = (game) => (game.inventory ??= []);
const nextId = (game) => { game.world ??= {}; game.world.itemSeq = (game.world.itemSeq ?? 0) + 1; return 'it' + game.world.itemSeq; };

export function addItem(game, item) {
  if (inv(game).length >= INV_CAP) return false;
  inv(game).push({ ...item, id: nextId(game) });
  return true;
}
const member = (game, id) => game.party.find((m) => m.id === id);

export function equipItem(game, memberId, itemId) {
  const m = member(game, memberId), it = inv(game).find((x) => x.id === itemId);
  if (!m || !it) return { ok: false, reason: 'not found' };
  if (m.fallen) return { ok: false, reason: 'Fallen' };
  const bad = equipCheck(m.equip, it, m.cls); if (bad) return { ok: false, reason: bad };
  const slot = slotOf(it), old = m.equip?.[slot];
  game.inventory = inv(game).filter((x) => x.id !== itemId);
  if (old) game.inventory.push(old);
  game.party = game.party.map((q) => q.id === memberId ? { ...q, equip: { ...(q.equip ?? {}), [slot]: it } } : q);
  return { ok: true, replaced: old ?? null };
}
export function unequip(game, memberId, slot) {
  const m = member(game, memberId), it = m?.equip?.[slot];
  if (!it) return { ok: false, reason: 'nothing there' };
  if (inv(game).length >= INV_CAP) return { ok: false, reason: 'inventory full' };
  game.inventory.push(it);
  const eq = { ...m.equip }; delete eq[slot];
  game.party = game.party.map((q) => q.id === memberId ? { ...q, equip: eq } : q);
  return { ok: true };
}
export function sellItem(game, itemId) {
  const it = inv(game).find((x) => x.id === itemId);
  if (!it) return { ok: false, reason: 'not found' };
  game.inventory = inv(game).filter((x) => x.id !== itemId);
  game.world.gold += sellPrice(it);
  return { ok: true, gold: sellPrice(it) };
}
// Price after the best Persuade discount (doc 28).
export const priceOf = (game, it) => Math.round(it.value * (1 - persuadeDiscount(game) / 100));
export function buyItem(game, townStock, index) {
  const it = townStock[index]; if (!it) return { ok: false, reason: 'not for sale' };
  const price = priceOf(game, it);
  if (game.world.gold < price) return { ok: false, reason: 'not enough gold' };
  if (inv(game).length >= INV_CAP) return { ok: false, reason: 'inventory full' };
  game.world.gold -= price; addItem(game, it);
  return { ok: true, item: it, price };
}
export const townStock = (site, id) => (site?.shopLevel ? stock(id, site.shopLevel, site.fine ?? 0) : []);

// Luck from equipped Lucky items: +10% gold each.
export const luckPct = (game) => game.party.reduce((a, m) => a + (m.companion === 'sera' && !m.fallen ? (m.upgraded ? 25 : 15) : 0) + SLOTS.reduce((b, s) => b + ((m.equip?.[s]?.props ?? []).includes('lucky') ? 10 : 0), 0), 0);

// Loot after a won fight: each enemy has a 12% chance to drop an item at its level; bosses always drop a Fine-or-better pair; clearing a site drops one Fine+.
export function rollDrops(game, enc, rng, { cleared = false } = {}) {
  const out = [], lvl = Math.max(...enc.foes.map((f) => f.level));
  const give = (rarity) => { const it = generate(rng, { level: lvl, rarity }); if (addItem(game, it)) out.push(game.inventory.at(-1)); };
  for (const f of enc.foes) if (rng.chance(12)) give(rollRarity(rng));
  if (enc.kind === 'boss') { give(rollRarity(rng, { min: 'fine', boss: true })); give(rollRarity(rng, { min: 'fine', boss: true })); }
  if (cleared) give(rollRarity(rng, { min: 'fine' }));
  return out;
}

// Stat comparison (doc 65): what would change if this member equipped the item? Differences of the numbers a player cares about.
export function compare(game, memberId, itemId) {
  const m = member(game, memberId), it = inv(game).find((x) => x.id === itemId);
  if (!m || !it) return null;
  const slot = slotOf(it), now = toUnit(m), next = toUnit({ ...m, equip: { ...(m.equip ?? {}), [slot]: it } });
  const d = (k) => Math.round(((next[k] ?? 0) - (now[k] ?? 0)) * 100) / 100;
  return { slot, damage: d('weaponBase'), armor: d('armorReduction'), shield: d('shield'), steps: d('steps'), range: d('range'), crit: d('critBonus'), resist: d('statusResistBonus'), luck: d('luck'), leech: d('leechPct') };
}
export const compareText = (c) => c ? Object.entries(c).filter(([k, v]) => k !== 'slot' && v).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ') || 'no change' : '';
// Party stash order: by slot, then best first (tier, then value).
export function sortStash(game) {
  const order = (it) => SLOTS.indexOf(slotOf(it));
  game.inventory = inv(game).slice().sort((a, b) => order(a) - order(b) || b.tier - a.tier || b.value - a.value || a.name.localeCompare(b.name));
  return game.inventory;
}

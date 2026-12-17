# 61 - M13: equipment and loot (prototype notes)

## Built (doc 16, trimmed to a four-slot slice)
- `src/engine/items.js`: item = base x material x up to two properties. 8 materials (tiers 1-6; Silver adds +25% damage vs undead, Mithril removes the plate Step penalty), 10 properties (Keen, Flaming, Frosted, Venomous, Blessed, Vampiric, Swift, Sturdy, Warded, Lucky), rarity odds Common 60 / Fine 28 / Rare 10 / Unique 2 (Unique rolls as Rare; hand-made uniques are not authored).
- Slots (W31): weapon, body armor, shield, trinket (head, hands, feet and a second accessory are not built).
- `src/engine/inventory.js`: stash (60 items), equip, unequip, sell (40%), buy, drops, luck.
- Class rules (W33): weapon families and armor types per class (`CLASS_WEAPONS`, `CLASS_ARMOR`), shields for Warrior, Paladin and Cleric only. Two-handed weapons (great, staff, spear, bow, crossbow) need a free off-hand.
- Stats (W32): effective tier is max(item tier, level tier), so an item never makes a character weaker than the issued kit; properties always apply. Properties feed the combat engine through unit fields: `critBonus`, `leechPct`, `poisonChance`, `weaponElem`, `undeadBonus`, `statusResistBonus`.
- Loot (W34): each enemy has a 12% drop chance at its level; bosses drop two Fine-or-better items; clearing a site drops one Fine-or-better item. Lucky items raise gold by 10% each.
- Shops: Hearthmoor and Briarwick (tier 1 stock), Oakenford (tier 3, two Fine items). Stock is deterministic per town and unlimited. Buy at item value, sell at 40%.
- UI: "Party gear and inventory" panel (equip per member, sell while in town), "Browse the gear shop" in town menus, loot lines in the log.

## Bug found while building this
Passive max-HP bonuses (Hardy) were applied in `createCombat`, which reset HP to full, so saved HP was ignored for those characters (and the M12 sim was too kind). The bonuses are now applied in `toUnit` (flag `bonusApplied`); `maxHpOf` and the saved HP agree. Regression test included.

## Sim
Auto-play with auto-gear (equips whatever raises a power score): 5 of 6 runs clear the slice in 54 to 61 fights at level 4. The failure is the last Mossgrave fight (two shamans), which is meant to be hard. An earlier naive version equipped Robes on a Warrior because it only compared tiers; the shop UI should show stat deltas (not built).

## Gaps
- No weight or carry limit, no mastery-level gating (doc 16 sections 8, 9), no identify or curses, no repair (by design).
- Stat comparison in the UI, auto-sort and a party stash in towns.
- Equipment shops sell only Common and a few Fine items; no regional bonuses vs called shots.

Tests: `tests/m13.test.js` (10).

# Equipment, Items and Loot (DRAFT v0.1)

Covers equipment slots (D14), weapon and armor families, Nahlakh-style item generation, consumables, resurrection items, prices and carry rules.

## 1. Equipment slots (8)

Weapon (main hand), Off-hand/Shield, Head, Body, Hands, Feet, Accessory 1, Accessory 2. Two-handed weapons use both hands (Off-hand empty).

## 2. Weapon families

| Family | Range | Speed mod | Damage | Damage type | Mastery | Notes |
|---|---|---|---|---|---|---|
| Dagger | 1 | +4 | 4-6 | Piercing | Dagger | Backstab-friendly; throwable |
| Sword | 1 | 0 | 6-9 | Slashing | Sword | Balanced |
| Axe | 1 | -2 | 7-11 | Slashing | Axe | Good vs armor |
| Mace/Hammer | 1 | -1 | 6-10 | Blunt | Mace | Good vs skeletons and constructs |
| Spear | 2 reach | 0 | 6-9 | Piercing | Spear | Hits through a front unit |
| Great weapon | 1 (two-handed) | -5 | 11-16 | Slashing/Blunt | Great | Parry for Guard |
| Staff | 2 reach (two-handed) | -1 | 3-5 (+spell power) | Blunt | Staff | Mage/Druid focus |
| Bow | 6 | 0 | 5-8 | Piercing | Bow | Ranger +2 |
| Crossbow | 5 | -2 | 8-11 | Piercing | Crossbow | Slow, strong |
| Sling/Thrown | 4 | +1 | 3-5 | Blunt/Piercing | Thrown | Universal ranged option (no dead classes) |
| Unarmed | 1 | +3 | 3-5 | Blunt | Unarmed | Monk |

Weapon tiers 1-6 (levels 1-30) multiply base damage by 1.0, 1.4, 1.9, 2.5, 3.2, 4.0.

## 3. Armor families

| Type | Armor reduction (tier 1 to 6) | Steps | Initiative | Notes |
|---|---|---|---|---|
| Cloth/Robes | 0 to 2 | 0 | +2 | Caster bonus MP on some |
| Leather | 2 to 6 | 0 | 0 | Rogue/Ranger/Druid |
| Chain | 5 to 10 | 0 | -2 | Cleric/Spellblade |
| Plate | 9 to 18 | -1 | -6 | Needs Heavy armor mastery level 5+; Heavy Carrier and Armor Mastery skills reduce the Step penalty |
| Shields | +2 to +6 (block) | 0 | -1 | Needed for shield skills |

Region armor (helm, gloves, boots) adds **regional bonus** vs. called shots.

## 4. Generation: base x material x property (Nahlakh-inspired)

An item = **base type** + **material** + up to **two properties**. Rolled at drop time from level-banded tables.

**Materials (8):** Wood (T1), Copper (T1), Iron (T2), Steel (T3), Silver (T3; holy/undead bonus), Mithril (T4; light), Dragonbone (T5), Starmetal (T6).

**Properties (10):** Keen (+crit), Sturdy (+armor), Flaming (fire), Frosted (cold), Venomous (poison), Blessed (holy), Swift (+initiative), Vampiric (heal on hit), Warded (status resist), Lucky (+item drops).

**Rarity:** Common (material only), Fine (1 property), Rare (2 properties), Unique (hand-made, named). Drop odds: Common 60%, Fine 28%, Rare 10%, Unique 2% (bosses and chests only).

**Combinations:** about 11 weapon families x 8 materials x 10 properties gives several hundred distinct weapons without hand-authoring each. Armor works the same way.

## 5. Consumables

| Item | Effect | Price (gold) | Source |
|---|---|---|---|
| Healing Herb | Heal 20% HP | 15 | Common drop, Forager |
| Potion of Healing | Heal 40% HP | 60 | Shop |
| Greater Potion | Heal 70% HP | 220 | Shop (town level 3+) |
| Antidote | Cure Poison | 25 | Shop |
| Eyebright | Cure Blind | 25 | Shop |
| Smelling Salts | Revive a Downed ally at 1 HP | 40 | Shop |
| Bandage | Stop Bleeding | 10 | Shop |
| Mana Draught | Restore 30% MP | 120 | Shop (rare) |
| Torch/Lantern | Light in dungeons | 5 | Shop |
| Scroll of (spell tier 1-4) | Cast the spell once (any class can read) | 40 x tier^2 | Shop, drops |
| Throwing Oil | Fire damage, radius 1 | 30 | Shop |

## 6. Resurrection items and reagents

| Item | Effect | Rarity | Price |
|---|---|---|---|
| Grave Moss | Reagent for Resurrect | Common | 80 |
| Seed of Life | Reagent for Rebirth Tree and Rebirth | Uncommon | 150 |
| Phoenix Feather | Revive one Fallen at 50% HP, no Wound | Rare | 1,200 (drop only) |
| Angel's Tear | Revive all Fallen at 25% | Very rare | Not sold; boss drops |
| Soul Candle | Revive one Downed at 50% in combat | Uncommon | 300 |
| Temple service | Revive Fallen, full HP, removes Wounds | — | 100 x level per character |

## 7. Shop and economy

- **Buy price** = `base value x town modifier`; **sell price** = 40% of base value (identified items).
- **Level-banded shops:** towns stock tiers matching their region; rare items come from dungeons.
- **Gold drops:** `enemy level x 6 +/- 25%` per enemy; chests 3-6x that.
- **Gold sinks:** temple services, reagents, armor upgrades, inn rests (10 x party level), scrolls.
- **Repair/durability:** none in v1 (no maintenance chore).

## 8. Carry weight

Each item has a weight in pounds (potion 1, dagger 2, plate 40). Limit = `STR x 3`; over limit costs 1 Step per 25% extra. A shared **party stash** inside towns has no limit.

## 9. Which items gate mastery levels

Weapon families and armor types have a **mastery level 1 to 15** (doc 28 section 5). Items of tier N need mastery level `2 x (N - 1)` (tier 6 needs 10) to use effectively; below it: -10 to-hit. A character can equip any tier but pays the penalty.

## 10. Skill items

Skill books, skill potions, Breakthrough stones, field manuals and training tomes are cataloged in `29-breakthroughs-and-skill-items.md` and use the drop guidance there.

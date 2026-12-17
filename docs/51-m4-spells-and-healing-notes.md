# M4 Notes: Spells and Healing (v1)

Implementation notes for milestone M4 in `/home/user/game`. Data is in `src/data/spells.json` (57 entries: 50 working, 7 flagged stubs). Code: `engine/spells.js` (rules, learning, targeting), `engine/cast.js` (resolution), `engine/spellai.js` (party casting AI), a `cast` command in `engine/combat.js`. 36 spell tests; 142 tests in total.

## 1. What is built

- **MP** from the doc 14 formula, carried in the combat state. No regeneration in combat (between fights is a campaign-layer rule, not built).
- **Learning** is automatic: full casters unlock tiers at levels 1/5/10/15, hybrids (Paladin, Ranger, Bard, Spellblade) at 1/8/13/18. Each spell lists which classes get it (doc 12 "Who" column), which also enforces the Ranger T1-3 and Paladin T1-4 caps.
- **Shapes:** single, burst N (centre tile), line N (aligned with the caster), chain N, self area (radius around the caster).
- **Working spells (50):** all tier 1 to 4 spells of the Arcane, Divine, Nature and Song schools except those in the stub table below, plus the Imbue edges, Warding Blade and Arcane Surge. Includes Heal, Mend, Raise, Cure, Mass Mend, Regenerate, Healing Herbs, Lilt, Holy Nova, Fireball, Chain Lightning, Sleep, Haste, Dispel and the party buffs.
- **Tiers 5 and 6 are not in the data.** All of them have cast times (resolve next turn, can be interrupted); that rule is a separate piece of work (M4b, now built: doc 55).

## 2. Stubs (flagged, refuse to run)

| Spell | Needs |
|---|---|
| Gate Step | teleport carrying an ally |
| Wall of Fire | tile hazards (also needed by Caltrops) |
| Summon Elemental | summoned units |
| Calm | beast tags on enemies |
| Siren Call | charm status |
| Flame Strike | release an imbue as an area strike |
| Elemental Weapon | two-element imbue |

## 3. Rules chosen (log as D46 to D55)

| # | Rule |
|---|---|
| D46 | **Spell damage:** a roll in the doc 12 tier range, times shape scale (single 1.0, area 0.6, line and chain 0.7), times `(1 + (casting stat - 10) / 100)`, times Arcane Surge and Hymn/Dirge modifiers. Never misses and ignores armor. Resistance and weakness are x0.5 and x1.5. |
| D47 | **Chain:** each further target takes 25% less than the previous one. |
| D48 | **Friendly fire:** area damage hits allies as well (not the caster). Holy Nova and Dispel Evil are flagged no-friendly-fire. |
| D49 | **Healing** is the same tier number x 1.1 x shape scale x the stat factor. Healing never over-heals and is not affected by Arcane Surge. |
| D50 | **Raise** revives a Downed ally at 25% HP, touch range, clears its statuses; the unit acts again at its next turn in the original order. |
| D51 | **Sleep:** the unit loses its turn (no action, no Steps) and damage wakes it immediately. |
| D52 | **Haste:** +2 Steps and one extra action in every even round. A "bonus action" is spent only after the normal action. |
| D53 | **Silence** blocks casting only. Enemies have no spells yet, so the AI does not cast it. |
| D54 | **Cure** removes one harmful status; Cure Poison removes Poison and Bleeding; Calming Verse removes Fear and Sleep; Dispel removes statuses marked as buffs on enemies. |
| D55 | **Imbue edges** (Fire, Frost, Shock, Holy, Poison, Shadow Edge) all apply the same +30% elemental bonus as the Imbue skill for 3 rounds; the extra riders (Frost slow, Shock chain, Poison status) are not built. |

## 4. Casting AI

`planCast` scores every legal cast (spell x target or centre tile) by an estimate in HP-equivalents: damage to enemies minus 2.5x damage to allies, healing actually restored (x1.5 below 40% HP), 60 + 25% max HP for a Raise, a fixed worth per status (data field `ai`). A cast is taken only if its value is at least 1.8 per MP, and the best score wins. It also stops buffs when no enemy is within 8 tiles and skips Silence on enemies without spells. Casters move to stay at range 5 or less and not closer than 3.

Known weaknesses: no focus fire or coordination (Sleep wakes when an ally hits the sleeper), no MP budgeting across a fight, no preference for killing the weakest enemy.

## 5. Balance reading (probe, 80 seeds per row, doc 14 section 9.3)

The probe now uses **6 party members** (earlier readings used 4, which was too small; the design has 6 active) against doc 13 formations at equal level, using only skills and spells that exist. Selected rows:

| Party | Formation | L5 | L10 | L15 | L20 |
|---|---|---|---|---|---|
| Warrior, Rogue, Cleric, Mage, Ranger, Paladin | Wall and Bow | 100% (8.4 rounds) | 98% (14.7) | 100% (8.4) | 100% (8.1) |
| same | Siege Line (6 foes) | 99% (11.3) | 100% (9.9) | 100% (11.4) | 100% (10.2) |
| Warrior, Rogue, Cleric, Mage, Bard, Monk | Siege Line | 80% | 20% | 75% | 89% |
| Warrior, Rogue, Paladin, Monk, Ranger, Spellblade (no healer) | Siege Line | 55% | 3% | 0% | 10% |
| Warrior, Rogue, Cleric, Ranger (only 4) | Wall and Bow | 100% | 21% | 48% | 48% |

**Reading:** with all six slots filled and a healer, equal-level fights are won almost every time, at 8 to 15 rounds (target 6 to 8). Without a healer the same fights are lost. That is the intended classic-hard shape (the party is not safe unless it covers healing, damage and control), but it means the spread between good and poor parties is huge. The earlier "party damage must double" finding (doc 14 section 9.1) was largely the 4-member probe. Fights are still 1.5 to 2 times longer than the target, so the next levers are skill levels (M7b), weapon mastery and enchanted gear, then focus-fire AI. Do not change enemy numbers yet.

Parties missing classes with only a signature skill (Monk, Bard, Druid, Spellblade, Ranger, Paladin lists are M8) underperform for that reason; treat those rows as floors.

## 6. Not built yet

Tiers 5 and 6 and cast times; skill-rank MP discounts; MP regeneration and items; Counterspell and interrupts; enemy casters (need spell lists on enemies); field spells (out of combat); spell evolutions (M7b).

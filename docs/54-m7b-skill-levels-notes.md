# 54. M7b notes: skill levels, use XP and evolutions

Status: core built (`skills.js` mods, `evolutions.json`, `party.js`, `tests/m7b.test.js`, evolution buttons in the campaign panel). Implements doc 25.

## What works
- **Skill levels 1-15** for every owned skill, the signature skill and every known spell, stored on the character record (`skillXp`, `skillLv`, `forms`, `breakthrough`). XP to the next level is `round(4.5 x N^1.9)` (4 / 17 / 36 / 63 ...); the doc 25 tables are reproduced exactly, including 1158 / 1964 / 3306 / 5528 / 9190 for 16-20.
- **Use XP** is collected by the combat engine (`state.useXp`) when a party unit uses a skill or casts: 2 base, x3 for cooldown 3+ or once-per-battle skills, x2 for cooldown 2 and tier 4+ spells, x2 when the use kills, x0.5 against targets 5+ levels below and x0.25 for 10+. A use that does nothing earns 0. `finishBattle` applies it after a victory, together with character XP.
- **Per-level power** (`skillMods`): +4% effect per level to damage, healing, shields and passive bonuses; -1 cooldown at levels 8 and 13 (never below 1); once-per-battle skills become twice per battle at 12; spells cost 1 less MP at 8. Levels 16-20 add +25% each (so level 20 is about 2.8x level 1).
- **Evolutions at 5/10/15**: two forms each, chosen in order, one choice per tier, never reversible. Forms change `power`, `cd`, `range`, `dur` (buff or debuff rounds) or `mp`. The ten signature skills have authored level-5 forms (Backstab: Assassinate or Quick Stab, Longshot: Far Shot or Sure Shot, Imbue: Lasting or Searing, and so on); levels 10/15 and every other skill use generic forms (Empowered / Swift, Mastered / Swift II, Perfected / Swift III; passives Deepened / Hardened).
- **Breakthrough**: `grantBreakthrough` (stone, trainer or quest reward) works only for a level 15 skill and opens 16-20 for that skill alone. XP banks at the gate. Skill potions (100 / 400 / 1500) are `useSkillPotion`.
- Saves keep all of it and `deserialize` rejects impossible values (level over 15 without Breakthrough, a form above the skill's level, unknown skills).

## Decisions
| ID | Decision |
|---|---|
| D59 | Evolution forms are data of generic modifiers, not bespoke rewritten skills. The doc 25 Magic Missile ideas (extra darts, piercing, homing) need new ops and stay future work. |
| D60 | Passives gain 3 skill XP for each battle their owner survives, since they have no "use". |
| D61 | Level 15 banks XP rather than discarding it, so a later Breakthrough is not a reset. |
| D62 | A level 5 form is a choice you can postpone; the skill keeps leveling in the meantime. |

## Pace check (headless campaign, 6 members, 80 straight wins)
Character levels reach about 8-9 by fight 80. The most-used skills reach level 5 at about fight 20 (doc 25 targets about 15) and level 8-9 at fight 80. Level 15 at fight 450 was not simulated. No tuning done.

## Not built
- Class masteries (Bulwark Training etc.) and race skills (doc 25 section 6), weapon and armor proficiencies, and passives that level from their own events.
- Skill books, Breakthrough Stones as items, trainer trials and quests; only the functions exist.
- Real evolved behaviours (extra projectiles, piercing, homing, area growth) and the level 20 godlike signatures.
- The generic "Swift" forms are untuned, and enemy skill evolution (E12) is out of scope.
- UI: no character sheet showing skill levels and XP bars, only log lines and the evolution buttons.

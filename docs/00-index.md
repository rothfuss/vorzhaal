# Design Documents Index: Part 1 (Party & Combat)

Working title TBD. Style: Ultima III party-on-a-grid combat, Nahlakh-style movement and use-based growth, Final Fantasy-style class roles. Browser game, no database. Part 2 (world-building) is next.

All documents are DRAFT v0.1 unless noted. `01` is the overview and decision record; the numbered detail files supersede it where they differ.

| # | File | Contents | Status |
|---|---|---|---|
| 01 | `01-party-and-combat-spec.md` | Overview, pillars, party, races, classes, combat rules, decisions Q1-Q7, decision log D1-D15 | v0.3, reviewed |
| 02 | `02-class-skills-warrior.md` | 28-skill list, format reference | done |
| 03 | `03-class-skills-rogue.md` | 28 skills | done |
| 04 | `04-class-skills-mage.md` | 28 skills | done |
| 05 | `05-class-skills-cleric.md` | 28 skills | done |
| 06 | `06-class-skills-paladin.md` | 28 skills | done |
| 07 | `07-class-skills-ranger.md` | 28 skills | done |
| 08 | `08-class-skills-bard.md` | 28 skills | done |
| 09 | `09-class-skills-monk.md` | 28 skills | done |
| 10 | `10-class-skills-druid.md` | 28 skills | done |
| 11 | `11-class-skills-spellblade.md` | 28 skills | done |
| 12 | `12-spells.md` | Spell rules, 84 spells by school (78 combat + 6 field), element matrix, resurrection ladder | done |
| 13 | `13-enemies-and-ai.md` | Archetypes, AI rules, telegraphs, formations, boss framework, 31-enemy bestiary | done |
| 14 | `14-formulas-and-balance.md` | XP, attributes, HP/MP, combat formulas, class tables, simulation targets | done |
| 15 | `15-status-and-called-shots.md` | 12 statuses, interactions, called shots by body type | done |
| 16 | `16-items-and-loot.md` | Equipment, generation, consumables, resurrection items, economy | done |
| 17 | `17-combat-ui-spec.md` | Combat screen, input, previews, accessibility | done |
| 18 | `18-progression-ui-spec.md` | Creation, sheet, skill shop, level-up, data structures | done |
| 19 | `19-class-promotions.md` | Two promotion paths for each of 10 classes | done |
| 20 | `20-companions-and-leader.md` | Leader perk Rally, 6 companions | done |
| 21 | `21-combat-maps-and-terrain.md` | Tile rules, procedural rules, 20 sample maps | done |
| 22 | `22-technical-architecture.md` | Engine modules, schemas, saving, testing | done |
| 23 | `23-prototype-plan.md` | Milestones, 15 test encounters, simulator | done |
| 24 | `24-research-notes.md` | Sourced and memory-based research, ranked idea shortlist | done |
| 26 | `26-spell-evolutions.md` | 5 flagship spell evolutions, automatic level 10 upgrades for all other spells | v0.1 |
| 27 | `27-skill-evolutions-by-class.md` | 30 showcase skill evolutions, generic upgrade rule | v0.1 |
| 28 | `28-field-skills-and-masteries.md` | Field skills, camping, race skills, class masteries, weapon masteries | v0.1 |
| 29 | `29-breakthroughs-and-skill-items.md` | Breakthrough stones, trials, quests, skill books and potions | v0.1 |
| 31 | `31-consistency-and-playability-review.md` | Full consistency and playability review, fixes R1-R7, gaps G1-G8, world-building requirements | v1.0 |
| 40 | `40-world-building.md` | Part 2 decision log (W1-W23) | In progress |
| 41 | `41-world-lore-and-map.md` | Lore, key names, generals and relics, continent map, travel, ship system, tone | Draft 1 (review) |
| 42 | `42-continent-regions.md` | Five continental regions: towns, dungeons, enemies, companions, quests | Draft 1 (review) |
| 43 | `43-islands-and-underworld.md` | Four islands and the three-layer Hollow Deep | Draft 1 (review) |
| 44 | `44-main-quest-chain.md` | Acts, boss sketches, relics, ship quest, journal, tutorial, economy | Draft 1 (review) |
| 45 | `45-placement-checklist.md` | Every system requirement mapped to a location; open flags | Draft 1 (review) |
| 46 | `46-bestiary-extension-and-bosses.md` | 23 new enemies, 12 boss number sheets, elite and formation rules | Draft 1 (review) |
| 47 | `47-npcs-and-quests.md` | NPC roster, main/class/companion/side quest catalog, quest and dialogue JSON format | Draft 1 (review) |
| 48 | `48-greenmarch-first-hour.md` | Region 1 level design: first-hour beats, dungeon graphs, encounter tables, XP reconciliation | Draft 1 (review) |
| 49 | `49-map-and-dungeon-data-format.md` | Combat map, dungeon room graph and overworld data formats (implemented in `/home/user/game`) | v1 |
| 50 | `50-m5-implementation-notes.md` | Warrior and Rogue skill implementation: stubs, interpreted rules D35 to D45, balance reading | v1 |
| 51 | `51-m4-spells-and-healing-notes.md` | Spell and healing implementation: stubs, rules D46 to D55, casting AI, six-member balance reading | v1 |
| 30 | `30-gameplay-scope-audit.md` | Action inventory, field skills (Search, Lockpick, Persuade, Forage), skill and spell audit, field spells | v0.1 |
| 25 | `25-skill-evolution.md` | Dungeon Crawler Carl-style use-based skill levels, evolutions, Breakthrough, skill books and potions | v0.1, decisions E1-E15 |

## Decision record (short)

- **Skill evolution (E1 to E24):** skills level 1 to 15 by use, evolve at 5/10/15 (player choice only for 30 showcase skills and 5 flagship spells), levels 16 to 20 need a Breakthrough, field skills for everyone, free but risky camping.

- **Player decisions (Q1-Q7):** party of 6; Leader + custom + recruits; classic fantasy races; levels + skill ranks; simplified called shots; recoverable death with no permadeath; classic-hard difficulty.
- **Player requests:** no fatigue; save anywhere; "Your party has been lost" returns to the last save; many healing and resurrection routes; skill-point shop with escalating income (1/2/3/4 per level) and prices (1/4/9/16), 1 random reveal per level, free signature skill, no respec; Guard works with a two-hander (Parry).
- **Autonomous defaults (D1-D15):** see spec §11. Overrule any.

## Known items to revisit (flags raised while writing)

1. ~~Boss caps~~ **Resolved (triage):** 60% effect on bosses, 80% on elites, immune to instant kill and Charm (D24). Skill lists still need tuning in simulation.
2. ~~Damage-reduction stacking~~ **Resolved (triage):** hard cap 60% on combined percentage reduction.
3. ~~Build size~~ **Resolved (triage):** 75 SP total kept; over-budget examples fixed.
4. ~~Enemy count~~ **Resolved (triage):** enemy and boss content is built region by region during world-building; the 31-enemy bestiary and 6 boss sketches stay as the prototype set.
5. **Companion names, race names, promotion trials:** placeholders; filled during world-building (no decision needed now).
6. ~~XP pacing~~ **Resolved (triage):** long journey chosen (15+ fights per level after level 10, faster early levels); skill XP curve retuned (E25).
7. **Research gaps:** Nahlakh's exact movement rules could not be verified online (no action; revisit if you can play a copy).
8. ~~Save UX~~ **Resolved (triage):** one rolling autosave on entering towns and dungeons (D25).

## Triage result (all 8 flags handled)

- Decided: game length (long, 15+ fights per level), 60% damage-reduction cap, keep 75 skill points, boss caps (60%, 80% for elites), autosave on town and dungeon entry, enemies and bosses deferred to world-building.
- No decision needed: placeholders and research gaps.

## Suggested next steps

1. ~~Review the open flags~~ Done.
2. Part 2 world bible Draft 1 is written (docs 40 to 45). Next: review it region by region and revise.
3. After that, begin the prototype (see `23-prototype-plan.md`).

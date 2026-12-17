# World-Building (Part 2, DRAFT in progress)

Design inputs: systems requirements in `31-consistency-and-playability-review.md` section 6. Tone: **high fantasy** (D33).

## Decisions so far

| # | Decision |
|---|---|
| W1 | **Tone:** high fantasy. |
| W2 | **Core threat (decided):** an **awakening ancient evil**. A long-sealed dark power is stirring; seals are failing; the party gathers allies, keys and power to stop it. Classic Ultima III and Final Fantasy shape, paced across six level-banded regions. |
| W3 | **World shape (decided):** a **large starting continent** whose regions are linked by **roads and passes** (story gates open some). Beyond it are **locations unreachable until higher levels**: **islands reached by ship** and an **underworld**. Ships are required and become a new system (movement, sea encounters, docking, possibly ship upgrades). Added to the requirements list: ship system, underworld exploration rules. |
| W4 | **Gating of far places (decided):** story and key items. A **ship** is earned in a quest (about level 12 to 15); each island and the underworld need specific items or events (a sea chart, a descent key, a ritual). No accidental early access; danger rises in far places by design but is not the gate. |
| W5 | **Continent regions (decided):** **5 regions**, levels 1 to 15 on the continent (about 3 levels each, roughly 45 to 55 fights per region), with the ship obtained at the end. The islands and the underworld carry levels 15 to 30. |
| W6 | **The evil (decided; reframed by W11):** a **dragon-god king**, imprisoned beneath the world by the heroes of old and now awakening; the **underworld** holds its prison. Enemies: dragons and drakes, cultists, elemental servants, plus ordinary wilderness creatures. The final confrontation takes place in the underworld. |
| W7 | **Leader's hook (decided):** the Leader is a **descendant of the sealing heroes** and carries their mark; the seals recognize the Leader. Rally (the Leader perk) is the mechanical echo of the old heroes' command. The origin point is placeholder: the Leader's family keeps a small holding near the first seal. |
| W8 | **Elemental regions (decided; reframed by W11):** five regions, each built on one element, tying into our element damage types (Fire, Cold, Shock, Holy, Shadow, Poison). |
| W9 | **Region lineup (decided):** 1 **Earth** (green farmlands and old forest), levels 1 to 3; 2 **Water** (river delta and marshes), 4 to 6; 3 **Fire** (volcanic mountains), 7 to 9; 4 **Air** (storm highlands and sky cliffs), 10 to 12; 5 **Spirit** (haunted moors and the dead kingdom), 13 to 15. The ship is earned at the end of region 5. |
| W10 | **Peoples (decided):** all five races live across the continent, each with a **homeland**: Humans in Earth, Halflings in Water, Dwarves in Fire, Wildkin in Air, Elves in Spirit. Race trainers and class quests point toward the matching homeland. |
| W11 | **Main quest (decided, clarified by the user):** the goal is to **conquer the Dragon God King**, not to repair his seals. His awakening broke the old seals and split his power into **five elemental Wyrm Generals**, one per continental region, each guarding a **draconic heart**. Defeating a general yields an **element-attuned relic** (the old heroes' tools) and weakens the king; the **final battle in the underworld** requires all five relics. A **cult** serves the king and hunts the Leader's bloodline. |
| W12 | **Far places (decided after revisiting question 11):** **four distinct islands plus the underworld.** Proposed islands (placeholders): a lost **elven isle**, a **pirate archipelago**, a **frozen northern isle**, and a **drowned ruin**. Each has a dungeon, a Breakthrough trainer family or class quest, and secrets or an optional companion. The **underworld** has three layers and ends with the Dragon God King. Proposed bands: islands 15 to 25 (about 2 to 3 levels each), underworld 25 to 30. |

## Draft 1 of the world bible (written after W12)

The user chose "draft the whole world bible, then review". Drafted as docs 41 to 45. Defaults chosen by the designer-AI (all open to change on review):

| # | Default |
|---|---|
| W13 | World **Aurelis**, continent **Thalmark**, Dragon God King **Vorzhaal**, old heroes **the Five Wardens**, cult **Order of the Cinder Crown**, underworld **the Hollow Deep** (doc 41). |
| W14 | Generals and relics: Gravelmaw/Aegis of Roots, Maelthra/Tideglass Chalice, Ignarax/Emberbrand, Skathrel/Stormcaller's Horn, Nyxiel/Veilbound Lantern. Each relic removes one phase gimmick from Vorzhaal. |
| W15 | Continent route is linear with side loops; passes open by boss or key item; backtracking always allowed. |
| W16 | Respawn (G1): roamers 50% back after region re-entry or 200 moves; dungeons and bosses never; Hollow Deep respawns. Overworld (G2): visible roamers, aggro 3 tiles. |
| W17 | The ship (Dawnrider) is earned at the end of region 5; seas gated by charts; upgrades are optional flavor (cut candidate). |
| W18 | Islands: Aelindor (15-18), Black Cays (18-21), Hrimgard (21-23), Thalassar (23-25). Underworld: 3 layers, 25-30. First seal is under the Leader's home well. |
| W19 | Placement of 10 class halls, 10 class quests, 9 trainers, 4 to 5 stones, 6 companions: doc 45. |
| W20 | Journal, dialogue, tutorial and economy defaults (G3, G4, G8): doc 44 sections 6 to 8. |

Open flags for review are listed in doc 45 section 9.

**Follow-up, W21:** Bestiary extension and boss roster (doc 46): 23 new enemies, 12 bosses with HP and hit numbers from doc 13 formulas; elites about 1 in 6 roamer groups from region 3; each region draws 70% own and 30% previous-region enemies. Numbers are tentative until the simulator exists. |

**Follow-up, W22:** NPC and quest catalog (doc 47). Doc 13 now includes the 23 new enemies, formations 13 and 14 and two new body types; doc 21 now has maps 21 to 26 (ship deck, boarding, lava trial, ice hall, mirror hall, rising lagoon) and tiles I, M and S. A new "Breakthrough token" (class quest reward) is proposed, see doc 47 section 7 point 3.

**Follow-up, W23:** Greenmarch first hour (doc 48): computed XP shows level 4 reachable in about 23 group fights, so no scripted XP bonus; quests award 3 fights of XP, bosses 10. Data formats (doc 49) implemented in `/home/user/game`: M0 done (RNG, validators, 15 passing tests), M1 started (grid, pathfinding, line of sight).

**Follow-up, W24:** Prototype build status: M0 and M1 done, M2 mostly done (attack, to-hit, damage, Downed, victory/defeat, AI, replay) in `/home/user/game`, 33 tests passing. Allies can be passed through (doc 21 section 7). Early finding: with placeholder weapon damage (5 to 9) against armor 2 to 5, fights run 13 rounds for a 2 v 3, far above the 6 to 8 target in D31, so real weapon, armor and HP tables (doc 16) must be wired in before any balance judgement.

**Follow-up, W25:** Real class tables and gear are wired into the prototype (`characters.js`, Warrior L1 to L30 matches doc 14). First balance probe in doc 14 section 9: L1 fights take 6.7 rounds (on target); from L5, basic-attack-only parties lose to equal-level brute groups, so skills, healing and gear scaling must carry the balance. Calibration order recorded.

**Decision, W26:** No Breakthrough tokens. Class quests reward a skill book and a unique item; Breakthrough Stones (about 4) stay boss loot only.

**Decision, W27:** Wildkin rewritten to remove overlap with Halfling: +4 WIS, +3 VIT, DEX cap 75, trait *Sure-Footed* (no pushes into hazards, water or chasms; ice, bridge, ledge and deck tiles cost no extra; Shock -20%). Dwarf keeps its knockback reduction. Updated docs 01, 14, 28, 41. Stat-tilt and caps must be mirrored in `classes.json` or a future `races.json` when races are added to the prototype.

**Decision, W28:** Keep all four islands and the level 30 cap (about 500 fights total). Revisit only if playtests show grind; the first cut candidate would be one island.

**Decision, W29:** Difficulty stays classic-hard as designed: equal-level fights about 85 to 95% wins at 6 to 8 rounds with good play. Enemy damage is tuned only if the simulator shows worse. No difficulty setting for now.

**Follow-up, W30:** M5 (skills) started, ahead of M3 and M4 (naming corrected in doc 23): skill framework (cooldowns per D34 in doc 01, Ward zones, Song aura, Guard intercept, Imbue, Entangle root) with the ten signature skills implemented in `/home/user/game`, 48 tests passing. Balance reading and sensitivity run in doc 14 section 9.1.

**Follow-up, W31:** M5 done for Warrior and Rogue: 50 of 56 skills implemented, 6 flagged stubs, 105 tests passing; interpretation rules D35 to D45 in doc 50. UI repaired (engine no longer depends on Node file APIs; it had broken the browser build at M3) and extended with a skill bar and level selector.

**Follow-up, W32:** M4 done (spells and healing): MP, 50 working spells of tiers 1 to 4 across Arcane, Divine, Nature, Song and Imbue, area shapes with friendly fire, Heal, Raise, Cure, Sleep, Haste, buffs, casting AI, UI spell bar; 7 flagged stubs, tiers 5 and 6 deferred (cast times). Rules D46 to D55 in `51-m4-spells-and-healing-notes.md`. **Balance probe corrected to six party members**: with a healer the balanced party wins about 100% of equal-level fights, so the earlier "double party damage" finding was mostly the 4-member probe; enemy numbers are unchanged.

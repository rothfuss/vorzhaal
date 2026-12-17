# Consistency and Playability Review (Part 1)

Scope: all 31 documents of Part 1 (party, classes, skills, spells, combat, items, UI, architecture, skill evolution, field skills). Method: automated cross-checks (cross-references, table structure, skill and tier names, counts), a rough numerical sanity script (enemy and party damage by level, skill XP pace), and a read of the key rules for contradictions and holes. The simulator described in doc 14 does not exist yet, so balance numbers below are **estimates, not measurements**.

## 1. Verdict

The design is coherent and unusually complete for this stage: 10 classes, 280 skills, 84 spells, a skill-leveling system, enemies, items, UI and architecture all cross-reference cleanly. The review found **4 rule contradictions** (fixed), **2 balance problems** (fixed with tentative numbers), and **7 gaps** in what we have specified (listed below with proposals). The riskiest items are not rules but **content volume and pacing**: about 450 fights is a lot, and free camping may remove the resource tension that classic-hard depends on.

## 2. Fixed in this review

| # | Severity | Issue | Fix | Where |
|---|---|---|---|---|
| R1 | High | **Initiative re-rolled every round** contradicted the "next 10 actors" bar and broke telegraphs (an enemy acting last in one round and first in the next gave the party no turn to react) | **D27:** initiative rolled once per battle; order fixed; Hold swaps with the next unit once per round | docs 01, 14 |
| R2 | High | **Downed to Fallen was undefined** (timer? end of battle?) and Wounds were attributed to both Downed and Fallen | **D28:** 3-round timer, Stabilize pauses it, winning the fight stands Downed units up at 1 HP with no Wound. **D29:** Wounds only from Fallen revival | docs 01, 15 |
| R3 | Medium | **Plate armor Step penalty** was -2 in doc 14 and -1 in doc 16, with a vague "Warrior/Paladin only" rule | Plate is -1 Step, needs Heavy armor mastery level 5; Heavy Carrier and Armor Mastery reduce it | docs 14, 16 |
| R4 | Medium | **Skill XP made showcase skills unevolvable:** once-per-battle and long-cooldown skills would need over 1,000 fights to reach level 15 | **E26:** XP multipliers for such skills (x3 for cooldown 3+ or once per battle, x2 for cooldown 2 and tier 4+ spells; passives earn per round active) | docs 14, 25 |
| R5 | Medium | **Standard fights too long** in the rough math: about 9 to 11 rounds for four same-level brutes at every level band (target 5 to 9) | **D31 (tentative):** enemy HP base `12 + 9L` instead of `15 + 12L`; re-verify in the simulator | doc 13 |
| R6 | Low | Signature skills rendered as `**Smite *(free signature)***` in six files (broke formatting and naive parsers) | Reformatted | docs 06 to 11 |
| R7 | Low | "Steps" meant both combat movement and map moves (Light spell "200 steps") | Field spell durations now say "map moves" | doc 12 |

Rough numbers behind R5 (naive: 4 brutes, 6-member party, ~75% to hit, no tactics): rounds to clear 10.8 at level 10 and 9.1 at level 30, with the party losing 60 to 90% of total HP if all enemies lived to the end (real losses are roughly half of that because enemies die progressively, which lands near the 30 to 50% target). The longer fight length is the bigger problem, since each round is six character turns.

## 3. Gaps: things we have not specified yet

| # | Gap | Why it matters | Proposed default (to confirm) | Home |
|---|---|---|---|---|
| G1 | **Encounter respawn and population** | XP pacing (about 450 fights) needs a steady supply of enemies. Visible, non-random encounters mean someone must place them. | Wandering groups respawn once the party has left the area (about 200 map moves away) or after a night at an inn; dungeon rooms and bosses do **not** respawn; lair rooms may respawn after 1,000 moves | Part 2 (world) |
| G2 | **Overworld and dungeon movement rules** | Visible enemies need roaming, aggro, pursuit and avoidance behavior | Enemies idle, patrol or guard; notice the party within 4 tiles (less with Sneak and Search wins); chase at party speed; party can outrun slower groups; touching starts combat | Part 2 |
| G3 | **Quest, dialogue and journal system** | The world needs a way to give and track objectives | Keyword-based talking (Ultima style) plus a quest journal and a map marker list; Persuade unlocks options | Part 2 |
| G4 | **Tutorial and onboarding** | Level 1 characters have one skill; there are 12 statuses, called shots, evolutions and a shop to teach in a classic-hard game | First region teaches movement, flanking, called shots, healing, camping, and the shop in order; optional hint overlay | Part 2 / UI |
| G5 | **Camping economy** | Free camping can erase attrition, making consumables, inns and temples less relevant | Ambush chance is the cost; add (a) rare designer-placed "camp-safe" spots, (b) camping at dungeon depth is more dangerous (already +15%), (c) a monster alert counter that raises ambush chance by 5% per camp until the party leaves the dungeon. **Needs playtest and the simulator.** | Docs 28, sim |
| G6 | **Fight length and pacing budget** | 450 fights at 3 minutes is about 22 hours of combat alone | Budget: average fight under 3 minutes; many fights should be small (2 to 4 enemies); trivial fights auto-resolve at 0.25x skill XP; encounter rate tuned per region | Docs 13, 17, Part 2 |
| G7 | **Art, audio and tone direction** | UI and sprites are specified only technically | High fantasy tone chosen; a short art and audio direction doc once the world exists | Part 2 |
| G8 | **Economy numbers** (gold per level, temple costs, shop stock by region) | Gold sinks are listed but not tuned | Tune in simulator; Part 2 supplies regions and shop tiers | Doc 16 |

## 4. Things done poorly or needing more guidance

1. **Content volume is the main risk.** 280 skills, 84 spells, 30 showcase evolutions, 40+ item types, 31 enemies and 6 bosses: the prototype must build an **effect-op vocabulary** early (doc 22) and implement skills by data, not code. Do not hand-code skills.
2. **Skill list quality is uneven.** The Warrior, Rogue, Mage and Cleric lists are the most specific. The hybrid lists (Paladin to Spellblade) were generated more quickly and some Tier 1 entries are weak or rely on "training" boosts. They need a tuning pass after the simulator exists. About 7 "Training" skills (Weapon Drill, Mace Training and similar) only speed leveling and are low value; consider replacing half with combat skills.
3. **The skill shop plus evolutions plus masteries is a lot to learn.** Mitigation: unlock the shop at level 2, evolutions at skill level 5, and field masteries on first use (progressive disclosure), and keep the character sheet to one tab per concern.
4. **Telegraph and called-shot rules for enemies** are specified in the party's favor but enemy use of called shots (doc 15) is not in enemy AI (doc 13). Default: only elites and bosses use called shots, always telegraphed.
5. **Level 1 power curve:** a level 1 party has one skill each and only tier 1 spells. Needs a short playtest to confirm the first fights are interesting, not just "attack, attack, attack."
6. **Evolution capstones (level 20)** are strong. With about 3 stones per game, they should be rare and showy; keep them out of the first 20 hours.
7. **Companion balance:** unique passives make companions slightly better than custom characters; confirm this does not make custom members feel worse (consider giving custom characters a "background" perk).
8. **Race differences** are small beyond tilt and a trait; Human strictly gets the best caps. Consider giving each race a signature combat or exploration action in a later pass.
9. **Documentation drift:** the main spec (doc 01) still contains early drafts of sections that detail files now supersede (class seed table, Q&A). It is marked as an overview, but the next cleanup should trim it.
10. **No balance data exists.** Every number is a starting value. The headless simulator should be the first thing built after M2 in the prototype plan.

## 5. Strengths worth protecting

- A clear, readable combat loop (visible initiative, hover previews, no hidden math).
- The skill shop's constant-price, level-gated economy, and the fixed rule "price = tier squared, income = tier".
- Recoverable death with a real consequence (Fallen, Wounds, lost progress on party loss) that supports classic-hard.
- The flexible evolution scope (30 showcase skills, generic rule for the rest).
- Data-driven architecture that supports the simulator and tests.

## 6. World-building requirements derived from the systems

These come straight from the systems and should shape Part 2:

- **Level bands:** about 6 regions at levels 1 to 5, 6 to 10, 11 to 15, 16 to 20, 21 to 25, 26 to 30 (each needing roughly 70 to 80 fights).
- **Tiered services:** towns with inns, temples, shops stocked by tier; at least one **Master Trainer** and one **class quest** per class (10), 9 trainer families, 6 companions, 10 promotion trials.
- **Dungeon features:** traps, secret doors, darkness, keys and levers (decided); each dungeon needs at least one camp spot decision (safe or not).
- **Resurrection access:** temples in every town from region 2, reagents in the wilds, and at least a few shrines.
- **Breakthrough items:** about 3 to 4 stones, trainers in region 4 or later.
- **Setting-fit placeholders to resolve:** the fifth race (Wildkin), companion names and backgrounds, promotion trials, trainer names.
- **Tone:** high fantasy (decided), with an Ultima-style quest structure and a clear overarching threat.

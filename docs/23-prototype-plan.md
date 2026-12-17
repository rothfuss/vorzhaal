# Combat Prototype Plan (DRAFT v0.1)

Build order for the combat prototype. Aligned with the phases in the main spec (§8), the architecture doc (22), and the balance targets (14).

## 1. Milestones

| M | Name | Deliverable | Acceptance criteria |
|---|---|---|---|
| M0 | Skeleton (DONE) | Repo, folder layout, data loader, seeded RNG, test runner | `node --test` runs; JSON validators pass; RNG replay test passes |
| M1 | Grid and turns (DONE) | 11x11 grid, units placed, initiative bar, move with Steps | Click-to-move works; pathfinding respects walls and costs; turn order correct |
| M2 | Basic combat (DONE: real class tables and enemy archetypes wired in) | Attack, to-hit, damage, armor, Downed, victory/defeat | 4 base classes, 3 enemy types; party lost screen appears; deterministic replay |
| M3 | Positioning | Flanking, zone of control, cover, line of sight, facing | Test encounters 1-5 pass; hover previews match results |
| M4 (DONE: tiers 1-4, 50 of 57 spells working, 7 flagged stubs; 142 tests; tiers 5-6 and cast times not built, see doc 51) | Magic | MP, tiers 1-4, area shapes, friendly fire, healing, Raise | Fireball hits allies in radius; Heal and Raise work; MP tracked |
| M5 (DONE for Warrior and Rogue: 50 of 56 working, 6 flagged stubs, 105 tests; 8 other classes have only their signature) | Skills | Cooldowns, once-per-battle, Warrior and Rogue full lists | All 56 skills work or are stubbed with tests |
| M6 | Depth | Statuses (12), called shots, wounds, telegraphs | Test encounters 6-12 pass; telegraph UI works |
| M7 (core DONE, doc 53) | Progression | XP, levels, SP shop, reveals, creation screens | 30-level run in simulator; reveal reproducible after save/load |
| M7b (core DONE, doc 54) | Skill levels | Skill XP, levels 1-15, evolutions with choice (flagships first), Breakthrough gate, field skills and camping | Tests 16-19 pass; 30-level simulated playthrough reaches expected skill levels |
| M8 | Remaining classes | All 10 class lists (DONE, doc 52); promotions, tier 5-6 spells with cast times (M4b DONE, doc 55) | Each class playable; no crashes in the battery |
| M9 (first slice DONE, doc 56) | Enemies and bosses | Bestiary, formations, boss phases, AI tables | 12 formations run; 3 bosses playable |
| M10 | Polish and balance | Auto-battle, fast-forward, accessibility, sim tuning | Win-rate targets met (doc 14 section 7); QoL list done |

## 2. Test encounters (15)

| # | Scenario | Verifies |
|---|---|---|
| 1 | 1 Warrior vs 1 Goblin on open ground | Basic attack, damage, victory |
| 2 | Party of 6 vs 4 Rats (swarm) | Multiple units, area attacks, XP |
| 3 | Rogue flanks an Orc | Flank bonus and facing |
| 4 | Warrior leaves an enemy's reach | Zone of control cost; Hold the Line variant |
| 5 | Archer behind a Wall of boulders | Cover and line of sight |
| 6 | Mage Fireball clustered with an ally nearby | Friendly fire and Precision Cast |
| 7 | Poison and Bleeding with Regen | Status interactions |
| 8 | Called shot to head and legs on a humanoid and a ghost | Part availability |
| 9 | Ogre telegraphed slam | Telegraph placement, dodge, interrupt by Stun |
| 10 | Ally Downed and Raised; later Fallen and Resurrected | Healing ladder and Wounds |
| 11 | Cleric Stabilize prevents Fallen | Skill effect |
| 12 | Enemy Healer and Summoner | AI rules, priority targets |
| 13 | Full party Downed | "Your party has been lost" and Load Save flow |
| 14 | Flee at the edge and Retreat command | Flee rules, boss no-retreat |
| 15 | Level 8 character gets reveal and purchases a skill | Shop economy and reproducibility |
| 16 | Magic Missile used until level 5 | Skill XP, evolution prompt, choice of Twin or Seeking, form persists after save/load |
| 17 | A skill at level 15 with and without a Breakthrough Stone | Level 16-20 gate and steep XP curve |
| 18 | Lockpick, Search and Persuade with best-member selection | Odds display, XP to the acting member, failure is never a dead end |
| 19 | Camping ambush chance by terrain | Ambush formula, Forage rewards, camp consecutive penalty |

## 3. Headless simulation harness

- CLI: `node tools/sim.js --party templates/standard6.json --level 10 --formation wall_and_bow --runs 2000 --seed 1`.
- Output JSON and a table: win rate, rounds, party HP lost, Downed count, party-lost rate, MP/cooldown use.
- **Party AI:** greedy policy: heal if any ally < 40%, otherwise focus the lowest-armor target in reach, Warrior moves to protect casters, Rogue seeks flank tiles.
- **Sweeps:** levels 1-30 by 12 formations; class removal tests; +/- 10% enemy stats.
- **Alert thresholds:** cells outside doc 14 targets are listed as "needs tuning" with suggested direction.

## 4. Order of work inside each milestone

1. Write the data (JSON) and a validator.
2. Write the engine function with tests.
3. Add UI preview (if any) calling the same function.
4. Add a test encounter and simulator coverage.

## 5. Definition of done (prototype)

- All 19 test encounters pass automatically.
- One complete scripted 6-member party can play a level 1 to 30 progression in the simulator without crashes.
- Balance targets in doc 14 met within tolerance for levels 1, 10, 20 and 30.
- A human can play a full fight with mouse and keyboard in under 4 minutes for a standard encounter.
- Save, load and export/import round trip is verified.

## 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope creep from depth | Stick to milestone order; stub rare skills |
| UI complexity (called shots, previews) | Build previews from engine functions; prototype with placeholder art |
| Balance rabbit hole | Rely on simulator and targets; tune data, not code |
| Content volume (280 skills, 70 spells) | Use effect op vocabulary; implement by class in M5/M8 |

# 50. M5 Implementation Notes: Warrior and Rogue Skills (built, 105 tests passing)

All 56 Warrior and Rogue skills (docs 02 and 03) are in `/home/user/game/src/data/skills.json` as data, run by `src/engine/combat.js`, and each has at least one test (`tests/warrior.test.js`, `tests/rogue.test.js`). **50 are fully implemented, 6 are flagged stubs** that refuse to run until their system exists. Building them forced interpretation choices; all are listed here so you can overrule any.

## 1. Stubbed skills (need systems outside M5)

| Skill | Waiting for |
|---|---|
| Weapon Drill (Warrior) | Weapon mastery XP (M7b) |
| Hold the Line (Warrior) | Zone of control (M3 positioning) |
| Quick Hands (Rogue) | Item use in combat (M4/M6) |
| Deft Defense (Rogue) | Zone of control (M3) |
| Caltrops (Rogue) | Hazard patches on tiles (M6) |
| Trap Master (Rogue) | Traps (M6) |

## 2. Rules fixed or interpreted while building (D35 to D45)

| # | Rule | Where it matters |
|---|---|---|
| D35 | **Status riders apply only when the hit lands.** Shield Bash, Feint, Hamstring, Rend, Disarming Strike and Cheap Shot do nothing extra on a miss. (Found by a failing test: the first build applied them on misses.) | All hit-plus-status skills |
| D36 | **Duration counting:** a status counts down at the end of its owner's turn. A status you put on yourself gets +1 so "3 rounds" means your next three turns. | Imbue, Brace, Last Stand, Unstoppable, Vanish... |
| D37 | **Stun:** the target keeps one Step but loses its action. No stun two rounds in a row (doc 15 diminishing returns). A boss resists a Stun 50% of the time. | Shield Bash, Cheap Shot, Earthshaker |
| D38 | **Guard and Bodyguard intercepts:** the guardian takes the hit with its own armor, minus shield block (Parry: half). Bodyguard is unlimited per round and 25% reduced; Guard is once per round unless Bulwark (then also -30%). | Warrior |
| D39 | **Reactions are once per round per unit.** Evade (also cd 3) moves 1 tile away so the melee attack misses; Riposte counters at 50% damage when a melee attack misses you. | Evade, Riposte, Guard |
| D40 | **Facing exists.** Units start facing the enemy and turn when they move or attack. "Back arc" means the attacker is behind the target's facing. Cheap Shot needs it. | Cheap Shot, later: flanking |
| D41 | **Taunt:** -20 to-hit for the taunted enemy against anyone but the taunter (this is a to-hit rule, not forced targeting). Warlord's Challenge **does** force targeting: the dueling enemy cannot attack anyone else. | Taunt, Warlord's Challenge |
| D42 | **Damage-taken modifiers:** all percentage reductions (Ward, Shield Wall, Bodyguard, Duel, Bulwark) are summed and capped at 60% (D23). Mark for Death (+50%) multiplies after the cap. | Defence stacking |
| D43 | **Killing blows:** Coup de Grace is a hard kill on a non-boss below 40% HP that is Stunned, Slowed or Asleep (triple damage on bosses). Killing Spree and Avenger's Fury trigger on any Downed unit. Ghost makes the first attack each battle a guaranteed crit. | Rogue top tier |
| D44 | **Poison and Bleeding** follow doc 15: Poison 3% max HP at turn start; Bleeding 2% plus 2% per Step moved on its last turn; undead and constructs are immune. A unit that is Downed by a tick loses the turn. | Venom Blade, Rend |
| D45 | **Push:** Shove moves a target 1 tile (blocked by walls, units or deep water; bosses and "huge" tags resist; into a hazard tile deals 5% max HP). Ledges and falling are not built. | Shove, Earthshaker (no push) |

## 3. What the numbers say (doc 14 section 9.2)

With a plausible SP-budget loadout for Warrior and Rogue (greedy buy order in `src/data/loadouts.json`, verified to never overspend the 75 SP), equal-level groups of Brute, Brute, Archer, Skirmisher:

| Party | L5 | L10 | L15 | L20 |
|---|---|---|---|---|
| Warrior, Rogue, Paladin, Monk | 44% win | 20% | 15% | 41% |
| Warrior, Rogue, Ranger, Cleric | 23% | 1% | 3% | 4% |
| Paladin, Monk, Spellblade, Druid (signature only) | 52% | 2% | 0% | 0% |

Fights still run 11 to 16 rounds. The Ranger and Cleric lines are weak here because they have only their signature skill and no spells or healing yet, and nobody has skill levels, mastery or enchanted gear. These are floors again, not forecasts, but the **Warrior and Rogue loadouts roughly double or triple the win rate at levels 10 to 20**, which is the direction the design needs. The party AI in `ai.js` uses 30 skills by a priority table (it never uses Shadow Step, Shove or Brace).

## 4. Known gaps and risks

- The AI does not coordinate (no focus fire, no use of Bodyguard on the weakest ally beyond a simple rule).
- Facing is set on move and attack only; enemies do not turn to face threats.
- 105 tests cover one behavior per skill, not every interaction; interactions (Guard plus Decoy plus Bodyguard in the same hit) are untested.
- The browser UI (`index.html`, served with `node tools/serve.js`) lets you pick a level and play the Warrior/Rogue/Paladin/Monk party against an equal-level group, with a skill bar.

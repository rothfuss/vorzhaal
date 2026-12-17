# 56. M9 notes: enemy spellcasters, telegraphs and boss phases

Status: built (`src/data/enemies.json`, `bestiary.js`, `enemyai.js`, `combat.js`, `tests/m9.test.js`, `tools/boss-probe.js`). Implements doc 13 sections 2, 3 and 5 for the first slice of doc 46.

## What exists
- **Enemy abilities** (19): spell-like objects in `enemies.json`. Damage is `weaponBase x scale` (so it follows the doc 13 archetype table), they never miss and ignore armor (D70), and they never hurt the caster's own side. `kind: "spell"` abilities are stopped by Silence; `kind: "attack"` (heavy swings, breath, boulders, slams) are not.
- **Telegraphs (D10):** an ability with `cast: 1` is declared at the enemy's turn, shows its area, and lands at the start of that enemy's next turn. It is cancelled when the caster is stunned, put to sleep, silenced (spells only) or downed, or by **Counterspell** / **Disrupt** (below). Damage never cancels it (D68). `areaTiles` and `dangerMap` give the exact tiles for the UI and the AI. The canvas paints them red (blue for our own casts) and the turn bar marks a winding-up caster with `*`.
- **Bestiary (15 enemies):** Goblin Shaman (heals goblins, fire bolt), Goblin Archer, Cinderbrand Cultist, Tide Cultist (heals, frost bolt + slow), Magma Imp (lava glob leaves a fire tile), Thunder Drake (chain bolt), Cloud Elemental (gust push), Banshee (telegraphed wail, Fear), Moor Hag (calls wisps, curses), Swamp Wisp, Bandit Thug (telegraphed heavy swing), Ogre (telegraphed ground slam, radius 2), Hill Giant (telegraphed boulder line 6), Frost Wyrmling (telegraphed cone), Dragon Scion (telegraphed tail sweep). Stats come straight from the archetype formulas; Cinderbrand L2 is 21 HP as doc 46 says.
- **Counterspell** (Mage, now working): cancels a winding-up cast within 6; refused if the target is not casting; a boss resists 40% of the time (D72). **Disrupt** (Spellblade, now working): a melee strike that also cancels a cast.
- **Fear** (new status): -25 to hit and -2 Steps (D71).
- **Bosses (3):** Gravelmaw the Rootwyrm (L3, 312 HP; plated = 50% damage reduction until 50% HP, then exposed and adds Tremor), Ignarax the Cinder Wyrm (L9, 744 HP; at 66% lava surge, at 30% enrage: +30% damage, +1 Step), Ogre Chieftain (L10; at 50% calls 2 goblin archers). Phases are data: abilities, statuses added or removed, adds spawned, an announcement in the log.
- **Boss rules:** bosses act twice per turn (D69), so a wind-up is followed by a plain attack. Stun and charm caps already existed.
- **Enemy AI:** abilities are tried in listed order; the first with enough targets (`ai.min`), a hurt ally to mend, or room to summon (`maxAllies`) wins. Everything else falls back to the old archetype rules.
- **Party AI:** ranged units, hurt units, and units whose HP is under 2.5x the estimated hit step out of a telegraphed area before acting (D73). Healthy melee fighters stand and trade, which keeps them hitting.

## Decisions
| ID | Decision |
|---|---|
| D69 | Bosses get a bonus action every turn. |
| D70 | Enemy abilities never miss and ignore armor; the telegraph is the counterplay. |
| D71 | Fear is -25 to hit and -2 Steps. |
| D72 | Counterspell on a boss works 60% of the time (the boss cap). |
| D73 | Party AI dodging rule above (a perfect-dodge party would make every telegraph meaningless). |
| D74 | Boss damage was tuned up in the simulator with a per-boss `dmgMult` (Ignarax 2.0, Chieftain 3.0; Gravelmaw stays at the doc 46 hit of 14). The doc 46 base hits were too gentle once the party AI dodges. |

## Probe results (`node tools/boss-probe.js`, 40 seeds, equal-level six-member party)
| Fight | Win | Rounds | Downed at end |
|---|---|---|---|
| Goblin Shaman group (L6) | 88% | 13.5 | 1.9 |
| Gravelmaw (L3) | 100% | 20 | 1.7 |
| Ignarax (L9) | 100% | 16 | 1.8 |
| Ogre Chieftain (L10) | 100% | 26 | 1.1 |
The balanced party beats every boss at equal level but pays for it. These numbers come from an AI that plays tolerably, not a human, and a four-member or no-cleric party takes much longer. Tentative; doc 14 still lists boss tuning as open. Healers (Goblin Shaman groups) make the fights long, which is probably right.

## Not built
- Two overlapping telegraphs from one boss (a unit holds one `casting`), cannons or tile-shifting mechanics, phylactery tiles, and the other nine bosses.
- Reflect (Bookwyrm), Siphon and MP drain, Spell Mirror, curses beyond a damage debuff, Lava tile hazards that persist across rounds beyond 2-3 rounds, flying and ledge pushes.
- Elite modifiers (+30% HP, one extra rule), enemy personality flags (Bloodthirsty, Hunter, Territorial), and the rest of the 31-enemy bestiary.
- Party UI for Counterspell targeting beyond the normal skill buttons, and a hover damage range on telegraphed tiles.

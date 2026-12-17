# Numbers and Formulas Reference (DRAFT v0.1)

Turns decisions D1 to D3 into full tables, adds the combat formulas, and gives a headless-simulation plan. All values are starting points for prototyping.

## 1. Experience and levels

- Level cap **30**. XP to reach the next level: `XP(L) = round(100 x L^1.6 x early(L))`, where `early(L) = min(1, 0.4 + 0.0667 x (L - 1))`, so the first levels come quickly (level 1 needs 40 XP) and the factor reaches 1.0 at level 10.
- Enemy XP value: `round(5 x enemyLevel^1.5)` (lowered from 8 after the pacing triage, Flag 1). Each fight's total enemy XP is divided by 3, and each active participant (not Fallen at the end) receives that share. Skill level progress is separate (use-based, see section 6b).
- Target pace (decided in triage): **15 or more** level-appropriate fights per level from level 10 onward, about 450 fights over the whole journey; levels 1 to 9 are faster (about 6 to 14 fights per level) so the early game does not drag.

| Level | XP to next | Cumulative XP | Enemy XP (one enemy of same level) | Fights to level (4 enemies) |
|---|---|---|---|---|
| 1 | 40 | 40 | 5 | 6.0 |
| 2 | 141 | 181 | 14 | 7.6 |
| 3 | 309 | 490 | 26 | 8.9 |
| 5 | 876 | 1,917 | 56 | 11.7 |
| 8 | 2,415 | 7,422 | 113 | 16.0 |
| 10 | 3,981 | 14,543 | 158 | 18.9 |
| 12 | 5,330 | 24,510 | 208 | 19.2 |
| 15 | 7,616 | 45,004 | 290 | 19.7 |
| 18 | 10,196 | 72,950 | 382 | 20.0 |
| 20 | 12,068 | 96,135 | 447 | 20.2 |
| 22 | 14,056 | 123,239 | 516 | 20.4 |
| 25 | 17,247 | 171,735 | 625 | 20.7 |
| 28 | 20,675 | 230,281 | 741 | 20.9 |
| 29 | 21,869 | 252,150 | 781 | 21.0 |

## 2. Attributes by class

Start values (Human, before race tilt) and automatic growth per level. Each level grants **3 points**: 2 split automatically by class weights (below) plus 1 free point (tables assume it goes to the class's main stat). Caps: 99 (race caps in section 3).

| Class | STR | DEX | INT | WIS | VIT | Auto growth per level (S/D/I/W/V) | Free point to |
|---|---|---|---|---|---|---|---|
| Warrior | 14 | 11 | 8 | 9 | 14 | 0.6/0.3/0/0/1.1 | STR |
| Rogue | 10 | 14 | 10 | 8 | 10 | 0.2/1.0/0.2/0/0.6 | DEX |
| Mage | 8 | 10 | 14 | 11 | 8 | 0/0.3/1.2/0.3/0.2 | INT |
| Cleric | 10 | 9 | 9 | 14 | 11 | 0.3/0.1/0.1/1.0/0.5 | WIS |
| Paladin | 13 | 9 | 8 | 12 | 13 | 0.6/0.1/0/0.5/0.8 | STR |
| Ranger | 11 | 14 | 9 | 10 | 11 | 0.3/0.9/0.1/0.3/0.4 | DEX |
| Bard | 9 | 12 | 11 | 11 | 9 | 0.1/0.5/0.5/0.4/0.5 | INT |
| Monk | 12 | 14 | 8 | 11 | 12 | 0.5/0.8/0/0.3/0.4 | DEX |
| Druid | 9 | 10 | 11 | 14 | 10 | 0.1/0.3/0.4/0.8/0.4 | WIS |
| Spellblade | 12 | 11 | 13 | 8 | 10 | 0.5/0.3/0.6/0/0.6 | STR |

Creation: +6 free points to spend, plus race tilt (section 3).

## 3. Races

| Race | Tilt at creation | Caps | Trait |
|---|---|---|---|
| Human | +2 any two | none (99) | Quick Study: +10% skill rank gain |
| Elf | +4 DEX, +3 INT | STR 70 | Keen Sight: +1 ranged range; resist Sleep |
| Dwarf | +4 STR, +4 VIT | DEX 70, INT 80 | Stonebound: resist Poison; reduced knockback |
| Halfling | +4 DEX, +3 WIS | STR 60 | Slip Past: move through allies; first enemy zone of control each turn costs nothing |
| Wildkin | +4 WIS, +3 VIT | DEX 75 | Sure-Footed: cannot be pushed into hazard, deep-water or chasm tiles; ice, bridge, ledge and deck tiles cost no extra; Shock damage reduced 20% |

## 4. Derived values

- **HP** = `20 + 2 x VIT + L x (4 + VIT / 10)`.
- **MP** = `(casting stat x 1.5 + 3 x L) x factor`; factor 1.0 for pure casters (Mage: INT; Cleric, Druid: WIS), 0.7 for hybrids (Paladin, Ranger, Spellblade, Bard), 0 for Warrior, Rogue and Monk. Casting stat: Mage and Spellblade and Bard INT; Cleric, Paladin, Ranger and Druid WIS.
- **Steps** = `3 + floor(DEX / 25) + skill bonuses - armor penalty` (plate armor -1; chain and lighter have no Step penalty; Heavy Carrier and Armor Mastery each reduce a penalty by 1).
- **Initiative** = `DEX + weapon speed mod + armor weight mod + d10`, **rolled once per battle** and then fixed (D27) (weapon speed: dagger +4, sword 0, axe -2, great weapons -5; armor: none +2, light 0, heavy -3, plate -6).
- **Evasion** = `(DEX - 10) / 2 + 5 + gear + skills`.
- **Carry limit** = `STR x 3` pounds; over limit costs 1 Step per 25%.

## 5. Combat formulas

- **To-hit %** = `70 + weapon mastery level (1 to 15) + (attacker DEX - 10) / 2 + flank (+10) - target evasion - cover (-15 light, -25 heavy)`; clamp 5 to 95. Called shots: head -20, limb -10.
- **Damage reduction cap (triage Flag 2):** all percentage damage reduction from skills, auras and statuses combined is capped at **60%**; flat armor reduction is applied separately and is not capped.
- **Damage** = `weapon base + (STR - 10) / 2 (melee) or (DEX - 10) / 2 (ranged) + skill bonuses`, times (1 + 1% x weapon mastery level) and other modifiers: flank 1.25 (Backstab 1.5), crit 2.0, resist/weak table x. Then subtract the target's **armor reduction** (minimum 1).
- **Crit chance** = `5% + class and skill bonuses + 10% flank`; Halfling luck: +3%.
- **Armor reduction by type (flat):** cloth 0-1, leather 2-4, chain 5-8, plate 9-14 (by item tier); shields add 2-4 only when blocking (Guard).
- **Spell damage** from the table in `12-spells.md`, multiplied by `(1 + (casting stat - 10) / 100)` and school rank bonus; healing 1.1x.
- **Status resistance** = `(WIS - 10) / 2 + gear`, reducing chance by that percentage; durations capped at 5 rounds (D5).

## 6. Class stats at key levels (Human, free point to main stat)

### Warrior

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 14 | 11 | 8 | 9 | 14 | 53 | 0 | 3 | 6 |
| 5 | 20 | 12 | 8 | 9 | 18 | 85 | 0 | 3 | 6 |
| 10 | 28 | 14 | 8 | 9 | 24 | 132 | 0 | 3 | 7 |
| 15 | 36 | 15 | 8 | 9 | 29 | 182 | 0 | 3 | 8 |
| 20 | 44 | 17 | 8 | 9 | 35 | 240 | 0 | 3 | 8 |
| 25 | 52 | 18 | 8 | 9 | 40 | 300 | 0 | 3 | 9 |
| 30 | 60 | 20 | 8 | 9 | 46 | 370 | 0 | 3 | 10 |

### Rogue

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 10 | 14 | 10 | 8 | 10 | 45 | 0 | 3 | 7 |
| 5 | 11 | 22 | 11 | 8 | 12 | 70 | 0 | 3 | 11 |
| 10 | 12 | 32 | 12 | 8 | 15 | 105 | 0 | 4 | 16 |
| 15 | 13 | 42 | 13 | 8 | 18 | 143 | 0 | 4 | 21 |
| 20 | 14 | 52 | 14 | 8 | 21 | 184 | 0 | 5 | 26 |
| 25 | 15 | 62 | 15 | 8 | 24 | 228 | 0 | 5 | 31 |
| 30 | 16 | 72 | 16 | 8 | 27 | 275 | 0 | 5 | 36 |

### Mage

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 8 | 10 | 14 | 11 | 8 | 41 | 24 | 3 | 5 |
| 5 | 8 | 11 | 23 | 12 | 9 | 62 | 50 | 3 | 6 |
| 10 | 8 | 13 | 34 | 14 | 10 | 90 | 81 | 3 | 6 |
| 15 | 8 | 14 | 45 | 15 | 11 | 118 | 112 | 3 | 7 |
| 20 | 8 | 16 | 56 | 17 | 12 | 148 | 144 | 3 | 8 |
| 25 | 8 | 17 | 67 | 18 | 13 | 178 | 176 | 3 | 8 |
| 30 | 8 | 19 | 78 | 20 | 14 | 210 | 207 | 3 | 10 |

### Cleric

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 10 | 9 | 9 | 14 | 11 | 47 | 24 | 3 | 4 |
| 5 | 11 | 9 | 9 | 22 | 13 | 72 | 48 | 3 | 4 |
| 10 | 13 | 10 | 10 | 32 | 16 | 108 | 78 | 3 | 5 |
| 15 | 14 | 10 | 10 | 42 | 18 | 143 | 108 | 3 | 5 |
| 20 | 16 | 11 | 11 | 52 | 20 | 180 | 138 | 3 | 6 |
| 25 | 17 | 11 | 11 | 62 | 23 | 224 | 168 | 3 | 6 |
| 30 | 19 | 12 | 12 | 72 | 26 | 270 | 198 | 3 | 6 |

### Paladin

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 13 | 9 | 8 | 12 | 13 | 51 | 15 | 3 | 4 |
| 5 | 19 | 9 | 8 | 14 | 16 | 80 | 25 | 3 | 4 |
| 10 | 27 | 10 | 8 | 16 | 20 | 120 | 38 | 3 | 5 |
| 15 | 35 | 10 | 8 | 19 | 24 | 164 | 51 | 3 | 5 |
| 20 | 43 | 11 | 8 | 22 | 28 | 212 | 65 | 3 | 6 |
| 25 | 51 | 11 | 8 | 24 | 32 | 264 | 78 | 3 | 6 |
| 30 | 59 | 12 | 8 | 26 | 36 | 320 | 90 | 3 | 6 |

### Ranger

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 11 | 14 | 9 | 10 | 11 | 47 | 13 | 3 | 7 |
| 5 | 12 | 22 | 9 | 11 | 13 | 72 | 22 | 3 | 11 |
| 10 | 14 | 31 | 10 | 13 | 15 | 105 | 35 | 4 | 16 |
| 15 | 15 | 41 | 10 | 14 | 17 | 140 | 46 | 4 | 20 |
| 20 | 17 | 50 | 11 | 16 | 19 | 176 | 59 | 5 | 25 |
| 25 | 18 | 60 | 11 | 17 | 21 | 214 | 70 | 5 | 30 |
| 30 | 20 | 69 | 12 | 19 | 23 | 255 | 83 | 5 | 34 |

### Bard

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 9 | 12 | 11 | 11 | 9 | 43 | 14 | 3 | 6 |
| 5 | 9 | 14 | 17 | 13 | 11 | 68 | 28 | 3 | 7 |
| 10 | 10 | 16 | 24 | 15 | 14 | 102 | 46 | 3 | 8 |
| 15 | 10 | 19 | 32 | 17 | 16 | 136 | 65 | 3 | 10 |
| 20 | 11 | 22 | 40 | 19 | 18 | 172 | 84 | 3 | 11 |
| 25 | 11 | 24 | 47 | 21 | 21 | 214 | 102 | 3 | 12 |
| 30 | 12 | 26 | 54 | 23 | 24 | 260 | 120 | 4 | 13 |

### Monk

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 12 | 14 | 8 | 11 | 12 | 49 | 0 | 3 | 7 |
| 5 | 14 | 21 | 8 | 12 | 14 | 75 | 0 | 3 | 10 |
| 10 | 16 | 30 | 8 | 14 | 16 | 108 | 0 | 4 | 15 |
| 15 | 19 | 39 | 8 | 15 | 18 | 143 | 0 | 4 | 20 |
| 20 | 22 | 48 | 8 | 17 | 20 | 180 | 0 | 4 | 24 |
| 25 | 24 | 57 | 8 | 18 | 22 | 219 | 0 | 5 | 28 |
| 30 | 26 | 66 | 8 | 20 | 24 | 260 | 0 | 5 | 33 |

### Druid

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 9 | 10 | 11 | 14 | 10 | 45 | 24 | 3 | 5 |
| 5 | 9 | 11 | 13 | 21 | 12 | 70 | 46 | 3 | 6 |
| 10 | 10 | 13 | 15 | 30 | 14 | 102 | 75 | 3 | 6 |
| 15 | 10 | 14 | 17 | 39 | 16 | 136 | 104 | 3 | 7 |
| 20 | 11 | 16 | 19 | 48 | 18 | 172 | 132 | 3 | 8 |
| 25 | 11 | 17 | 21 | 57 | 20 | 210 | 160 | 3 | 8 |
| 30 | 12 | 19 | 23 | 66 | 22 | 250 | 189 | 3 | 10 |

### Spellblade

| Level | STR | DEX | INT | WIS | VIT | HP | MP | Steps | Evasion |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 12 | 11 | 13 | 8 | 10 | 45 | 16 | 3 | 6 |
| 5 | 18 | 12 | 15 | 8 | 12 | 70 | 26 | 3 | 6 |
| 10 | 26 | 14 | 18 | 8 | 15 | 105 | 40 | 3 | 7 |
| 15 | 33 | 15 | 21 | 8 | 18 | 143 | 54 | 3 | 8 |
| 20 | 40 | 17 | 24 | 8 | 21 | 184 | 67 | 3 | 8 |
| 25 | 48 | 18 | 27 | 8 | 24 | 228 | 81 | 3 | 9 |
| 30 | 56 | 20 | 30 | 8 | 27 | 275 | 94 | 3 | 10 |

## 6b. Skill levels and use XP (see `25-skill-evolution.md`)

- Every skill, spell, passive, field skill and weapon or armor mastery has a **skill level 1 to 15** (16 to 20 with a Breakthrough). Next level needs `round(4.5 x N^1.9)` skill XP; after a Breakthrough multiply by `1.5^(N-14)`; field skills use half that.
- Per use: 2 skill XP (x3 for cooldown 3+ or once-per-battle skills, x2 for cooldown 2 and tier 4+ spells; see E26), x2 decisive, x1 normal, x0.5 vs enemies 5+ levels below, x0.25 vs 10+ below or auto-battle, 0 for a use that does nothing.
- Between evolutions each level gives about +4% effect; evolutions at 5, 10, 15 (choice for showcase skills, automatic for others); cooldown skills lose 1 cooldown at levels 8 and 13.
- Skill level never depends on character level (E7), but item minimums and shop gates still use character level.

## 7. Classic-hard targets and simulation plan

**Targets (standard party of 6 at the encounter's level, with sensible tactics):**

| Metric | Target |
|---|---|
| Win rate vs. a standard encounter | 88 to 94% |
| Win rate vs. an elite or boss encounter | 55 to 75% on the first attempt |
| Average rounds, standard fight | 5 to 9 |
| Party HP lost per standard fight | 30 to 50% (before healing) |
| Members Downed per standard fight | 0.3 to 0.8 |
| Party lost (all down) | under 5% of standard fights; 20 to 40% of boss first attempts |

**Headless simulation harness:**
1. Build a party from a **template list** (e.g. Warrior, Paladin, Cleric, Mage, Rogue, Ranger) at level L with default skills bought by a simple greedy policy.
2. Run N = 2,000 seeded fights per (party, formation, level) using a basic AI for the player side (heals lowest HP, focuses lowest-armor enemy, moves to flank).
3. Record: win rate, rounds, total damage taken, MP and cooldown use, Downed count, party lost.
4. Sweep levels 1 to 30 and all 12 formations; flag any cell outside targets.
5. Automatic sensitivity check: raise and lower enemy HP and damage multipliers by 10% and print the effect.
6. Run the same battery with each class removed from the party to confirm **no class is mandatory** and none is dead weight.

Outputs are a CSV and a printed heatmap table, committed to the repo alongside the data files for reproducible tuning.

## 9. First balance probe (prototype, basic attacks only)

`/home/user/game/tools/balance-probe.js` plays a party of 4 (Warrior, Rogue, Ranger, Cleric built from the section 2 and 4 tables; Warrior row verified to match section 6 exactly) against equal-level enemies using only basic attacks, simple AI, 200 seeds each. No skills, spells, healing, statuses, mastery or gear enchantments.

| Level | Enemy group | Party win rate | Avg rounds |
|---|---|---|---|
| 1 | Brute, Brute, Archer, Skirmisher | 100% | 6.7 |
| 3 | same | 99% | 11.1 |
| 5 | same | 35% | 14.8 |
| 10 to 20 | same | 0% | about 9 |
| 1 to 20 | Swarm of 6 | 97 to 100% | 4.5 to 12.3 |

**Reading:** level 1 lands inside the D31 target of 6 to 8 rounds. From level 5 a basic-attack-only party loses: a level-10 Brute hits for about 29 base against party HP of about 105 to 132 (4 hits to down a member), while a party basic attack is about 11 to 20 against a Brute with 143 HP. This is expected, because the design leans on skills, spells, healing, mastery and enchanted gear to scale party output, but it sets the **calibration targets for M3 to M7b**: with skills and healing, equal-level groups should be roughly 85 to 95% wins at 6 to 8 rounds on classic-hard. If they are not, tune in this order: (1) enemy damage multiplier, (2) party armor scaling, (3) healing output, (4) skill damage scalars. Do not change D31's HP base until the skills exist.

### 9.1 After M3 (signature skills only) and a sensitivity run

Adding the ten tier-1 signature skills barely moves the result (a Paladin/Monk/Spellblade/Druid party is 52% at level 5 and 2% at level 10 against equal-level Brute, Brute, Archer, Skirmisher groups; the Warrior/Rogue/Ranger/Cleric party is 31% and 0%). That is expected, since the signatures are tier 1 and defensive or utility for half the classes. A one-off sensitivity run (party Paladin/Monk/Spellblade/Druid, 100 seeds) shows how big the gap is:

| Level | As is | Enemy damage x0.6 | Party damage x1.6 | Enemy x0.7 and party x1.4 |
|---|---|---|---|---|
| 5 | 50% / 14.4 rounds | 100% / 14.3 | 88% / 11.4 | 100% / 11.8 |
| 10 | 2% / 10.9 | 79% / 18.2 | 33% / 11.3 | 74% / 14.4 |
| 20 | 0% / 9.3 | 32% / 17.4 | 5% / 9.8 | 39% / 14.3 |

**Caveat (found on review): every skill in these runs is at skill level 1, even for level-20 characters.** The design (doc 25) levels skills by use to 15 with evolutions at 5, 10 and 15, so this is a **floor, not a forecast**. The numbers below show how much extra output the other sources must supply; they are not evidence that the design fails.

**Reading:** the fights are too long even when they are winnable (11 to 18 rounds against the 6 to 8 target). Rough requirement to reach 85 to 95% wins at 6 to 8 rounds: **party damage output about 2x the current basic-attack level by level 10 and about 2.5x by level 20, together with enemy damage about 30% lower or party mitigation and healing doing the equivalent.** The sources the design already has for this are tier 2 to 4 skills (heavy strikes, multi-hits), spells (damage-per-MP table in doc 12), weapon mastery (+1% per level, up to +15%), enchanted gear (material x property) and Rally. Re-run once those exist; if the gap is still above 20%, tune in the order already recorded (enemy damage, party armor, healing, skill scalars). Do not touch the D31 HP base before then.

### 9.2 After M5 (full Warrior and Rogue lists)

See `50-m5-implementation-notes.md` section 3. With SP-budget loadouts for Warrior and Rogue, a Warrior/Rogue/Paladin/Monk party wins 44%, 20%, 15% and 41% at levels 5, 10, 15 and 20 (previously 0% to 2% at levels 10 to 20 with signature skills only), at 15 to 16 rounds. Still a floor: no skill levels, spells, healing, mastery or enchanted gear.

### 9.3 After M4 (spells and healing), six-member parties

**Correction:** the earlier probes (sections 9, 9.1, 9.2) used a party of 4; the design has 6 active members (Q1). With six members, spells and healing, a balanced party (Warrior, Rogue, Cleric, Mage, Ranger, Paladin) wins about 100% of equal-level doc 13 formations at levels 5 to 20, taking 8 to 15 rounds. A six-member party without a Cleric loses most Siege Line fights from level 10; a four-member party loses most of them. So the "double party damage" conclusion in 9.1 was mostly a probe-size artefact: **do not touch enemy damage or HP yet**. Fight length is still 1.5 to 2 times the 6 to 8 round target. Details and a table in `51-m4-spells-and-healing-notes.md` section 5. Parties lacking finished skill lists (M8) are floors.

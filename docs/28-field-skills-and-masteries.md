# Field Skills, Camping, Race Skills, Class Masteries and Weapon Masteries (DRAFT v0.1)

Implements decisions E5, E17 to E21 and E9. These skills use the shared leveling rules in `25-skill-evolution.md`: skill levels 1 to 15 by use, fixed evolutions at 5, 10 and 15 (no player choice, per E16), and Breakthrough only for showcase skills.

## 1. Field skills

Every character has all four at level 1. The **best party member** for the check is used automatically (E18), and that member earns the XP.

### 1.1 Check formula

`chance = clamp(40 + 4 x skill level + (stat - 10) / 2 + class bonus - difficulty, 5, 95)`

| Field skill | Stat | Difficulty (by dungeon or town tier 1 to 6) |
|---|---|---|
| Search | WIS | 0, 5, 10, 18, 26, 35 |
| Lockpick | DEX | 0, 8, 16, 24, 32, 40 |
| Persuade | INT | 0, 5, 10, 15, 22, 30 |
| Forage | WIS | 0, 4, 8, 14, 20, 28 (terrain modifies: forest -10, plains 0, swamp +5, desert +20) |

Class head start: levels are granted as a flat bonus to the skill level for the formula until the character's own level passes it (so a Rogue's Lockpick acts as 4 levels higher). The UI always shows the **exact odds** before the attempt ("Lockpick 62%").

### 1.2 XP triggers

- Each attempt earns 3 base skill XP (x2 for success on a hard check, x1 normal, x0.25 trivial, x0.5 failure on a hard check). One attempt per object (no repeated retries on the same lock to farm).
- Search also earns 1 XP for each trap or secret found automatically; Forage earns XP when camping.

### 1.3 Fixed evolutions

| Field skill | Level 5 | Level 10 | Level 15 |
|---|---|---|---|
| **Search** | Passive scan radius 2 around the party shows a "?" for hidden things | Adjacent traps are revealed automatically | Entering a room reveals all traps and secret doors in it |
| **Lockpick** | Failures never jam the lock | Disarmed traps can be picked up as one-use items | Any non-magical lock opens on the first try |
| **Persuade** | Shop prices 5% better | Unlock extra dialogue options; fewer hostile NPCs | May talk your way out of some encounters (not bosses) |
| **Forage** | Camp finds herbs more often | Camp can find reagents (Grave Moss) | Camp can find rare reagents (Seed of Life, Phoenix Feather chance) |

### 1.4 Failure rules

A failure is a **cost, never a dead end**: a jammed lock can still be opened by a key, Knock, or force (costing HP or time); a missed trap triggers (damage or status, avoidable by Search); a failed persuasion closes only that dialogue option (others remain); a failed forage finds nothing.

## 2. Camping (E21)

- **Where:** any overworld tile or dungeon tile that is not in an enemy's line of sight; not inside towns.
- **Effect:** restores all HP and MP; clears statuses; does **not** remove Wounds (inn, temple or Restore).
- **Ambush chance per camp:** `15% base - 0.5 x best Search level - terrain safety + 5% per consecutive camp without moving 10 tiles`, clamped 3 to 40%. Terrain modifiers: plains +5, forest 0, swamp +10, cave +10, dungeon +15, road or ruins shrine 0, safe shrine -15.
- **Ambush:** a surprise combat where enemies deploy closer and the party loses the first round unless a party member passes a Search check.
- **Forage:** each camp rolls Forage (best member); on success find 1 to 3 herbs (levels unlock reagents).
- **Inns:** 10 gold x party level, always safe, also remove Wounds; the player's reliable option.

## 3. Race skills (one per race, leveled by use)

| Race | Skill | XP trigger | Levels 1 to 4 | Evolution 5 | Evolution 10 | Evolution 15 |
|---|---|---|---|---|---|---|
| Human | **Quick Study** | Gaining any skill XP | +2% skill XP per level | Allies in the party share 10% of your skill XP | Choose one skill to train at double speed each rest | +25% skill XP, and one extra skill reveal at each level-up |
| Elf | **Keen Sight** | Ranged attacks, Search successes | +1% ranged to-hit per level | +1 ranged range | Resist Sleep and Charm | Sense nearby traps and hidden enemies without checks |
| Dwarf | **Stonebound** | Damage taken, poison resisted | +1% damage reduction per level | Immune to knockback | Poison and Disease resist +50% | Reduce all damage by 2 flat |
| Halfling | **Slip Past** | Moving through allies, escaping zone of control | +1 evasion per two levels | Zone of control costs nothing the first time per turn | Free move through enemies' reach | Once per battle: avoid one attack entirely |
| Wildkin | **Sure-Footed** | Crossing ice, bridges, ledges or decks; resisting pushes and Shock | +1% Shock resist per level | Ice, bridge, ledge and deck tiles cost no extra Step | Cannot be pushed into hazard, water or chasm tiles | Once per battle, negate a push, fall or Shock stun |

## 4. Class masteries (one per class, free at level 1)

A passive that levels from the class's core role. Fixed evolutions at 5, 10, 15.

| Class | Mastery | XP trigger | Per level | Evolution 5 / 10 / 15 |
|---|---|---|---|---|
| Warrior | **Bulwark Training** | Damage absorbed or intercepted | +1% damage reduction | Guard intercept range 2 / +1 armor for allies adjacent / Guard counterattacks |
| Rogue | **Opportunist's Eye** | Flank hits | +1% crit on flank | Flank +10% damage / crits ignore 2 armor / Backstab grants +1 Step |
| Mage | **Arcane Attunement** | Spell casts | +1% spell damage | -1 MP on tier 1-2 spells / Counterspell range +2 / Cast time -1 round on tier 5 |
| Cleric | **Divine Grace** | Healing done | +1% healing | Heals also remove Bleeding / Raise costs 2 less MP / Heals overheal as a shield |
| Paladin | **Oathkeeper** | Damage prevented for allies | +1% damage reduction on allies in aura | Aura radius +1 / allies resist Fear / Smite heals the Paladin 10% |
| Ranger | **Wild Instinct** | Ranged hits | +1% ranged crit | +1 range / ignore cover penalty / shots at targets in melee reach take no penalty |
| Bard | **Perfect Ear** | Song rounds active | +1% song power | One song radius +1 / songs survive 1 attack / songs refresh when an ally is Downed |
| Monk | **Inner Ki** | Unarmed hits | +1% unarmed damage | +1 Step while unarmored / Flurry +1 hit chance / dodge one attack per battle |
| Druid | **Green Bond** | Nature spells on terrain | +1% nature damage | Terrain spells +10% / summons +25% HP / one terrain spell per battle is free |
| Spellblade | **Arcane Edge** | Spell and melee in one round | +1% damage on combo | Imbues +1 round / combo grants +1 Step / melee hits restore 1 MP |

## 5. Weapon and armor masteries (replace ranks 0 to 10, E9)

Each weapon family and armor type has a skill level 1 to 15 by use (XP: 2 per hit or per damage-absorbing hit). Each level: +1 to-hit and +1% damage (weapons) or +0.5 armor (armor). Items need a minimum level (doc 16 section 9: tier N needs level `2 x (N - 1)`, now on the 1 to 15 scale). Fixed evolutions:

| Family | Level 5 | Level 10 | Level 15 |
|---|---|---|---|
| Dagger | Backstab bonus +10% | Throw range +2 | Two attacks if both flank |
| Sword | Parry: 10% to block one melee hit | Riposte on parry | Parry chance 25% |
| Axe | Ignore 1 armor | Ignore 3 armor | Cleave hits 2 targets |
| Mace/Hammer | +25% vs armored or undead | Stun chance 10% on hit | Armor-crushing: -1 armor to target per hit |
| Spear | Reach 2 attacks without penalty | Hit through allies | Brace: first charger takes double |
| Great weapon | -2 speed penalty | Parry for Guard +25% | Cleave on kill |
| Staff | Spell power +5% | Reach 2 melee | Casts without movement penalty |
| Bow | +1 range | Steady shot: no penalty after moving 1 | Crit on stationary targets |
| Crossbow | Reload free | +armor penetration | Pierce through two targets |
| Sling/Thrown | +1 range | Throw item (oil, potion) +1 range | Ricochet to a second target |
| Unarmed | Counts as magic | +50% vs undead (spiritual) | Stun on crit |
| Light armor | +1 evasion | Immune to Slow from armor | +2 Steps |
| Heavy armor | -1 armor penalty on Steps | -1 initiative penalty | Reduce damage from crits by 25% |
| Shield | Block +5% | Block applies to adjacent ally | Guard intercept free once per battle |

## 6. XP and anti-grind summary

- All of these use the shared curve (`need(N) = round(4.5 x N^1.9)`, see doc 25). A character who uses a skill constantly reaches level 15 around the end of the game, except field skills which are used rarely (so field skill XP uses a lower curve: x0.5).
- Field skills level slowly by design; reaching 15 is a long-term goal that unlocks the fixed evolutions above.
- Class head starts and mastery bonuses are the main reason to bring specialists.

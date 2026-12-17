# 46. Bestiary Extension and Boss Roster (DRAFT 1)

Adds the 14 enemies flagged in doc 42 section 7, the 9 island and underworld enemies, and a numbers sheet for all 12 bosses. HP and damage come straight from doc 13 (`HP = (12 + 9L) x archetype`, `damage = (4 + 1.8L) x archetype`), so they inherit D31's tentative status and **must be rechecked in the simulator**.

## 1. New enemies

| Lv | Enemy | Archetype | Body | Dmg | HP | Hit | Resists | Weak to | Called shot parts | Where | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | Cinderbrand Cultist | Caster | humanoid | Fire | 21 | 9 | Fire | Cold | Head, Body, Arms, Legs | Greenmarch to Delta | Small fire bolt; brand flares and burns self at 20% HP (flavor, no damage to party). Cameo only until L5. |
| 3 | Rootling | Swarm | plant | Blunt | 16 | 6 | Poison | Fire | Body, Limbs | Greenmarch | Groups of 5 to 6; burrows and pops up 2 tiles away. |
| 4 | Bog Lurker | Brute | beast | Blunt | 67 | 15 | Poison | Fire | Head, Body, Legs | Delta | Ambushes from water tiles; drags a target 2 tiles into water (root). |
| 5 | Marsh Serpent | Skirmisher | beast | Piercing | 51 | 13 | Poison | Cold | Head, Body | Delta | Constricts (hold); retreats into water. |
| 5 | Tide Cultist | Caster | humanoid | Cold | 40 | 16 | Cold | Shock | Head, Body, Arms, Legs | Delta | Slowing frost bolt; heals water allies on water tiles. |
| 7 | Cinder Hound | Skirmisher | beast | Fire | 68 | 17 | Fire | Cold | Head, Body, Legs | Cinderholds | Leaves burning tiles in its path; pack of 3. |
| 8 | Magma Imp | Caster | elemental | Fire | 59 | 22 | Fire | Cold | Body, Wings | Cinderholds | Flying; throws lava globs that leave a hazard tile for 2 rounds. |
| 9 | Forge Construct | Brute | construct | Fire | 130 | 26 | Slashing, Poison | Shock, Blunt | Body, Arms, Legs | Cinderholds | Heats up: +10% damage per round until hit by Cold or Water. |
| 10 | Storm Hawk | Skirmisher | beast | Slashing | 92 | 22 | Shock | Cold | Body, Wings | Skyreach | Flying dive; telegraphed at L12+. |
| 11 | Thunder Drake | Caster | dragon | Shock | 78 | 29 | Shock | Cold | Head, Body, Wings, Tail | Skyreach | Chain lightning hits 3 adjacent units; grounded by Wing called shot. |
| 12 | Cloud Elemental | Caster | elemental | Shock | 84 | 31 | Piercing, Shock | Fire | Body | Skyreach | Pushes units 2 tiles (can drop them off ledges: Downed, not death). |
| 14 | Banshee | Caster | ghost | Shadow | 97 | 35 | Slashing, Piercing | Holy | Body | Ashenmoor | Wail applies Fear in a radius (telegraphed). |
| 14 | Moor Hag | Summoner | humanoid | Shadow | 97 | 23 | Shadow | Holy, Fire | Head, Body, Arms, Legs | Ashenmoor | Calls 2 Wisps per cast; curses a unit. |
| 15 | Bookwyrm | Caster | construct | Arcane | 103 | 37 | Arcane | Fire | Body | Aelindor | Reflects the first spell cast at it each round (Retired archmage trial echo). |
| 15 | Hollow Knight | Brute | undead | Slashing | 206 | 40 | Piercing, Shadow | Holy, Blunt | Head, Body, Arms, Legs | Ashenmoor | Intercepts like Guard; rises once at 30% HP. |
| 16 | Thorn Dryad | Skirmisher | plant | Piercing | 140 | 33 | Poison, Piercing | Fire | Body, Arms | Aelindor | Entangle on hit; heals on grass tiles. |
| 18 | Reef Crab | Brute | insect | Blunt | 244 | 47 | Piercing | Shock | Body, Legs | Cays | Pincer hold; shell halves damage until a called Body shot cracks it. |
| 18 | Sea Hag | Summoner | humanoid | Cold | 122 | 29 | Cold | Fire, Holy | Head, Body, Arms, Legs | Cays / Thalassar | Summons Reef Crabs; curse reduces Steps by 1. |
| 19 | Ghost Pirate | Skirmisher | ghost | Slashing | 165 | 38 | Slashing, Piercing | Holy | Body | Cays | Phases through ship rails; boarding fights only. |
| 21 | Ice Elemental | Caster | elemental | Cold | 141 | 50 | Cold, Poison | Fire | Body | Hrimgard | Freezes water tiles into slippery ice. |
| 22 | Frost Wyrmling | Skirmisher | dragon | Cold | 189 | 44 | Cold | Fire | Head, Body, Wings, Tail | Hrimgard | Breath cone (short, telegraphed). |
| 23 | Drowned Dead | Brute | undead | Blunt | 307 | 59 | Poison, Cold | Holy, Shock | Head, Body, Arms, Legs | Thalassar | Slow, tough; spreads Curse; bursts into water tile. |
| 26 | Dragon Scion | Skirmisher | dragon | Fire | 221 | 51 | Fire | Cold | Head, Body, Wings, Legs, Tail | Hollow Deep | Fast; tail sweep telegraphed; appear in groups of 2 with an elite. |

New body types needed in doc 13 section 6: **plant** (Head n/a, Body, Limbs: Slow; Fire is strong), **elemental** (no parts; Body only). *Hit = base damage per attack at the archetype multiplier.*

## 2. Boss numbers

| Lv | Boss | HP mult | HP | Base hit | Where | Phases |
|---|---|---|---|---|---|---|
| 3 | Gravelmaw the Rootwyrm | x8 | 312 | 14 | Earth | 2 (plated, exposed) |
| 6 | Maelthra the Tidewyrm | x8 | 528 | 22 | Water | 3 (normal, flooded, whirlpool) |
| 9 | Ignarax the Cinder Wyrm | x8 | 744 | 30 | Fire | 3 (normal, lava, enrage at 30%) |
| 12 | Skathrel the Stormwyrm | x8 | 960 | 38 | Air | 3 (perched, airborne, storm) |
| 15 | Nyxiel the Wraithwyrm | x8 | 1176 | 46 | Spirit | 3 (copies, invisible, drain) |
| 18 | The Hollow Archivist | x7 | 1218 | 55 | Aelindor | 3 (books, constructs, rewrite) |
| 21 | Captain Redtide | x7 | 1407 | 63 | Black Cays | 3 (duel, crew, cannon broadside) |
| 23 | Frostmaw, Jarl of Giants | x8 | 1752 | 68 | Hrimgard | 3 (giants, ice floor, rage) |
| 25 | Archpriest Vael Ashmourn | x7 | 1659 | 74 | Thalassar | 3 (cultists, flame rite, ritual collapse) |
| 27 | Cindermaw Warden-Knight | x8 | 2040 | 79 | Hollow Deep 1 | 2 (duel, fire form) |
| 29 | The Drowned Lich Queen | x8 | 2184 | 84 | Hollow Deep 2 | 3 (summons, phylactery tiles, tide) |
| 30 | Vorzhaal the Wyrm Sovereign | x10 | 2820 | 87 | Hollow Deep 3 | 5 (armor, regen, fire-immune, airborne, illusion) |

Vorzhaal (2,820 HP) is the only x10 boss. With a 6-member party doing roughly 15 to 25 per hit at level 30, a boss of this size takes about 25 to 40 party actions per phase window, so the five-phase fight lasts about 14 to 18 rounds. *Tentative, simulator needed.*

## 3. Elite and encounter rules for the new world

- **Elites** (80% effect from caps) appear as roamer leaders: +30% HP, +15% damage, one extra rule (shield, haste, or summon). Roughly 1 in 6 roaming groups from region 3.
- **Formations** from doc 13 section 4 are reused. New formation **13 Boarding Party** (sea: 2 Ghost Pirates, 1 Brute, 1 Archer on a deck map) and **14 Dragon Brood** (2 Dragon Scions plus an elite, Hollow Deep).
- **Region mix:** each region draws 70% from its own enemies and 30% from the previous region's list (so the player sees a gradient rather than a cliff).
- **XP check:** enemy XP is `5 x L^1.5` per doc 14, so a Delta fight at L5 gives about 56 XP per enemy before sharing. No change needed.

## 4. Updates needed in older docs (apply on approval)

- Doc 13: APPLIED (section 7b, formations 13 to 14, plant and elemental body types).
- Doc 21: APPLIED (maps 21 to 26 and tiles I, M, S).
- Doc 23 test encounters: add Gravelmaw (plates) as the first boss test.

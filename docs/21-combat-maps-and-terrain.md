# Combat Maps and Terrain (DRAFT v0.1)

Every combat is fought on an **11 x 11 grid** generated from the terrain where contact occurred. Hand-authored templates (this document) are combined with **randomized props** and per-biome variants.

## 1. Tile types

| Symbol | Tile | Move cost | Cover | LOS | Notes |
|---|---|---|---|---|---|
| `.` | Open floor/grass | 1 | none | clear | Default |
| `T` | Tree/dense forest | 2 | light (-15 to-hit) | blocks at 2+ trees | Fire spreads here |
| `R` | Rubble/boulder/low wall | 2 | heavy (-25) | partial | |
| `#` | Wall/solid | impassable | — | blocks | |
| `~` | Deep water | impassable (except flyers) | — | clear | Cold, drowning not in v1 |
| `,` | Shallow water/mud | 2 | none | clear | Extinguishes Burning |
| `^` | Hazard (fire, lava, thorns) | 1 | none | clear | 5% max HP damage on entry and start of turn |
| `=` | Bridge | 1 | none | clear | Pushable units can fall into water (damage) |
| `P` | Party deployment tile | | | | Placed per formation |
| `E` | Enemy deployment tile | | | | Placed per formation |
| `B` | Boss tile (multi-tile boss anchors) | | | | |
| `I` | Ice | 1, then slide 1 tile | none | clear | Part 2 addition (doc 43): fire melts it to `,` |
| `M` | Mirror pillar | impassable | none | blocks | Part 2 addition: reflects line spells one tile |
| `S` | Ship deck | 1 | none | clear | Same as open floor; used on ship maps |

Flying units ignore move cost and hazards (but take hazard damage from fire). Large units occupy 2x2 tiles.

## 2. Deployment rules

- Party deploys on the left (columns 1 to 3), enemies on the right (columns 9 to 11); formation determines rows: front row at the column nearest to the enemy.
- **Surprise:** an ambushing side deploys closer to the enemy (up to 2 columns) and gets a free first round. The player can ambush if an enemy is unaware (Sneak/Track) and is ambushed if marching unaware (Hundred Eyes prevents).
- **Facing:** units start facing the opposing side.

## 3. Terrain procedural rules

1. Pick the **biome** from the overworld tile where contact occurred (forest, plains, shore, cave, dungeon, ruins, swamp, bridge, town, graveyard, mountain).
2. Choose a **template** at random from the biome's set (weighted).
3. **Mirror** the map horizontally or vertically (50%) to avoid repetition, keeping deployment on the proper sides.
4. **Randomize props:** each `R`, `T` or `^` has a 15% chance to be removed and a 15% chance of a neighbouring `.` to gain one (never blocking the path between deployments; verify connectivity with a flood fill).
5. Place **loot**: dungeon rooms may contain a chest tile (`C`, 1 per room, interact to open).
6. Boss maps are fixed, no randomization except cosmetics.

## 4. Sample maps (20 templates)

Legend: see section 1. Each map is 11 x 11. Party left, enemies right.

### 1. Forest clearing A

```
TT.......TT
T...T...T.T
P..T..R...E
PP.....T.EE
P...TT....E
PP..TT...EE
P....T..T.E
PP.T.....EE
P......T..E
T.T.....T.T
TT.......TT
```

### 2. Forest path (narrow)

```
TTTTTTTTTTT
TTT.....TTT
TP........T
TPP.TTT.EET
TP..T.T..ET
TPP.T.T.EET
TP..TTT..ET
TPP.....EET
TP........T
TTT.....TTT
TTTTTTTTTTT
```

### 3. Plains with boulders

```
...........
.R.....R...
P.....R...E
PP.R.....EE
P.......R.E
PP....R..EE
P.R......E.
PP....R..EE
P.....R...E
.R.....R...
...........
```

### 4. Plains: hill ridge

```
...........
P.......RRR
PP.....RRR.
P.....RRR.E
PP...RRR.EE
P...RRR..E.
PP.RRR...EE
P.RRR....E.
PP.RR...EE.
P.........E
...........
```

### 5. Shoreline

```
~~~~~~~~~~~
~~~~~...~~~
~P.....,,,~
~PP...,,,E~
~P....,,.E~
~PP..,,..EE
~P...,,..E~
~PP..,,,.EE
~P.....,,E~
~~~..,..~~~
~~~~~~~~~~~
```

### 6. Cave cavern

```
##.......##
#.........#
#P.##.##..#
#PP.#..#.E#
#P.........
#PP.###..EE
#P..#.#..E#
#PP.#.#..EE
#P........#
##.......##
###########
```

### 7. Dungeon corridor

```
###########
###########
###########
#P........E
#PP......EE
#P.......E#
#PP......EE
#P........E
###########
###########
###########
```

### 8. Dungeon room with pillars

```
###########
#.........#
#P..#.#...#
#PP.......E
#P..#.#..EE
#PP.......E
#P..#.#..EE
#PP.......E
#P..#.#...#
#.........#
###########
```

### 9. Ruins

```
...........
.RR.....RR.
PR..R.R..RE
PP.R...R.EE
P...RRR..E.
PP..R.R.EE.
P...RRR..E.
PP.R...R.EE
PR..R.R..RE
.RR.....RR.
...........
```

### 10. Swamp

```
~,.,.~,.,.~
,~.,..,~..,
P,.~.,..~.E
PP.,~..,.EE
P.,.~,.,.E,
PP~.,..~.EE
P.,..~.,.E,
PP.~..,.~EE
P,...,~..,E
,~.,.,.~.,~
~,.,.~,.,.~
```

### 11. Bridge

```
~~~~~~~~~~~
~~~~~~~~~~~
~~~~~~~~~~~
PPP=======E
PPP=======E
PPP=======E
PPP=======E
PPP=======E
~~~~~~~~~~~
~~~~~~~~~~~
~~~~~~~~~~~
```

### 12. Town square

```
###########
#..T...T..#
#P.......E#
#PP.###..EE
#P..#.#..E#
#PP.#.#..EE
#P..###..E#
#PP......EE
#P.......E#
#..T...T..#
###########
```

### 13. Graveyard

```
..R.....R..
.TR..T..R..
P.....R...E
PP.R.....EE
P..R..T..E.
PP.......EE
P..R..R..E.
PP.......EE
P.T......RE
.TR.....R..
..R.....R..
```

### 14. Burning field (hazard)

```
...........
.^^.....^^.
P..^...^..E
PP..^.^..EE
P....^...E.
PP..^.^..EE
P...^^...E.
PP..^.^..EE
P..^...^..E
.^^.....^^.
...........
```

### 15. River crossing (ford)

```
.....~.....
.....~.....
P....,.....
PP...,....E
P....~....E
PP...,...EE
P....,...E.
PP...~...EE
P....,....E
.....~.....
.....~.....
```

### 16. Mountain pass

```
##.......##
#.........#
#P.......E#
#PP..R..EE#
#P..RR...E#
#PP.RR..EE#
#P..RR...E#
#PP.R...EE#
#P.......E#
#.........#
##.......##
```

### 17. Boss arena: circular

```
..#######..
.#.......#.
#.........#
#P..#.#..B#
#PP.....BB#
#P...#...B#
#PP.....BB#
#P..#.#..B#
#.........#
.#.......#.
..#######..
```

### 18. Boss arena: pillars and lava

```
^^^^^^^^^^^
^.........^
^P..#.#..E^
^PP.....EE^
^P.#...#.E^
^PP.....EE^
^P.#...#.E^
^PP.....EE^
^P..#.#..E^
^.........^
^^^^^^^^^^^
```

### 19. Boss arena: dragon lair

```
RRR.....RRR
R.........R
.P.......R.
PP.......RE
P..RR..RR.E
PP........E
P..RR..RR.E
PP........E
.P.......R.
R.........R
RRR.....RRR
```

### 20. Ambush: forest road

```
TT.......TT
T....E...TT
P..T.....ET
PP...T....E
P.....T...E
PP...T....E
P.....T...E
PP...T....E
P..T.....ET
T....E...TT
TT.......TT
```

### 21. Ship deck (sea roamer)

Fought on the Dawnrider. Open sea `~` on both long edges: push effects drop a unit into the water (Downed, 1 turn to climb back). Masts `#` give cover.

```
~~~~~~~~~~~
~RRRRRRRRR~
~P.......E~
~PP..#..EE~
~P.......E~
~PP.....EE~
~P..#....E~
~PP.....EE~
~P.......E~
~RRRRRRRRR~
~~~~~~~~~~~
```

### 22. Boarding (two ships joined by planks)

Two decks joined by three plank bridges `=`. Enemies start on the far deck; planks are chokepoints; ghost pirates ignore rails.

```
~~~~~~~~~~~
~P....=...~
~PP...=..E~
~P.#..~..E~
~P....=.EE~
~PP...~..E~
~P....=.EE~
~PP.#.~..E~
~P....=..E~
~.....=...~
~~~~~~~~~~~
```

### 23. Lava trial hall (Forge Smith trial, Ignarax approach)

Lava `^` spreads one tile per two rounds toward the party (scripted by the trial). Stone islands give footing. Trial twist: the smith's ward tiles extinguish nearby lava.

```
^^^^.^^^^^^
^P...^...E^
^PP.^^^.EE^
^P..^...^E^
^PP...^..E^
^P.^^^^.EE^
^PP...R..E^
^P..^^^.EE^
^PP.^...^E^
^P...^^..^^
^^^^^^^^^^^
```

### 24. Ice hall (Hrimgard)

`I` ice: entering costs 1, then the unit slides one extra tile in the same direction unless blocked. Pushed units slide too. Fire melts ice into shallow water `,`.

```
###########
#PIIIIIII.#
#PPIIIIIIE#
#PIIIRIIIE#
#PPIIIIIEE#
#PIIIIIIIE#
#PPIIRIIEE#
#PIIIIIIIE#
#PPIIIIIIE#
#PIIIIIII.#
###########
```

### 25. Boss arena: mirror hall (Nyxiel)

`M` mirror pillars block movement and reflect line spells one tile. Nyxiel's copies spawn on `c` tiles (shown as open floor in play).

```
###########
#.........#
#P.M...M.E#
#PP.....EE#
#P..M.M..E#
#PP..B..EE#
#P..M.M..E#
#PP.....EE#
#P.M...M.E#
#.........#
###########
```

### 26. Boss arena: rising lagoon (Maelthra)

Shallow `,` and deep `~` tiles; every two rounds the water line rises one row from the bottom, turning `,` to `~` (impassable except flyers) and revealing no extra tiles. Plank paths `=` stay usable.

```
R.........R
.P,,,,,,,E.
PP,,,~,,,EE
P,,=~~~=,,E
PP,,~~~,,EE
P,,=~B~=,,E
PP,,~~~,,EE
P,,=~~~=,,E
PP,,~,,,,EE
.P,,,,,,E..
R.........R
```

## 5. Terrain interactions worth testing

- **Fire + forest:** Fire spreads to adjacent trees each round; creates hazards; a Druid's Wild Growth turns a patch into forest (cover but flammable).
- **Water + shock:** Shock spells deal +50% to units in shallow water and chain to adjacent water tiles.
- **Bridge fights:** pushing (Shove, Earthquake) can knock units into deep water for fall damage (and out of the fight for 2 rounds).
- **Cave and dungeon corridors:** reward Hold the Line; hurt area-spell positioning; archers need open tiles.
- **Elevation (v2):** hills could grant range and to-hit bonuses; not included in v1.
- **Doors:** `D` tile (open/close with Interact) is available in dungeon variants and blocks line of sight when closed.

## 6. Authoring guidelines

- Aim for at least one **meaningful choice** in each map (a chokepoint, cover line, hazard, or escape route).
- Keep the deployment columns free of impassable tiles.
- Each biome has 3 to 5 templates at launch (this document gives 26).
- Verify each template passes the flood-fill connectivity test and has at least 30% walkable tiles.

## 7. Movement rules fixed during the prototype (M1)

- A unit may **move through allies** but never through enemies, and may not end its move on an occupied tile. (Without this, the packed deployment columns box in the whole party; found in the first browser test.)
- Ice `I` sliding, ship pushes and Downed units as obstacles are not implemented yet.

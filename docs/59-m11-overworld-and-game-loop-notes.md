# 59 - M11: overworld and game loop (prototype notes)

A playable Greenmarch slice: walk the overworld, get ambushed, fight in the real combat engine, earn XP and gold, rest and save in towns, clear four sites, and open the Old Bridge.

## Pieces
- `src/data/overworld/greenmarch.json`: 32 x 24 tile grid (`. f h r` walkable, `m w` blocked, `T` town, `D` site, `G` gate), places, encounter zones with weighted tables, per-terrain encounter rates, roamers, gate.
- `src/data/overworld/sites.json`: towns (inn price, shop, quests) and sites (a list of fights, reward gold, flags granted, key requirement).
- `src/engine/world.js`: `step`, `enterSite`, `afterBattle`, `flee`, `rest`, `buyPotion`, `turnInQuests`. All state lives in `game.world` (position, gold, flags, site progress, roamers, RNG state) and is saved by the normal save/export.
- `src/engine/autoplay.js` and `tools/world-sim.js`: headless driver (BFS walking, auto fights, auto shopping) used by tests and as a balance probe.
- UI: `index.html` Explore button; `src/ui/worldview.js` draws the map; `main.js` switches between world and battle, shows town and site menus, Flee, "Go deeper".

## Rules chosen (autonomous defaults, logged as W24 to W28)
- W24 Random encounters roll per step: grass 6%, road 4%, forest 8%, hills 7%; never within 3 steps of the last fight or on towns.
- W25 Roamers (red `!`) chase within 3 tiles and ambush on contact; they do not respawn until the party visits a town.
- W26 Fleeing succeeds 70%; never from bosses. A failed flee costs nothing but the turn.
- W27 Sites are fight sequences in the slice (not walkable room maps). The party may leave between fights; progress is kept until the site is cleared or the party flees.
- W28 Gold per enemy is `2 + 1.5 x level`, plus a site bonus. Gold buys skill potions and inn stays. No equipment shops yet.

## Slice contents
Hearthmoor, Briarwick, Oakenford, Dawnwatch (towns); Hollow Barrow (3 fights), Whisperwood Grove (3), Mossgrave Mines (4, grants the Brass Key), Gravelmaw's Roost (2, key needed, boss, opens the Old Bridge); Oakenford quest M01.

## Sim result
Auto-played 6-member party, grinding to the recommended level before each site: all runs clear the slice in 52 to 59 fights at level 4 with about 1300 gold left over (doc 48 budgets 45 fights and level 4 before Gravelmaw). The surplus gold says shops need more to sell.

## Bugs found by the sim
Wolves (and Dire Wolf Alpha) used a summoning Howl, so wolf fights never ended. They now use Pack Howl (a frenzy buff).

## Known gaps
- Party HP is not persisted between fights (every fight starts at full HP), so the inn only saves; wounds and the Fallen state are still unbuilt.
- No NPC dialogue, recruitment (Brannoch), Druid grove puzzle, traps, chests, torches or darkness.
- Defeat only tells the player to load a save; the "trusty temple" return is not built.
- Towns have no map view; they are menus.
- Equipment and loot (doc 16) are not built.

Tests: `tests/m11.test.js` (8, including the whole-slice run).

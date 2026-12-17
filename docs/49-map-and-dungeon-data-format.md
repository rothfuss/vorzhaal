# 49. Map, Dungeon and Overworld Data Formats (v1, implemented for combat maps and dungeons)

The code lives in `/home/user/game` (see its README). Combat maps and dungeon graphs are already validated by `npm run validate` and tests.

## 1. Combat map (implemented)

One JSON file per map in `src/data/maps/`, generated from the ASCII blocks in doc 21 by `npm run extract-maps`.

```json
{ "id": "02_forest_path", "name": "Forest path", "width": 11, "height": 11,
  "tiles": ["###########", "..."], "note": "free text" }
```

Tile symbols are defined once in `src/engine/grid.js` (`TILES`): `. T R # ~ , ^ = I M S D` plus markers `P E B`. The validator enforces:

| Rule | Why |
|---|---|
| Exactly 11 x 11, all rows the same width | Doc 21 |
| Only known symbols | Catches typos |
| At least one `P` and one `E` or `B` | Playable |
| Party starts in columns 1 to 3, enemy starts in columns 9 to 11 (ambush maps exempt) | Deployment rules |
| Every `E` reachable from a `P` | No unwinnable maps (boss anchors `B` may sit in water) |
| Walkable share at least 30% | Doc 21 authoring rule |
| Unique ids | Referenced by encounters |

Run-time additions (not in the file): random props (doc 21 section 3) and the formation, which positions units on `P` and `E` tiles.

## 2. Dungeon (implemented as a room graph; first sample is the Hollow Barrow)

A dungeon is a **graph of rooms**, not a big tile map. Each room is walked as a small ultima-style screen (sizes of 7 to 13 tiles) and fights switch to combat maps by room biome. This keeps content cheap to author (matches doc 48).

```json
{ "id": "hollow_barrow", "region": "greenmarch", "level": 1, "light": "dark",
  "entry": "entry",
  "rooms": { "rat_hall": {
      "size": [11, 7],
      "exits": { "west": "entry", "south": { "to": "alcove", "secret": { "dc": 30 } } },
      "encounters": [{ "formation": 1, "enemies": ["giant_rat"], "count": [4, 5], "fixed": true }],
      "features": ["trap.poison_dart", "chest.t1"], "camp": "safe" } },
  "camps": [{ "room": "alcove", "rating": "safe" }], "respawn": false }
```

| Field | Meaning |
|---|---|
| `exits` | Direction to room id, or an object with `secret` (Search DC), `locked` (key id or Lockpick DC), or `lever` (flag) |
| `encounters` | Fixed (placed monsters, shown as icons) or `random` (rolled from the region table while exploring, using the seeded RNG) |
| `features` | Tags resolved by handlers: `trap.*`, `chest.*`, `lever.*`, `flag.*`, `tutorial.*` |
| `light` | `lit`, `dim`, `dark` (darkness reduces sight radius and to-hit unless Light is active) |
| `respawn` | `false` everywhere except the Hollow Deep (doc 41 section 4.3) |

The validator checks: entry exists, every exit target exists, every room reachable from the entry, camps point to real rooms. Planned checks (when the content exists): key and lever items obtainable before the lock they open, no softlocks.

## 3. Overworld map (specified, not yet implemented)

One file per region, a tile grid of 32 x 24 (islands 24 x 20) of 16 x 16 tiles.

```json
{ "id": "greenmarch", "width": 32, "height": 24, "tileset": "overworld",
  "layers": { "ground": ["..."], "objects": ["..."] },
  "legend": { "g": "grass", "f": "forest", "h": "hill", "m": "mountain", "w": "water",
              "r": "road", "s": "swamp", "d": "desert/sand", "T": "town", "D": "dungeon", "S": "shrine" },
  "places": [{ "id": "hearthmoor", "type": "town", "at": [2, 9] }],
  "roamers": [{ "group": "road_wolves", "path": "patrol:oakenford_road", "level": 2 }],
  "gates": [{ "at": [18, 8], "needs": "bridge.open", "text": "The bridge is broken." }] }
```

Move cost per terrain: road 1, grass 1, forest 2, hills 2, swamp 2, mountain 3 (passes only), water impassable on foot (ship only). Roamer behavior and respawn rules are in doc 41 section 4.3.

## 4. File layout (matches doc 22)

```
src/data/maps/*.json        combat maps (26 extracted)
src/data/dungeons/*.json    room graphs
src/data/overworld/*.json   one per region (spec only)
src/data/enemies.json  formations.json  quests/*.json  dialogue/*.json  names.json
```

## 5. Tooling

| Command | What it does |
|---|---|
| `npm test` | Node tests: RNG (determinism, state restore), grid (pathing, costs, LOS), data validation |
| `npm run validate` | Validates maps and dungeons |
| `npm run extract-maps` | Rebuilds map JSON from doc 21 so the document stays the source of truth |

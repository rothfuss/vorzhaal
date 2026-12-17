# Technical Architecture (DRAFT v0.1)

Browser game, static files only (no database). Implements D6 (rendering) and D7 (saving). Language: plain JavaScript (ES modules) with JSDoc types; no build step required for v1 (optionally Vite later).

## 1. Principles

1. **Pure logic core**: the combat engine has no DOM, no timers, no randomness except through an injected seeded RNG. It runs in Node for tests and the balance simulator.
2. **Data-driven**: classes, skills, spells, enemies, items, maps live in JSON; engine code reads rules, never hardcodes content.
3. **Commands and events**: the UI sends *commands*; the engine validates and returns *events*. Replays and undo come for free.
4. **Deterministic**: seeded RNG (`mulberry32`), stored in save files; the same seed and commands reproduce a fight.
5. **Versioned saves** with migrations.

## 2. Folder layout

```
/index.html
/src
  /engine          pure logic (no DOM)
    rng.js  grid.js  units.js  turn.js  combat.js  skills.js  spells.js  ai.js
    status.js  formulas.js  progression.js  shop.js  loot.js
  /data            JSON content
    classes.json  races.json  skills/*.json  spells.json  enemies.json
    items.json  maps/*.json  formations.json  balance.json
  /ui              DOM + canvas
    renderer.js  input.js  panels.js  tooltips.js  screens/*.js
  /game            overworld, saves, state machine
    state.js  save.js  settings.js
  /tests           Node tests (engine only)
  /tools           headless simulator, data validators
/docs              design specs (these files)
```

## 3. Core engine modules

| Module | Responsibility |
|---|---|
| `rng.js` | Seeded RNG with `next()`, `int(a,b)`, `pick(list)`; serialisable state. |
| `grid.js` | 11x11 grid, tile data, pathfinding (A*), line-of-sight, area shapes, zone of control. |
| `units.js` | Unit records (party and enemies): stats, HP/MP, statuses, cooldowns, position, facing. |
| `turn.js` | Initiative queue, round loop, hold, delayed actions, telegraph scheduling. |
| `combat.js` | `applyCommand(state, cmd) -> {state, events}`, victory/defeat detection, party lost. |
| `formulas.js` | To-hit, damage, crit, armor, status chance. Pure functions (see doc 14). |
| `skills.js` / `spells.js` | Effect handlers registered by id; data-defined parameters. |
| `status.js` | Application, stacking, ticks, interaction rules. |
| `ai.js` | Rule tables per archetype, personality flags. |
| `progression.js` | XP, levels, attribute gains, SP, reveal logic with per-character RNG. |
| `skilllevels.js` | Skill XP, level thresholds, evolution milestones, automatic upgrades (E24), Breakthrough gates, field skill checks (doc 28). |
| `shop.js` | Skill shop state. |
| `loot.js` | Item generation (base x material x property). |

## 4. State and commands

State is a plain JSON object; never mutated in place (use structural copies or a small immutable helper).

```json
{ "round": 3, "turnIndex": 2, "initiative": ["u3","u9","u1"],
  "units": { "u1": {"id":"u1","side":"party","name":"Mira","x":2,"y":5,"hp":120,"statuses":[],"cooldowns":{"shield_bash":2},"facing":"E"} },
  "telegraphs": [{"unit":"u9","skill":"slam","tiles":[[7,5],[8,5]],"resolveAt":"u9.next"}],
  "grid": {"w":11,"h":11,"tiles":["..."]},
  "rng": {"seed":918273,"calls":214},
  "log": [] }
```

Commands (JSON): `{type:"move", unit, path}`, `{type:"attack", unit, target, region}`, `{type:"skill", unit, skill, target}`, `{type:"cast", unit, spell, target}`, `{type:"item", unit, item, target}`, `{type:"defend", unit}`, `{type:"hold", unit}`, `{type:"flee", unit}`, `{type:"endTurn", unit}`, `{type:"undoMove", unit}`.

Events (examples): `moved`, `attackHit`, `attackMiss`, `damage`, `heal`, `statusApplied`, `statusExpired`, `unitDowned`, `telegraphPlaced`, `telegraphResolved`, `roundStart`, `combatEnd`.

## 5. Data schemas (examples)

**Skill**
```json
{ "id": "shield_bash", "class": "warrior", "tier": 1, "name": "Shield Bash",
  "type": "active", "cooldown": 3, "needs": ["shield"],
  "targeting": {"kind": "adjacent_enemy"},
  "effects": [{"op": "damage", "scale": 0.6, "damageType": "blunt"},
              {"op": "status", "status": "stun", "rounds": 1, "chance": 100}] }
```

**Spell**
```json
{ "id": "fireball", "school": "arcane", "tier": 3, "mp": 10, "range": 6,
  "shape": {"kind": "burst", "radius": 2}, "friendlyFire": true,
  "castTime": 0, "learn": {"mage": 10, "spellblade": 16},
  "effects": [{"op": "damage", "base": [22, 32], "damageType": "fire"}] }
```

**Enemy**
```json
{ "id": "goblin_archer", "level": 2, "archetype": "archer", "body": "humanoid",
  "stats": {"hp": 40, "damage": 8, "armor": 1, "steps": 3, "evasion": 8},
  "resist": {"shock": -0.5}, "parts": ["head","body","arms","legs"],
  "ai": {"personality": "hunter"}, "xp": 23, "loot": ["gold_small", "arrow_bundle"] }
```

**Skill instance (per character, stored in the save)**
```json
{ "id": "magic_missile", "level": 7, "xp": 640, "forms": {"5": "twin_missiles"},
  "breakthrough": false, "pendingEvolution": null }
```
**Evolution definition (data)**
```json
{ "skill": "magic_missile", "showcase": true,
  "milestones": {"5": [{"id":"twin_missiles","ops":[{"op":"modify","path":"darts","add":1}]},
                       {"id":"seeking_missile","ops":[{"op":"modify","path":"range","add":2},{"op":"flag","name":"ignoreCover"}]}]},
  "capstone": {"id": "starfall", "level": 20} }
```
**Save file** (see section 7).

## 6. Rendering and input

- **Canvas** for the grid, units, effects (requestAnimationFrame, integer scale 2x to 4x, `image-rendering: pixelated`). **HTML/CSS** for panels, tooltips and menus (accessible, selectable, easy to style).
- **Sprite sheets:** 16x16 tiles; unit sprites 16x16 with 2-frame idle; effects as small spritesheets. Start with coloured placeholder shapes; replace with art later.
- **Input layer:** pointer events (mouse and touch), keyboard map from `settings.json`, high-level intents sent as commands.
- **Animation queue:** consumes engine events in order (skippable, 150-300 ms steps) while the engine state is already final.

## 7. Saving (D7)

- **localStorage**, multiple slots: key `game:save:<slot>` plus `game:meta` (slot summaries). Cookies are not used (4 KB limit).
- **Save payload**: version, timestamp, play time, party (characters), roster, inventory, world flags, position, RNG state, settings pointer. Compressed (LZ-string or built-in `CompressionStream`) and base64-encoded; typical size 20-80 KB.
- **Export/Import:** download a `.json` or `.sav` file; import with validation. Provides a safety net against cleared browser storage.
- **Versioning:** each save has `version`; a `migrations` array upgrades older saves step by step. Unknown future versions are rejected with a clear message.
- **Integrity:** simple checksum; corrupted saves show an error and never overwrite a good slot (write to a temp key, then swap).
- **Save anywhere outside combat**, **one rolling autosave slot** written on entering a town or dungeon (decided in triage); manual slots are never overwritten by autosave; a "Save" reminder appears at inns and camps.

## 8. Testing

- Engine unit tests in Node (`node --test`): formulas, pathfinding, status interactions, each skill, each spell, AI decisions.
- **Golden replays:** recorded command logs with expected final states.
- **Property tests:** save then load then continue equals continuing directly.
- **Data validators:** every skill and spell referenced by classes exists; costs and tiers consistent; enemy tables complete.
- **Balance simulator** (`/tools/sim.js`) per doc 14.

## 9. Performance and compatibility

- Combat state is small (≤ 30 units, 121 tiles); no performance concerns. Pathfinding and AI cheap.
- Target evergreen browsers; mobile Safari and Chrome; no WebGL needed.
- Assets lazy-loaded; first load under 1 MB without audio.

## 10. Risks

- Effect handlers growing unwieldy: keep a small **effect op vocabulary** (`damage`, `heal`, `status`, `move`, `summon`, `modify`, `trigger`) and compose skills from it.
- UI and engine drift: previews call engine functions directly.
- Save-format churn: freeze the character record early and use migrations from the start.

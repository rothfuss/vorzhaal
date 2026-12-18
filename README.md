# Vorzhaal (working title; an Ultima III-style RPG prototype)

Plain JS, ES modules, no dependencies. Design docs live in `docs/`.

- `npm test` runs the engine tests (Node 20+).
- `npm run validate` checks all JSON data (combat maps, dungeon graphs).
- `npm run extract-maps` regenerates `src/data/maps/*.json` from the ASCII maps in doc 21.

- `node tools/serve.js 8080` then open http://localhost:8080 to play the combat prototype (click to move, click an enemy to attack; skill and spell buttons on the right; the demo party is Warrior, Rogue, Cleric, Mage, Ranger, Paladin against five equal-level enemies).

Milestone status (doc 23; M4 (spells and healing) done: tiers 1 to 4, 50 working spells, MP, area shapes, Heal and Raise, casting AI, see doc 51; M5 (skills) done for Warrior and Rogue: 50 of 56 skills work, 6 are flagged stubs (see doc 50); data in `src/data/skills.json`): **M0 done. M1 done** (grid, initiative rolled once, Steps movement, undo, turn bar, canvas UI). **M2 mostly done**: attack, to-hit, damage, armor, Downed, victory, "Your party has been lost", simple AI, deterministic replay (`tools/simulate.js`). Not yet: skills, spells, statuses, called shots, Fallen timer (D28), Wounds, items. Demo stats in `src/ui/main.js` are placeholders, not the doc 14 class tables.

Known engine rules chosen during the build: units can pass through allies but not enemies and cannot stop on an occupied tile; commands never mutate state; the RNG state lives in the combat state, so a seed plus the command list replays a fight exactly.

`npm run probe` (tools/balance-probe.js) runs six-member parties (skills and spells that exist) against doc 13 formations at equal level; set `N`, `LEVELS` and `PARTY` environment variables to narrow it. See doc 14 section 9 for results.


## M8 status
All ten classes have 28 skills each (280 total); see docs/52-m8-class-skills-notes.md. 238 tests pass.

## M7 status
XP, level-up, the skill shop (SP + reveals) and save/load/export are built (docs/53-m7-progression-notes.md). Use the Campaign panel in the demo.

## M7b status
Skill levels, use XP, evolutions at 5/10/15 and Breakthrough are built (docs/54-m7b-skill-levels-notes.md). 263 tests pass.

## M4b status
Tier 5-6 spells (21) and cast times are built (docs/55-m4b-cast-times-and-tier-5-6-notes.md). 282 tests pass.

## M9 status
Enemy casters, telegraphed abilities, Counterspell/Disrupt, three phased bosses (Gravelmaw, Ignarax, Ogre Chieftain) are built (docs/56-m9-enemy-casters-and-bosses-notes.md). Try the encounter menu in the demo and `node tools/boss-probe.js`. 297 tests pass.

## M10-M11 status
- M9b: all 56 enemies and 13 bosses (doc 57). M10: behavioral evolutions for the five flagship spells (doc 58). M11: Greenmarch overworld and game loop (doc 59). Run `node tools/world-sim.js` to auto-play the slice; open `index.html` (served by `node tools/serve.js 8080`), press New, then Explore.
- M12: persistent HP, Wounds, Fallen, inn, temple, herbs (doc 60).
- M13: equipment, loot and shops (doc 61).
- M14: companions, roster and dialogue (doc 62).
- M14b: boss fixes, enrage at round 30 (docs/63).
- M14c: Stabilize, Resurrect on the Fallen, revive items (docs/64).
- M13b: eight gear slots, stat comparison, stash sort (docs/65).
- M14d: Leader Rally, personal quests, banter (docs/66).
- M15: hidden chests, Sera reveal (docs/67).
- M15b: four more companions with homes and quests (docs/68).
- M16: level-20 capstones (docs/69).
- M17: Veyrun Delta region (docs/70).
- M18: stub skills and spells made live (docs/71).
- M19: passives, weapon mastery, field skills, camping, race perks (docs/71).
- M20: Breakthrough stones, trainer trials, shop stone (docs/72).
- M21: class promotions (docs/73), decision queue (docs/DECISION-QUEUE.md).
- M22: Warden relic perks and Horn fast travel (docs/74).
- M23: Cinderholds, Skyreach, Ashenmoor regions (docs/75).
- M24: ship and four islands (docs/76).
- M25: Hollow Deep, relics vs Vorzhaal, ending (docs/77).
- M26: balance and economy pass, training sinks (docs/78).
- M27: journal and prologue (docs/80).

## Play and host
- Locally: `node tools/serve.js 8080`, open http://localhost:8080/.
- Hosted: push to `main`; `.github/workflows/pages.yml` tests and deploys to GitHub Pages (enable Pages with Source = GitHub Actions). See docs/79-release.md.
- Open decisions are tracked in docs/DECISION-QUEUE.md.

# 53. M7 notes: progression, skill shop and saves

Status: built (`src/engine/party.js`, `tests/party.test.js`, campaign panel in the demo UI).

## Rules implemented
- Character records are plain JSON: `{id, name, cls, race, level, xp, sp, skills, revealed, seed}`. The signature skill is free and added by `toUnit`.
- XP to next level `round(100 x L^1.6 x early(L))` (40 / 141 / 309 at L1-3); enemy XP `round(5 x L^1.5)`. After a victory, total enemy XP / 3 goes to each member not Fallen (doc 14). Several levels can come from one award. Level 30 stops XP.
- SP income 1/2/3/4 per level in bands 1-7 / 8-15 / 16-23 / 24-30 (75 total by L30, tested).
- Shop: a skill must be revealed, its tier open (levels 1/8/16/24) and SP at least the tier cost (1/4/9/16). Buying never mutates the old record. **No respec**: there is deliberately no refund function.
- Reveals: 1 random skill per level-up from open tiers; the level-up that opens tier 2/3/4 reveals from the new tier. Reveals are deterministic per character seed (the RNG state is kept in the record).
- Saves: `serialize`/`deserialize` (versioned JSON with validation of version, party size, class, level 1-30, skill ownership and SP), `saveToStorage`/`loadFromStorage` for localStorage slots (`rpg.save.N`), and an export/import file made from the same text.

## Decisions
| ID | Decision |
|---|---|
| D56 | A new character starts with 3 tier-1 skills revealed (the doc says only "1 per level-up"; this gives the level 1 shop something to show). |
| D57 | The save format is a single JSON document with `version: 1`. Anything else is refused rather than migrated until a second version exists. |
| D58 | The demo's campaign enemy level is the party's average level. |

## Not built
Skill levels and use XP (M7b, evolutions at 5/10/15), attribute points on level-up (stats still come from the class table), race caps, promotions, gold and items, auto-save triggers and multiple slots in the UI (the engine supports slots; the UI uses slot 1), and the Fallen/game-over return-to-save flow beyond a log message.

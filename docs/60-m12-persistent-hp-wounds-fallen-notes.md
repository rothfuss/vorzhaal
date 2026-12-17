# 60 - M12: persistent HP, Wounds and the Fallen state (prototype notes)

Implements doc 01 section 3.9 (D28, D29) in the overworld loop.

## Rules
- Character records carry `hp`, `mp` (null = full), `fallen`, `wounds` (list of attribute keys). `toUnit` applies them; `syncFromBattle` writes them back after every battle.
- D28 Downed to Fallen: a Downed party member not revived within 3 rounds becomes Fallen (`unitFallen`). In-combat revives (Raise, Divine Intervention, Life Surge...) cannot target a Fallen member.
- Winning stands Downed members at 1 HP, no Wound. Fleeing (70%) turns Downed members into Fallen. Fallen members stay on the roster, appear Downed at battle start and get no XP.
- D29 Wounds: only from temple revival, -1 to one random attribute each, max 3. Cured by an inn rest, or by temple Restore (50 gold x level).
- Inn: full HP and MP, cures all Wounds, cost = inn price x average party level (Hearthmoor and Dawnwatch are free). Rest also saves.
- Temple (Hearthmoor, Oakenford): raise a Fallen member at 50% HP with one Wound for 100 gold x level. (Doc 16's "removes Wounds" line is read as the Restore service; logged W29.)
- Herbs (15g, any shop): +40% max HP, not for the Fallen. Walking regenerates 1% max HP every second step (W30, replaces a fatigue system we do not want).
- Total party loss: when all are Fallen or at 0 HP the UI shows "Your party has been lost" and offers Return to last save (slot 1).

## Sim
`tools/world-sim.js` now heals through `recover()` (a teleport to the free inn and the temple, counted as `trips`). All five runs clear the slice in 55 to 62 fights at level 4; gold left drops to 300 to 1100, so temple and inn costs now matter.

## Gaps
- No Stabilize skill hookup for the Downed timer (`stabilized` status is read but nothing grants it yet).
- Resurrection spells and Phoenix Feather (no Wound) are not built; Soul Call and Angel's Tear likewise.
- Out-of-combat healing spells (Restore, Mend Party) are not wired to the overworld.

Tests: `tests/m12.test.js` (9).

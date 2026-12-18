# 75 — Acts 3 to 5: Cinderholds, Skyreach, Ashenmoor (tasks #63-65)

Three 32x24 regions in `src/data/overworld/` (generated once, hand-tuned afterwards), chained by gates:
Greenmarch <-> Veyrun <-> Cinderholds <-> Skyreach <-> Ashenmoor. Gates: Veyrun east needs `delta.free` (Maelthra dead), Cinderholds east needs `skybridge.open` (Ignarax dead), Skyreach east needs `skathrel.dead`.

| Act | Region | Towns | Sites (in order) | Boss |
|---|---|---|---|---|
| 3 (L6-9) | Cinderholds | Karak Dun, Ashfall | Karak Siege, Magma Caverns, Ember Spire | Ignarax (L9) |
| 4 (L10-12) | Skyreach | Stormrest, Eyrie Steps | Elowen's Tower, Thunder Cairns, Skathrel's Perch | Skathrel (L12) |
| 5 (L13-15) | Ashenmoor | Gravewatch, Vigil End | Aldric's Cathedral, Moor Barrows, Nyxiel's Hollow | Nyxiel (L15) |

Each region has 3 encounter zones, 2 roamers, 3 hidden chests, shops (levels 7-14), temples and inns. Each town offers a gold quest. Each act ends in a Warden relic (doc 74).

Tuning: `FROM=3|4|5 ACT=n node tools/world-sim.js` plays an act from a typical starting party. Results are recorded in the sections below.

## Act 3 result
Cinderholds: 4/6 sim clears (losses were the L6 to L7 grind and Ignarax at party level 9). Random-encounter zones were eased to levels 6-7 after 0/4 clears at first.

## Act 4 result
Skyreach: 3/5 sim clears from a level-9 start. Skathrel needed a retune (Airborne 99 to 4 rounds, damage 2.2 to 1.1); see decision D4.

## Act 5 result
Ashenmoor: 4/5 sim clears from a level-12 start. Necromancer pairs (10-40% win) were swapped for acolyte/knight/hag mixes in zones and in the Cathedral and Barrows.

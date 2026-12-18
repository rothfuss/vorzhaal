# 76 — The ship and the four islands (task #66)

- **Drownlight Harbor** (Ashenmoor, needs Nyxiel dead): four ghost-crew fights, grants `ship.freed`.
- **Shipwright** at Saltmere repairs the Dawnrider for 800 gold (`ship.repaired`).
- **Sailing** (`sail`, `sailHome`, `sailTargets` in `world.js`): from a harbor town (Saltmere or an island's dock town) pick a charted island. Charts are story flags, not items: Starlit (ship repaired), Smuggler's (Hollow Archivist dead), Ice Compass and Pearl of Breath (Captain Redtide dead). There is no open-sea map; sailing is a menu. Sea roamers and ship combat (doc 43) are not built.
- **Islands** (32x24 maps, `island: true`, entered at the `dock` tile): Aelindor (Sundrop Landing; Star Library with the Hollow Archivist L18, Withered Grove), The Black Cays (Black Harbor, Skull Rock; Sunken Armory, Skull Rock Maw with Captain Redtide L21), Hrimgard (Frostholm; Glacier Halls, Wyrmrest Barrow with Frostmaw L23), Thalassar (Pearlgate; Sunken Forum, Cinder Reliquary with Vael Ashmourn L25, who grants `ashen.key` for the Hollow Deep).
- Not built: diving bell, Kesh/Isolde island recruitment (decision D6), island trainers, treasure-map digs, sea monsters.
- Sim: `FROM=6 ACT=6 node tools/world-sim.js` plays Drownlight and all four islands from a level-15 party. 1 of 2 runs cleared; the loss was Frostmaw. Gold piles up (23k-37k by the end), a #68 economy issue.

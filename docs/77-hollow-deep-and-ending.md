# 77 — The Hollow Deep, Vorzhaal and the ending (task #67)

- **Entry**: Hearthmoor's town menu offers "Descend the well" once the party holds the Ashen Key (Vael Ashmourn's drop) and all five Warden relics (`canDescend`, `descend`, `ascend`).
- **Region** `hollow_deep` (32x24): Warden's Shrine (free rest, temple, no shop), the Warden's Echo (the only shop), three sites in order: The Ashen Descent (Cindermaw, L27), The Hollow Sea (Drowned Lich Queen, L29, fought on the rising-lagoon arena), The Throne of Vorzhaal (L30). Random encounters L25-30 respawn naturally; the exact doc 43 rule (respawn after 300 moves) is not needed because they never deplete.
- **Relics vs Vorzhaal**: each relic held strips one gimmick when the fight is created (`spawnEnemy ... relics`): Aegis removes the plating, Chalice the regeneration, Emberbrand fire immunity, Horn the flight phase, Lantern the illusion adds. Missing relics leave the gimmick in (harder, not impossible).
- **Ending**: clearing the throne grants `game.won` and emits an `ending` event with an epilogue (`epilogue(game)`) listing what changed in each region you liberated. The UI prints it and lets the player keep playing. New Game Plus is not built.
- **Retune**: Lich Queen dmgMult 1.6 to 1.0 and her site map changed to the lagoon arena (0% on the circular arena, 60% on the lagoon).
- **Sim**: `RETRY=3 FROM=7 ACT=7 node tools/world-sim.js` clears 2 of 3 from a level-26 start. Without retries a lost boss fight ends the run (0 of 3), as the Lich Queen is a real wall at level 28-29.

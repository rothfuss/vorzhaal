# 70 · Veyrun Delta (M17)
The second region, levels 4 to 6 (doc 42). Cross the repaired Old Bridge from Greenmarch (the gate now leads to Veyrun; Veyrun's west gate leads back).

**Engine:** worlds carry `region` (`greenmarch` by default, so old saves load). `REGIONS`, `regionOf(w)` and region-aware `tileAt`/`placeAt`/`zoneAt` select the map; gates may have `to: {region, at}`; roamers carry a region and Veyrun's wake the first time you arrive. Chests, rates and encounter maps are per region.

**Towns:** Reedhaven (inn, temple, T5 shop; quest V01: clear the Chapel), Fenwick (inn, temple, T6 shop; quest V02: clear the Undercellars), Saltmere (port, inn, herbs; the shipyard is shut until the ship).

**Sites (chain):** Sunken Chapel (4 fights, L4 to 5) → Fenwick Undercellars (requires Chapel, 4 fights, L5) → Serpent's Reach (requires Undercellars, 4 fights, L5 to 6, grants the lagoon key) → Maelthra's Lagoon (key, a guard fight then Maelthra, grants `delta.free`).

**Extras:** 3 hidden chests (v1 to v3). Enemies: skeleton, bog lurker, marsh serpent, giant spider, tide cultist, bandits.

**Balance:** headless sim (`VEY=1 node tools/world-sim.js`, 4 of 5 runs clear the whole slice plus Veyrun at levels 4, 5, 6, 6). Tuning: Chapel, Reach and Lagoon guard fights trimmed (tide cultists are the dangerous enemy), Maelthra damage multiplier 1.8 to 1.2 because the lagoon map is harder than the probe map.

**Not yet:** Sera's real home (Fenwick) and her quest remain in Briarwick in this build; the Bard and Rogue class halls are not built.

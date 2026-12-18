# 74 — Warden relics and fast travel (task #62)

`src/data/relics.json` lists the five Warden relics. Ownership is derived from each general's dead-flag (`gravelmaw.dead`, `maelthra.dead`, `ignarax.dead`, `skathrel.dead`, `nyxiel.dead`), so no new save state is needed.

- Aegis of Roots: hidden chests within 8 tiles show in Greenmarch (even without Sera).
- Tideglass Chalice: 25% fewer random encounters in Veyrun.
- Emberbrand: lights dark rooms. No dark rooms exist yet; the perk lands with the Cinderholds dungeons (#63).
- Stormcaller's Horn: key `h` on the overworld fast-travels to a visited town, once per rest (inn or camp). The Recall spell from doc 44 is not built; the Horn is the only fast travel.
- Veilbound Lantern: hidden chests within 3 tiles show. Secret doors do not exist yet.
- The campaign panel shows `Wardens n/5`. These relics are separate from the revive relics (Soul Candle etc., doc 67).

# 57 - M9b: full bestiary and all 13 bosses (prototype notes)

## Built
- `enemies.json`: 56 enemies, 13 bosses, 68 abilities (doc 13 section 7/7b tables plus doc 46 bosses).
- Bosses: Gravelmaw, Ignarax, Ogre Chieftain, Maelthra, Skathrel, Nyxiel, Hollow Archivist, Captain Redtide, Frostmaw, Vael Ashmourn, Cindermaw, Lich Queen, Vorzhaal. Each has phases (abilities, statuses, resist/weak, spawns, announce).
- Elites: `spawnEnemy(id, {elite:true})` = +30% HP, +15% damage, one of shield / haste / rally.
- Personalities (target choice only): Bloodthirsty = lowest HP, Hunter = casters first, Territorial = whoever hit it last.
- Stationary units (Phylactery) skip their turn. Lich Queen wards break when her phylacteries fall (`wardBroken`).
- Airborne: melee cannot attack or use skills on an airborne unit (Skathrel, Vorzhaal dive phase). The party AI skips such targets with melee units.
- New ops: pull (Drag), drain (heals caster 50% of damage), `@self` spawn (Rally), patch `slow`.
- Boss adds spawn 5 levels below the boss at 70% damage (fodder, not co-bosses).
- Boss single-target bolts became telegraphed Dark Lance / Ember Lance (cast 1, cd 1, scale 0.7); uncast bolts one-shot a party.

## Probe results (6-member balanced party at the boss's own level, N=12-16)
Gravelmaw 100%, Ignarax 100%, Chieftain 100%, Maelthra 100%, Skathrel 100% (long, ~35 rounds), Nyxiel ~69%, Hollow Archivist ~25%, Redtide ~92%, Frostmaw 100%, Vael ~25%, Cindermaw 100%, Lich Queen ~81%, Vorzhaal ~8%.
Classic-hard intent: late bosses are meant to be dangerous, but the Archivist, Vael and Vorzhaal are probably too hard for this auto-played party; a human with consumables and good skill choices should do better. Retune after playtesting.

## Known gaps
- Vorzhaal: when only one ranged hero survives, kiting plus root can stall for 150 rounds. Needs an enrage timer and a party AI that revives downed allies (the Cleric AI does not use revive yet).
- Personalities only change targeting, not movement.
- Per-boss reward tables and loot are not built.

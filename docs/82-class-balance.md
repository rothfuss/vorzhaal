# 82 - Class balance pass (warrior report)

Playtest: the warrior missed nearly every swing, his best skills sat on cooldown, and nothing told the player a plain attack was always available. `tools/class-probe.js` showed why: at level 5 a warrior needed ~10 swings to kill an equal-level orc, and casters ~60.

Changes
- **Weapon proficiency** (`WEAPON_MULT` in characters.js) scales every party weapon hit by class (warrior/paladin/spellblade 1.4, ranger 1.8, monk/cleric 2.0, rogue 3.0, bard 3.2, mage/druid 5). It applies to skills and basic attacks alike, so skills stay stronger than the basic swing. At-will damage per swing is now comparable across classes (about 7-12 at L5); the differences left are skills, spells, gear and matchup.
- **Accuracy**: party units get +5 to hit, plus +8 per consecutive miss (up to +24, reset on a hit).
- **Weapon traits** (`WEAPON_TRAITS` in items.js): sword +4 hit, axe +6% crit, mace and great ignore armor, dagger +8% crit, crossbow pierces 25%, spear +3 hit and reach, bow +3 hit, unarmed +4% crit. Shown on the Attack button.
- **Attack button**: always present in the skill bar (one foe in range attacks at once; otherwise click the target).
- **Enemy health** scaled to keep pace: regular x1.15, bosses x1.2 (`ENEMY_HP_SCALE`, `BOSS_HP_SCALE` in bestiary.js).

Results: boss probe (8 seeds) Vorzhaal 88%, Lich Queen 38%, Nyxiel 50%, Skathrel 88%; world-sim Greenmarch 8/8, Cinderholds 5/6, Skyreach 5/5.

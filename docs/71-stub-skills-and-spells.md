# 71 — Stub skills and spells made live (task #58)

21 of the 25 remaining stubs now have real effects.

## Skills
- **Caltrops / Trap Master**: `moveTrap` — traps can be relocated; Trap Master improves them.
- **Reshape**: free action (cd 3). The next spell can use a different shape for +1 MP.
- **Siphon**: enemies have no MP, so it delays the target's next ability cooldown and refunds MP to the caster.
- **Delayed Blast / Spell Echo**: `plant` queues a spell in `s.delayed`; it fires on a later round. Echo repeats at reduced power.
- **Spell Mirror**: the next spell aimed at the unit is reflected.
- **Martyr**: take damage meant for an ally.
- **Tempo**: grants an extra action budget to an ally.
- **Voice of Command**: charm. Flips the target's side, recorded as `charmedFrom`; bosses and allies resist. `checkEnd` counts charmed units by original side so charming the last enemy does not end the fight.
- **Quivering Palm**: delayed palm detonation (half damage on bosses).
- **Rebirth**: self-revive with no reagent.
- **Channel**: 50% of spell damage taken becomes MP.
- **Unleash**: a hit plus the last 3 stored damage spells (`u.stored`).

## Spells
Gate Step (teleport; rejects blocked tiles), Wall of Fire, Calm, Summon Elemental, Siren Call, Flame Strike (requires an imbue; `canCast` rejects otherwise), Elemental Weapon.

## Fixes
- Companion `upgradeUnit` was never applied in battle; `toUnit` now merges it.

## Still stubbed
- `weapon_drill`, `quick_hands` → task #59.
- `hold_the_line`, `deft_defense` → task #70 (zone of control).

## Inert passives made live (task #59, part 1)
Passive keys read through `pSum`/`pAny`/`pList`:
- **XP boosters** (`xpPct` + `xpKind`): Spell Study (spell schools), Lyric Memory (song), Mace Training, Rapier Wit, Staff Training, Blade Study, Weapon Drill (weapons). +25% use XP when the skill's school (spells) or the wielded weapon (skills) matches. Legend: +10% use XP for every living party member.
- **Arcane Focus**: tier 5-6 spells cast instantly.
- **Rite of Return**: Fallen revives come back with +30% HP. **Soul Anchor**: no Wound on revive. (Resurrect has no reagent in this game, so the doc 17 reagent rule is dropped.)
- **Steadfast**: +10% resistance to Fear and Curse. **Aura of Courage**: allies within 2 tiles cannot be Feared.
- **Sense Evil**: +10% damage to undead and demons. **Sure Foot**: `ignoreRough` (mud and shallow water cost 1).
- **Iron Hands**: +5% unarmed damage (no resistance-type model exists). **Light Casting**: tier 1-2 spells cost 1 less MP.
- **Track / Hawk Scout / Hundred Eyes**: scouting lowers overworld random encounters by 10% / 15% / 40% (summed over the party; `partyPassive`). **Herbalist**: herbs heal 50% more.

## Weapon mastery, field skills, camping, race skills (task #59, part 2)
Autonomous defaults, scoped down from doc 28:
- **Weapon mastery**: `rec.mastery[weapon]` = XP (2 per party hit, boosted by Weapon Drill and the XP-booster passives). Level 1-15 on the skill-XP curve (`masteryLevel`), fed into the existing `u.mastery` (+1 to-hit, +1% damage per level). The per-family evolutions at levels 5/10/15 are not built; the per-level bonuses are.
- **Field skills** (`src/engine/field.js`): Search, Lockpick, Persuade, Forage, stored in `rec.field`. The best living member makes the check; `chance = clamp(40 + 4 x level - difficulty, 5, 95)`; class head starts (rogue Lockpick +4, ranger Search/Forage +4, bard Persuade +4, druid Forage +4). Stats are not on records, so level stands in for the stat term.
  - Chests run a Lockpick check (`chest.lock`, default 8). A failure springs a trap (10% max HP to the picker) and the chest still opens.
  - Persuade: 5% off shop prices per 5 levels, max 15% (`priceOf`).
  - Search lowers camp ambush odds. Forage finds herbs when camping.
- **Camping**: key `c` on the overworld (not in towns or sites). Restores HP/MP; Wounds stay. Ambush `15 - 0.5 x Search + terrain + 5 per consecutive camp`, clamped 3-40%.
- **Race skills**: one passive per race granted in `toUnit` (`RACE_SKILL`): Human Quick Study (+10% use XP), Elf Keen Sight (+3 ranged to-hit), Dwarf Stonebound (+3% damage reduction), Halfling Slip Past (+2 evasion), Wildkin Sure-Footed (ignore rough terrain, 5% status resist). Fixed level-1 strength; no race-skill levelling.
- **Quick Hands** stays a stub by design: there is no item use in battle.
- Field-skill and race evolutions at 5/10/15 are not built.

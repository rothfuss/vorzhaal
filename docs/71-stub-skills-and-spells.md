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

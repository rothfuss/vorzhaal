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

# 55. M4b notes: cast times and tier 5-6 spells

Status: built (`spells.json` 78 entries, `combat.js`, `cast.js`, `tests/m4b.test.js`). Closes the M4b gap listed in doc 51.

## Cast times (doc 12 rule)
- A spell with `cast: 1` costs its MP and the action when declared, then **resolves at the start of the caster's next turn**, before poison and movement. `state.units[id].casting = {spell, cmd}` holds the pending cast (plain JSON, so it survives saves).
- Taking damage does **not** interrupt a cast (revised after play feedback: interruption by damage is annoying, D68). It is lost (MP spent, nothing happens) only if the caster is downed or gains stun, sleep or silence, which are deliberate enemy plays and give the counterplay. It **fizzles** if a single target has died (or, for a revive, is no longer down) by the time it lands.
- Burst and line spells are aimed at a tile at declaration, so enemies can walk out of Meteor. Spell range is checked only when declared.
- The canvas outlines the pending area (blue for the party, red for enemies) and marks the caster. The log reports begin, take effect, interrupted and fizzled.
- Party AI treats cast-time spells like any other; there is no safety check.

## The 21 spells
Costs are 22 MP (tier 5) and 32 MP (tier 6); every one has a cast time except Restore. Learned at level 20 / 25 (full casters) and level 23 for the hybrid tier 5 spells (Bard, Spellblade). Paladin and Ranger never get tier 5-6.
- **Mage:** Meteor (burst 2), Blizzard (burst 3 + slow), Disintegrate (single, bosses take half), Time Warp, Cataclysm (burst 3), Gravity Well (pulls 3 tiles to the center, damages and slows).
- **Cleric:** Resurrect, Restore (instant), Sanctuary Field, Soul Call, Divine Judgment (line 6; undead under 30% HP are banished), Mass Heal.
- **Druid:** Wildfire, Tidal Wave (cone 5 + push 2), Rebirth Tree, Storm of Ages, World Tree, Beast Lord.
- **Bard:** Ballad of Revival, Thunderous Chorus. **Spellblade:** Blade of the Fallen (pays half the caster's HP).

## New engine pieces
Cone shape; spell ops `reviveOne`, `pullCenter`, `zoneTick` (a lingering storm zone that hits at each round start, 3 ticks), `bossMult`, `undeadExecutePct`, heal `full`, revive `costHpPct`; `summon` with a list of animals; patches limited to some tiles; statuses `timewarp` and `sanctuary`; spell ops can now fall back to the shared skill ops.

## Decisions
| ID | Decision |
|---|---|
| D63 | Time Warp grants each ally a bonus action on their next turn after it lands (it resolves at the caster's next turn, so "this round" would miss allies who already acted). |
| D64 | The Fallen state does not exist yet, so Resurrect, Rebirth Tree, Ballad and Blade of the Fallen revive a **downed** ally (50 / 40 / 50 / 50% HP). Reagents, Wounds and Rite of Return are not modelled. |
| D65 | Soul Call revives allies within 4 tiles of the caster, not the whole party. |
| D66 | Storm of Ages is three ticks of 0.5x power each (1.5x total); Wildfire only ignites forest tiles ("spreads over forest or grass" is approximated by burning forest in the burst). |
| D68 | Damage never interrupts a cast. Counterplay is killing or controlling the caster, or moving out of the area. Supersedes the original damage-interrupt rule in doc 12. |
| D67 | The doc 12 note "tier 5 to 6 get a 25% bonus" is already inside the tier 5-6 damage table (55-75, 85-120), so no extra multiplier. |

## Not built
Counterspell and Disrupt (no enemy spells yet), enemy casters and their telegraphs (M9), cast-time evolutions, reagents, Fallen and Wounds. Skill XP for a resolved cast is credited from the resolve events.

## Check
282 tests pass. The equal-level probe is unchanged or better at L20 and L30 (the Mage party wins 100% of formations).

# 63 · Boss fixes (M14b)

## Findings
- Vorzhaal "stalled" for 150 rounds: a melee boss with abilities was treated as a caster and held 5 tiles away, never closing on survivors. Fixed in `ai.js`: only real spell-casters, or ability users with range > 1, kite.
- Healers now weight Raise by how long the ally has been Downed (+40 per round), so revives land inside the 3-round window.

## Enrage (D69)
From round 30 every enemy gains +15% damage per round past 30 (`ENRAGE_ROUND`, event `enrage`). No fight can stall forever.

## Retune (probe, 6 heroes at boss level)
| Boss | Change | Win rate |
|---|---|---|
| Nyxiel | dmg 2.2 → 1.8 | ~58% |
| Vael Ashmourn | dmg 1.7 → 0.8 | ~43% |
| Vorzhaal | HP ×10 → ×8, dmg 1.4 → 0.8; Call Brood 1 scion, cd 8, max 2 | ~38% |

Archivist unchanged (~75%). Final boss is meant to be hard with gear and consumables on top of the probe's issued kit.

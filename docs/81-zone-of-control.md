# 81 - Zone of control (task #70)

Rule (doc 01 §192): a step that leaves a tile adjacent to a living foe and lands on a tile not adjacent to that foe costs **+1 Step**. Several foes do not stack; the worst one applies.

- **Hold the Line** (Warrior, passive, tier 2): foes that leave *your* adjacency pay +2 instead of +1 (`zocPlus`).
- **Deft Defense** (Rogue, passive): your own ZOC penalty is reduced by 1 (`zocReduce`), so a rogue disengages free from ordinary foes, and pays +1 from a Hold-the-Line holder.
- Ignored by fliers (`wings`, `airborne`), `unstoppable`, and the `ignoreZoc` passive key. Teleports, Charge and other skill-driven moves are not `move` commands and so already ignore it.
- Implemented in `zocExtra(state, unit)` (combat.js); `reachable`/`findPath` take it as an `extra(x,y,nx,ny)` edge cost, so the UI highlight, click-to-move and the party and enemy AI all see the real cost.
- `quick_hands` remains the only stub (no in-battle items, by design).

Verification: `npm test` 426 pass; boss-probe and world-sim unchanged within noise (Greenmarch 6/6, Cinderholds 4/6).

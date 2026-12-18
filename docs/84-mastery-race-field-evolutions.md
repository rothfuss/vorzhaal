# 84 - Weapon, race and field skill evolutions (task #76)

Automatic tiers, no choices (the player's class skills keep the two-way evolutions).

- **Weapon mastery** (`wm_<weapon>_5/10/15` in skills.json, class `mastery`): granted by `toUnit` when the wielded family reaches mastery level 5, 10 and 15. Each family has its own flavor, e.g. sword (evasion, crit, armor-piercing crits), axe (crit, first-round damage), mace (armor, crits on weakened foes), bow and crossbow (accuracy and crit), unarmed (damage and evasion).
- **Race skills** (`<race skill>_5/10/15`): each racial passive gains a step at character levels 5, 10 and 15 (Quick Study +5% XP each, Keen Sight +2 ranged hit, Stonebound +2% damage reduction, Slip Past +1 evasion, Sure-Footed +5 status resist).
- **Field skills** (level thresholds checked in world.js): Lockpick 5 springs no trap on a failed pick; Search 10 shows hidden chests within 2 tiles; Forage 10 guarantees at least 2 herbs on a successful forage.
- Persuade keeps its 5%-per-5-levels discount (cap 15%).

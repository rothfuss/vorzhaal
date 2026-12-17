# 58 - M10: evolutions that change behavior (prototype notes)

Doc 26's five flagship spells now have their authored forms at levels 5, 10 and 15 (30 forms, picks stack, 8 builds each). Data: `evolutions.json` -> `spells`. Each form has `mods` (range, mp...) and an `fx` object; `spellFx(unit, id)` merges the chosen forms in level order and `runSpell` reads it.

| Spell | 5 | 10 | 15 |
|---|---|---|---|
| Magic Missile | Twin (2 darts, `target2` splits) / Seeking (+2 range) | Piercing (hits the enemy behind) / Swarm (+2 darts at 50%) | Storm (darts doubled, up to 3 targets) / Lance (one 2.2x hit, 25% Stun) |
| Heal | Soothing (cures bleed, poison) / Swift (-2 MP, +2 range) | Radiant (neighbours heal 50%) / Lasting (regen) | Revitalize (cure one, shield) / Life Surge (+50%, raises a Downed ally at 25%) |
| Thorn | Barbed (bleed 100%) / Thornlash (+2 range, pierce) | Entangling (root 1) / Poison (3 rounds) | Volley (5 thorns at random targets) / Heartroot (2x, drains 50%) |
| Lilt | Echoing (adjacent ally 50%) / Quick (+1 range, -1 MP) | Courage (+5 to-hit) / Haste (+1 Step) | Renewal (regen to allies within 2) / Reviving Verse (raise at 25%) |
| Fire Edge | Lasting (5 rounds) / Scorching (+20% fire, 25% burning) | Flame Reach (50% to the enemy behind) / Ember Trail (burning tile) | Inferno Blade (adjacent allies imbued) / Phoenix Edge (kill a burning enemy, heal 10%) |

Deviations: Seeking Missile only adds range (spells have no line-of-sight check yet). Ember Trail uses a 2-round ember patch under the target. Life Surge and Reviving Verse allow targeting a Downed ally via `canCast`.

Tests: `tests/m10.test.js` (10). Not done: level-20 capstones (need Breakthrough items), behavior forms for the showcase skills of doc 27 (they still use numeric forms), and AI use of `target2`.

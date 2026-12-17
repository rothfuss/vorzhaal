# 62 - M14: companion recruitment and dialogue (prototype notes)

## Built (doc 20)
- `src/data/companions.json`: all six companions (Brannoch, Sera Lightfoot, Elowen, Father Aldric, Kesh, Isolde) with class, race, personality, unique passive and personal-quest outline.
- Passives implemented (all six): Stonewall (20% less damage with no ally adjacent), Lucky Find (+15% gold), Old Magic (first spell of a battle is free), Last Rites (first Raise is free), Wild Ally (a wolf at battle start), Muse (adjacent allies regain 2% MP each round). Hidden-chest reveal for Sera and the personal-quest upgrades need chests and quests that do not exist yet.
- `src/engine/roster.js`: recruit at the party's average level with an auto-built kit (W35: cheapest buyable skills, a stand-in for authored builds), 6 active and 6 in reserve (12 total), swap and dismiss at towns, the Leader cannot leave. Reserve members earn half the XP share (W37) and are healed by the inn.
- `src/engine/dialogue.js` plus `src/data/dialogue/*.json`: nodes with choices, conditions (flag, not, gold), checks (best party attribute), effects (gold, flag, recruit). Persuasion failure always leads to a pay path, never a dead end (G6).
- Recruitment in the slice: Brannoch in Oakenford after Mossgrave is cleared (persuade on the best Wisdom in the party, or pay 50 gold); Sera in Briarwick (pay 80, or haggle to 40 on an Intelligence check). The other four have no home yet (regions 2 to 5).
- UI: "Talk to ..." in town menus, a Roster panel (to reserve, add to party, swap), recruit messages in the log.

## Rules logged
- W35 Companion kits are auto-built (cheapest buyable skills) until real builds are authored.
- W36 Companions are ordinary records (`companion` id) so they level, equip, get Wounds and Fall like anyone.
- W37 Reserve members earn half XP.

## Gaps
- Personal quests, banter, the Leader's Rally perk and loyalty are not built.
- Elowen, Aldric, Kesh and Isolde have no place in the world yet.
- No dismissal flavor (they "wait at the inn"), and the Roster panel allows changes only while standing in a town.

Tests: `tests/m14.test.js` (10).

# 78 — Full-campaign balance and economy pass (task #68)

## Headless clear rates (tools/world-sim.js, party of six, auto-play)
| Stretch | Command | Result |
|---|---|---|
| Greenmarch + Veyrun | `RETRY=2 VEY=1 N=6` | 4/6 |
| Cinderholds (Act 3) | `FROM=3 ACT=3 N=6` | 4/6 |
| Skyreach (Act 4) | `FROM=4 ACT=4 N=5` | 3/5 |
| Ashenmoor (Act 5) | `FROM=5 ACT=5 N=5` | 4/5 |
| Drownlight + four islands | `FROM=6 ACT=6 N=2` | 1/2 |
| Hollow Deep + Vorzhaal | `RETRY=3 FROM=7 ACT=7 N=3` | 2/3 |
The auto-player never retreats or retries (except with `RETRY`), so a real player should clear more often than these rates. A run that loses once is simply a failed run in the sim.

## Boss tuning done across tasks
Skathrel (Airborne 99 to 4 rounds, dmg 2.2 to 1.1), Lich Queen (dmg 1.6 to 1.0, lagoon arena), Vorzhaal (relics strip gimmicks), earlier: Nyxiel, Vael, Vorzhaal, Maelthra.

## Economy
- Late-game gold was piling up (15k-37k at the end). New sinks: skill potions repriced to 150 / 600 / 2500 gold (greater needs a shop level 10+ town, grand level 20+), Training Tomes (400 gold, +300 weapon-mastery XP, shop level 8+), Field Manuals (100 gold, +200 field XP), plus existing sinks: temple raises, promotion fees (100 gold x level), Breakthrough stones (1500), the ship repair (800).
- No re-balancing of loot drops was done.

## Known weak points (see DECISION-QUEUE)
D4 (fliers), D5 (necromancers), D8 (Lich Queen as a wall), D7 (gold).

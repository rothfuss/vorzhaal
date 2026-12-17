# 48. Greenmarch Level Design: the First Hour (DRAFT 1)

Region 1 designed beat by beat for a new player. Targets: **first fight within 3 minutes**, **first level-up within 15**, **first skill purchase within 20**, **first boss by about 3 to 4 hours** of normal play (45 fights, section 5). Systems introduced one at a time; no tutorial wall of text (doc 44 section 7).

## 1. Overworld map (Greenmarch, 32 x 24 tiles, schematic)

```
 ^ north: the pass to Veyrun Delta (blocked: Old Bridge)
 
  F F F F . . . . . . . . . . . . . . . . . . . . . . . . . . . .
  F W W W F . . . . . . . . . . ~ ~ ~ ~ . . . . . . . . . . . .
  F W K W F . . . . . . . . . . ~ r r ~ . . . . . . . . . . . .
  F W W W F . . . . m m . . . . ~ r B ~ . . . . . . . . . . . .   W Whisperwood, K Druid grove
  F F . F F . . . m M M m . . . . ~ ~ ~ . . . . . . . . . . . .   M Mossgrave Mines, m hills
  . . . . . . . . . m m . . . . . . . . . . . . . . . . . . . .   B Gravelmaw's Roost, r ruins
  . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .
  . Br . . . . . . . . . . . . . . . . O====. . . . . . . . . .   Br Briarwick, O Oakenford
  . . . . . . . . . . . . . . . . . . . = . . . . . . . . . . .   = the Old Bridge (broken)
  . . H . . . . . . . . . . . . . . . . . . . . . . . . . . . .   H Hearthmoor
  . . D . . . . . . . . . . . . . . . . . . . . . . . . . . . .   D Dawnwatch (farm) on the hill, Hollow Barrow beneath
```

Roads: Hearthmoor to Oakenford (main road, 14 tiles), Oakenford to Whisperwood (north-west), Oakenford to Mossgrave (north), Hearthmoor to Briarwick (short west road). Roamer routes follow roads (they are visible and chase only within 3 tiles; doc 41 section 4.3).

## 2. The first hour, beat by beat

| Min | Beat | What happens | System taught |
|---|---|---|---|
| 0 | **Creation** | Name the Leader and 3 members (race, class, 5 attributes); pick a portrait. Defaults offered ("Quick start": a balanced party) so players can skip. | Party, classes |
| 3 | **Prologue raid** | Dawnwatch at dusk. Scripted fight: 3 Cinderbrand Cultists (L1, weak) vs the party, Old Maren helping. Win, Maren dies and gives the signet. | Move, attack, Step and action, victory |
| 6 | **Free signature skills** | Each member shows the free signature skill on their sheet; first called shot prompt on a cultist's head. | Skills bar, called shots |
| 8 | **Hearthmoor** | Walk down the hill. Tobin Reed (inn): rest is free here, rumor about rats. Notice board lists S101 and S106. | Towns, inn, journal |
| 12 | **Hollow Barrow** | Entrance beneath Dawnwatch. 4 rooms: rats (4 to 6), a loose stone (Search prompt), a trapped chest (disarm prompt), skeleton guard (rare). Camp prompt at the dead end (Safe). | Dungeons, field skills, camp |
| 17 | **First level-up** | Level 2 needs 40 XP; the prologue fight plus the Barrow's 5 fights (about 6.7 XP per member per group of rats) reach it. | XP, level-up screen |
| 18 | **First skill reveal** | A skill is revealed, 1 SP in hand: buy a tier-1 skill (tier 1 costs 1 SP). | Skill shop |
| 20 | **First roamer** | On the road to Oakenford a Wolf pack is visible 6 tiles away; the first player-chosen fight. Fleeing is allowed (prompt). | Overworld, roamers, fleeing |
| 35 | **Oakenford** | Reeve Halwyn: M01 and the Warrior quest. Brother Cael: shrine. Smith: first T1 buy. Guild board with S103 and S104. Brannoch is in the inn, gloomy about the cave-in (recruits at Mossgrave clear). | Shops, quests, bounty board |
| 45 | **Whisperwood edge** | First darkness (torches: Light consumable), goblin archers, first Lockpick chest. | Darkness, Lockpick |
| 60 | **Midpoint** | About L2 reached. Party has seen: fights, called shots, skills, shop, journal, camp, dialogue check, a locked door. | Done |

**Teaching rules:** a prompt appears only the first time an action is possible; each one is dismissible and can be re-read from the Help menu. No more than one prompt per two minutes.

## 3. Dungeon layouts (room graphs)

**Hollow Barrow (L1, 4 rooms):** `Entry -> Rat Hall -> (secret door) Burial Alcove -> Guard Crypt`. One trap (poison dart, Search reveals), one chest (Lockpick 40% start), dead end is a Safe camp.

**Whisperwood (L2, 6 rooms):** `Edge -> Goblin Camp -> Fork`. Fork left to the **Druid Grove** (puzzle: three standing stones to turn; reward: Druid class hall access) and right to **Poachers' Glade** (fight, key). Key opens `Hollow Oak` (loot). Darkness in the grove.

**Mossgrave Mines (L3, 8 rooms):** `Gate -> Foreman's Hall -> flooded shaft (lever: drain) -> Collapsed Gallery -> Goblin Warren -> Shaman's Throne`. Key `Brass Key` from the Shaman unlocks the **Roost Door**. Brannoch joins when the cave-in is cleared (scripted choice: persuade him, or pay 50 gold; both lead to success).

**Gravelmaw's Roost (L3, 3 rooms):** `Approach (2 Rootling groups) -> Plated Cavern (boss part 1) -> Exposed Heart (boss part 2)`. No retreat after the first plate falls (UI marks "No retreat").

## 4. Roaming and fixed encounter tables

| Zone | Roamers | Level | Elite? |
|---|---|---|---|
| Hearthmoor to Oakenford road | Rats, Wolves, bandits (thugs and archers) | 1 to 2 | No |
| Oakenford fields | Wolves, bandits | 2 | No |
| Whisperwood | Goblin Raiders, Archers, Wolves, Shaman (late) | 2 to 3 | 1 elite (Goblin Warchief, L3) |
| Mossgrave | Goblins, Shamans, Rootlings, Cinderbrand Cultists | 3 | No |
| Roost approach | Rootling swarms, cultists | 3 | 1 (Cult Sergeant) |

**Formation use:** early fights use formations 1, 2, 9 (doc 13 section 4). The **Healer's Guard** (6) appears first at Mossgrave to teach priority targets.

## 5. Fight budget breakdown (about 45)

| Source | Fights |
|---|---|
| Prologue and tutorial | 2 |
| Hollow Barrow | 5 |
| Road and fields roamers (initial, with respawn) | 8 |
| Whisperwood | 9 |
| Mossgrave | 11 |
| Roost | 4 |
| Side quests and bounties | 6 |
| **Total** | **45** |

XP check (doc 14, computed): XP to reach the next level is `round(100 x L^1.6 x early(L))`: **40** (L1 to 2), **141** (L2 to 3), **309** (L3 to 4). Enemy XP is `round(5 x L^1.5)` = 5, 14, 26 for L1, L2, L3, and each participant gets total / 3. A group of 4 at L1 is 20 XP total, so about 6.7 per member; at L2 about 19; at L3 about 35.

## 6. XP reconciliation

| Step | XP needed | Fights of a 4-enemy group at the band's level |
|---|---|---|
| L1 to L2 | 40 | about 6 |
| L2 to L3 | 141 | about 7.5 |
| L3 to L4 | 309 | about 9 |
| **Total to L4** | **490** | **about 23** |

So the formulas reach level 4 in about 23 group fights, roughly half the 45-fight budget. That leaves slack for the unevenness of real play (fleeing, mixed groups, partial XP) but means a thorough player will be **level 4 before facing Gravelmaw (L3)**, which is intended: the first boss should feel winnable. Recommended defaults (autonomous, logged as W23): the scripted +60 XP is **dropped** (the first levels are already fast); quests award XP equal to 3 fights; bosses award 10 fights' worth. Delta then begins at levels 4 to 5, one level above doc 42's nominal 4 to 6 start, which is fine. The simulator (M7b) should confirm and, if needed, trim the budget to about 35 fights per region for regions 1 and 2.

## 7. Open points

1. No scripted XP bonus (dropped in section 6).
2. Brannoch's joining requires a persuade or 50 gold; failure leads to gold, never to a dead end (G6 rule).
3. Whisperwood's Druid grove puzzle needs a UI for rotating stones; cheaper alternative: choose the right order from a dialogue.

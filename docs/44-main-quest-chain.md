# 44. Main Quest Chain, Bosses and Pacing (DRAFT 1)

## 1. Structure: five acts plus the finale

| Act | Levels | Beat summary |
|---|---|---|
| **Prologue** | 1 | A cult raid on Hearthmoor. The Leader's farmstead is burned or threatened; a dying Warden-keeper gives the **Wardens' signet** and says the first seal "spoke your name". Tutorial dungeon: Hollow Barrow. |
| **Act 1: Greenmarch** | 1 to 3 | Gather allies (Brannoch). Clear Whisperwood and Mossgrave. Defeat **Gravelmaw**. Take the **Aegis of Roots**. The Old Bridge opens. |
| **Act 2: Veyrun Delta** | 4 to 6 | Reedhaven asks for help. Find Sera. Uncover the cult's plan in Fenwick. Clear Serpent's Reach, win the Dwarf Warrant, defeat **Maelthra**. Take the **Tideglass Chalice**. |
| **Act 3: Cinderholds** | 7 to 9 | Karak Dun is under siege. Brannoch's hold. Magma Caverns and the Ember Spire. Defeat **Ignarax**. Take **Emberbrand**. Dwarves rebuild the Skybridge. |
| **Act 4: Skyreach** | 10 to 12 | The Wildkin are scattered by storms. Elowen's tower. Thunder Cairns. Defeat **Skathrel**. Take the **Stormcaller's Horn**. The Elves open the Moor Gate. |
| **Act 5: Ashenmoor** | 13 to 15 | Revelation: the five relics together are the key to the Hollow Deep. Aldric's cathedral. Defeat **Nyxiel**. Take the **Veilbound Lantern**. Free the **Dawnrider** (ship quest, section 4). |
| **Act 6: The Seas** | 15 to 25 | Four islands in any order after the first (Aelindor). Gather charts, companions, trainers, stones. The Cinder Crown's High Priest on Thalassar holds the **Ashen Key**. |
| **Finale** | 25 to 30 | Return to Hearthmoor. Open the first seal. The Hollow Deep (3 layers). **Vorzhaal.** |

**Pacing rule:** every act ends with a boss, a relic, and a *new capability on the overworld* (a new region, a new vehicle). The player always knows the next step from the **Journal** (doc 44 section 6).

## 2. Boss sheet sketches (five generals)

Format follows the doc 13 boss framework (phases, telegraphs, adds). Numbers will come from the simulator.

| General | L | Arena | Mechanic | Phases | Adds |
|---|---|---|---|---|---|
| **Gravelmaw** | 3 | Cavern roost (Earth tiles) | Stone plates absorb damage; each plate has HP; "Quake" telegraphed 2 tile radius | 1: plated, 2: plates gone, enraged slam | 2 Rootlings per phase |
| **Maelthra** | 6 | Lagoon (water tiles rise each 2 rounds) | Submerge to dodge; resurface with a tail sweep | 1: normal, 2: flooded (movement penalty), 3: whirlpool pulls a unit | Marsh Serpents |
| **Ignarax** | 9 | Crucible (lava spread) | Lava spreads 1 tile per round from the edges; heart exposed when he breathes | 1: normal, 2: lava, 3: enrage at 30% (double breath, shorter telegraph) | Magma Imps |
| **Skathrel** | 12 | Eyrie ledges with chasm tiles | Flies out of reach; dive attack telegraphed; Entangle/net "pins" it | 1: perched, 2: airborne, 3: storm (lightning strikes marked tiles) | Storm Hawks |
| **Nyxiel** | 15 | Mirror Hall | Creates spectral copies of party members that mimic last action; real wraith hides among the copies | 1: copies, 2: invisibility toggles, 3: drain | Banshees |

Each general drops: the **Relic**, a **Heart fragment** (crafting-style reward: 2 Breakthrough-adjacent consumables), gold and a unique weapon of the region's tier.

## 3. Relics and their overworld use (small perks, flavor)

| Relic | Overworld use | Mechanic |
|---|---|---|
| Aegis of Roots | **Rootsense**: reveals hidden chests in Greenmarch and shows safe camps | Map overlay |
| Tideglass Chalice | **Calm waters**: ship safe from storms; purifies water in swamps | Minor |
| Emberbrand | **Lights dark rooms** permanently inside dungeons | Light |
| Stormcaller's Horn | **Summon wind**: fast-travel to any visited town **once per day** (Recall style, limited) | Travel |
| Veilbound Lantern | **See the unseen**: reveals secret doors in a short radius | Search aid |

*Fast travel:* Recall spell (doc 12) and the Horn are the only fast travel; everything else is on foot or ship.

## 4. The ship quest (end of Act 5)

1. Silverveil's elders tell of the **Dawnrider**, the Wardens' flagship, sunk in Drownlight Harbor when the Pale Kingdom fell.
2. With the Veilbound Lantern, the ghost harbor becomes visible. A **ghost crew** of Spirit enemies (Wraith, Banshee, Hollow Knight) holds the dock. One fixed encounter series (4 fights).
3. Quartermaster **Captain Ysolde Marrow** (ghost, friendly after the fights) hands the helm to the Leader (the Wardens' bloodline).
4. The Shipwright (Saltmere) repairs it (pay gold, a scene). The ship appears at Saltmere and Drownlight.
5. The first chart (Starlit) is the reward from the Elf elders for freeing their dead.

## 5. Companion recruitment placement

| Companion | Where | Level | Personal quest ends |
|---|---|---|---|
| Brannoch | Oakenford | 3 | Hammerfall Hold (R3) |
| Sera Lightfoot | Fenwick | 5 | Fenwick Undercellars (R2) |
| Elowen | Tower of Mists (R4) | 12 | Same tower (the spellbook) |
| Father Aldric | Wailing Cathedral (R5) | 14 | Same cathedral |
| Kesh | Aelindor | 18 | The Withered Grove poachers |
| Isolde | Black Harbor | 20 | The Queen's court rivalry |

Only 2 companions at once (Q2). Recruits can be dismissed and recruited again at the town they joined from. Companions that are not in the party sit at the **Inn** (G3 default) and can be recalled; a short **interlude** (two lines) triggers when you walk by at a milestone.

## 6. Quest, dialogue and journal system (G3 default)

- **Journal:** three tabs: **Main**, **Side**, **Notes**. The Main tab always shows "Next step" in one sentence plus the **map marker**.
- **Dialogue:** keyword-less, choice-based nodes (max 3 choices). Field Skill checks appear as tagged choices, e.g. *[Persuade 62%]*. A failure never dead-ends (doc 28).
- **Quests:** data files (`quests/*.json`) with steps, conditions, rewards; flags stored in the save.
- **Bounty board:** repeatable fights per town (low reward) to catch up levels.

## 7. Tutorial (G4 default)

The Hollow Barrow doubles as the tutorial: step-prompted hints on first move, first fight (basics), first called shot, first skill purchase (at L2: shop reveals), first Search, first camp (Dawnwatch). Hints can be turned off. About 12 prompts, each a one-line box.

## 8. Economy pass (G8 default)

| Item | Draft |
|---|---|
| Gold at region start | Roughly 300 to 500 gold per region in loot and rewards (T1 sword about 60 gold; T5 about 1,500). Doc 16's price table stays authoritative; this doc only sets income. |
| Temple Raise | 100 gold x level (R2 onward). Shrine in R1: 50 gold. |
| Inn | 5 gold x level (no fatigue; heals HP and MP; inn is safe camp). |
| Ship upgrades | 500 to 4,000 gold. |
| Sinks | Raise, repairs of gear (none; no durability), skill books, potions, ship, trainers (fee for promotion trials). |
*To be validated by the simulator (doc 23, M7b).*

## 9. Endgame detail: the return to Hearthmoor

Players return with the ship to Saltmere, then walk back across all five regions (with the Horn's fast travel). In Hearthmoor, the cult has torn up the well. **Last resting scene:** companions speak to the Leader; the party crosses the well into the Hollow Deep. The Wardens' signet opens the seal; the five relics each fill a socket (a short cutscene).

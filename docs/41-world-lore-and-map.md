# 41. World Lore, Map and Travel (DRAFT 1)

*First draft for review. Everything here is a default chosen by the designer-AI from decisions W1 to W12 in `40-world-building.md`. Names are placeholders and cheap to change. Mark anything you dislike and it gets rewritten.*

## 1. The world in one paragraph

The world of **Aurelis** is young by dragon reckoning. Ages ago **Vorzhaal, the Wyrm Sovereign** (the Dragon God King) tried to melt the world into his hoard. Five mortal heroes, the **Wardens**, bound him beneath the earth using five relics, one per element, and sank his prison into the **Underworld** (the Hollow Deep). The Wardens' descendants forgot. Now the seals have cracked from within, Vorzhaal stirs, and his power has split into **five elemental Wyrm Generals** who each took a region of the continent **Thalmark**. A cult, the **Order of the Cinder Crown**, serves him and hunts the Wardens' bloodline. The Leader is the last known heir of the Wardens. The goal is to conquer the king, not to re-seal him.

## 2. Key names

| Thing | Name | Notes |
|---|---|---|
| World | **Aurelis** | Rarely said in dialogue; people say "the realm". |
| Starting continent | **Thalmark** | Five regions, roads and passes. |
| Dragon God King | **Vorzhaal, the Wyrm Sovereign** | Final boss, underworld layer 3. |
| Old heroes | **The Five Wardens** | One per element. Their relics are the reward for each general. |
| Cult | **The Order of the Cinder Crown** | "Cinderbrands". Cultists wear a brand on the palm. |
| Underworld | **The Hollow Deep** | Three layers (doc 43). |
| Leader's holding | **Dawnwatch**, a farmstead above Hearthmoor | The first seal is under its well (see 4.1). |
| Capital-less realm | Thalmark has no king | The old crown fell with the Pale Kingdom (Spirit region). Towns are ruled by reeves, chiefs, thanes and abbots. This keeps politics out of the way. |

## 3. The five Wyrm Generals and relics

| # | Region | General | Heart (boss mechanic hook) | Relic (reward) | Relic's use in the final fight |
|---|---|---|---|---|---|
| 1 | Earth, Greenmarch | **Gravelmaw the Rootwyrm** | Heart of Stone: boss has armor plates that crumble, each destroyed plate exposes the Heart | **Aegis of Roots** (shield) | Removes Vorzhaal's damage reduction phase |
| 2 | Water, Veyrun Delta | **Maelthra the Tidewyrm** | Heart of Tides: floods the map, shifting water tiles | **Tideglass Chalice** | Cleanses Vorzhaal's regeneration |
| 3 | Fire, Cinderholds | **Ignarax the Cinder Wyrm** | Heart of Embers: lava tiles spread, enrage at 30% | **Emberbrand** (sword) | Breaks his fire immunity |
| 4 | Air, Skyreach | **Skathrel the Stormwyrm** | Heart of Storm: flies, strikes from above, dives | **Stormcaller's Horn** | Grounds him (ends flight phase) |
| 5 | Spirit, Ashenmoor | **Nyxiel the Wraithwyrm** | Heart of Echoes: spectral copies of party members | **Veilbound Lantern** | Reveals his true body (ends illusion phase) |

Relic powers on the overworld are small and flavorful (reveal secret paths, calm water, light dark rooms, and so on) so each feels earned before the finale. Details in doc 44.

**Final fight design note:** Vorzhaal is a five-phase boss. Each relic the party carries removes one phase gimmick above. If the party skipped none, the fight is the intended "hard but fair". This also rewards completing every region.

## 4. Continent layout

### 4.1 Regions on the map (schematic, north is up)

```
        ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~
      ~  [4 SKYREACH]  /\ /\ /\    [5 ASHENMOOR]      ~
     ~   Windroost  Aerie Gate     Silverveil    ~~ ~
    ~    Thunder Cairns  \          Last Chapel   Drownlight
    ~    Tempest Spire    \ pass     Pale Citadel    Harbor ~
    ~          |           \          /               ~
    ~     sky-bridge ------- [3 CINDERHOLDS]          ~
    ~                       Karak Dun  Ashfall        ~
    ~                       Hammerfall Hold           ~
    ~                          |   mountain pass      ~
    ~   [1 GREENMARCH]---------+---[2 VEYRUN DELTA]   ~
    ~   Hearthmoor  Oakenford     Reedhaven  Fenwick  ~
    ~   Whisperwood  Briarwick    Saltmere  (coast)   ~
      ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~
```

The route is deliberately **linear with side loops**: 1 to 2 to 3 to 4 to 5. Once a region is cleared its passes stay open so the player can go back (to sell, train, take class quests, recruit companions).

### 4.2 Travel and passes

| Link | How it opens | Gate type |
|---|---|---|
| Greenmarch to Delta | The **Old Bridge of Oakenford** is held by Gravelmaw's brood; defeat Gravelmaw | Story (boss) |
| Delta to Cinderholds | **Dwarf Pass Warrant** from the Reedhaven Reeve after clearing the Serpent's Reach | Key item |
| Cinderholds to Skyreach | The **Skybridge** is broken; Wildkin rebuild it after Ignarax falls | Story (boss) |
| Skyreach to Ashenmoor | The **Moor Gate** opens to the **Veilbound Lantern**-bearer; the Elves hold the key | Key item + story |
| Ashenmoor to the sea | The **Dawnrider** (the Wardens' flagship) at Drownlight Harbor | Ship quest (doc 44) |

Soft barriers: a path blocked by a very hard visible enemy (an "elite sentinel") hints that the area is above the party's level. No invisible walls.

### 4.3 Overworld rules (G2 default)

- Party icon moves one tile per move. Terrain costs: road 1, grass 1, forest 2 "map moves" of food/light timers (no fatigue), hills 2, mountain pass 2, swamp 2 (poison fog), sand 1, water impassable on foot.
- **Visible roaming encounters** (G2): each region has 6 to 10 roaming groups drawn as icons. They notice the party within 3 tiles, chase at speed 1, lose interest after 6 tiles. Fleeing a roamer = outrunning it. Groups scale to the region band (plus or minus 1).
- **Respawn (G1 default):** roamers respawn when the party **enters the region from outside** or after **200 map moves**, whichever comes first, up to **50% of the original** population (so back-tracking is safe-ish but never empty). **Dungeon monsters never respawn** except in the Underworld. **Bosses never respawn.**
- **Fixed encounters** are marked on the map with a distinct icon so the player can choose them.
- **Safe zones:** towns, shrines and cleared camp spots. Camping outside follows doc 28 (ambush chance about 15% plus modifiers).

## 5. The ship system (new; W3, W4)

| Aspect | Draft |
|---|---|
| Obtaining | **The Dawnrider**, the Wardens' flagship. Earned at the end of region 5 (doc 44). Levels 15 or higher. |
| Movement | Sea map is the same tile style as the overworld: 1 tile per move, water tiles only, docks at ports and coves. Wind direction is not simulated (keep it simple). |
| Sea encounters | Visible **sea monsters and pirate sails** (roamers), same chase rule as land. Fight on a special **deck map** (11x11, ship tiles, water edges; doc 21 addendum) or **boarding map**. Falling off the ship is not a thing; "push" moves a unit to the adjacent water tile = Downed with 1 turn to climb back. |
| Zones | The sea is divided into **safe waters** (near the continent), **four named seas** (one per island) and the **Dead Calm** (the underworld entrance sea). Entering a sea requires its **chart** (key item). Without the chart the ship simply "will not find the way" (a message, not death). |
| Upgrades | **Hull** (HP of ship, unused if no ship combat), **Sails** (faster), **Lantern** (see farther), **Ram** (kills small sea roamers on contact for no XP). Three tiers each bought from the **Shipwright** (Saltmere, then Black Harbor). The ship does not fight directly. Upgrades exist for flavor and for avoiding fights. Cut-able if scope tightens. |
| Crew | Auto. Named quartermaster NPC gives hints (flavor). |
| Companions on ship | Camp rules apply: sleeping on board is safe in port, risky at sea. |

## 6. Tone and style guide

- High fantasy: sweeping, hopeful, a little archaic, a little cozy in towns, dread in dungeons. Ultima III tone (earnest, direct) plus Final Fantasy imagery (crystals, airships replaced by one ship).
- NPC text is short: two to four lines per node. Names of NPCs recur so players feel a world.
- Humor is dry and light (Brannoch, Sera). The cult is truly menacing but not gory.
- Naming conventions: Greenmarch (English pastoral), Veyrun (Halfling, soft), Cinderholds (Dwarven, hard consonants), Skyreach (Wildkin, wind words), Ashenmoor and Silverveil (Elven, sorrowful). Islands: each with its own language flavor.

## 7. Races and homelands (W10 made concrete)

| Race | Homeland | Seat | Where to find them mixed in |
|---|---|---|---|
| Human | Greenmarch | Oakenford | Everywhere; the cult recruits among them |
| Halfling | Veyrun Delta | Reedhaven | Traders in every inn |
| Dwarf | Cinderholds | Karak Dun | Smiths and miners in mountain towns |
| Wildkin | Skyreach | Windroost | Bridge-wardens, sky-guides and healers on roads |
| Elf | Ashenmoor | Silverveil | Scholars and wardens of the dead |

**Wildkin (revised, W27):** feather- and fur-folk of the highlands (cosmetic choice at creation: bird-kin or fox-kin). Mechanically the race for steady, WIS/VIT builds (Cleric, Druid, Paladin) and for terrain: they keep their footing on ice, bridges, ledges and ship decks, and cannot be shoved into hazards. In the story they are the only people who remember how the Skybridge was built, and the Stormcaller's Horn is their heirloom. Their sprite work still needs a pass.

## 8. Faiths and factions (kept to four)

| Faction | Role | Where |
|---|---|---|
| **The Dawn Church** | Temples, resurrection, clerics; kind but understaffed | Every temple town |
| **The Reeves' League** | Local lawkeepers; bounty board; Rally echoes their muster-call | Greenmarch to Delta |
| **The Stonebound** | Dwarven smiths and guard; trainers and gear | Cinderholds |
| **The Order of the Cinder Crown** | The enemy cult | Hidden bases in every region, ending with the Drowned city |

Thieves' guild (Fenwick) and Pirate Queen's court (Black Harbor) appear as local factions in docs 42 and 43.

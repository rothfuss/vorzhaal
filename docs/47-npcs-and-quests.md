# 47. NPC Roster, Quest Catalog and Data Format (DRAFT 1)

Builds on docs 42 to 45. Quest IDs are stable keys for the save file (`flags`). Rewards use level-appropriate scaling: **XP reward = 3 x the enemy XP of one region fight**, gold = region income x 0.15 (doc 44 section 8), items per doc 16 tiers.

## 1. Key NPCs (about 4 per town; names are placeholders)

| Region | Town | NPC | Role | One-line hook |
|---|---|---|---|---|
| 1 | Hearthmoor | **Old Maren** | Dawnwatch keeper (dies in the prologue) | Gives the Wardens' signet |
| 1 | Hearthmoor | **Tobin Reed** | Innkeeper | Rumors; rat cellar |
| 1 | Oakenford | **Reeve Halwyn** | Reeves' League captain | Warrior quest; bridge status |
| 1 | Oakenford | **Brother Cael** | Dawn Church priest | Paladin hall; the shrine's history |
| 1 | Briarwick | **Wenna Thistle** | Herbalist | Missing child; druid link |
| 2 | Reedhaven | **Reeve Pippa Underbough** | Halfling leader | Dwarf Warrant; festival |
| 2 | Reedhaven | **Master Tam Lutewright** | Conservatory head | Bard hall |
| 2 | Fenwick | **Guildmistress Vess** | Thieves' Guild | Rogue quest |
| 2 | Saltmere | **Old Garrick** | Shipwright | Waits for the Dawnrider |
| 3 | Karak Dun | **Thane Hrodgar** | Dwarf ruler | Siege; arena |
| 3 | Karak Dun | **Veldra Ironbrow** | Arena marshal | Spellblade duel; ranked fights |
| 3 | Ashfall | **Foreman Dolf** | Mine boss | Mine rescue |
| 4 | Windroost | **Elder Aurelian** | Wildkin leader | Skybridge; Kesh lore |
| 4 | Windroost | **Abbot Sennen** | Mountain Abbot | Monk quest; Body trainer; Ice Compass later |
| 4 | Aerie Gate | **Captain Brann Holt** | Old Guard captain | Guard trainer |
| 4 | Gale's Rest | **Piper Lark** | Wandering minstrel | Song trainer |
| 5 | Silverveil | **Archon Ithiriel** | Elf elder | Moor Gate; Starlit Chart |
| 5 | Lantern Hollow | **Hermit Orrin** | Nature trainer | Marsh trial |
| 5 | Last Chapel | **Abbess Maraline** | Divine trainer; Cleric hall | Defiled shrine |
| 5 | Drownlight | **Captain Ysolde Marrow** | Dawnrider's ghost captain | Ship quest |
| Isl. | Sundrop Landing | **Maelis the Gray** | Arcane trainer | Star Library |
| Isl. | Black Harbor | **Queen Sable Finn** | Pirate Queen | Pearl of Breath; Isolde |
| Isl. | Frostholm | **Forge-Mother Hild** | Flame trainer | Lava trial |
| Isl. | Pearlgate | **Merchant Oss** | Curio trader | Rare stock |
| Deep | Warden's Echo | **The Echo of Alis** | Last Warden's memory | Final stone shop; lore |

**Recurring cameos (so the world feels small):** Tobin Reed's cousin keeps inns in Fenwick and Black Harbor; Captain Holt knew Old Maren; Piper Lark is seen again in Black Harbor.

## 2. Main quest catalog

| ID | Name | Region | Steps | Reward |
|---|---|---|---|---|
| M00 | **The Burning Well** | 1 | Survive the raid; Old Maren gives the signet; clear Hollow Barrow | Signet, tutorial gear, start of Journal |
| M01 | **The Roots Run Deep** | 1 | Clear Whisperwood and Mossgrave; recruit Brannoch; defeat Gravelmaw | Aegis of Roots, bridge opens |
| M02 | **Tides and Lies** | 2 | Meet Reeve Pippa; expose the cult in Fenwick; clear Serpent's Reach; get the Warrant; defeat Maelthra | Tideglass Chalice |
| M03 | **Hearth of the Mountain** | 3 | Reach Karak Dun; break the siege; Hammerfall Hold; Ember Spire; defeat Ignarax | Emberbrand; Skybridge rebuilt |
| M04 | **The Storm Roads** | 4 | Aid Windroost; Thunder Cairns; Tower of Mists; defeat Skathrel | Stormcaller's Horn |
| M05 | **The Pale Kingdom** | 5 | Open the Moor Gate (Lantern pending); Barrows; Wailing Cathedral; Pale Citadel; defeat Nyxiel | Veilbound Lantern |
| M06 | **The Flagship** | 5 | Free the ghost harbor (4 fights); speak to Marrow; repair at Saltmere | The Dawnrider; Starlit Chart |
| M07 | **The Star-Lost Isle** | Aelindor | Land; clear Star Library and Grove; defeat the Archivist | Stone 1; Kesh; trainer |
| M08 | **A Pirate's Bargain** | Cays | Meet the Queen; Sunken Armory; Skull Rock; defeat Redtide | Stone 2; Pearl of Breath; Isolde |
| M09 | **The White Hall** | Hrimgard | Land; Glacier Halls; Wyrmrest Barrow; defeat Frostmaw | Stone 3; Ice Compass use; Warden's last words |
| M10 | **Under the Waves** | Thalassar | Dive; Sunken Forum; Cinder Reliquary; defeat Vael | Ashen Key; Stone 4 |
| M11 | **Return to the Well** | 1 / Deep | Sail home; defend Hearthmoor; open the first seal with five relics | Entry to the Hollow Deep |
| M12 | **The Hollow Deep** | Deep | Three layers; bosses; relic doors | Access to Vorzhaal |
| M13 | **The Wyrm Sovereign** | Deep | Defeat Vorzhaal | Ending |

M07 to M10 can be done in any order after M07 (the Starlit Chart leads first to Aelindor; the Smuggler's Chart comes from Sera or the Guild once M07 is done; Ice Compass from Abbot Sennen once the Dawnrider exists; Pearl of Breath only after M08).

## 3. Class quests (doc 29 section 4; one per class; each is 2 to 3 fights plus a field-skill choice)

| ID | Class | Giver | Steps | Reward |
|---|---|---|---|---|
| C-WAR | Warrior | Reeve Halwyn | Hold the bridge approach against 3 waves (no escape) | Class skill book (doc 29 section 5) plus a unique item |
| C-ROG | Rogue | Guildmistress Vess | Lockpick the Undercellar vault, steal the relic, escape through the trap corridor | Class skill book (doc 29 section 5) plus a unique item |
| C-MAG | Mage | Maelis the Gray | Find the grimoire in the Star Library (puzzle), defeat the guardian | Class skill book (doc 29 section 5) plus a unique item |
| C-CLE | Cleric | Abbess Maraline | Cleanse the shrine in the Cathedral (holy fights vs undead) | Class skill book (doc 29 section 5) plus a unique item |
| C-PAL | Paladin | Brother Cael | Escort a pilgrim across the moor (3 ambushes; keep the pilgrim alive) | Class skill book (doc 29 section 5) plus a unique item |
| C-RAN | Ranger | Forge-Mother Hild's hunter | Track the White Stag in the Barrow (Search and Forage checks, then fight) | Class skill book (doc 29 section 5) plus a unique item |
| C-BAR | Bard | Master Tam, then Abbot Sennen | Festival performance; the dragon's court (Ignarax pre-fight scene); the Eyrie performance | Class skill book (doc 29 section 5) plus a unique item |
| C-MON | Monk | Abbot Sennen | Climb the monastery (traps, 2 fights, no armor) | Class skill book (doc 29 section 5) plus a unique item |
| C-DRU | Druid | Thorn Dryad spirit | Restore the grove (3 rite fights, plant seeds) | Class skill book (doc 29 section 5) plus a unique item |
| C-SPB | Spellblade | Veldra Ironbrow | Win the duel (single hard fight vs a rival Spellblade) | Class skill book (doc 29 section 5) plus a unique item |

*Decision (user): no Breakthrough tokens. Class quests reward a class skill book and a unique item; Breakthrough Stones stay boss loot only (doc 45 section 4).*

## 4. Companion quests

| ID | Companion | Steps | Reward |
|---|---|---|---|
| P-BRA | Brannoch | Retrieve the family hammer in Hammerfall | Unique hammer; companion upgrade at level 10 |
| P-SER | Sera | Break the debt: pick the vault, bribe or fight | Gold and her second passive |
| P-ELO | Elowen | Recover her spellbook in the Tower of Mists | +1 spell slot choice for her |
| P-ALD | Father Aldric | Lay his congregation to rest | Raise cost -1 tier |
| P-KES | Kesh | Stop the poachers in Aelindor | Wild Ally upgrade |
| P-ISO | Isolde | Beat her rival in a bardic duel | Muse upgrade |

## 5. Side quests (33 on the continent plus 10 on the islands; one-line catalog)

| ID | Region | Quest | Reward |
|---|---|---|---|
| S101 | 1 | Rat cellar | XP, 20 gold |
| S102 | 1 | Missing child (Whisperwood) | Herb pouch |
| S103 | 1 | Escort a farmer | Gold |
| S104 | 1 | Bounty: wolf alpha | T1 weapon |
| S105 | 1 | The Leader's locket | Lore plus a charm |
| S106 | 1 | The lost cart (Search) | Chest |
| S201 | 2 | Reed festival | Bard xp |
| S202 | 2 | Stolen ledger | Gold |
| S203 | 2 | Fisher's ghost | Holy charm |
| S204 | 2 | Marsh herb run | Potions |
| S205 | 2 | Smuggler's cove | Rogue item |
| S206 | 2 | Eel hunt | Food stock |
| S207 | 2 | The missing ferry | Map reveal |
| S301 | 3 | Mine rescue | Ore, gold |
| S302 | 3 | Stolen ore | Tier-3 armor |
| S303 | 3 | Ghost of the first thane | Dwarf lore |
| S304 | 3 | Ember-bee honey | Healing item |
| S305 | 3 | Apprentice smith | Craft recipe note |
| S306 | 3 | Sulfur caravan | Gold |
| S401 | 4 | Kite-runner | Wind charm |
| S402 | 4 | Sky-whale sighting | Flavor and xp |
| S403 | 4 | Last Warden's letter (lore #1) | Lore |
| S404 | 4 | Bridge repairs | Gold |
| S405 | 4 | Storm-cleric favor | Shock ward |
| S406 | 4 | Trapped miners (spire) | Tier-4 gear |
| S407 | 4 | Lost eggs (Kesh hook) | Kesh early hint |
| S501 | 5 | Lanterns for the village | Light charm |
| S502 | 5 | Ghost bride | Spirit blade |
| S503 | 5 | The Last Reeve's will | Gold |
| S504 | 5 | Elf prince's mirror | Mirror trinket (a map teaser) |
| S505 | 5 | Lost hounds | Pet ally flavor |
| S506 | 5 | Aldric's last sermon | Holy relic |
| S507 | 5 | The empty throne (lore #2) | Lore |
| SI1 to SI10 | Islands | Treasure maps (3), Queen's bounties (3), library puzzle, stag hunt, frozen caravan, pearl fishing | Gear, gold, a rare consumable each |

## 6. Data format (for the engine; doc 22 extends)

```json
{
  "id": "M01",
  "name": "The Roots Run Deep",
  "region": "greenmarch",
  "giver": "npc.reeve_halwyn",
  "requires": { "flags": ["M00.done"], "minLevel": 1 },
  "steps": [
    { "id": "s1", "text": "Clear Whisperwood.", "done_when": { "flag": "dng.whisperwood.cleared" } },
    { "id": "s2", "text": "Clear Mossgrave Mines.", "done_when": { "flag": "dng.mossgrave.cleared" } },
    { "id": "s3", "text": "Defeat Gravelmaw.", "done_when": { "flag": "boss.gravelmaw.dead" } }
  ],
  "rewards": { "xp": 300, "gold": 80, "items": ["relic.aegis_of_roots"], "flags": ["bridge.open"] },
  "journal": { "tab": "main", "next": "Defeat Gravelmaw at the Roost beyond Mossgrave." }
}
```

```json
{
  "id": "npc.reeve_halwyn.greet",
  "text": "The bridge has been out since the brood came. Will you help?",
  "choices": [
    { "text": "We will go.", "set": ["M01.accepted"], "next": "end" },
    { "text": "[Persuade 55%] Raise the reward.", "check": { "skill": "persuade", "dc": 55 }, "success": { "set": ["M01.bonus"] }, "next": "end" },
    { "text": "Not yet.", "next": "end" }
  ]
}
```

Rules: a `check` failure always continues to a valid node (never a dead end); flag names are `<system>.<id>.<state>`; the journal reads `next` of the first incomplete step. Saves store `flags` as a sorted array of strings (small, cheap to export).

## 7. Open points for review

1. NPC names are drawn quickly and can be swapped globally from a single `names.json`.
2. XP and gold rewards are formulas, not numbers; simulate in M7b.
3. ~~Breakthrough tokens~~ **Resolved:** dropped; Stones only.
4. The Barrows and Hold bosses (other than the generals) are not individually named yet; they are mid-bosses for the level design pass.

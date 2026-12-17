# Enemies and AI (DRAFT v0.1)

Rules for enemy design, AI behavior, telegraphs, group formations, boss framework, and a starter bestiary of 30 enemies. Uses decisions D9 (called shots), D10 (telegraphs) and D15 (classic-hard).

## 1. Stat templates by archetype

Base values for an enemy of level L (before modifiers). **Review change (D31, tentative):** HP base is now `12 + 9L` (was `15 + 12L`) to bring standard fights from about 10 rounds to about 6 to 8; re-verify with the simulator. Tune with the formulas in `14-formulas-and-balance.md`.

| Archetype | HP | Damage per hit | Armor | Steps | Evasion | Role |
|---|---|---|---|---|---|---|
| Brute | (12 + 9L) x 1.4 | (4 + 1.8L) x 1.3 | high | 3 | low | Soaks and hits hard; clumsy. |
| Skirmisher | (12 + 9L) x 0.9 | (4 + 1.8L) x 1.0 | medium | 5 | high | Flanks, hits and retreats. |
| Archer | (12 + 9L) x 0.8 | (4 + 1.8L) x 1.0 | low | 3 | medium | Ranged damage from behind the line. |
| Caster | (12 + 9L) x 0.7 | (4 + 1.8L) x 1.2 (spells) | low | 3 | medium | Area damage, debuffs. |
| Healer | (12 + 9L) x 0.8 | (4 + 1.8L) x 0.6 | low | 3 | medium | Heals and cleanses allies; priority target. |
| Summoner | (12 + 9L) x 0.7 | (4 + 1.8L) x 0.8 | low | 3 | medium | Creates more units each round. |
| Swarm (per unit) | (12 + 9L) x 0.4 | (4 + 1.8L) x 0.6 | none | 4 | medium | Many weak units; punish single-target focus. |
| Boss | (12 + 9L) x 6 to 10 | (4 + 1.8L) x 1.5 | high | 4 | medium | Multi-phase; see section 5. |

## 2. AI rule tables (readable, deterministic where possible)

Each enemy evaluates rules **top to bottom** and uses the first that applies. Randomness only chooses among equally valid targets, seeded by the combat RNG.

**Brute:** 1) If a target is adjacent, attack the one with lowest armor (ties: lowest HP). 2) Else move toward the nearest party member using the shortest path. 3) If below 30% HP and has Berserk, use it. 4) Never retreat.

**Skirmisher:** 1) If a flanking tile exists next to a target, move there and attack. 2) If it attacked this turn and Steps remain, retreat toward cover. 3) If alone, retreat to its group. 4) Prefer casters and archers as targets.

**Archer:** 1) If a target is in range with line of sight, attack the one with lowest evasion. 2) If any party member is adjacent, step away to a tile at range 3+ first. 3) Else move to a tile behind an ally with line of sight.

**Caster:** 1) If 3+ party members are clustered (radius 2), cast an area spell. 2) Else cast single-target at the lowest-armor target. 3) If a party member is adjacent, use a defensive spell or retreat. 4) Casts from range 4+.

**Healer:** 1) If any ally is below 50% HP, heal it (prefer the most damaged). 2) If any ally has a status, cleanse it. 3) Else buff the nearest Brute. 4) Never move into melee range.

**Summoner:** 1) If fewer than 3 summons exist, summon. 2) Else cast single-target. 3) Keeps distance 5+ from the party; flees if surrounded.

**Swarm:** 1) Move toward the nearest party member. 2) If adjacent to a unit already attacked by another swarm member, attack it (focus). 3) No retreat.

**Targeting variation:** each enemy has a personality flag: *Bloodthirsty* (targets lowest HP), *Hunter* (targets casters), *Territorial* (attacks whoever last hit it). The flag overrides the default target rule only for targeting, not for movement.

## 3. Telegraph rules (D10)

- **Heavy attacks** and all **tier 4+ spells** mark their target tiles in red at the **start of the enemy's turn in the previous round**. The attack resolves at the start of that enemy's next turn, so the player has one full round to move.
- Telegraphed tiles show the **shape only**, not exact damage. Hovering shows the damage range.
- Normal attacks never telegraph. Enemies that telegraph are listed in the bestiary notes.
- Telegraphs can be disrupted: **Stun, Sleep, Counterspell, or killing the caster** cancels the attack.
- Bosses may have **two overlapping telegraphs** (late game), never more than 2 per round.
- UI: telegraph tiles pulse; a small icon on the initiative bar marks "winding up."
- **Prototype status (doc 56):** telegraphs, Counterspell/Disrupt cancellation and boss double actions are implemented. Damage alone does not cancel a telegraph (D68). Bosses act twice per turn (D69).

## 4. Group composition templates (formations)

Each formation lists role placement; the encounter generator fills it with enemies from the level band.

| # | Formation | Layout | Counter-play |
|---|---|---|---|
| 1 | **Wall and Bow** | 2 Brutes front, 2 Archers behind | Flank the archers; area spell on the back row. |
| 2 | **Pack Hunt** | 4 Skirmishers spread wide | Fight in a corridor; use Hold the Line. |
| 3 | **Shaman Circle** | 1 Caster center, 3 Brutes around | Kill the caster first; Counterspell. |
| 4 | **Swarm and Queen** | 6 Swarm + 1 Summoner at back | Area damage; assassinate the Summoner. |
| 5 | **Ambush** | 2 Archers hidden in cover, 2 Skirmishers approach | Track skill, Hawk Scout, Sharp Ear. |
| 6 | **Healer's Guard** | 1 Healer center, 2 Brutes, 1 Archer | Kill the Healer; Silence. |
| 7 | **Lone Giant** | 1 huge Brute (L+3) | Kite, slow, trap. |
| 8 | **Undead Procession** | 2 Skeletons, 1 Wraith, 1 Necromancer | Holy damage; Turn Undead; kill the Necromancer. |
| 9 | **Hit and Run** | 3 Skirmishers, 1 Archer | Cover, Evade, ranged counters. |
| 10 | **Elite Squad** | 1 Elite Brute, 1 Healer, 2 Archers | Focus fire; Taunt. |
| 11 | **Elemental Storm** | 2 Elementals, 1 Caster | Counter-element; water. |
| 12 | **Siege Line** | 3 Brutes, 2 Archers, 1 Summoner on higher ground | Closing distance; Charge, Shadow Step. |
| 13 | **Boarding Party** | 2 Ghost Pirates, 1 Brute, 1 Archer on a deck map | Hold the plank; Holy damage; avoid being shoved overboard. |
| 14 | **Dragon Brood** | 2 Dragon Scions plus 1 elite Skirmisher (Hollow Deep) | Ground them with Wing called shots; Cold. |

## 5. Boss design framework

- **Phases:** 2 to 4, triggered by HP thresholds (e.g. 70%, 40%, 15%). Each phase changes attack pattern or adds a mechanic; phase changes are announced in the log and with an icon.
- **Positioning puzzles:** every boss has at least one mechanic that rewards movement (tiles that shift, pillars to hide behind, a charge lane, an add that must be killed first).
- **Flee:** bosses may disallow fleeing; the UI marks "No retreat" before the fight starts (fair brutality).
- **Boss caps:** Execute, Warlord's Challenge, Mark for Death, Voice of Command, Quivering Palm, Disintegrate, Lay to Rest and similar skills deal reduced damage or have reduced effect against bosses (**decided in triage:** bosses take 60% of the normal effect, elites 80%; bosses are fully immune to instant-kill and Charm).
- **Adds:** a boss may summon adds each phase; adds are weak but enforce target prioritization.
- **Resource attrition:** bosses should be survivable with a Cleric and consumables, but never with a single dodge-heavy character.
- **Example boss sketches:**
  - **Ancient Dragon (L30):** phase 1 fly-over and tail sweep; phase 2 fire breath cone (telegraphed 1 round ahead); phase 3 grounded, enraged, tail and bite.
  - **Lich King (L28):** raises undead each round; destroying phylactery tiles is required to damage him.
  - **Stone Colossus (L20):** weak points on legs and back; falls and stuns on called-shot combos.
  - **Spider Queen (L12):** webs the arena (movement penalty), spawns hatchlings, retreats to the ceiling at 50%.
  - **Ogre Chieftain (L10):** charges across the arena in a telegraphed line; summons goblin archers.
  - **Dark Knight Captain (L19):** duel mechanic; heals when allies die; bodyguard summons.

## 6. Called shot body types (see also D9)

| Type | Head | Body | Limbs / other |
|---|---|---|---|
| humanoid | Stun or Blind | normal | Slow (legs), Disarm (arms) |
| beast | Stun | normal | Slow (legs) |
| insect | n/a | normal | Slow (legs); sting/tail disable |
| undead | Stun (skeleton) | normal | Limb removal slows |
| ghost | no parts | normal | — |
| slime | no parts | normal | — |
| construct | no head effect | normal | Slow (legs), disable arm |
| dragon | Blind | normal | Wing: grounds it; Tail: disable sweep |
| plant | no head effect | normal | Limbs: Slow; Fire deals +25% |
| elemental | no parts | normal | Body only; counter-element deals +50% |

## 7. Starter bestiary (30 enemies, levels 1 to 30)

| Lv | Enemy | Archetype | Body type | Main damage | Resists | Weak to | Called shot parts | Notes |
|---|---|---|---|---|---|---|---|---|
| 1 | Giant Rat | Swarm | beast | Piercing | — | Fire | Head, Body, Limbs | Appears in groups of 4-6; disease chance (Poison). |
| 2 | Goblin Raider | Skirmisher | humanoid | Slashing | — | Cold | Head, Body, Arms, Legs | Flanks; retreats when alone. |
| 2 | Goblin Archer | Archer | humanoid | Piercing | — | Shock | Head, Body, Arms, Legs | Stays at range 4+; hides behind brutes. |
| 3 | Wolf | Skirmisher | beast | Piercing | — | Fire | Head, Body, Legs | Surrounds the weakest target; howl summons 1 more. |
| 4 | Skeleton | Brute | undead | Slashing | Piercing | Holy, Blunt | Head, Body, Arms, Legs | Immune to Sleep and Poison; skull shot can topple it. |
| 4 | Bandit Thug | Brute | humanoid | Blunt | — | Cold | Head, Body, Arms, Legs | Heavy swing is telegraphed. |
| 5 | Bandit Archer | Archer | humanoid | Piercing | — | Shock | Head, Body, Arms, Legs | Fires poisoned arrows at casters. |
| 6 | Giant Spider | Skirmisher | insect | Poison | Poison | Fire | Body, Legs | Web shot roots a target; poison bite. |
| 7 | Orc Warrior | Brute | humanoid | Slashing | — | Holy | Head, Body, Arms, Legs | Charges the nearest unit; Berserk below 30% HP. |
| 7 | Goblin Shaman | Caster | humanoid | Fire | Fire | Cold | Head, Body, Arms, Legs | Casts small fireballs; heals goblins. |
| 8 | Zombie | Brute | undead | Blunt | Poison | Holy, Fire | Head, Body, Arms, Legs | Slow (3 Steps) but tough; infects with Curse. |
| 9 | Harpy | Skirmisher | beast | Slashing | — | Shock | Body, Wings | Flying: ignores terrain; lures with Siren Cry (Fear). |
| 10 | Dark Acolyte | Healer | humanoid | Shadow | Shadow | Holy | Head, Body, Arms, Legs | Heals allies and curses; priority target. |
| 10 | Giant Scorpion | Brute | insect | Poison | Poison | Cold | Body, Tail, Legs | Tail strike poisons; pincer holds (root). |
| 11 | Swamp Wisp | Caster | ghost | Shock | Slashing, Piercing | Holy, Shock | Body | Phases through walls; drains MP. |
| 12 | Ogre | Brute | humanoid | Blunt | — | Cold | Head, Body, Arms, Legs | Telegraphed ground slam, 2-tile radius. |
| 13 | Lizardman Spearman | Skirmisher | humanoid | Piercing | Cold | Fire | Head, Body, Arms, Legs | Reach 2; attacks from behind allies. |
| 14 | Necromancer | Summoner | humanoid | Shadow | Shadow | Holy | Head, Body, Arms, Legs | Raises 2 skeletons per cast; fragile. |
| 15 | Wraith | Caster | ghost | Shadow | Slashing, Piercing, Poison | Holy | Body | Life drain; Fear aura. |
| 16 | Stone Golem | Brute | construct | Blunt | Slashing, Piercing, Poison | Shock, Blunt | Body, Arms, Legs | Slow; wide slam; weak to hammers. |
| 17 | Troll | Brute | humanoid | Blunt | — | Fire, Holy | Head, Body, Arms, Legs | Regenerates 5% HP/round; fire stops regeneration. |
| 18 | Dire Wolf Alpha | Skirmisher | beast | Piercing | Cold | Fire | Head, Body, Legs | Buffs nearby wolves; pack tactics. |
| 19 | Dark Knight | Brute | humanoid | Slashing | Shadow | Holy | Head, Body, Arms, Legs | Heavy armor; Guard-like intercept. |
| 20 | Fire Elemental | Caster | elemental | Fire | Fire, Poison | Cold | Body | Ignites tiles; extinguished by water. |
| 21 | Naga Sorceress | Caster | humanoid | Cold | Cold | Fire, Shock | Head, Body, Tail | Slows and sleeps; slithers 4 tiles. |
| 22 | Vampire | Skirmisher | humanoid | Shadow | Shadow, Slashing | Holy, Fire | Head, Body, Arms, Legs | Drains HP; turns to mist (dodges one hit). |
| 24 | Hill Giant | Brute | humanoid | Blunt | — | Shock | Head, Body, Arms, Legs | Throws boulders (line 6), telegraphed. |
| 25 | Imp Swarm | Swarm | beast | Fire | Fire | Cold, Holy | Body, Wings | Flying, 6-8 per group; explodes on death. |
| 27 | Lich | Summoner | undead | Shadow | Shadow, Cold | Holy, Fire | Head, Body, Arms | Raises undead each round; teleports; phylactery gimmick. |
| 28 | Gargoyle Sentinel | Brute | construct | Slashing | Slashing, Piercing | Blunt, Shock | Body, Wings | Perches; dives for double damage. |
| 30 | Ancient Dragon | Boss | dragon | Fire | Fire | Cold | Head, Body, Wings, Legs, Tail | See boss framework: breath cone, tail sweep, fly-over. |

*Note: 31 rows including the Ancient Dragon; boss sketches in section 5 are tracked separately.*

### 7b. World extension bestiary (23 enemies, Part 2)

Added for the region plan in docs 42 and 43. Stats follow the archetype table in section 1; per-enemy HP and hit values are in `46-bestiary-extension-and-bosses.md`.

| Lv | Enemy | Archetype | Body type | Main damage | Resists | Weak to | Called shot parts | Notes |
|---|---|---|---|---|---|---|---|---|
| 2 | Cinderbrand Cultist | Caster | humanoid | Fire | Fire | Cold | Head, Body, Arms, Legs | Small fire bolt; brand flares and burns self at 20% HP (flavor, no damage to party). Cameo only until L5. (Greenmarch to Delta) |
| 3 | Rootling | Swarm | plant | Blunt | Poison | Fire | Body, Limbs | Groups of 5 to 6; burrows and pops up 2 tiles away. (Greenmarch) |
| 4 | Bog Lurker | Brute | beast | Blunt | Poison | Fire | Head, Body, Legs | Ambushes from water tiles; drags a target 2 tiles into water (root). (Delta) |
| 5 | Marsh Serpent | Skirmisher | beast | Piercing | Poison | Cold | Head, Body | Constricts (hold); retreats into water. (Delta) |
| 5 | Tide Cultist | Caster | humanoid | Cold | Cold | Shock | Head, Body, Arms, Legs | Slowing frost bolt; heals water allies on water tiles. (Delta) |
| 7 | Cinder Hound | Skirmisher | beast | Fire | Fire | Cold | Head, Body, Legs | Leaves burning tiles in its path; pack of 3. (Cinderholds) |
| 8 | Magma Imp | Caster | elemental | Fire | Fire | Cold | Body, Wings | Flying; throws lava globs that leave a hazard tile for 2 rounds. (Cinderholds) |
| 9 | Forge Construct | Brute | construct | Fire | Slashing, Poison | Shock, Blunt | Body, Arms, Legs | Heats up: +10% damage per round until hit by Cold or Water. (Cinderholds) |
| 10 | Storm Hawk | Skirmisher | beast | Slashing | Shock | Cold | Body, Wings | Flying dive; telegraphed at L12+. (Skyreach) |
| 11 | Thunder Drake | Caster | dragon | Shock | Shock | Cold | Head, Body, Wings, Tail | Chain lightning hits 3 adjacent units; grounded by Wing called shot. (Skyreach) |
| 12 | Cloud Elemental | Caster | elemental | Shock | Piercing, Shock | Fire | Body | Pushes units 2 tiles (can drop them off ledges: Downed, not death). (Skyreach) |
| 14 | Banshee | Caster | ghost | Shadow | Slashing, Piercing | Holy | Body | Wail applies Fear in a radius (telegraphed). (Ashenmoor) |
| 14 | Moor Hag | Summoner | humanoid | Shadow | Shadow | Holy, Fire | Head, Body, Arms, Legs | Calls 2 Wisps per cast; curses a unit. (Ashenmoor) |
| 15 | Bookwyrm | Caster | construct | Arcane | Arcane | Fire | Body | Reflects the first spell cast at it each round (Retired archmage trial echo). (Aelindor) |
| 15 | Hollow Knight | Brute | undead | Slashing | Piercing, Shadow | Holy, Blunt | Head, Body, Arms, Legs | Intercepts like Guard; rises once at 30% HP. (Ashenmoor) |
| 16 | Thorn Dryad | Skirmisher | plant | Piercing | Poison, Piercing | Fire | Body, Arms | Entangle on hit; heals on grass tiles. (Aelindor) |
| 18 | Reef Crab | Brute | insect | Blunt | Piercing | Shock | Body, Legs | Pincer hold; shell halves damage until a called Body shot cracks it. (Cays) |
| 18 | Sea Hag | Summoner | humanoid | Cold | Cold | Fire, Holy | Head, Body, Arms, Legs | Summons Reef Crabs; curse reduces Steps by 1. (Cays / Thalassar) |
| 19 | Ghost Pirate | Skirmisher | ghost | Slashing | Slashing, Piercing | Holy | Body | Phases through ship rails; boarding fights only. (Cays) |
| 21 | Ice Elemental | Caster | elemental | Cold | Cold, Poison | Fire | Body | Freezes water tiles into slippery ice. (Hrimgard) |
| 22 | Frost Wyrmling | Skirmisher | dragon | Cold | Cold | Fire | Head, Body, Wings, Tail | Breath cone (short, telegraphed). (Hrimgard) |
| 23 | Drowned Dead | Brute | undead | Blunt | Poison, Cold | Holy, Shock | Head, Body, Arms, Legs | Slow, tough; spreads Curse; bursts into water tile. (Thalassar) |
| 26 | Dragon Scion | Skirmisher | dragon | Fire | Fire | Cold | Head, Body, Wings, Legs, Tail | Fast; tail sweep telegraphed; appear in groups of 2 with an elite. (Hollow Deep) |


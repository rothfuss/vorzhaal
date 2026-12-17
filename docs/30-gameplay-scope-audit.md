# Gameplay Scope Audit: What Actually Matters (DRAFT v0.1)

Why this exists: the game is an **Ultima-style** exploration and party-combat game, not a full interactive DCC world. Every skill and spell must connect to something the player really does. This document lists the actions that exist, scores existing content against them, and proposes cuts and replacements.

Decisions feeding this: E16 (showcase-only evolutions), E17 (world actions), E18 (best party member acts), E19 (all four field skills for everyone), E20 (traps, secret doors, darkness, keys and levers).

## 1. The player's action inventory

| Mode | Actions the player can take | Skill or spell hooks |
|---|---|---|
| **Overworld** | Move, enter town or dungeon, board a ship (later), save, camp, party management | Forage (camp), Track (see signs), party heal |
| **Town** | Talk to NPCs, buy and sell, rest at inn, temple services (revive, cure), train at a master | Persuade (dialogue and prices), skill books, trainers |
| **Dungeon** | Move, search, open doors, unlock, disarm traps, open chests, pull levers, use keys, light torches, fight | Search, Lockpick, Detect, Light, trap tools |
| **Combat** | Move, attack, cast, use skills, use items, defend, hold, flee | Everything in docs 02 to 12 |
| **Camp / rest** | Recover HP and MP, forage, cure wounds, level-up screens | Forage, healing, Herbalist |
| **Party / progression** | Equip, shop (skill points), choose evolutions, promote | Skill books, Breakthroughs, trainers |

**Out of scope for now:** stealing, identify, crafting, hunger/food, fishing, mounts, housing.

## 2. Field skills (new, from E19)

Every character has all four at level 1; they level by use (E5, E4) and the best party member counts (E18).

| Field skill | Used for | Failure consequence | Class head start | Evolutions at 5 / 10 / 15 (showcase-style, one fixed path each) |
|---|---|---|---|---|
| **Search** | Find traps, secret doors, hidden chests, hidden enemies (ambush) | Missed secrets; stepping on traps | Rogue, Ranger (+3 levels), Cleric (undead and magic only) | 5: wider radius; 10: auto-detect adjacent traps; 15: reveals whole room on entry |
| **Lockpick** | Unlock doors and chests, disarm traps | Jammed lock (needs key or spell); trap triggers | Rogue (+4 levels) | 5: faster (fewer failures); 10: disarm and reuse traps; 15: open any non-magical lock |
| **Persuade** | Dialogue branches, shop prices, quest options | Closed dialogue option; 5% worse price | Bard (+4), Paladin and Cleric (+2) | 5: better prices (5%); 10: extra dialogue paths; 15: avoid some fights by talking |
| **Forage** | Herbs and reagents while camping or traveling; rest efficiency | Nothing found; rest costs extra | Ranger, Druid (+3) | 5: more finds; 10: finds reagents; 15: finds rare reagents (Seed of Life) |

Rules: skill checks are **rolls with transparent odds** (e.g. "Lockpick 62%"), and a failure is a cost, never a dead end (there is always a key, a spell, a bash option or a different route).

## 3. Audit of existing skills against gameplay

**Keep:** all core combat skills (the large majority of the 280).

**Reclassify or replace (they overlap the new field skills or need systems we are not building):**

| Class | Skill (tier) | Problem | Action |
|---|---|---|---|
| Rogue | Locks & Traps (T1) | Now covered by the Lockpick field skill | Replace with a combat skill (e.g. "Slip Strike") |
| Rogue | Pickpocket (T1) | Stealing is out of scope | Replace with a combat skill |
| Rogue | Grand Heist (T4) | Needs a stealing system | Replace with a finisher |
| Rogue | Disable Device Master (T3) | Trap tools in combat only | Keep (trap placing in combat) but rename "Trap Master" |
| Ranger | Forager (T1) | Covered by Forage | Replace with a combat skill |
| Ranger | Track (T1) | Overlaps Search | Keep (combat reveal), remove field effect |
| Bard | Silver Tongue (T1) | Covered by Persuade | Replace with a combat skill |
| Bard | Sharp Ear (T1) | Covered by Search | Replace with a combat skill |
| Druid | Speak with Plants (T1) | Overlaps Search | Replace |
| Druid | Gathering (T1) | Covered by Forage | Replace |
| Mage | Detect Magic (T1) | Fine as combat info; also helps Search for magic | Keep |
| Spellblade | Magic Sense (T1) | Duplicate of Detect Magic | Replace |
| All | "Training" skills (Weapon Drill, Mace Training, Blade Study, Spell Study, Staff Training, Rapier Wit, Lyric Memory) | They only speed up weapon or school leveling, which now levels by use anyway (E9) | Keep as cheap Tier 1 "+25% skill XP" but treat as low priority; consider replacing half |

**Net:** 9 skills replaced and 1 renamed (done in docs 03, 07, 08, 10, 11): Slip Strike, Feint, Coup de Grace, Trap Master (Rogue); Steady Hand (Ranger); Counter-Melody, Echo Strike (Bard); Briar Whip, Verdant Touch (Druid); Rune Mark (Spellblade). Training skills kept. Each replacement is a combat skill of the same tier and price.

## 4. Audit of spells against gameplay

Combat spells: **keep all 78**. Missing for the chosen features:

| New spell | School, tier | Use | Why |
|---|---|---|---|
| **Light** | Arcane T1, Divine T1 | Light the dungeon (radius 3, lasts a long time) | Darkness feature (E20); torches are the cheap alternative |
| **Knock** | Arcane T2 | Open a locked door or chest (non-magical), no check | Gives parties without a Rogue an answer |
| **Sense Danger** | Arcane T2, Divine T2, Nature T2 | Reveals traps within 4 tiles for 20 steps | Support for Search |
| **Recall** | Arcane T4, Divine T4 | Return to the last town visited | Dungeon exit and convenience; costs a reagent |
| **Mend Party** | Divine T2 (field use) | Heal everyone out of combat for less MP | The "party heal" convenience command |
| **Wayfinding** | Nature T3 | Shows the way to the nearest exit or unexplored area | Replaces a map hunt; optional |

Everything else (Teleport, Dispel and so on) is combat only. Spells that mainly matter out of combat should be **cheap** so MP is not a chore.

## 5. Evolution scope applied (E16)

- **Combat showcase skills (about 3 per class):** pick those the player will use every fight. Proposed list (to be confirmed): Warrior Guard, Power Strike, Shield Wall; Rogue Backstab, Shadow Step, Venom Blade; Mage Concentrate, Reshape, Overchannel; Cleric Ward, Triage, Divine Intervention; Paladin Smite, Lay on Hands, Oath Ward; Ranger Longshot, Volley, Trapper; Bard Song of Rest, Anthem, Encore; Monk Flurry, Pressure Point, Iron Body; Druid Entangle, Summon Beast, Storm Call; Spellblade Imbue, Arcane Strike, Spell Parry.
- **Flagship spells (1 per school):** Arcane Magic Missile, Divine Heal, Nature Thorn (becoming a signature nature bolt), Song Lilt, Imbue Fire Edge.
- **Field skills:** each has one fixed evolution path (see section 2), not a two-way choice.
- **All other skills and spells:** automatic scaling plus one automatic upgrade at level 10.

## 6. Open items

- Camp and rest costs (questions below).
- Which showcase skills to confirm (section 5).
- Whether to add Identify later (parked).

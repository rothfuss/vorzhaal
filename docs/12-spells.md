# Spell Lists (DRAFT v0.1)

Spells are a separate track from the skill-point shop (decisions D11/D12). Characters learn spells **automatically** by level and school rank. Casting costs MP from a single pool. Friendly fire is on for area damage. Names are placeholders.

## Rules

- **Tiers 1 to 6.** Tier unlock levels for full casters: 1 / 5 / 10 / 15 / 20 / 25. Hybrids unlock the same tier 3 levels later and are capped (listed per school).
- **MP cost by tier:** T1 = 3, T2 = 6, T3 = 10, T4 = 15, T5 = 22, T6 = 32. Skill ranks reduce cost up to 20%.
- **Cast time:** tier 5 and 6 spells resolve at the start of the caster's next turn and are lost only if the caster is downed, stunned, put to sleep or silenced, or Counterspelled. Damage alone does not interrupt (D68, doc 55). Everything else is instant.
- **Range:** in tiles. "touch" = adjacent. Area shapes: single, burst N (radius), line N, cone N, chain N, self area (radius around caster).
- **Who:** M = Mage, C = Cleric, P = Paladin, D = Druid, R = Ranger, B = Bard, S = Spellblade.

## Damage per MP sanity table (single target equivalent, before resistance)

| Tier | MP | Damage range | Damage per MP | Notes |
|---|---|---|---|---|
| 1 | 3 | 8-12 | 3.3 | Learnable at level 1 |
| 2 | 6 | 14-20 | 2.8 | Area spells deal 60% of single-target |
| 3 | 10 | 22-32 | 2.7 | Area spells deal 60% of single-target |
| 4 | 15 | 34-48 | 2.7 | Area spells deal 60% of single-target |
| 5 | 22 | 55-75 | 3.0 | Area spells deal 60% of single-target |
| 6 | 32 | 85-120 | 3.2 | Area spells deal 60% of single-target |

Area spells deal about 60% of the single-target number to each enemy; line and chain spells deal 70%. Healing is 1.1x the damage number. Tier 5 to 6 get a 25% bonus for the cast-time risk.

## Arcane school: Mage (tier 1-6); Spellblade (tier 1-4)

| Spell | Tier | MP | Range | Shape | Effect | Cast time | Who |
|---|---|---|---|---|---|---|---|
| **Magic Missile** | 1 | 3 | 6 | single | Small neutral damage, never misses. | — | M S |
| **Frost Shard** | 1 | 3 | 5 | single | Cold damage; 25% chance to Slow. | — | M S |
| **Sleep** | 1 | 3 | 5 | burst 1 | Enemies fall Asleep (2 rounds); damage wakes them. | — | M |
| **Flame Burst** | 2 | 6 | 5 | burst 1 | Fire damage in a small area. | — | M S |
| **Lightning Arc** | 2 | 6 | 6 | line 5 | Shock damage along a line. | — | M |
| **Slow** | 2 | 6 | 6 | single | Slow for 3 rounds. | — | M S |
| **Fireball** | 3 | 10 | 6 | burst 2 | Large fire explosion. Friendly fire. | — | M |
| **Ice Lance** | 3 | 10 | 7 | line 6 | Cold damage piercing a line; Slow chance. | — | M |
| **Haste** | 3 | 10 | 5 | single ally | Haste for 3 rounds (+2 Steps, +1 action every other round). | — | M S |
| **Silence** | 3 | 10 | 6 | burst 1 | Silence for 3 rounds. | — | M |
| **Chain Lightning** | 4 | 15 | 6 | chain 3 | Hits up to 3 enemies, damage drops by 25% each. | — | M |
| **Gate Step** | 4 | 15 | — | self + ally | Teleport up to 6 tiles; may carry one adjacent ally. | — | M S |
| **Dispel** | 4 | 15 | 6 | burst 2 | Remove buffs from enemies and hostile auras. | — | M S |
| **Wall of Fire** | 4 | 15 | 6 | line 3 | A burning wall for 3 rounds; damages units that cross it. | — | M |
| **Meteor** | 5 | 22 | 8 | burst 2 | Heavy fire damage; strikes the next round. | 1 round | M |
| **Blizzard** | 5 | 22 | 7 | burst 3 | Cold damage and Slow for 2 rounds. | 1 round | M |
| **Disintegrate** | 5 | 22 | 5 | single | Massive shadow damage to one target; bosses take reduced. | 1 round | M |
| **Time Warp** | 6 | 32 | self area | radius 3 | All allies gain an extra action this round. | 1 round | M |
| **Cataclysm** | 6 | 32 | 8 | burst 3 | Gigantic neutral damage. | 1 round | M |
| **Gravity Well** | 6 | 32 | 7 | burst 3 | Pulls enemies to center, damages and Slows. | 1 round | M |

## Divine school: Cleric (tier 1-6); Paladin (tier 1-4)

| Spell | Tier | MP | Range | Shape | Effect | Cast time | Who |
|---|---|---|---|---|---|---|---|
| **Mend** | 1 | 3 | touch | single ally | Heal small amount. | — | C P |
| **Light of Faith** | 1 | 3 | 5 | single | Holy damage; double vs undead. | — | C P |
| **Bless** | 1 | 3 | 4 | single ally | +10 to-hit, +5 evasion for 3 rounds. | — | C P |
| **Cure** | 2 | 6 | 3 | single ally | Remove one status effect. | — | C P |
| **Protect** | 2 | 6 | 4 | single ally | +3 armor for 3 rounds. | — | C P |
| **Smite Evil** | 2 | 6 | 5 | single | Holy damage and Blind; double vs evil. | — | C P |
| **Heal** | 3 | 10 | 4 | single ally | Heal a large amount. | — | C P |
| **Raise** | 3 | 10 | touch | Downed ally | Revive a Downed ally at 25% HP. Costs action. | — | C P |
| **Holy Ward** | 3 | 10 | 4 | burst 1 | Allies in the area take 15% less damage for 3 rounds. | — | C |
| **Mass Mend** | 4 | 15 | self area | radius 2 | Heal all allies in area (medium). | — | C |
| **Holy Nova** | 4 | 15 | self area | radius 2 | Holy damage to enemies, small heal to allies. | — | C P |
| **Dispel Evil** | 4 | 15 | 5 | burst 1 | Banish or damage evil and undead heavily. | — | C P |
| **Resurrect** | 5 | 22 | touch | Fallen ally | Revive a Fallen ally at 50% HP with a Wound. Needs a reagent, or paid HP via Rite of Return. | 1 round | C |
| **Restore** | 5 | 22 | touch | single ally | Remove a Wound and all statuses. | — | C |
| **Sanctuary Field** | 5 | 22 | 5 | burst 2 | Allies in area cannot be hit by melee for 1 round. | 1 round | C |
| **Soul Call** | 6 | 32 | self area | radius 4 | Revive all Fallen allies at 25% HP. | 1 round | C |
| **Divine Judgment** | 6 | 32 | 6 | line 6 | Holy damage to all enemies in line; undead killed below 30% HP. | 1 round | C |
| **Mass Heal** | 6 | 32 | self area | radius 3 | Fully heal all allies and remove statuses. | 1 round | C |

## Nature school: Druid (tier 1-6); Ranger (tier 1-3)

| Spell | Tier | MP | Range | Shape | Effect | Cast time | Who |
|---|---|---|---|---|---|---|---|
| **Thorn** | 1 | 3 | 5 | single | Piercing damage with a Bleeding chance. | — | D R |
| **Healing Herbs** | 1 | 3 | touch | single ally | Heal small amount over 2 rounds. | — | D R |
| **Calm** | 1 | 3 | 5 | single | Beasts and animals lose their next action. | — | D R |
| **Stone Skin** | 2 | 6 | touch | single ally | +4 armor, -1 Step for 3 rounds. | — | D |
| **Vines** | 2 | 6 | 5 | burst 1 | Root enemies for 1 round, minor damage. | — | D R |
| **Cure Poison** | 2 | 6 | touch | single ally | Remove Poison and Bleeding. | — | D R |
| **Lightning Strike** | 3 | 10 | 7 | single | Shock damage; stronger on wet terrain. | — | D |
| **Poison Cloud** | 3 | 10 | 6 | burst 2 | Poison for 3 rounds. | — | D |
| **Entwine** | 3 | 10 | 5 | line 4 | Roots enemies on a line. | — | D R |
| **Summon Elemental** | 4 | 15 | 4 | 1 ally | Summon an earth or fire elemental for 4 rounds. | — | D |
| **Earthquake** | 4 | 15 | self area | radius 3 | Damage and knocks enemies back 1 tile. | — | D |
| **Regenerate** | 4 | 15 | touch | single ally | Heal each round for 4 rounds. | — | D |
| **Wildfire** | 5 | 22 | 6 | burst 3 | Fire that spreads over forest or grass tiles. | 1 round | D |
| **Tidal Wave** | 5 | 22 | self area | cone 5 | Water damage and pushes enemies. | 1 round | D |
| **Rebirth Tree** | 5 | 22 | touch | Fallen ally | Revive a Fallen ally at 40% HP with a Wound; needs a nature reagent. | 1 round | D |
| **Storm of Ages** | 6 | 32 | 8 | burst 3 | Lightning, hail and wind over 3 rounds. | 1 round | D |
| **World Tree** | 6 | 32 | self area | radius 4 | Heal all allies over 3 rounds; raise one Fallen ally. | 1 round | D |
| **Beast Lord** | 6 | 32 | self | self | Call 3 animal allies for the battle. | 1 round | D |

## Song school: Bard (tier 1-5)

| Spell | Tier | MP | Range | Shape | Effect | Cast time | Who |
|---|---|---|---|---|---|---|---|
| **Lilt** | 1 | 3 | 5 | single ally | Heal small amount. | — | B |
| **Harsh Note** | 1 | 3 | 5 | single | Sonic damage, may Stun. | — | B |
| **Calming Verse** | 1 | 3 | 4 | single ally | Remove Fear and Sleep. | — | B |
| **March** | 2 | 6 | 4 | burst 2 | Allies gain +1 Step for 3 rounds. | — | B |
| **Dissonant Chord** | 2 | 6 | 5 | burst 1 | Silence for 2 rounds. | — | B |
| **Sleepsong** | 3 | 10 | 5 | burst 2 | Sleep for 2 rounds. | — | B |
| **Hymn of Valor** | 3 | 10 | 4 | burst 2 | Allies +10% damage, +10 to-hit for 3 rounds. | — | B |
| **Dirge of Weakness** | 4 | 15 | 5 | burst 2 | Enemies deal -20% damage for 3 rounds. | — | B |
| **Siren Call** | 4 | 15 | 5 | single | Charm an enemy for 1 round. | — | B |
| **Ballad of Revival** | 5 | 22 | touch | Downed or Fallen ally | Revive one Downed ally at 50% HP, or a Fallen ally at 25% with a Wound. | 1 round | B |
| **Thunderous Chorus** | 5 | 22 | self area | radius 3 | Sonic damage and Stun to all enemies. | 1 round | B |

## Imbue school: Spellblade (tier 1-5)

| Spell | Tier | MP | Range | Shape | Effect | Cast time | Who |
|---|---|---|---|---|---|---|---|
| **Fire Edge** | 1 | 3 | self | self | Weapon deals fire damage for 3 rounds. | — | S |
| **Frost Edge** | 1 | 3 | self | self | Weapon deals cold damage and may Slow for 3 rounds. | — | S |
| **Shock Edge** | 2 | 6 | self | self | Weapon deals shock damage; chains to one adjacent enemy. | — | S |
| **Holy Edge** | 2 | 6 | self | self | Weapon deals holy damage; double vs undead. | — | S |
| **Poison Edge** | 2 | 6 | self | self | Weapon applies Poison on hit. | — | S |
| **Shadow Edge** | 3 | 10 | self | self | Weapon deals shadow damage and drains MP on hit. | — | S |
| **Warding Blade** | 3 | 10 | self | self | Gain evasion and a damage shield for 3 rounds. | — | S |
| **Flame Strike** | 3 | 10 | self | burst 1 | Release an imbue as an area strike. | — | S |
| **Elemental Weapon** | 4 | 15 | self | self | Weapon gains two elements for 4 rounds. | — | S |
| **Arcane Surge** | 4 | 15 | self | self | Gain +2 Steps and +25% spell damage for 3 rounds. | — | S |
| **Blade of the Fallen** | 5 | 22 | touch | Fallen ally | Spend half your HP to revive a Fallen ally with a Wound. | 1 round | S |

## Field spells (non-combat, added for exploration)

Cheap utility spells for the dungeon and camp features (traps, secret doors, darkness, keys; decisions E20, E21). **Field spells cost 50% of the tier MP** and can be cast outside combat from the party menu. Most cannot be cast in combat.

| Spell | School | Tier | MP | Who | Effect |
|---|---|---|---|---|---|
| **Light** | Arcane, Divine | 1 | 2 | M S C P | Lights the area (radius 3) for 200 map moves; follows the party |
| **Knock** | Arcane | 2 | 3 | M S | Opens a non-magical locked door or chest without a check |
| **Sense Danger** | Arcane, Divine, Nature | 2 | 3 | M C D R | Reveals traps within 4 tiles for 20 map moves |
| **Mend Party** | Divine | 2 | 3 | C P | Heals all allies a small amount; the out-of-combat "party heal" convenience |
| **Wayfinding** | Nature | 3 | 5 | D R | Marks the way to the nearest exit or unexplored room on the automap |
| **Recall** | Arcane, Divine | 4 | 8 + reagent | M C | Return to the last town visited; consumes Grave Moss or a Recall Stone |

Field spells level by use like any skill (E5); they have automatic scaling only (no showcase evolution).

## Elements and damage types

Damage types: Slashing, Piercing, Blunt, Fire, Cold, Shock, Holy, Shadow, Poison, Sonic. Enemies list a resistance or weakness per type.

| Attacker \ Defender | Beast | Undead | Construct | Plant | Elemental | Demon | Dragon |
|---|---|---|---|---|---|---|---|
| Fire | 100% | 100% | 80% | 150% | 50-150% | 50% | 50% |
| Cold | 100% | 100% | 100% | 100% | 50-150% | 100% | 150% |
| Shock | 100% | 50% | 150% | 100% | 100% | 100% | 100% |
| Holy | 100% | 200% | 100% | 100% | 100% | 150% | 100% |
| Shadow | 100% | 25% | 100% | 100% | 100% | 25% | 100% |
| Poison | 100% | 0% | 0% | 100% | 0% | 50% | 100% |
| Sonic | 100% | 100% | 150% | 50% | 100% | 100% | 100% |

## Healing and resurrection ladder (full routes)

| Route | Revives | Requirement | Notes |
|---|---|---|---|
| Smelling Salts (item) | Downed to 1 HP | Item (cheap) | Anyone can use |
| Raise (Divine T3) | Downed at 25% | 10 MP | Action cost; Cleric, Paladin |
| Cleric skill Stabilize | Prevents Downed → Fallen | None | Safety net |
| Ballad of Revival (Song T5) | Downed or Fallen | 22 MP, reagent for Fallen | Bard only |
| Resurrect (Divine T5) | Fallen at 50%, Wound | 22 MP + Grave Moss, or Rite of Return | Cleric |
| Rebirth Tree (Nature T5) | Fallen at 40%, Wound | 22 MP + Seed of Life | Druid |
| Blade of the Fallen (Imbue T5) | Fallen, Wound | Half own HP, 22 MP | Spellblade |
| Soul Call (Divine T6) | All Fallen at 25% | 32 MP, 1 round cast | Cleric |
| Miracle (Cleric skill T4) | All Downed or Fallen at 50% | Once per battle | No Wound |
| Phoenix Feather (item) | One Fallen at 50% | Rare item | Anyone |
| Angel's Tear (item) | Party-wide Fallen at 25% | Very rare | Late game boss drop |
| Temple (town service) | One Fallen, full | Gold (scaled by level) | Always available |
| Shrine / Spring (world) | Varies | Found in world | Optional discovery |

**Reagents:** Grave Moss (common, wilds and graveyards), Seed of Life (uncommon, Druid-specific), Phoenix Feather (rare), Angel's Tear (very rare). Priced and dropped per loot tables (see the items document, task 10).

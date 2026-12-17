# Class Skill List: Druid (DRAFT v0.1)

Format and rules: see `02-class-skills-warrior.md`. Prices 1 / 4 / 9 / 16 SP; tiers open at levels 1 / 8 / 16 / 24. Cooldowns (cd) or once-per-battle only; no fatigue. Spells are a separate track (D11/D12). Signature (free at level 1): **Entangle**.

Druid identity: *nature magic, terrain and summons*. Strong in forests, marshes and rivers; manipulates the battlefield itself; heals through nature and has a resurrection route through Rebirth. Underpowered in stone dungeons unless using Wild Growth.

## Tier 1: Basic (1 SP, level 1+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 1 | **Entangle** *(free signature)* | Active | Roots enemies in a radius-1 area for 1 round | cd 3 |
| 2 | **Terrain Attune** | Passive | Spells are +15% stronger when you stand on forest, grass or water | — |
| 3 | **Herbalist** | Passive | Healing herbs and potions you use heal 50% more | — |
| 4 | **Calm Beast** | Active | Put a beast to Sleep | cd 3 |
| 5 | **Thornskin** | Passive | Melee attackers take a small amount of damage | — |
| 6 | **Briar Whip** | Active | Pull an enemy 2 tiles toward you; it is rooted for 1 round if it lands on a forest tile. | cd 3 |
| 7 | **Staff Training** | Passive | Staff skill ranks rise 25% faster | — |
| 8 | **Verdant Touch** | Active | Ally heals a small amount over 2 rounds, doubled on forest tiles. | cd 3 |

## Tier 2: Advanced (4 SP, level 8+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 9 | **Summon Beast** | Active | Call a temporary animal ally (wolf, bear or hawk) | cd 5 |
| 10 | **Barkskin** | Active | Ally gains +4 armor for 3 rounds | cd 4 |
| 11 | **Wild Growth** | Active | Turn a 3x3 area into forest, granting cover and move costs | cd 5 |
| 12 | **Moonbeam** | Active | Single-target holy-nature damage, bonus vs undead and lycanthropes | cd 2 |
| 13 | **Cleansing Spring** | Active | Spring tile cures poison and heals slightly for 3 rounds | cd 5 |
| 14 | **Insect Swarm** | Active | Radius-1 swarm deals damage and -10 to-hit for 2 rounds | cd 4 |
| 15 | **Wall of Thorns** | Active | Create a line of thorns; entering costs damage and 2 Steps | cd 5 |
| 16 | **Stone Shape** | Active | Raise or lower one rock tile (cover or hole) | cd 4 |

## Tier 3: Expert (9 SP, level 16+): 7 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 17 | **Storm Call** | Active | Radius-2 shock storm lasting 2 rounds | cd 5 |
| 18 | **Rebirth** | Active | Revive one Fallen ally using a nature reagent | Once per battle |
| 19 | **Shapeshift** | Active | Become a bear for 4 rounds: +HP, +melee damage, no spells | cd 6 |
| 20 | **Thorn Barrage** | Active | Line volley of thorns, damage and Bleeding | cd 4 |
| 21 | **Tangle Field** | Active | Radius-3 area slowed and rooted for 2 rounds | cd 6 |
| 22 | **Regrowth** | Active | Heal an ally over 4 rounds | cd 4 |
| 23 | **Spirit Wolves** | Active | Summon 2 wolves for 3 rounds | Once per battle |

## Tier 4: Master (16 SP, level 24+): 5 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 24 | **Avatar of the Wild** | Active | For 4 rounds gain beast speed, doubled terrain bonuses and thorns aura | Once per battle |
| 25 | **Gaia's Call** | Active | Change a 5x5 area to any terrain type for the battle | Once per battle |
| 26 | **Wrath of Nature** | Active | Giant storm of thorns, lightning and quake across 5x5 | Once per battle |
| 27 | **Ancient Grove** | Active | Create a permanent healing grove tile for the battle | Once per battle |
| 28 | **Lifebloom** | Passive | Nature healing is +25% and heals overflow to adjacent allies | — |

## Totals and builds

- Full list 183 SP; a level 30 character has 75 SP (~14 skills).
- **Terraformer:** Terrain Attune, Thornskin (2) → Wild Growth, Wall of Thorns, Stone Shape, Insect Swarm (16) → Tangle Field, Storm Call, Thorn Barrage (27) → Gaia's Call (16) = 61 SP.
- **Healer-Druid:** Herbalist, Verdant Touch (2) → Cleansing Spring, Barkskin, Summon Beast (12) → Regrowth, Rebirth, Spirit Wolves (27) → Lifebloom, Ancient Grove (32) = 73 SP.

## Risks to test

- Terrain dependence must have a fallback in dungeons: Wild Growth and Stone Shape fill that role.
- Summons (Beast, Wolves) can flood the grid; enforce a cap of 2 summoned allies per Druid.
- Rebirth consumes a reagent; confirm reagents are plentiful enough in the wilderness.

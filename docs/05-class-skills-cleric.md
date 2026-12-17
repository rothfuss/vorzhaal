# Class Skill List: Cleric (DRAFT v0.1)

Format and rules: see `02-class-skills-warrior.md`. Prices 1 / 4 / 9 / 16 SP; tiers open at levels 1 / 8 / 16 / 24. Cleric spells (Mend, Cure, Heal, Raise, Resurrect, Soul Call) are a separate track (D11); the skills below modify and extend them. Signature (free at level 1): **Ward**.

Cleric identity: *the party's lifeline*. Heal, remove status, protect, and hurt the undead. Strong access to the resurrection ladder (spec §3.9.1) through several skills at different tiers.

## Tier 1: Basic (1 SP, level 1+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 1 | **Ward** *(free signature)* | Active | Aura on a tile radius 1: allies on it take 10% less damage while they stay. Lasts 3 rounds. | cd 3 |
| 2 | **Turn Undead** | Active | Undead within 4 tiles flee or are stunned for 1 round. | cd 3 |
| 3 | **Stabilize** | Active | A Downed ally you touch cannot become Fallen for the rest of the battle. | — |
| 4 | **Mace Training** | Passive | Blunt weapon skill ranks rise 25% faster. | — |
| 5 | **Devotion** | Passive | +10% maximum MP. | — |
| 6 | **Blessing** | Active | Ally gains +10 to-hit and +5 evasion for 3 rounds. | cd 3 |
| 7 | **Sacred Light** | Active | Reveal hidden or invisible enemies in range 5; small damage to undead. | cd 4 |
| 8 | **Purify** | Active | Remove one status effect from an adjacent ally at no MP cost. | cd 3 |

## Tier 2: Advanced (4 SP, level 8+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 9 | **Triage** | Passive | The first heal you cast each round costs 2 less MP. | — |
| 10 | **Sanctuary** | Active | A radius-1 holy tile enemies cannot enter, for 3 rounds. | cd 5 |
| 11 | **Field Medicine** | Passive | Raise costs 25% less MP; revived allies return with +10% HP. | — |
| 12 | **Healing Touch** | Passive | +15% to all healing done. | — |
| 13 | **Regen Prayer** | Active | Target ally heals a small amount at the start of each of their turns for 3 rounds. | cd 4 |
| 14 | **Shield of Faith** | Active | Single ally absorbs the next 10 + level damage. | cd 3 |
| 15 | **Divine Wrath** | Active | Holy damage bolt (range 4); double vs undead. | cd 2 |
| 16 | **Cleansing Prayer** | Active | Remove all statuses from allies within radius 2. | cd 5 |

## Tier 3: Expert (9 SP, level 16+): 7 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 17 | **Martyr** | Active | Take an ally's Wound and fully heal them; you gain the Wound. | cd 6 |
| 18 | **Divine Intervention** | Active | Revive all Downed allies at 25% HP. | Once per battle |
| 19 | **Rite of Return** | Passive | Resurrect no longer needs a reagent; costs 30% of your max HP instead. | — |
| 20 | **Aegis** | Active | Allies within radius 2 gain 25% damage reduction for 2 rounds. | cd 6 |
| 21 | **Lay to Rest** | Active | Slay an undead enemy below 25% HP outright (bosses immune). | cd 3 |
| 22 | **Prayer Circle** | Active | Choose a tile; heal all allies on it at the start of each turn for 3 rounds. | cd 5 |
| 23 | **Calm Mind** | Passive | Immune to Fear and Silence. | — |

## Tier 4: Master (16 SP, level 24+): 5 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 24 | **Miracle** | Active | Revive every Downed or Fallen ally at 50% HP, with no Wounds. | Once per battle |
| 25 | **Soul Anchor** | Passive | Allies you revive (Raise or Resurrect) return with no Wound. | — |
| 26 | **Radiant Aegis** | Active | For 2 rounds, all allies are immune to Stun, Sleep and Fear. | Once per battle |
| 27 | **Heaven's Grace** | Passive | At the start of each round, heal the lowest-HP ally for 5% of their max HP. | — |
| 28 | **Avatar of Light** | Active | For 3 rounds your healing and holy damage are doubled; you radiate Ward. | Once per battle |

## Totals and builds
- Full list: 183 SP; 75 SP at level 30 (~14 skills).
- **Lifeline:** Stabilize, Purify, Devotion (3) → Triage, Healing Touch, Regen Prayer, Cleansing Prayer (16) → Divine Intervention, Prayer Circle, Calm Mind (27) → Soul Anchor (16) = 62 SP.
- **Crusader:** Turn Undead, Mace Training, Sacred Light (3) → Divine Wrath, Shield of Faith, Sanctuary (12) → Lay to Rest, Aegis (18) → Avatar of Light (16) = 49 SP, leaving SP for Triage and Field Medicine.

## Risks to test
- **Miracle + Soul Anchor** makes party loss rare late game; require a high MP or reagent gate, or limit to once per day/rest.
- **Stabilize** (T1) must not trivialize Downed-to-Fallen pressure; consider a limit of one use per battle.
- **Rite of Return** HP cost can leave the Cleric Downed: add a floor of 20% HP.
- A solo Cleric with Ward, Aegis and Sanctuary may over-stack defense; cap damage reduction at 60%.

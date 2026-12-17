# Class Skill List: Mage (DRAFT v0.1)

Format and rules: see `02-class-skills-warrior.md`. Prices 1 / 4 / 9 / 16 SP; tiers open at levels 1 / 8 / 16 / 24. **These are casting and utility skills only.** Spells themselves are a separate track (decision D11/D12), learned by level and school rank, not bought with SP. Signature (free at level 1): **Concentrate**.

Mage identity: *area damage and control*. Highest burst, widest spell list, lowest durability. Cooldowns, once-per-battle limits, and MP costs apply.

## Tier 1: Basic (1 SP, level 1+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 1 | **Concentrate** *(free signature)* | Active | Skip your movement this turn to cast with +25% power. | — |
| 2 | **Arcane Focus** | Passive | Cast-time spells resolve 1 step earlier in the initiative order (tier 5-6 spells). | — |
| 3 | **Mana Well** | Passive | +10% maximum MP. | — |
| 4 | **Spell Study** | Passive | Arcane school rank rises 25% faster from use. | — |
| 5 | **Mage Armor** | Active | A shield absorbs the next 10 + level damage on yourself. | cd 4 |
| 6 | **Staff Strike** | Active | Melee strike with reach 2 (staff only); small damage. | cd 1 |
| 7 | **Mana Sip** | Passive | Using Defend restores 5% of your maximum MP. | — |
| 8 | **Detect Magic** | Active | Reveal enemy resistances and weaknesses until end of battle. | Once per battle |

## Tier 2: Advanced (4 SP, level 8+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 9 | **Reshape** | Active | Change a spell's area when casting (burst ↔ line ↔ cone) at +1 MP. | — |
| 10 | **Counterspell** | Reaction | Interrupt a casting enemy within 6 tiles (cast-time spells cancel). | cd 3 |
| 11 | **Precision Cast** | Passive | Exclude up to 2 allies from your area spells' friendly fire. | — |
| 12 | **Blink** | Active | Teleport up to 3 tiles. | cd 4 |
| 13 | **Mana Shield** | Active | For 2 rounds, 50% of damage you take is paid in MP. | cd 5 |
| 14 | **Siphon** | Active | Drain MP from an enemy caster in range 4 and gain half of it. | cd 3 |
| 15 | **Elemental Study** | Passive | +10% damage with Fire, Cold and Shock spells; +5% resist to the same. | — |
| 16 | **Delayed Blast** | Active | Plant a spell on a tile that triggers at the start of your next turn. | cd 3 |

## Tier 3: Expert (9 SP, level 16+): 7 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 17 | **Elemental Attune** | Active | Choose an element this battle: +25% damage with it, -25% with others. | Once per battle |
| 18 | **Overchannel** | Active | +50% spell power; costs HP equal to 20% of the spell's MP cost. | cd 5 |
| 19 | **Empower** | Active | Your next spell this round deals +50% damage. | cd 4 |
| 20 | **Far Reach** | Passive | +2 range on all spells. | — |
| 21 | **Spell Echo** | Active | Your spell repeats at half power at the same area at the start of the next round. | cd 5 |
| 22 | **Antimagic Ward** | Passive | -20% damage from spells; Silence lasts half as long on you. | — |
| 23 | **Meditate** | Active | Restore 30% of maximum MP; you cannot move this turn. | Once per battle |

## Tier 4: Master (16 SP, level 24+): 5 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 24 | **Archmage's Focus** | Active | For 3 rounds all spells cost half MP. | Once per battle |
| 25 | **Chrono Surge** | Active | Take two actions in a row this round. | Once per battle |
| 26 | **Arcane Mastery** | Passive | +15% spell damage; cast times are 1 round shorter (minimum 1). | — |
| 27 | **Mana Overflow** | Passive | At 0 MP, spells can be cast paying HP at 2 HP per MP. | — |
| 28 | **Spell Mirror** | Active | Reflect the next hostile spell back at its caster. | Once per battle |

## Totals and builds

- Full list: 183 SP; 75 SP at level 30 (~14 skills).
- **Blaster:** Mana Well, Spell Study, Mana Sip (3) → Elemental Study, Delayed Blast, Reshape (12) → Elemental Attune, Overchannel, Far Reach (27) → Arcane Mastery (16) = 58 SP.
- **Controller:** Detect Magic, Mage Armor (2) → Counterspell, Blink, Precision Cast (12) → Spell Echo, Antimagic Ward, Meditate (27) → Spell Mirror, Chrono Surge (32) = 73 SP.

## Risks to test
- **Chrono Surge + Overchannel + Empower** can delete a boss phase; cap burst by boss spell resistance.
- **Mana Overflow** plus healing could let casters cast at 0 MP indefinitely: add a HP floor (cannot spend HP below 25%).
- **Counterspell** needs a visible enemy cast bar to be fair.
- **Precision Cast** weakens the "friendly fire matters" tension: keep it Tier 2 and limited to 2 allies.

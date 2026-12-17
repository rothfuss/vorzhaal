# Class Promotions (DRAFT v0.1)

Each class can promote once, around **level 15**, after a **Promotion Trial** (story gate; placeholder: a trial, a tutor, or a shrine; defined in world-building). The player chooses one of two paths per class.

## Rules

- **Gate:** level 15+, plus a trial encounter and a town service fee (gold scaling with level). Done once per character.
- **Free signature:** the promoted character gains the path's signature skill at no SP cost.
- **Path skills:** 3 additional path-specific skills are added to that character's reveal pool (2 at Tier 3, 1 at Tier 4) and revealed immediately upon promotion. They do not count against the 28-skill master list of the base class; they sit alongside it.
- **Skill modifications:** listed skills change as described (a modification applies only if the skill is owned).
- **Stats:** the path changes attribute growth and caps going forward (not retroactive).
- **Visuals:** a new sprite variant and portrait frame.
- **No re-promotion**, no respec (consistent with the shop).
- Hybrid classes promote like others; promotion paths use their own parent identity.

## Paths

### Warrior

| | **Knight** | **Berserker** |
|---|---|---|
| Identity | Protector: aura of defense, expanded Guard. | Raging damage dealer: trades defense for offense. |
| Stat changes | +VIT growth, shield block +10% | +STR growth, -armor bonus |
| Signature skill | Bastion: Guard becomes an aura (allies within 2 get Guard's protection each round) | Rage: damage +5% per 10% HP lost (to +50%); cannot Guard |
| Modifies | Guard, Shield Wall (Shield Wall radius +1) | Power Strike (no cooldown penalty), Execute (threshold 40%) |
| Visual | Gleaming plate, cape, heater shield | Bare chest, horned helm, great axe |

### Rogue

| | **Assassin** | **Swashbuckler** |
|---|---|---|
| Identity | Single-target killer: stealth and poisons. | Duelist: mobility and defense with a blade. |
| Stat changes | +DEX growth; crits +10% | +DEX, +VIT growth |
| Signature skill | Death Mark: marked target takes extra damage from the Rogue's attacks (+50%) | Riposte Stance: counter-attack on melee misses; move after attacking 2 Steps |
| Modifies | Backstab, Venom Blade, Vanish | Evade, Double Stab |
| Visual | Dark hood, black cloak | Feathered hat, rapier, flair |

### Mage

| | **Archmage** | **Warlock** |
|---|---|---|
| Identity | Control and utility magic; wider area and shape options. | Damage-focused magic using HP for power. |
| Stat changes | +INT cap +10, MP +10% | +INT growth, +VIT growth |
| Signature skill | Arcane Command: Reshape is free; spells can be cast at 2 shapes at once | Blood Pact: spend HP instead of MP for +30% spell power |
| Modifies | Reshape, Counterspell | Overchannel (no cooldown), Mana Overflow |
| Visual | Starry robe, tall staff | Black robe, glowing eyes |

### Cleric

| | **Priest** | **Inquisitor** |
|---|---|---|
| Identity | Master healer and reviver. | Holy warrior against undead and heretics. |
| Stat changes | +WIS cap +10; healing +15% | +STR, +WIS growth |
| Signature skill | Beacon: one heal per round heals a second ally for half | Zealous Smite: Divine Wrath hits twice vs undead |
| Modifies | Triage, Heaven's Grace | Turn Undead (also hurts), Divine Wrath |
| Visual | White vestments, halo glyph | Armored robe, mace and flame emblem |

### Paladin

| | **Templar** | **Crusader** |
|---|---|---|
| Identity | Defender who shields the party. | Charges the enemy with holy fury. |
| Stat changes | +VIT growth; armor +2 | +STR growth |
| Signature skill | Consecrated Guard: Guard works on allies up to 3 tiles away | Zeal: +damage after each kill; Holy Charge reset on kill |
| Modifies | Guard-type skills, Sacred Bulwark | Smite, Holy Charge |
| Visual | Heavy plate, tower shield, white tabard | Winged helm, lance, red tabard |

### Ranger

| | **Sharpshooter** | **Beastmaster** |
|---|---|---|
| Identity | Elite archer for long range. | Hunter with animal allies. |
| Stat changes | +DEX cap +10; range +2 | +VIT, +WIS growth |
| Signature skill | Steady Aim: stationary shots gain +25% damage and +25 to-hit | Pack Bond: companions share your skills and heal with you |
| Modifies | Aimed Shot, Dead Eye | Beast Companion (2 companions), Spirit Wolves-like |
| Visual | Leather cap, long bow, green coat | Fur cloak, hawk on shoulder |

### Bard

| | **Skald** | **Troubadour** |
|---|---|---|
| Identity | War songs, battlefield buffs. | Support and charm master. |
| Stat changes | +STR growth; light armor ok | +INT, +WIS growth |
| Signature skill | Battle Hymn: songs also grant +10% damage reduction to allies | Enchanting Voice: songs can charm weak enemies for 1 round |
| Modifies | Anthem, Crescendo | Voice of Command, Lullaby |
| Visual | Furs, war horn, painted shield | Fine coat, lute, feathered cap |

### Monk

| | **Iron Fist** | **Wind Dancer** |
|---|---|---|
| Identity | Heavy hitter who can take blows. | Evasive and fast. |
| Stat changes | +STR, +VIT growth | +DEX growth; +2 Steps |
| Signature skill | Stone Fist: unarmed damage +50%; Iron Body doubled | Wind Walk: after attacking, move 2 Steps free |
| Modifies | Thousand Fists, Iron Body | Wind Step, Cloud Step |
| Visual | Gold sash, bare fists | Light robes, trailing ribbons |

### Druid

| | **Archdruid** | **Shapeshifter** |
|---|---|---|
| Identity | Terrain mastery and nature magic. | Becomes beasts to fight. |
| Stat changes | +WIS cap +10 | +STR, +VIT growth |
| Signature skill | Grove Command: terrain changes last the entire battle | Primal Form: choose bear, wolf or hawk at battle start; spells replaced by skills |
| Modifies | Wild Growth, Gaia's Call | Shapeshift (no cooldown) |
| Visual | Antler crown, living robe | Fur robes, claw gauntlets |

### Spellblade

| | **Magus** | **Runeblade** |
|---|---|---|
| Identity | Spellcasting dominant. | Melee dominant with imbues. |
| Stat changes | +INT growth | +STR growth, +VIT growth |
| Signature skill | Spell Weave: each melee hit reduces spell MP costs by 1 for the next cast | Runed Edge: imbues last until the battle ends and cost no MP |
| Modifies | Arcane Strike, Dual Cast | Imbue, Twin Element |
| Visual | Runed robe and rapier | Plate etched with runes, greatsword |

## Balance notes

- Each path must be a **sidegrade**, not strictly better: pairs trade defense for offense, or control for damage.
- The simulation harness (see `14-formulas-and-balance.md`) should compare promoted and unpromoted parties.
- The path-specific skills add depth, but total SP is unchanged: promotion adds options, not power.
- Risk: Archmage's free Reshape and Primal Form's spell loss need playtesting for fun and fairness.

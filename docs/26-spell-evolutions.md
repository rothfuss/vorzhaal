# Spell Evolutions (DRAFT v0.1)

Scope per E16: **5 flagship spells** get full player-choice evolutions; every other spell scales automatically with level and gets **one automatic upgrade at level 10**. Field spells use automatic scaling only. Rules and XP curve: `25-skill-evolution.md`.

## Evolution model used here (E23, supersedes the tree in the doc 25 worked example)

Choices are **independent per milestone**: at level 5, 10 and 15 the player picks one of two forms, and the picks **stack**. That is 6 forms per flagship (2 per milestone), and 2^3 = 8 possible builds, not a 14-form tree. Level 20 (Breakthrough) is a single godlike capstone that **improves** the spell and keeps your earlier picks working where it makes sense.

Between milestones: +4% effect per level; spells with a cooldown lose 1 cooldown at levels 8 and 13.

## 1. Flagship spells

### Magic Missile (Arcane tier 1)

*Level 1: One dart, never misses, 8 to 12 damage, range 6.*

| Level | Choice A | Choice B |
|---|---|---|
| 5 | **Twin Missiles**: two darts that can be split between two targets. | **Seeking Missile**: one dart, +2 range, curves around cover and ignores line of sight. |
| 10 | **Piercing Darts**: darts pass through the first enemy and hit those behind. | **Swarm Darts**: +2 extra darts at 50% damage each. |
| 15 | **Missile Storm**: total darts doubled and may hit up to 3 targets. | **Arcane Lance**: one thick beam (line 6), heavy damage, 25% Stun. |
| 16 to 19 | Breakthrough levels: each +25% effect (needs a Breakthrough item, trainer or quest) |  |
| 20 | **Starfall**: 10 missiles strike all visible enemies, cannot miss, MP cost halved. | (single capstone) |

### Heal (Divine tier 3)

*Level 1: Heal one ally a large amount, range touch.*

| Level | Choice A | Choice B |
|---|---|---|
| 5 | **Soothing Heal**: also removes Bleeding and Poison. | **Swift Heal**: cost -2 MP and range 6. |
| 10 | **Radiant Heal**: adjacent allies of the target heal 50% as much. | **Lasting Heal**: adds regeneration for 3 rounds. |
| 15 | **Revitalize**: also removes one status and gives a small shield. | **Life Surge**: heals an extra 50%, and can raise a Downed ally at 25%. |
| 16 to 19 | Breakthrough levels: each +25% effect (needs a Breakthrough item, trainer or quest) |  |
| 20 | **Divine Restoration**: full HP and cleanse, chaining to up to 3 allies. | (single capstone) |

### Thorn (Nature tier 1)

*Level 1: Piercing damage with a Bleeding chance, range 5.*

| Level | Choice A | Choice B |
|---|---|---|
| 5 | **Barbed Thorn**: Bleeding always applies. | **Thornlash**: range +2 and hits two enemies in a line. |
| 10 | **Entangling Thorn**: target is rooted for 1 round. | **Poison Thorn**: applies Poison for 3 rounds. |
| 15 | **Thorn Volley**: 5 thorns at random targets in line of sight. | **Heartroot**: one heavy hit that heals the caster for 50% of damage. |
| 16 to 19 | Breakthrough levels: each +25% effect (needs a Breakthrough item, trainer or quest) |  |
| 20 | **Briar Lance**: a line of thorns hits every enemy in it and leaves thorn tiles for 3 rounds. | (single capstone) |

### Lilt (Song tier 1)

*Level 1: Heal one ally a small amount, range 5.*

| Level | Choice A | Choice B |
|---|---|---|
| 5 | **Echoing Lilt**: also heals one adjacent ally for 50%. | **Quick Lilt**: range 6 and cost -1 MP. |
| 10 | **Lilt of Courage**: also grants +5 to-hit for 2 rounds. | **Lilt of Haste**: also grants +1 Step for 2 rounds. |
| 15 | **Song of Renewal**: heals over 3 rounds, all allies within radius 2. | **Reviving Verse**: can raise a Downed ally at 25% as the same action. |
| 16 to 19 | Breakthrough levels: each +25% effect (needs a Breakthrough item, trainer or quest) |  |
| 20 | **Aria of Ages**: all allies heal 30%, are cleansed, and are Hasted for 1 round. | (single capstone) |

### Fire Edge (Imbue tier 1)

*Level 1: Weapon deals fire damage for 3 rounds.*

| Level | Choice A | Choice B |
|---|---|---|
| 5 | **Lasting Flame**: lasts 5 rounds. | **Scorching Edge**: +20% fire damage and a 25% Burning chance. |
| 10 | **Flame Reach**: attacks also hit the enemy behind the target. | **Ember Trail**: each hit leaves a burning tile for 1 round. |
| 15 | **Inferno Blade**: allies within 1 tile also have fire-imbued weapons. | **Phoenix Edge**: killing a burning enemy heals you for 10% max HP. |
| 16 to 19 | Breakthrough levels: each +25% effect (needs a Breakthrough item, trainer or quest) |  |
| 20 | **Sunblade**: weapon becomes pure fire, ignores fire resistance, hits burst radius 1, lasts the whole battle. | (single capstone) |

## 2. Automatic level 10 upgrade for every other spell

Learned spells level 1 to 15 by use. At level 10 each gets the upgrade below automatically. At level 5 and 15 every non-flagship spell receives a small bonus (+1 range or -1 MP at 5; +10% effect at 15).

| Spell | Automatic upgrade at level 10 |
|---|---|
| Frost Shard | Slow chance rises to 50% |
| Sleep | Area radius 2 |
| Flame Burst | Leaves a burning tile for 1 round |
| Lightning Arc | Line length 7 and hits wet targets for +25% |
| Slow | Targets 2 enemies |
| Fireball | Radius 3, friendly fire off for allies in the outer ring |
| Ice Lance | Pierces armor (ignore 3 armor) |
| Haste | Duration 4 rounds |
| Silence | Duration 4 rounds, radius 2 |
| Chain Lightning | Chains to 4 targets |
| Gate Step | Range 8, can carry two allies |
| Dispel | Also removes one enemy telegraph |
| Wall of Fire | Length 5 |
| Meteor | Cast time 1 round shorter if no enemy adjacent to target |
| Blizzard | Radius 4 |
| Disintegrate | Ignores 50% armor |
| Time Warp | Radius 4 |
| Cataclysm | Damages enemies only (no friendly fire) |
| Gravity Well | Also Stuns for 1 round |
| Mend | Also heals 3% max HP over 2 rounds |
| Light of Faith | Blinds undead for 1 round |
| Bless | Duration 5 rounds |
| Cure | Removes 2 statuses |
| Protect | +4 armor |
| Smite Evil | Range 6 |
| Raise | Revives at 40% HP |
| Holy Ward | Radius 2 |
| Mass Mend | Heals 25% more to allies below 50% HP |
| Holy Nova | Radius 3 |
| Dispel Evil | Radius 2 |
| Resurrect | Revives at 65% HP |
| Restore | Also grants Bless for 3 rounds |
| Sanctuary Field | Lasts 2 rounds |
| Soul Call | Revives at 40% HP |
| Divine Judgment | Line 8 |
| Mass Heal | Radius 4 |
| Healing Herbs | Heals over 3 rounds |
| Calm | Works on 2 beasts |
| Stone Skin | +6 armor, no Step penalty |
| Vines | Radius 2 |
| Cure Poison | Also cures Burning |
| Lightning Strike | Chains to 1 adjacent target |
| Poison Cloud | Lasts 2 extra rounds |
| Entwine | Line 6 |
| Summon Elemental | Elemental has +50% HP |
| Earthquake | Radius 4 |
| Regenerate | Duration 6 rounds |
| Wildfire | Spreads one extra tile per round |
| Tidal Wave | Cone 7 |
| Rebirth Tree | Revives at 60% HP |
| Storm of Ages | Lasts 4 rounds |
| World Tree | Radius 5 |
| Beast Lord | Summons 4 animals |
| Harsh Note | Radius 1 burst |
| Calming Verse | Cures Fear and Sleep in radius 1 |
| March | Duration 5 rounds |
| Dissonant Chord | Radius 2 |
| Sleepsong | Radius 3 |
| Hymn of Valor | +15% damage |
| Dirge of Weakness | -30% damage |
| Siren Call | Charm 2 rounds on non-elites |
| Ballad of Revival | Revives at 70% HP (Downed) |
| Thunderous Chorus | Radius 4 |
| Frost Edge | Slow chance 40% |
| Shock Edge | Chains to 2 enemies |
| Holy Edge | Heals you 5% of damage vs undead |
| Poison Edge | Poison lasts 5 rounds |
| Shadow Edge | Drains 3 MP per hit |
| Warding Blade | Shield absorbs 50% more |
| Flame Strike | Radius 2 |
| Elemental Weapon | Third element on crit |
| Arcane Surge | +3 Steps |
| Blade of the Fallen | Revived ally returns at 60% HP |
| Light | Radius 4 and lasts 400 steps |
| Knock | Also opens magically locked chests |
| Sense Danger | Reveals traps within 6 tiles |
| Mend Party | Heals 50% more |
| Wayfinding | Shows secret doors on the route |
| Recall | Costs no reagent |

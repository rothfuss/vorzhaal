# Status Effects and Called Shots (DRAFT v0.1)

Implements decisions D5 (12 statuses, duration cap 5 rounds except Curse) and D9 (called shots).

## 1. General rules

- A status has a **duration in rounds** counted down at the end of the affected unit's turn. Hard cap 5 rounds (Curse excepted).
- **Stacking:** the same status does not stack; reapplying refreshes the duration to the higher value. Different statuses coexist.
- **Resistance:** chance to apply = `base chance - target status resistance`; resistance = `(WIS - 10) / 2 + gear + race`. Bosses resist 50% of durations.
- **Diminishing returns:** hard control (Stun, Sleep, Fear) gets -50% duration if the same unit was hard-controlled in the previous 2 rounds. A unit cannot be Stunned two rounds in a row.
- **Cures:** the Cure spell removes one status; Cleansing Prayer removes all in an area; Purify and Cleanse (skills) remove one; potions/antidotes cure specific ones.
- **Icons:** every status has a unique shape and colour, plus a text tag (accessibility). Hovering shows the remaining rounds.

## 2. The twelve statuses

| Status | Effect | Typical duration | Ends early | Cure | Notes |
|---|---|---|---|---|---|
| **Poison** | 3% max HP damage at the start of each turn; cannot be healed by regen | 3-5 rounds | Cure, Antidote | Cure Poison, Antidote | Undead, constructs immune. |
| **Sleep** | Cannot act or evade (-20 evasion); wakes when damaged | 2-3 rounds | Taking damage | Cure | Hard control (diminishing returns). |
| **Stun** | Loses the next action; can still move 1 Step | 1 round | — | Cure | Hard control; no back-to-back. |
| **Blind** | -40 to-hit; cannot target at range over 2 | 2-4 rounds | — | Cure, Eyebright | Casters can still cast on adjacent tiles. |
| **Silence** | Cannot cast spells or sing; skills still work | 2-4 rounds | — | Cure | Bard songs end. |
| **Slow** | -2 Steps, -5 initiative | 2-4 rounds | Haste cancels | Cure, Haste | Does not stack with Haste (they cancel). |
| **Haste** | +2 Steps, +5 initiative | 3 rounds | Slow cancels | — | A buff. |
| **Bless** | +10 to-hit, +5 evasion, +10% resistance | 3 rounds | Curse cancels | — | A buff. |
| **Curse** | -10 to-hit, -10% healing received, -1 to all attributes; lasts until cured | Until cured (max 20 rounds) | Bless cancels | Remove Curse, Restore, temple | The only status exceeding 5 rounds. |
| **Burning** | 4% max HP damage per turn; spreads to adjacent flammable tiles | 3 rounds | Entering water, Cure | Cure, water | Fire immune creatures unaffected. |
| **Bleeding** | 2% max HP damage per turn, +2% per Step moved | 3-4 rounds | Heal spell, Bandage | Mend, Bandage | Constructs and undead immune. |
| **Fear** | Moves away from the source; cannot attack the source; -10 to-hit | 2 rounds | — | Calming Verse, Aura of Courage | Hard control. |

## 3. Interactions

- **Burning + Cold damage:** extinguishes Burning and applies Slow for 1 round.
- **Poison + Regeneration:** poison wins; regen is paused.
- **Sleep + damage:** wake; damage dealt to a sleeping target gets +25% (not applied if the sleeper was woken the same round).
- **Haste + Slow:** cancel each other, both removed.
- **Bless + Curse:** cancel each other, both removed.
- **Bleeding on a moving target:** movement increases tick damage, which rewards Slow and Pin Down.
- **Silence on a Bard:** active songs end immediately; the unit can still use physical skills.
- **Wound (not a status):** a lingering attribute penalty (-1 to a random attribute per Wound, max 3) from being revived from Fallen (not from Downed). Cured by rest at an inn, a temple, or Restore. Wounds do not count toward the 12 statuses.

## 4. Called shots (D9)

**Availability:** any attack by a unit that has line of sight. The player picks a target region before attacking; it applies to melee, ranged and some spells (single target only). Cost: the to-hit modifier below. **Bosses and elites can have named weak spots** with different values.

| Region | To-hit mod | Damage mod | Effect (on hit) |
|---|---|---|---|
| Head | -20 | x1.2 | 25% chance to Stun 1 round or Blind 2 rounds |
| Body | 0 | x1.0 | Normal attack |
| Arms | -10 | x0.9 | Disarm: target deals -25% damage for 2 rounds (or drops weapon: Disarm skill) |
| Legs | -10 | x0.9 | Slow for 2 rounds |
| Wings / Tail | -15 | x1.0 | Wings: grounds a flyer for 3 rounds. Tail: disables its sweep for 2 rounds |

Effects have a **chance** unless noted, scaled by a rank in the weapon type: `chance = 25% + 2% x weapon rank`, minus the target's resistance.

### Regions by body type

| Body type | Regions available | Special notes |
|---|---|---|
| **Humanoid** | Head, Body, Arms, Legs | Standard. |
| **Beast** | Head, Body, Legs | No Disarm. Head hit may Daze (Stun). |
| **Insect** | Body, Legs, Tail or Sting | No head effect; Legs and Sting give Slow and sting disable. |
| **Undead (skeleton)** | Head, Body, Arms, Legs | Head hit may topple the skull (Stun); no Blind (no eyes). Zombies are humanoid-like. |
| **Ghost** | Body only | Immune to non-magical called shots. |
| **Slime** | Body only | Hits split large slimes. |
| **Construct** | Body, Arms, Legs | Head hit has no stun; Arms disable heavy attack; Legs Slow. |
| **Dragon** | Head, Body, Wings, Legs, Tail | Head: Blind; Wings: grounds; Tail: disable sweep. |
| **Elemental** | Body only | Immune to non-elemental called shots. |

### Player party called shots

Enemies also use called shots on the party (marked with a small icon in the telegraph). Heavy telegraphed attacks that target a head or legs show the target part. Players can mitigate with helms (head), boots (legs) and gloves (arms) giving a **region armor** bonus.

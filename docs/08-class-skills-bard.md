# Class Skill List: Bard (DRAFT v0.1)

Format and rules: see `02-class-skills-warrior.md`. Prices 1 / 4 / 9 / 16 SP; tiers open at levels 1 / 8 / 16 / 24. Cooldowns (cd) or once-per-battle only; no fatigue. Spells are a separate track (D11/D12). Signature (free at level 1): **Song of Rest**.

Bard identity: *supporter and debuffer through songs*. Songs are auras that last while the Bard keeps position and does not attack (lifted by Perfect Pitch at Tier 4). Few direct damage tools; the value is in what the party can do while the song plays.

## Tier 1: Basic (1 SP, level 1+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 1 | **Song of Rest** *(free signature)* | Aura | Heal nearby allies slightly each round; ends if you attack or move more than 2 tiles | Radius 3 |
| 2 | **Dissonance** | Aura | Enemies within 4 tiles suffer -10 to-hit | Radius 4 |
| 3 | **Lyric Memory** | Passive | Song school rank rises 25% faster from use | — |
| 4 | **Counter-Melody** | Reaction | When an ally within 3 tiles is hit by a spell, reduce its damage by 20%. | Once per round |
| 5 | **Echo Strike** | Active | Sonic attack at range 3 that Stuns on a critical hit. | cd 2 |
| 6 | **Rapier Wit** | Passive | Light blade skill ranks rise 25% faster | — |
| 7 | **Soothing Note** | Active | Remove Fear from one ally | cd 2 |
| 8 | **Tempo** | Active | One ally acts earlier in the initiative order this round | cd 3 |

## Tier 2: Advanced (4 SP, level 8+): 8 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 9 | **Anthem** | Aura | Allies within 3 tiles gain +1 Step | Radius 3 |
| 10 | **Lullaby** | Active | Put enemies in a radius-1 burst to Sleep | cd 4 |
| 11 | **Song of Courage** | Aura | Allies within 3 tiles are immune to Fear | Radius 3 |
| 12 | **Discord** | Active | Silence enemies in a radius-1 burst | cd 4 |
| 13 | **Counter-Song** | Aura | Allies within 3 tiles gain +15% resistance to spells | Radius 3 |
| 14 | **Harmonize** | Passive | Maintain two songs at once | — |
| 15 | **Cutting Words** | Active | Enemy loses 3 armor for 3 rounds | cd 3 |
| 16 | **Ballad of Heroes** | Aura | Allies within 3 tiles deal +10% damage | Radius 3 |

## Tier 3: Expert (9 SP, level 16+): 7 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 17 | **Encore** | Active | Repeat your last song effect for free | cd 5 |
| 18 | **Crescendo** | Active | All your songs are doubled for 2 rounds | Once per battle |
| 19 | **Requiem** | Aura | Undead within 4 tiles take damage each round and may flee | Radius 4 |
| 20 | **Chorus** | Passive | Song aura radius is +1 | — |
| 21 | **Song of Waking** | Active | Remove Sleep and Stun from allies within radius 2 | cd 4 |
| 22 | **Dirge** | Aura | Enemies within 4 tiles deal -15% damage | Radius 4 |
| 23 | **Mimic Voice** | Active | Create a false ally that draws enemy attention for 2 rounds | cd 5 |

## Tier 4: Master (16 SP, level 24+): 5 skills

| # | Skill | Type | Effect | Limit |
|---|---|---|---|---|
| 24 | **Song of Ages** | Active | Revive one Downed ally at 40% HP with a rare song | Once per battle |
| 25 | **Symphony** | Active | All songs at maximum strength for 3 rounds | Once per battle |
| 26 | **Perfect Pitch** | Passive | Songs continue while you attack or move | — |
| 27 | **Voice of Command** | Active | Charm one enemy for 1 round (bosses immune) | Once per battle |
| 28 | **Legend** | Passive | Party gains 10% more skill rank progress from fights | — |

## Totals and builds

- Full list 183 SP; a level 30 character has 75 SP (~14 skills).
- **Maestro:** Lyric Memory (1) → Anthem, Harmonize, Counter-Song, Cutting Words (16) → Chorus, Encore, Dirge (27) → Perfect Pitch (16) = 60 SP.
- **Trickster:** Dissonance, Soothing Note, Tempo (2) → Lullaby, Discord, Ballad of Heroes (12) → Mimic Voice, Requiem, Crescendo (27) → Voice of Command, Symphony (32) = 73 SP.

## Risks to test

- Aura upkeep (stay in place, do not attack) must still feel fun; make sure Bards have a decent non-attack action loop.
- Charm (Voice of Command) is high-impact; boss immunity is required.
- Multiple Bards stacking songs in a party: enforce one aura of each type per ally.

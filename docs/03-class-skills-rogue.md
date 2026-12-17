# Class Skill List: Rogue (DRAFT v0.1)

Format and rules: see `02-class-skills-warrior.md`. Tier prices 1 / 4 / 9 / 16 SP; tiers open at levels 1 / 8 / 16 / 24. Cooldowns (cd) or once per battle only; no MP, no fatigue. Signature (free at level 1): **Backstab**.

Rogue identity: *mobility and opportunity*. Flank, disrupt, finish wounded targets, handle locks and traps. The Rogue wins by position and timing, and is fragile if caught in the open.

## Tier 1: Basic (1 SP, level 1+): 8 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 1 | **Backstab** *(free signature)* | Passive | Flank bonus doubles: +50% damage from the side or back (instead of +25%). | — | Melee |
| 2 | **Slip Strike** | Active | Attack, then move 1 Step to the far side of the target (a quick flank reposition). | cd 2 | Melee |
| 3 | **Throwing Knife** | Active | Ranged attack (range 4) with a thrown blade; low damage, never needs ammo. | cd 1 | — |
| 4 | **Light Feet** | Passive | +1 Step each turn; ignore rough-terrain move cost. | — | — |
| 5 | **Dodge** | Passive | +8 evasion. | — | — |
| 6 | **Double Stab** | Active | Two weak hits instead of one. Each can flank. | cd 2 | Dagger/short blade |
| 7 | **Feint** | Active | Attack that lowers the target's evasion by 10 for 2 rounds. | cd 3 | Melee |
| 8 | **Quick Hands** | Passive | Using an item costs only 1 Step instead of your action. | Once per round | — |

## Tier 2: Advanced (4 SP, level 8+): 8 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 9 | **Hamstring** | Active | Called shot to the leg: damage and Slow for 2 rounds. | cd 2 | Melee/ranged |
| 10 | **Shadow Step** | Active | Teleport up to 4 tiles to an empty tile (needs line of sight). Ignores zone of control. | cd 4 | — |
| 11 | **Smoke Bomb** | Active | Blind enemies in a radius-1 burst, range 3. | cd 4 | — |
| 12 | **Evade** | Reaction | When attacked, move 1 tile away before the attack resolves; the attack misses if out of reach. | Once per round, cd 3 | — |
| 13 | **Rend** | Active | Hit that causes Bleeding for 3 rounds. | cd 3 | Melee |
| 14 | **Opportunist** | Passive | +20 to-hit and +15% crit chance against Stunned, Slowed or Asleep targets. | — | — |
| 15 | **Caltrops** | Active | Scatter a 2x2 hazard patch: enemies entering lose 2 Steps and take small damage. | cd 4 | — |
| 16 | **Deft Defense** | Passive | Attacks of opportunity and zone-of-control penalties against you are reduced by 1 Step. | — | — |

## Tier 3: Expert (9 SP, level 16+): 7 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 17 | **Venom Blade** | Active | Coat your weapon: next 3 hits poison. | Once per battle | — |
| 18 | **Vanish** | Active | Untargetable for 1 round; the next attack from stealth is a guaranteed flank. | Once per battle | — |
| 19 | **Deadly Precision** | Passive | +15% crit chance; crits ignore half of armor reduction. | — | — |
| 20 | **Decoy** | Active | Leave an illusion on your tile that absorbs the next hit aimed at you. | cd 5 | — |
| 21 | **Cheap Shot** | Active | Strike from behind to Stun for 1 round. Only works from the back arc. | cd 4 | Melee |
| 22 | **Ambush Training** | Passive | Always act in the first slot of round 1; +25% damage that round. | — | — |
| 23 | **Trap Master** | Active | Pick up a trap on an adjacent tile and re-place it anywhere within 3 tiles; works on enemy and party traps. | cd 3 | — |

## Tier 4: Master (16 SP, level 24+): 5 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 24 | **Mark for Death** | Active | Target takes +50% damage from all sources for 3 rounds. | Once per battle | — |
| 25 | **Blade Dance** | Active | Teleport between up to 3 enemies, attacking each. | Once per battle | Melee |
| 26 | **Ghost** | Passive | Your first attack each battle is an automatic critical hit. | — | — |
| 27 | **Coup de Grace** | Active | Instantly finish a Stunned, Slowed or Asleep non-boss target below 40% HP; bosses take triple damage instead. | Once per battle | Melee |
| 28 | **Killing Spree** | Passive | Killing a unit resets all of your cooldowns (once per battle). | — | — |

## Totals and builds

- Full list: 183 SP; a level 30 character has 75 SP (~41% of the list, ~14 skills).
- **Skirmisher:** Light Feet, Dodge, Throwing Knife (3) → Shadow Step, Evade, Smoke Bomb, Deft Defense (16) → Vanish, Decoy, Ambush Training (27) → Ghost (16) = 62 SP.
- **Assassin:** Double Stab, Quick Hands, Feint (3) → Rend, Opportunist, Hamstring, Shadow Step (16) → Venom Blade, Deadly Precision (18) → Mark for Death, Blade Dance (32) = 69 SP, with 6 SP left for Tier 1 extras.

## Risks to test
- **Backstab + Ghost + Deadly Precision** can one-shot casters; check damage ceilings.
- **Feint** (evasion debuff) stacks with Opportunist and Backstab; check combined to-hit stays under the 95% clamp.
- **Killing Spree** resets cooldowns of Shadow Step and Smoke Bomb: watch for chain abuse on swarm enemies.
- **Cheap Shot** stun must not stack with other stuns for a lock; add diminishing returns (D5 hard cap).

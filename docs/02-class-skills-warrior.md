# Class Skill List: Warrior (DRAFT v0.1)

Part of the Party & Combat spec (see `01-party-and-combat-spec.md`, §2.5.1).
All numbers are placeholders to tune in prototyping. Names are working titles.

## How to read this

- **Price / Opens** come from the skill-point rules: Tier 1 = 1 SP (level 1+), Tier 2 = 4 SP (level 8+), Tier 3 = 9 SP (level 16+), Tier 4 = 16 SP (level 24+).
- **Type:** *Active* uses the action (or part of it), *Reaction* triggers on an event, *Passive* is always on.
- **Limit:** cooldown (cd N = N rounds before reuse) or once per battle. No fatigue, no MP: Warrior skills use cooldowns only.
- **Needs:** equipment requirement. "Shield" = a shield equipped; "Melee" = a melee weapon.
- **Master list = 28 skills** (8 / 8 / 7 / 5). Signature skill (free at level 1): **Guard**.

Warrior identity: *hold the line*. Protect allies, control where enemies stand and who they attack, and win through durability and big, well-timed hits. Never a pure damage dealer: the Rogue flanks, the Mage bursts, the Warrior decides where the fight happens.

## Tier 1: Basic (1 SP, opens at level 1) — 8 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 1 | **Guard** *(free signature)* | Reaction | When an adjacent ally is hit, you take the hit instead. With a two-handed weapon this is a **Parry**: the same intercept, but you reduce the hit by only half as much as a shield would. | Once per round | Shield, or two-handed weapon (Parry) |
| 2 | **Shield Bash** | Active | Low-damage strike; stuns the target for 1 round on a hit. | cd 3 | Shield |
| 3 | **Power Strike** | Active | Attack for +50% damage at -15 to-hit. | cd 2 | Melee |
| 4 | **Hardy** | Passive | +10% maximum HP. | — | — |
| 5 | **Weapon Drill** | Passive | Melee weapon skill ranks rise 25% faster from use. | — | — |
| 6 | **Shove** | Active | Push an adjacent enemy 1 tile away (into hazards, off a ledge, out of an ally's way). Heavier targets resist. | cd 2 | — |
| 7 | **Brace** | Active | Improved Defend: +armor and cannot be pushed until your next turn. | — | — |
| 8 | **Heavy Carrier** | Passive | Reduces the Steps and initiative penalty of armor by 1. | — | — |

## Tier 2: Advanced (4 SP, opens at level 8) — 8 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 9 | **Cleave** | Active | Attack up to 2 adjacent enemies in one action. | cd 3 | Melee |
| 10 | **Taunt** | Active | Enemies within 4 tiles with line of sight suffer -20 to-hit against anyone but you for 2 rounds. | cd 4 | — |
| 11 | **Riposte** | Reaction | When an enemy melee attack misses you, counterattack for 50% damage. | Once per round | Melee |
| 12 | **Charge** | Active | Move up to 3 tiles in a straight line, ignoring zone of control, and strike the first enemy reached. | cd 3 | Melee |
| 13 | **Disarming Strike** | Active | Called shot to the arm: target deals -25% damage for 2 rounds. | cd 3 | Melee |
| 14 | **Iron Skin** | Passive | +2 flat armor reduction. | — | — |
| 15 | **Hold the Line** | Passive | Enemies that leave your adjacency pay 2 extra Steps instead of 1 (stronger zone of control). | — | — |
| 16 | **Battle Cry** | Active | Allies within 3 tiles gain +10 to-hit for 2 rounds and shake off Fear. | cd 5 | — |

## Tier 3: Expert (9 SP, opens at level 16) — 7 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 17 | **Second Wind** | Active | Heal yourself for 25% of maximum HP. | Once per battle | — |
| 18 | **Last Stand** | Active | You cannot drop below 1 HP for 2 rounds. | Once per battle | — |
| 19 | **Whirlwind** | Active | Attack every adjacent enemy. | cd 4 | Melee |
| 20 | **Shield Wall** | Active | You and up to 2 adjacent allies gain +armor for 2 rounds; allies in contact with you take 20% less damage. | cd 5 | Shield |
| 21 | **Execute** | Active | Strike for +100% damage against a target below 30% HP. Reduced effect on bosses. | cd 3 | Melee |
| 22 | **Unbreakable** | Passive | Stun, Slow and Fear last half as long on you. | — | — |
| 23 | **Bodyguard** | Active | Choose an ally: for 3 rounds every attack on them hits you instead (no per-round limit), at 25% reduced damage. | cd 4 | Shield |

## Tier 4: Master (16 SP, opens at level 24) — 5 skills

| # | Skill | Type | Effect | Limit | Needs |
|---|---|---|---|---|---|
| 24 | **Unstoppable** | Active | For 3 rounds you ignore stun, slow, pushes and zone of control, and gain +2 Steps. | Once per battle | — |
| 25 | **Warlord's Challenge** | Active | Duel one enemy for 3 rounds: it can only attack you, and you deal +30% damage and take -30% damage from it. Bosses resist partially. | Once per battle | Melee |
| 26 | **Earthshaker** | Active | Slam the ground: enemies within 2 tiles take damage and are stunned 1 round. Allies are unharmed. | Once per battle | Melee |
| 27 | **Bulwark** | Passive | Guard has no per-round limit, and intercepted hits are reduced by 30%. Requires Guard. | — | Shield |
| 28 | **Avenger's Fury** | Passive | Whenever an ally within 4 tiles is Downed, gain +25% damage for the rest of the battle (stacks 3 times). | — | — |

## Totals and build examples

- Full list cost: 8 x 1 + 8 x 4 + 7 x 9 + 5 x 16 = **183 SP**. A character earns **75 SP** by level 30, so about **41%** of the list is reachable (roughly 14 skills of mixed tier). That matches the design target.
- **Tank build:** Hardy, Brace, Heavy Carrier (3 SP) → Iron Skin, Hold the Line, Taunt (12) → Shield Wall, Bodyguard, Unbreakable (27) → Bulwark (16) = 58 SP, 13 skills with SP to spare for Tier 1 extras.
- **Striker build:** Power Strike, Weapon Drill, Shove (3) → Cleave, Charge, Disarming Strike, Riposte (16) → Whirlwind, Execute (18) → Warlord's Challenge, Avenger's Fury (32) = 69 SP, 11 skills.
- Both builds are possible with Guard, so the signature skill is a floor, not a trap.

## Notes and risks to test

- **Guard works with a shield or a two-handed weapon (decided).** The two-handed version is a Parry with a smaller damage cut, so both Warrior styles keep their signature skill. Skills that need a Shield (Shield Bash, Shield Wall, Bodyguard, Bulwark) remain shield-only, which is the trade-off for going two-handed.
- **Taunt** is a to-hit penalty, not forced targeting, so AI stays readable and the Warrior cannot hard-lock enemies out of attacking casters.
- **Execute and Warlord's Challenge** must have boss caps or they trivialize boss fights.
- **Bulwark + Bodyguard + Shield Wall** all reduce damage taken: watch for a near-invulnerable stack in tuning.
- **Promotion hooks (later):** Knight (protector) could convert Guard into an area aura; Berserker (damage) could convert Power Strike and Execute into health-for-power trades.

# Skill Evolution: Use-Based Growth (DRAFT v0.1)

Inspired by the *Dungeon Crawler Carl* system: skills and spells start modest and grow through use, with major upgrades at milestone levels. Research caveat: web search confirmed only that classes do not level but skills do, that some skills level by repeated use, and that achievements are separate from XP ([Books of Brilliance](https://booksofbrilliance.com/2026/12/08/dungeon-crawler-carl-classes-explained/), [Fist Full of Wits](https://fistfulofwits.com/2026/07/16/class-classes-litrpgs-implications-of-game-systems-7-16-26/)). Specifics (potions, Magic Missile at levels 15 and 20) come from the user's recollection and were not verified online.

## Decisions so far

| # | Decision |
|---|---|
| E1 | **Hybrid model (decided):** skill points buy and unlock a skill or spell (existing shop, doc 02-11), then each owned skill has its own **skill level** that rises with use. |
| E2 | **Skill level structure (decided, from DCC):** skills level 1 to 15 through use. Every level adds a modest, steady improvement. **Evolutions happen at levels 5, 10 and 15** (the skill changes form, adds a new effect or area). Beyond 15, progress is **gated**: levels 16 to 20 must be **unlocked per character and per skill** by a special means (item, device, quest, trainer, or other special reason). Each level past 15 is a **large** jump (16 is substantially better than 15, 17 is big again). Level 20 is the godlike peak. |
| E3 | **Breakthrough (levels 16 to 20), decided:** each skill's levels 16 to 20 are unlocked by a **Breakthrough**, earned through any of several routes: a **rare item** (e.g. a skill potion or stone), a **master trainer's trial**, or a **quest**. Routes vary by skill and class so there is always something to hunt. Unlocks are per character and per skill. |
| E4 | **Use XP (decided):** each use of a skill or spell earns **skill XP**, scaled by challenge (more for a meaningful effect on a real enemy or ally in need, little against trivial enemies). XP needed per skill level rises steeply: early levels about 2 fights each, levels 12 to 15 many fights. Anti-grind by design. Exact curve to be set in a later pass. |
| E5 | **Scope (decided):** everything a character owns levels and evolves by use: class skills bought in the shop, spells, weapon and armor proficiency, and racial and class passives (passives level from relevant events, e.g. Hardy from damage taken). One consistent rule. |
| E6 | **Evolution choice (decided):** at each evolution (5, 10, 15) the player picks **one of two forms**. Authoring is large (2 forms x 3 evolutions = 6 forms per skill), so the plan is to write them for spells and signature skills first, then phase in the rest; skills without authored branches use a generic "stronger" evolution until written. |
| E7 | **Shop unchanged (decided):** skill-point prices (1/4/9/16), tier level gates (1/8/16/24), income and reveal rules stay as in spec §2.5.1. Every owned skill, whatever its tier, then levels 1 to 15 by use on top of that. |

| E8 | **Items and granted skills (decided):** **skill books and potions** exist (see section 5), and **races and classes grant skills** that level by use (section 6). Achievements were **not** selected and are parked. |

## 1. Summary of the model

1. **Unlock:** a skill or spell is obtained from the **shop** (skill points), a **skill book**, a **race or class grant**, or (spells) by character level as in doc 12.
2. **Level by use:** every owned skill has its own level **1 to 15**. Use earns skill XP (E4).
3. **Evolve at 5, 10, 15:** pick one of **two forms** (E6). Between evolutions each level adds a steady increment (about +4% power or +1 effect step; see section 3).
4. **Breakthrough (16 to 20):** unlocked per skill by item, trainer or quest (E3). Levels 16 to 20 are large jumps and need steeply more XP.
5. Character level, class and race still set what you can buy and your attributes, but **they never cap a skill's level** (E7).

## 2. Skill XP rules and curve

- **Per use:** base 2 skill XP. Multipliers: x2.0 for a use that is decisive (kills, saves an ally, hits a boss weak spot), x1.0 normal, x0.5 against enemies 5+ levels below, x0.25 against enemies 10+ below or in auto-battle. A use that does nothing (no target hit, no healing needed) earns 0.
- **XP for the next level:** `need(N) = round(4.5 x N^1.9)` for levels 1 to 15.
- **Pace target:** a core skill used about 4 times per fight earns about 8 XP per fight, so level 15 arrives around fight 450 (about the end of the game, after the Flag 1 pacing change), while level 5 arrives within the first 15 fights. Rarely used skills level slowly, by design.

| Skill level reached | XP for that level | Cumulative XP |
|---|---|---|
| 2 | 4 | 4 |
| 3 | 17 | 21 |
| 4 | 36 | 57 |
| 5 | 63 | 120 |
| 6 | 96 | 216 |
| 7 | 135 | 351 |
| 8 | 182 | 533 |
| 9 | 234 | 767 |
| 10 | 293 | 1060 |
| 11 | 357 | 1417 |
| 12 | 428 | 1845 |
| 13 | 505 | 2350 |
| 14 | 588 | 2938 |
| 15 | 677 | 3615 |

Evolutions occur at the XP for **level 5, 10 and 15** (cumulative XP 80, 706 and 2411).

**After a Breakthrough**, each level costs 1.5x the previous multiple: `need(N) = round(4.5 x N^1.9 x 1.5^(N-14))` for N = 15 to 19.

| Skill level reached (after Breakthrough) | XP for that level | Cumulative XP |
|---|---|---|
| 16 | 1158 | 4773 |
| 17 | 1964 | 6737 |
| 18 | 3306 | 10043 |
| 19 | 5528 | 15571 |
| 20 | 9190 | 24761 |

(Breakthrough levels are meant to be rare. Most players will push only a few signature skills past 15.)

## 3. How power scales per level (guideline)

- **Damage and healing skills:** +4% effect per level between evolutions, so level 5 is about +16% over level 1.
- **Cooldown skills:** -1 cooldown at levels 8 and 13 (minimum 1).
- **Once-per-battle skills:** become twice-per-battle at level 12 (or gain a second effect, authored per skill).
- **Passive skills:** the stat bonus grows by +1 step every 2 levels.
- **Evolution jumps:** at 5, 10 and 15 the skill changes shape (see the worked example).
- **Breakthrough jumps:** levels 16, 17, 18, 19 and 20 each add about +25% effect, so a level 20 skill is roughly 2x its level 15 self, plus a signature godlike effect at 20.

## 4. Worked example: Magic Missile (the tier 1 Arcane spell, renamed from Magic Bolt)

Level 1 is the little single-target "squirrel killer." Forms: A = the left branch, B = the right branch.

| Level | Form | What it does |
|---|---|---|
| 1 | Magic Missile | One dart, never misses, 8 to 12 damage, range 6. |
| 2 to 4 | same | +4% damage per level. |
| **5** | **Choose:** **A. Twin Missiles** / **B. Seeking Missile** | A: two darts that can split between two targets. B: one dart with +2 range that curves around cover and ignores line of sight. |
| 6 to 9 | same | +4% per level; at level 8 the MP cost drops by 1. |
| **10** | **Choose:** A1 **Barrage** / A2 **Piercing Volley** (from A); B1 **Hunter Missile** / B2 **Seeker Swarm** (from B) | A1: 3 darts, each can pick a target. A2: darts pass through the first enemy. B1: a homing dart that tracks a marked target for 2 rounds. B2: 4 weak homing darts, ideal against swarms. |
| 11 to 14 | same | +4% per level. |
| **15** | **Choose:** two final forms per branch (Missile Storm / Arcane Lance for A; Hunter's Mark Salvo / Swarm of Stars for B) | Example: **Missile Storm**: 5 darts across up to 3 targets; **Arcane Lance**: a piercing line beam for heavy damage. |
| 16 to 19 | Breakthrough levels | Each +25% effect; 17 adds +1 dart or +1 target; 19 removes its cooldown or MP floor. |
| **20** | **Godlike** | Final form signature: e.g. **Starfall Barrage**: 10 missiles at all visible enemies, MP cost halved, cannot be dodged. |

## 5. Skill books, potions and Breakthrough items

| Item | Effect | Rarity | Notes |
|---|---|---|---|
| **Skill Book** (class skill) | Teaches one skill from the character's own class list (any tier whose level gate is open) without spending skill points; the book names the skill, so it is a **targeted** loot find | Uncommon to rare (scales with tier) | Consumed on use. Revealed skills are unaffected. |
| **Skill Book** (off-class) | Teaches a skill from another class at **50% effect** until a Breakthrough-grade item is applied; only tier 1 to 2 | Rare | Cross-class variety without breaking class identity. |
| **Skill Potion** (Minor / Greater / Grand) | Grants a lump of skill XP to one skill (100 / 400 / 1500) | Common to rare | Cannot push past level 15 without a Breakthrough. |
| **Breakthrough Stone** | Unlocks levels 16 to 20 for **one** chosen skill (the skill must be at level 15) | Very rare; boss drops | Single use. |
| **Master Trainer Trial** | A town or dungeon NPC offers a combat trial that grants a Breakthrough for a skill family | Authored per region | Rewards exploration. |
| **Skill Quest** | A quest chain whose reward is a Breakthrough for a signature skill | Authored | Rare and memorable. |

Rules: a Breakthrough only unlocks the gate; the XP must still be earned. Each skill needs **its own** Breakthrough (one Stone per skill). Only skills at level 15 can be targeted.

## 6. Race and class granted skills

- **Race skill (1 per race, leveled by use, evolves at 5, 10, 15 like any skill):**
  - Human **Quick Study**: levels as you gain any skill XP; evolves into more shared XP to allies.
  - Elf **Keen Sight**: levels on ranged attacks and spotting hidden enemies; evolves into longer range and trap sense.
  - Dwarf **Stonebound**: levels from damage taken and poison resisted; evolves into damage reduction and knockback immunity.
  - Halfling **Slip Past**: levels from moving through allies and escaping zone of control; evolves into ghost steps.
  - Wildkin **Keen Senses**: levels from forest steps and ambush avoidance; evolves into tracking and pack scent.
- **Class mastery (1 per class, free at level 1):** a passive that levels with the class's core role and evolves at 5, 10, 15: Warrior *Bulwark Training* (damage absorbed), Rogue *Opportunist's Eye* (flank hits), Mage *Arcane Attunement* (spell casts), Cleric *Divine Grace* (healing done), Paladin *Oathkeeper* (damage prevented), Ranger *Wild Instinct* (ranged hits), Bard *Perfect Ear* (song rounds), Monk *Inner Ki* (unarmed hits), Druid *Green Bond* (terrain spells), Spellblade *Arcane Edge* (spell+attack combos).
- The **signature skill** (free at level 1) remains the class's defining active; the class mastery is a separate passive.

## 7. Autonomous defaults (flag any to change)

| # | Default |
|---|---|
| E9 | Weapon and armor "ranks 0 to 10" become **skill levels 1 to 15** under this system, with evolutions as "mastery forms" (e.g. Sword 5: *Parry Stance* or *Open Guard*). |
| E10 | Spells: the character-level tier gate (1/5/10/15/20/25) still decides what a character may learn (doc 12); every learned spell then levels 1 to 15 by use. |
| E11 | Skills that already are once-per-battle or have long cooldowns get a second evolution effect rather than more damage. |
| E12 | Enemies and bosses **do not** level skills; they have fixed forms. (Optional later: enemies with evolved versions of player-known skills as foreshadowing.) |
| E13 | Skill level, XP and chosen forms are stored per character; part of the save record (doc 18/22 updated). |
| E14 | Auto-battle earns 0.25x skill XP (anti-grind). |
| E15 | Evolution choices are made on the next rest or immediately after the battle, in a short "Evolve" screen with previews; they are **permanent** (consistent with no respec). |

## 8. Scope reduction (user concern: Ultima-style game, not a full DCC world)

| # | Decision |
|---|---|
| E16 | **Showcase few, auto-scale the rest (decided).** Only about **3 signature skills per class** and **1 flagship spell per school** get full two-choice evolutions at 5/10/15 (about 35 skills plus 5 spells, roughly 40 to 50 authored). Every other skill and spell **scales automatically** with level (+4% per level, a cooldown or cost improvement at levels 8 and 13) and receives **one automatic upgrade at level 10**, with no choices to write. Levels 16 to 20 (Breakthrough) apply only to showcase skills. Tasks #20 to #22 are rewritten accordingly once the actions review is done. |
| E17 | **World actions kept (decided):** (1) **Search, look and detect**, (2) **locks, traps and chests**, (3) **talk, persuade and barter**, (4) **camp, rest and forage**. **Not included for now:** steal/pickpocket, identify, crafting (parked; the Pickpocket skill stays in the Rogue list but works only as an optional scene action when stealing is added). Each kept action has field skills that level by use (E5). |
| E18 | **Who acts in world actions (decided):** the **best party member** for the relevant field skill is used automatically; that member earns the skill XP. |
| E19 | **Field skills (decided):** every character has all four field skills at level 1 (**Search, Lockpick, Persuade, Forage**), each levels by use and evolves like any skill (E5), and **classes get bonuses** (head start levels, extra effects): Rogue in Lockpick and Search; Bard in Persuade; Ranger and Druid in Forage; Cleric in Search for hidden magic and undead. Nobody is locked out of chests or dialogue; specialists are simply better. |
| E20 | **Dungeon and exploration features (decided):** all four: **traps** on tiles and chests, **secret doors and hidden rooms**, **darkness and light** (torches or a Light spell), and **levers, keys and simple puzzles**. So Search, Lockpick, trap tools and a light source all matter and need hooks. |
| E21 | **Camping (decided):** **free but risky.** The party can camp anywhere outside towns to restore HP and MP; each camp has an ambush chance (base 15%, modified by terrain, party Search level and Forage level). No rations. Inns remain a safe, paid alternative (10 gold x party level). Torches are cheap and limited; the Light spell is the free alternative. |
| E22 | **Showcase list accepted (decided):** the 30 showcase skills and 5 flagship spells in `30-gameplay-scope-audit.md` section 5. Swaps can be made later. |
| E23 | **Independent, stacking evolution picks (decided by me; flag to change):** at 5, 10 and 15 the player picks one of two forms, and picks stack across milestones (6 forms per showcase skill, 8 possible builds), instead of the branching tree in the section 4 Magic Missile example (which is illustrative). Level 20 is a single capstone. See `26-spell-evolutions.md` and `27-skill-evolutions-by-class.md`. |
| E24 | **Generic automatic upgrade for non-showcase skills (decided by me):** at level 10 an active with a cooldown loses 1 cooldown and gains +15% effect; a once-per-battle active becomes twice per battle; a reaction gains +25% effect; a passive's bonus grows 50%; an aura gains +1 radius. At levels 5 and 15 non-showcase skills get small bonuses (+1 range or -1 MP at 5; +10% effect at 15). Per-spell upgrades are listed in doc 26. |
| E25 | **Game length (triage Flag 1, decided):** 15 or more fights per level; enemy XP lowered to `5 x L^1.5`; skill XP curve coefficient raised from 3 to 4.5 so main skills still reach level 15 near the end. |
| E26 | **Skill XP weighting (review fix):** a skill used once per fight (cooldown 3+ or once per battle) would take over 1,000 fights to reach level 15 at 2 XP per use, so it would never evolve. Rule: a use of a skill with **cooldown 3 or more, or once per battle, earns x3 XP**; cooldown 2 earns x2; spells of tier 4+ earn x2. Passives and auras earn XP per round active (x0.5 per round, max 6 per fight). With this, such skills reach level 15 in roughly 400 to 450 fights like core skills. |

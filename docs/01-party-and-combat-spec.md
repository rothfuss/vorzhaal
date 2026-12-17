# Working Title: (TBD) — Design Spec, Part 1: Party & Combat

Status: DRAFT v0.2 (all Part 1 questions decided: see §10) — for discussion. Nothing here is locked until marked ✅.
Scope: player character, party structure, character progression, combat. World-building comes in Part 2.
**Index of all documents:** see `00-index.md`. Detail files supersede the short descriptions in this overview where they differ.
Delivery target: single-page HTML/JS game, no database. (Save-game storage decided: localStorage slots plus export/import file — see §9 and D7.)

---

## 0. Research Summary & What We Steal

| Source | What it does well | What we take | What we avoid |
|---|---|---|---|
| **Ultima III: Exodus** (1983) | Party of 4 as one icon on the overworld; separate tactical combat screen on a tile grid; 5 races x 11 classes; race caps stats; hybrid classes; MP-based casting. | Overworld→combat-screen split; grid combat with every party member as a distinct unit; race/class matrix with hybrids; stat caps by race. | Clunky menu-per-character input; classes that can't use ranged weapons (felt like a trap); fully random class "flavor" with little identity. |
| **Nahlakh** (Tom Proudfoot, 1994) | Party of **8**; no XP — characters improve only skills they *use*; limited movement steps per turn so positioning matters; targeting specific body parts, injury states; no random encounters; automap; heal-whole-party command; huge item variety (materials x properties); experimentable syllable-based spells. | Positioning-driven turn-based combat with movement budget; use-based skill growth; visible (non-random) encounters; injury as a tactical layer; QoL (automap, party-heal); material+property item generation (later, in loot design). | 200-hour length / single save slot; one-mistake-and-you're-dead brutality without recovery tools. |
| **Final Fantasy I** (1987) | Pick 4 jobs from 6 at start — the party *is* your build; clear role identity (Fighter/Thief/Black Belt/Red/White/Black Mage); simple readable menu combat; class-change upgrade mid-game. | "Choose your party's composition at the start" fantasy; strong, legible class roles; a mid-game class promotion; spell **tiers** gating power. | Dead-weight classes (Thief/Black Belt were weak; Black Belt's value was hidden); no meaningful positioning; wasted attacks on dead targets. |
| **Wizardry / Bard's Tale / Might & Magic** (from general knowledge — not re-verified this session) | Front/back row; party as a "unit of roles"; resource attrition. | Front/back formation concept (adapted to the grid); attrition tension but with fair recovery. | Permadeath-by-surprise, unmapped mazes, instant-kill traps. |

**Design thesis:** *Ultima III's party-on-a-grid, with Nahlakh's movement-budget tactics and use-based growth, dressed with Final Fantasy's clean role identity.* Easy to read in one screenshot; deep when you plan.

---

## 1. Pillars

1. **Readable at a glance.** Every combat state fits on one screen with no hidden information the player couldn't reasonably see.
2. **Positioning matters.** Where you stand is as important as what you choose. (Nahlakh / Ultima III)
3. **Your party is your build.** Party composition at the start is a real, defining decision. (FF1)
4. **Growth comes from play.** You get better at what you do. (Nahlakh)
5. **Fair brutality.** Danger is real, but death always teaches something and always has a recovery path.
6. **Fast.** A typical fight is 2–4 minutes; a trivial fight is under 30 seconds (with a fast-forward/auto mode for trivial enemies).

---

## 2. The Player Character & Party

### 2.1 Party Structure (proposal)

- **Active party: 6** (between Ultima III's 4 and Nahlakh's 8). Big enough for real role coverage (tank / damage / ranged / healer / utility / flex), small enough for fights to stay quick.
- **Roster: up to 12.** Extra members wait at an inn/headquarters and can be swapped in outside of combat/dungeons.
- **Overworld:** the party moves as a single icon (Ultima style). Leader's sprite is shown.
- **Formation:** 2 rows × 3 columns pre-combat deployment. Front row starts closer to the enemy. You choose the formation on the party screen; it determines **starting positions** on the combat grid.

> ✅ **Decided (Q1):** 6 active members.

### 2.2 The Player Character ("the Leader")

Rather than a blank avatar, the player's character is **Member #1 and the party Leader**, with these special properties:

- Created by the player (name, race, class, portrait/sprite) — the same creation flow as every other member.
- **Cannot be dismissed** from the party roster. If the Leader falls in battle it's a normal downed state, but if *all* are downed → game over/reload (see §6.5).
- Carries the **narrative hook** (to be defined in world-building — e.g., an inheritance, an oath, a mark). Mechanically this should give one unique, small Leader-only perk (e.g., "Rally": once per fight, give an ally an extra action or remove a status). Prevents the Leader from being just another interchangeable slot.
- Other 5 slots: **custom-created** at start (FF1-style) *or* recruited in the world (later). Proposal: start with Leader + **3 custom** members, and 2 empty slots to be filled by recruitable NPCs with personality/side quests. That gives both build freedom and story characters.

> ✅ **Decided (Q2):** Leader + 3 custom members at the start + 2 recruitable companions (see `20-companions-and-leader.md`).

### 2.3 Races (5, each with one defining mechanical identity)

Stat caps use a 1–99 scale. Caps follow the Ultima III idea: race limits growth, not starting power.

| Race | Flavor | Stat tendencies | Racial trait |
|---|---|---|---|
| **Human** | Adaptable | No caps below 90; no stat above 99 | *Quick Study*: +10% skill-use gain |
| **Elf** | Graceful, arcane | +DEX, +INT; STR cap 70 | *Keen Sight*: +1 ranged range; resist Sleep |
| **Dwarf** | Stout | +STR, +VIT; DEX cap 70, INT cap 80 | *Stonebound*: resist poison; reduced knockback/push |
| **Halfling** *(Ultima III's "Bobbit" analog; name final)* | Small, lucky | +DEX, +WIS; STR cap 60 | *Slip Past*: can move through allied units / ignore first enemy zone-of-control per turn |
| **Wildkin** *(D4, revised W27)* | Highland feather- and fur-folk | +WIS, +VIT; DEX cap 75 | *Sure-Footed*: cannot be pushed into hazards, water or chasms; ice, bridge, ledge and deck tiles cost no extra; Shock -20% |

> ✅ **Decided (Q3):** classic fantasy races with an unusual fifth race (placeholder Wildkin, D4). Full numbers in `14-formulas-and-balance.md` §3.

### 2.4 Attributes

Five core attributes (Ultima III's four + Vitality):

- **STR** — melee damage, carry weight, heavy weapon/armor use
- **DEX** — to-hit, dodge, initiative, ranged damage, movement points
- **INT** — offensive spell power, MP (arcane casters)
- **WIS** — healing/divine power, MP (divine casters), status resistance
- **VIT** — max HP, resist poison/disease

Derived: HP, MP, Initiative, Move (MP-for-movement, called **Steps** to avoid confusion with magic), Armor, Evasion, Carry limit.

*(Luck is intentionally omitted from attributes — keep the math transparent. Halfling luck is a small crit bonus.)*

### 2.5 Classes

**4 base classes** (readable roles) and **hybrids** that cross them. Each class has a clear *one-line job* — avoiding the FF1 problem where classes felt like "stat differences only."

| Class | Type | One-line job | Signature mechanic |
|---|---|---|---|
| **Warrior** | Base | Hold the line, soak and deal melee damage | *Guard*: adjacent allies take less damage / Warrior intercepts one hit per round |
| **Rogue** | Base | Mobility, ranged pokes, disruption, traps/locks | *Flank*: bonus damage from behind/side; high Steps |
| **Mage** | Base | Area damage and control | Widest spell list; fragile; *Concentrate* (skip move for stronger spell) |
| **Cleric** | Base | Heal, buff, remove status, hurt undead | *Ward*: protective auras that persist by position |
| **Paladin** | Hybrid (Warrior+Cleric) | Armored healer/anti-undead | Smite + limited heals |
| **Ranger** | Hybrid (Warrior+Rogue) | Ranged damage and terrain specialist | Longest bow range; terrain-aware bonuses |
| **Bard** | Hybrid (Rogue+Mage) | Support and debuff via songs | Songs = auras lasting while the Bard holds position/doesn't attack |
| **Monk** | Hybrid (Warrior+Rogue) | Unarmored melee, high Steps, multiple hits | Bare-hand scaling; no armor penalty to move |
| **Druid** | Hybrid (Mage+Cleric) | Nature magic: terrain, summons, heals | Spells improved by terrain tiles |
| **Spellblade** | Hybrid (Warrior+Mage) | Melee + buff/self-cast (FF1 "Red Mage" analog) | Imbue weapon with elements |

**Rules for classes**
- **No dead classes:** every class can use a ranged option (a sling/dart/thrown weapon) so no one is helpless at distance (fixing a noted Ultima III frustration).
- **Promotion (FF1-style):** at a story milestone, each character may undergo a *class promotion* (e.g., Warrior→Knight/Berserker choice) that unlocks a new action and visual change. Details in Part 2 (needs world context for gating).
- **Starting 4 vs hybrids:** to preserve FF1's "choose your party" feel, hybrids are available at creation (not unlocked later), with a slightly slower growth curve to balance their breadth.

### 2.5.1 Class Abilities: Skill-Point Shop ✅ (full per-class lists in files 02 to 11)

**System v3 ✅ (decided: income and prices both escalate):**

*Principle: each tier has a "tier number" T (1 to 4). Income during that tier's levels is T points per level, the price is T x T, and so a new skill of that tier takes about T levels of saving.* The rule is easy to remember and keeps pacing consistent from start to finish.

| Tier | Opens at level | SP earned per level-up (at those levels) | Price | Saving time at that income |
|---|---|---|---|---|
| 1 Basic | 1 | 1 (levels 1 to 7) | 1 SP | 1 level |
| 2 Advanced | 8 | 2 (levels 8 to 15) | 4 SP | 2 levels |
| 3 Expert | 16 | 3 (levels 16 to 23) | 9 SP | 3 levels |
| 4 Master | 24 | 4 (levels 24 to 30) | 16 SP | 4 levels |

- **Total income: 75 SP by level 30** (7 + 16 + 24 + 28), plus the free signature skill. Unspent points are banked and never expire.
- **Build size:** 75 SP buys roughly 14 skills of mixed tier out of about 28 on the master list, or about 4 Master skills if you go all in. Half the list is yours, so each build is a real choice and no character owns everything.
- **Catch-up works in your favour:** a high-level character can spend spare points on cheap Tier 1 skills they skipped (1 SP each), so banking never wastes points.
- **Note:** "three low skills or one high skill" still holds loosely (three Tier 1 skills cost 3 SP, a Tier 3 skill costs 9), but price gaps now widen with tier, so high-end skills feel properly expensive.
- **Level gate, not affordability, controls what you can see.** A tier opens at its level. A level 20 character can see Tier 1–3 skills, but not Tier 4 until 24. This replaces the old rule where affordability decided visibility.
- **Random reveal: 1 new skill per level-up**, drawn at random from the unrevealed skills of tiers your level has opened. **Once revealed, a skill stays on offer until bought**, so the shop only grows. *(Changed from 2 per level: with level gates the master list would otherwise run out of things to reveal, see the math below. Confirmed.)*
- **Tier-opening guarantee:** the first level-up after a tier opens (8, 16, 24) reveals a skill from that new tier, so a new tier is never silent for long.
- **Why this fits:** a master list of about 28 skills per class (8 / 8 / 7 / 5 by tier) is revealed at 1 per level in step with the gates: Tier 1 fills levels 1 to 8, Tier 2 levels 8 to 16, Tier 3 levels 16 to 24, Tier 4 levels 24 to 30. At 2 reveals per level the list would need about 50+ skills per class (about 500 for 10 classes) to avoid empty reveals.
- **No respec (decided):** skill purchases are permanent.
- **Free signature skill at level 1** (decided): the first Tier 1 entry in each class's row (e.g. Guard, Backstab, Concentrate, Ward).
- Rules for abilities: no fatigue. Martial abilities use **cooldowns** (in rounds) or **once per battle**; casters use MP. Spells are a separate track (spell tiers by level and skill rank, see §3.7), not bought with SP. Names are placeholders.
- The table below is the original **seed** (kept for reference); the full 28-skill lists are in `02-class-skills-warrior.md` through `11-class-skills-spellblade.md` and supersede it. Original note: the table below is the **seed for each class's master list**, not a fixed unlock order. Each class needs about 28 skills in total (8 / 8 / 7 / 5 by tier), so the master list must be expanded later. The seed's six entries per class cover Tiers 1 to 3; Tier 4 finishers are still to be written.

| Class | Tier 1 | Tier 1 | Tier 2 | Tier 2 | Tier 3 | Tier 3 |
|---|---|---|---|---|---|---|
| **Warrior** | *Guard* (intercept one hit on an adjacent ally per round) | *Shield Bash* (stun, cd 3) | *Cleave* (hit 2 adjacent foes) | *Taunt* (nearby enemies prefer you, cd 4) | *Second Wind* (self-heal 25%, once/battle) | *Last Stand* (cannot drop below 1 HP for 2 rounds, once/battle) |
| **Rogue** | *Backstab* (flank bonus doubled) | *Slip Strike* (reposition attack) | *Hamstring* (limb shot slows, cd 2) | *Shadow Step* (teleport 4 tiles, cd 4) | *Venom Blade* (poison weapon, 3 uses/battle) | *Vanish* (untargetable 1 round, once/battle) |
| **Mage** | *Concentrate* (skip movement for a stronger spell) | *Arcane Focus* (shorter cast time) | *Reshape* (change a spell's area: burst↔line) | *Counterspell* (interrupt a casting enemy, cd 3) | *Elemental Attune* (pick an element each battle: +25%) | *Overchannel* (+50% spell power, costs HP, cd 5) |
| **Cleric** | *Ward* (protective aura in a small area) | *Turn Undead* (flee/stun undead) | *Triage* (first heal each round is cheaper) | *Sanctuary* (tile zone enemies can't enter, 3 rounds) | *Martyr* (take an ally's wound in exchange for full heal) | *Divine Intervention* (revive all Downed allies, once/battle) |
| **Paladin** | *Smite* (bonus holy damage, cd 2) | *Lay on Hands* (heal by spending own HP) | *Aura of Courage* (allies near you resist Fear) | *Holy Charge* (move+strike line, cd 4) | *Oath Ward* (damage shield on self and one ally) | *Judgement* (big holy hit, heals you for half, once/battle) |
| **Ranger** | *Longshot* (+range) | *Mark Prey* (ally ranged +hit on target) | *Pathfinder* (ignore terrain move costs) | *Volley* (area arrow burst, cd 3) | *Trapper* (lay a snare tile, 2 per battle) | *Camouflage* (+evasion while in cover/forest) |
| **Bard** | *Song of Rest* (heals small amount each round to nearby allies; ends if Bard attacks) | *Dissonance* (enemy -hit aura) | *Anthem* (+1 Steps aura) | *Lullaby* (sleep, area) | *Encore* (repeat last song for free, cd 5) | *Crescendo* (all songs doubled for 2 rounds, once/battle) |
| **Monk** | *Flurry* (2 weak hits instead of 1) | *Deflect* (reduce first ranged hit) | *Pressure Point* (called-shot stun) | *Wind Step* (+2 Steps for a turn, cd 3) | *Iron Body* (damage reduction while unarmored) | *Thousand Fists* (4 hits on one target, once/battle) |
| **Druid** | *Entangle* (root enemies in an area) | *Terrain Attune* (spells stronger on forest/water tiles) | *Summon Beast* (a temporary ally unit) | *Barkskin* (armor boost to ally) | *Storm Call* (area shock over 2 rounds) | *Rebirth* (revive one Fallen with nature reagent, once/battle) |
| **Spellblade** | *Imbue* (elemental weapon, 3 rounds) | *Arcane Strike* (attack + cast in one action) | *Blink Blade* (teleport 3 tiles + attack, cd 4) | *Spell Parry* (negate one spell, cd 5) | *Channel* (turn spell hits into mana) | *Dual Cast* (cast two spells, once/battle) |

**Class promotion** (mid-game, around level 15, story-gated): each class chooses between two paths, e.g. Warrior → Knight (protector) or Berserker (damage). Paths and numbers are in `19-class-promotions.md`; story gating is deferred to world-building.

> **Update (scope):** evolutions with player choice apply only to ~30 showcase skills and 5 flagship spells; everything else scales automatically. World actions and field skills are in `30-gameplay-scope-audit.md`.
>
> **Update:** every owned skill, spell and passive now also levels 1 to 15 by use, with evolutions at 5/10/15 and Breakthrough levels 16 to 20. See `25-skill-evolution.md`. This supersedes the older "skill ranks 0-10" wording below.

### 2.6 Progression

Two layers, combining the clarity of levels with Nahlakh's "use it to improve it":

1. **Character Level (1–30)** from XP, earned by *participation* in combat (not just killing blow). Level-ups raise HP/MP and grant attribute points toward race caps. Simple, familiar, rewarding.
2. **Skill levels (use-based)** for every skill, spell, field skill and weapon or armor mastery (1 to 15, with evolutions; see doc 25). Levels rise through *use*, with diminishing gains vs. weak enemies. Ranks gate item eligibility and improve to-hit/damage/spell efficiency.

This keeps big-number satisfaction (levels) *and* "I get better at what I use" (ranks) without Nahlakh's full XP-less complexity.

> ✅ **Decided (Q4):** levels + use-based skill ranks.

---

## 3. Combat System

### 3.1 Flow

1. **Trigger:** enemies are visible on the overworld/dungeon map (no random encounters, à la Nahlakh). Touching them — or being touched — starts combat. Some groups can be avoided, lured, or ambushed.
2. **Battlefield generation:** a **11×11 grid** (classic Ultima III dimensions) is built from the terrain where contact occurred (forest → trees as cover; shore → water impassable; dungeon corridor → walled lanes). Hand-authored templates + randomized props.
3. **Deployment:** party appears per its formation on one side; enemies on the other. Ambush/surprise changes who deploys closer/gets a free round.
4. **Rounds:** each round all units act once in **initiative order** (§3.2).
5. **Resolution:** win by eliminating or routing all enemies; lose by wiping the party; flee if the party reaches the escape edge (§3.9).
6. **Aftermath:** XP, loot, skill gains, injuries, tile cleanup.

### 3.2 Initiative & Turn Order

- Round-based, **visible initiative bar** at the top of the screen showing the next ~10 actors (FF-style readability).
- Initiative = DEX + weapon speed modifier + a d10, **rolled once at the start of the battle**; the order then stays fixed for the whole fight (decided in the review, D27). This lets the bar show the next ~10 actors truthfully and guarantees a telegraph gives the player exactly one full round to react. Haste and Slow change a unit's Steps and extra actions, and Hold swaps a unit with the next one in order once per round. Heavy armor/weapons slow you.
- Readied/delayed actions: a unit may **Hold** to move later in the order (once per round).

### 3.3 Action Economy: Steps + Action

Each turn, a unit has:
- **Steps** (movement budget): base = 3 + DEX/25, modified by armor weight, terrain, injuries. (Nahlakh-style)
- **One Action** (attack / cast / use item / special / defend / interact).
- Move and act in either order; moving *after* acting is limited to 1 step unless the class trait allows more (so "shoot and scoot" requires Rogues/Rangers).

### 3.4 Positioning Rules

- **Grid, 4-way movement** (Ultima III feel); diagonal attacks allowed for melee at adjacent diagonals? → *proposal: yes for attacks, no for movement* (keeps corridors meaningful, gives bigger threat zones).
- **Flanking:** attacking from the side/back of a target (relative to its facing) gets +25% damage / +to-hit. Facing is set by last move/attack. *(Subtle but cheap to implement and rewards positioning.)*
- **Zone of Control:** leaving an enemy's adjacent tile costs +1 Step ("disengage" penalty) — prevents trivial kiting without banning it.
- **Cover/Terrain:** forest/rubble give ranged cover (−to-hit for attackers); mud/water slow; hazards burn/poison.
- **Line of Sight:** required for ranged attacks and targeted spells; blockers are walls and large units.
- **Front/Back row** is *not* a separate system; it's emergent from grid position.

### 3.5 Actions

| Action | Notes |
|---|---|
| **Attack** | Melee (adjacent) or ranged (weapon range, LOS). |
| **Cast** | Choose spell → target tile/unit/area. Costs MP. |
| **Item** | Potion/scroll/thrown item. Costs the action. |
| **Defend** | Skip action for +armor/evasion till next turn. |
| **Special** | Class skill (Guard, Flank-strike, Smite, Song...). May have cooldowns or MP cost. |
| **Interact** | Open/close doors, pull levers, disarm traps, swap equipment (swap costs the action). |
| **Hold / Flee** | Delay turn / attempt to retreat (§3.9). |

### 3.6 Hit, Damage & Defense (transparent math)

> All numbers are **starting values** to tune during prototyping; the point is the *shape*.

- **To-Hit %** = base 70 + (Attacker skill rank × 2) + DEX bonus − (Defender evasion) − cover mod + flank mod, clamped 5–95.
- **Damage** = weapon base + STR/DEX modifier (by weapon type) + skill bonus; minus **armor reduction** (flat value that scales with armor type; floors at 1).
- **Crit:** 5% base; +on flank/backstab; doubles base weapon dice.
- **Elemental/Damage types:** Slashing / Piercing / Blunt / Fire / Cold / Shock / Holy / Shadow / Poison. Enemy resist/weak tables give the "learn the enemy" loop that FF made famous.
- **UI feature:** hovering a target shows **hit % and expected damage range**. (Removes the "hidden math" frustration of old games.)

### 3.7 Magic

- **Resource:** **MP pool** with spell **tiers 1–6**. Tier unlocks by level and skill rank. (Pool is more flexible than FF1's per-tier slots; the *tier gate* keeps FF1's "big spell later" progression.)
- **Schools:** Arcane (Mage), Divine (Cleric), Nature (Druid), Song (Bard), Martial (non-MP, uses cooldowns), plus Spellblade imbues.
- **Targeting:** single, line, burst (radius 1–2), cone, self-aura. Friendly fire is **on** for area damage (positioning matters!).
- **Casting rules:** some spells have **cast time** (resolves at the *start of caster's next turn*, interruptible by damage) — the strongest ones. Keeps big spells tactical, not just "press button."
- **Stretch goal (later, not core):** Nahlakh-style **syllable-composed spells** that let players experiment and discover variants. Cool, but requires deep content work; revisit after core combat is fun.

### 3.8 Status & Injury

**Status effects** (≈10, short and readable with icons): Poison, Sleep, Stun, Blind, Silence, Slow, Haste, Bless, Curse, Burning, Bleeding, Fear.

**Fatigue: CUT** (decided — no fatigue system). Heavy armor's cost is expressed through Steps/initiative penalties instead.

**Injury (light, readable, optional layer):**
- Instead of full body-part targeting (complex), use **Called Shot** (to-hit penalty: head -20, limbs -10; see D9 and doc 15): target *Head / Body / Limbs* on enemies with simple effects — Head: chance to Stun/Blind; Limbs: reduce Steps/slow; Body: normal damage. Enemies get designed weak spots; bosses may have specific parts.
- Party members gain **Wounds** only when revived from **Fallen** (a lingering −1 attribute until healed at an inn, temple or Restore). This is the "price" of a real defeat, not permadeath.

> ✅ **Decided (Q5):** simplified Called Shot. Full rules in `15-status-and-called-shots.md`.

### 3.9 Death, Defeat & Fleeing

- **0 HP = Downed** (decided in the review, D28). A Downed unit is out of the fight but can be revived in combat (Raise, Smelling Salts, Soul Candle). A **3-round timer** starts: if the unit is not revived within 3 of its own turns it becomes **Fallen**. Stabilize pauses the timer. If the party **wins** while a unit is still Downed, that unit gets up at 1 HP with **no Wound**. If the party flees, Downed units become Fallen.
- **Fallen** members need a stronger fix: Resurrection magic/item or a temple (costs gold). They return with reduced HP and a **Wound** (a lingering −1 to a random attribute, up to 3 Wounds, cured by rest at an inn, a temple or Restore). **Wounds come only from Fallen revival**, not from Downed revival (D29).
- **No permanent death of a single character** (decided): every individual fall is recoverable.
- **Total party loss (decided):** if all 6 members are Downed or Fallen at once, the screen reads **"Your party has been lost."** The game then returns to the **last save** (no rescue, no penalty beyond lost progress). This is the main source of classic-hard stakes, so save frequency and save UX matter (see §9). Can the party be lost with some members Fallen but others still standing? No: the fight continues while anyone stands.
- **Flee:** move any unit to the escape edge → unit leaves; the battle ends when all remaining living members flee. Chance-based "Retreat" command for the whole party costs the round, success depends on enemy speed. Boss fights can disallow fleeing (clearly signalled).

#### 3.9.1 Healing & Resurrection Ladder (every class family gets some access)

| Tier | Effect | Who | Notes |
|---|---|---|---|
| Items | Herb/Potion: small heal; Antidote; Smelling Salts (Downed → 1 HP) | Anyone | Cheap, limited stock; the safety net |
| 1 | **Mend**: heal one ally (small) | Cleric, Paladin, Druid | Cheap, single target |
| 2 | **Cure**: remove Poison/Sleep/Blind etc. | Cleric, Druid, Bard | Status removal is its own spell |
| 3 | **Heal**: heal one ally (large) | Cleric, Druid | Main in-fight healing |
| 3 | **Raise**: Downed ally returns at low HP | Cleric, Paladin | In combat; costs the caster's action |
| 4 | **Mass Mend**: heal all allies in an area | Cleric, Bard (song) | Area, radius 2 (friendly positioning matters) |
| 5 | **Restore**: cure a Wound | Cleric, Druid | Out-of-combat or in-town |
| 5 | **Resurrect**: Fallen ally returns (half HP, Wound) | Cleric | Costly: reagent or high MP; castable only on rest or in-combat at a heavy price |
| 6 | **Soul Call**: bring back everyone Fallen | High-level Cleric | Rare, late-game, boss-fight clutch spell |
| Place | **Temple** services in towns: heal, cure, resurrect, restore for gold | NPC | Gold sink; scales with level |

**Resurrection access (decided): many routes, class-dependent.** There is no single "the" resurrection method. Instead, a spread of options so different party builds recover in different ways:
- **Spells:** Raise / Resurrect / Soul Call for Clerics; Paladins get a weaker, self-costly version; Druids revive via nature reagents/shrines; Bards via a rare song.
- **Items:** reagents, scrolls, relic charms, consumable one-shot "revive" items, boss-dropped artifacts (some revive multiple members).
- **Places:** town **temples** (reliable, always available, cost gold), plus shrines/healing springs found in the world.
- **Class/party flavor:** each class family has its own route and cost (MP, reagent, HP sacrifice, gold, time), so no single class is mandatory.
- **Temple is the dependable fallback** that keeps individual deaths from ever being a dead end.

Design rule: healing is **strong enough to recover** but never free: it costs MP, rare reagents, gold, or a turn (the Cleric's action is the party's most valuable). This supports classic-hard without permadeath.

### 3.10 Enemy Design & AI

- **Role archetypes:** Brute, Skirmisher, Archer, Caster, Healer, Summoner, Swarm, Boss.
- **AI** is simple, rules-based and **readable**: each type has a priority list (e.g., Archer: stay at max range; Brute: attack nearest; Caster: target lowest-armor). Telegraphs for big attacks (a tile highlight 1 round ahead) instead of hidden surprises. (Fair brutality pillar)
- **Group composition** designed to demand different party solutions (e.g., ranged archers behind a frontline brute → flank/fast Rogue or area spell).
- **Bosses:** multi-phase, multi-tile, with positioning puzzles (move out of telegraph, break a pillar).

### 3.11 Rewards

- **XP** shared among participants; **skill rank progress** per individual by usage.
- **Loot:** drops + chests. Later design: Nahlakh-style **material × property** item generation (iron/steel/silver × keen/venomous/etc.) as a cheap path to large item variety.
- **Gold** and consumables.

### 3.12 UI/UX (browser)

- Mouse-first, keyboard-optional. Click unit → highlighted reachable tiles → click target. Arrow keys / WASD + hotkeys (A, C, I, D) for the retro crowd.
- **Combat log** panel; **initiative bar**; **hover tooltips** with hit% and damage range; **undo move** (until you act) — big quality-of-life win in a mouse UI.
- **Auto-battle / fast-forward** for trivial encounters (all enemies far below party level).
- **Party-heal command** outside of combat (Nahlakh QoL).

---

## 4. Worked Example (sanity check)

A 6-member party meets 3 goblin archers behind 2 goblin brutes in a forest clearing.
- Initiative bar shows Rogue and 2 archers go first.
- Warrior steps forward and uses Guard to protect the Mage, taking position as a body-block; Mage hesitates because a fireball hits allies if cast at radius 2 — chooses to target a corner archer instead.
- Rogue uses 5 Steps to flank an archer from behind for +25% — kills it. Cleric heals the Warrior.
- Enemy brute attacks the Warrior; telegraphed heavy swing one tile — Warrior steps out. Result: the player made 3+ interesting decisions in one round, all readable.

---

## 5. Technical Notes (for later, implementation-minded)

- **Data-driven:** classes, races, spells, enemies, items in JSON/JS data files. Combat engine reads rules, no hardcoded content.
- **Deterministic RNG:** seeded PRNG so a save restores exact state and bug reports are reproducible.
- **Rendering:** HTML5 Canvas, tile-based, with CSS for UI panels. Pixel art (16×16 or 32×32 tiles).
- **Separation:** pure-logic combat module (testable in Node, no DOM) + thin renderer/input layer.

## 6. Out of Scope for Part 1
World map, towns, quests, story, faction/NPC detail, economy, crafting, full item list, sound/art direction.

## 7. Risks
- **Scope creep from depth** (flanking + injuries + cast times + ZOC): mitigated by phasing — see §8.
- **Combat length** with 6 vs enemies: mitigated by auto-battle and fast animations.
- **Balance:** hybrids vs base classes.

## 8. Suggested Implementation Phases (combat)
1. **Core:** grid, initiative, Steps + Action, attack/damage/to-hit, 4 base classes, 3 enemy types.
2. **Positioning:** flanking, ZOC, cover, LOS.
3. **Magic:** MP pool, tiers, areas, friendly fire, cast-time spells.
4. **Depth:** status, called shots, wounds.
5. **Hybrids + promotion + bosses.**
6. **Polish:** UI conveniences, auto-battle.

## 9. Deferred: Saving (for a later conversation)
Note: since "Your party has been lost" returns to the last save, saving is now core to difficulty. ✅ Decided: **save anywhere outside combat** (Ultima III style), multiple save slots. Autosave: **one rolling autosave slot** written on entering a town or dungeon (triage Flag 5), separate from manual slots. Storage method (localStorage + export file) still to be decided.

Raised by you; noting only an early technical flag: **cookies hold ~4 KB**, which a 6–12 member party with inventory will exceed. **localStorage** (~5 MB) is the usual fit for "no database," plus **export/import save-file** as a safety net, since browsers can clear storage. We'll decide when we get there.

---

## 10. Decisions Needed (summary)
- ✅ **Q1** Active party size: **6** (decided)
- ✅ **Q2** Leader + custom members + recruitable NPCs (decided)
- ✅ **Q3** Classic fantasy races, with an unusual fifth race (decided)
- ✅ **Q4** Levels + use-based skill ranks (decided)
- ✅ **Q5** Called shot (head / body / limbs) (decided)
- ✅ **Q6** Death is always recoverable; no Iron Mode / permadeath (decided)
- ✅ **Q7** Classic-hard difficulty, with recoverable death (decided)

---

## 11. Autonomous Decision Log (made without player input; revisit any you dislike)

These defaults let the follow-up tasks proceed without waiting. Each can be overruled later.

| # | Topic | Default decision |
|---|---|---|
| D1 | Level cap and XP curve | Cap 30. XP to next level = 100 x level^1.6 (rounded). Enemy XP = 5 x enemy level^1.5; early levels discounted (see doc 14). Triage: long journey, 15+ fights per level after level 10. |
| D2 | Starting stats | Each attribute starts 10 to 14 by class, plus race tilt. Creation grants 6 free points. Attribute points per level-up: 3 (auto-assigned by class plus 1 free). |
| D3 | HP / MP | HP = 20 + VIT x 2 + level x (4 + VIT / 10). MP (casters) = INT or WIS x 1.5 + level x 3. Hybrids use 70% of their casting stat. |
| D4 | Fifth race | "Wildkin" (highland feather- and fur-folk), revised in W27: +WIS, +VIT; DEX cap 75; trait *Sure-Footed* (see doc 14 section 3). The earlier DEX/WIS tilt duplicated the Halfling and was dropped. |
| D5 | Status effects (final list, 12) | Poison, Sleep, Stun, Blind, Silence, Slow, Haste, Bless, Curse, Burning, Bleeding, Fear. Durations in rounds; hard cap 5 rounds except Curse. |
| D6 | Tile and screen | 16x16 pixel tiles, integer scaling (2x to 4x). Combat grid 11x11. Canvas for the map, HTML/CSS for UI panels. |
| D7 | Saving | Multiple slots in localStorage (not cookies, which are too small), plus **Export / Import save file** as JSON. Save anywhere outside combat. No autosave in v1. |
| D8 | Party lost | Screen "Your party has been lost." Offers: Load Save, or Quit to Title. No rescue, no penalty beyond lost progress. |
| D9 | Called shots | Head: -20 to-hit, chance of Stun or Blind. Body: normal. Limbs: -10 to-hit, Slow or Disarm. Unavailable against enemies without those parts (slimes, ghosts). |
| D10 | Enemy telegraphs | Heavy attacks and big spells mark their target tiles one round ahead (red tiles). Normal attacks do not telegraph. |
| D11 | Spells | MP pool, spell tiers 1 to 6, cast times on tier 5 to 6 only. Spells are learned automatically by level and school rank, not bought with SP. Friendly fire on area damage stays on. |
| D12 | Skill points | Casters also use the SP shop for their non-spell abilities (Concentrate, Reshape, and so on). Spells are a separate track. |
| D13 | Recruitable NPC companions | 4 to 6 recruits in the base game, each a fixed class and personality, with 1 personal quest. They level and use the SP shop like everyone. |
| D14 | Equipment slots | Weapon (main), Off-hand/Shield, Head, Body, Hands, Feet, 2 Accessories. 8 slots. |
| D15 | Difficulty | Single classic-hard setting at launch, with balance numbers exposed in a data file so a later difficulty selector is cheap. |
| D16 to D22 | Skill system decisions | See `25-skill-evolution.md` E1 to E24 (skill levels, evolutions, Breakthrough, field skills, camping, scope). |
| D23 | Damage reduction cap | All percentage damage reduction combined is capped at 60% (triage Flag 2); armor is separate. |
| D24 | Boss caps | Bosses take 60% of the normal effect from Execute, Warlord's Challenge, Mark for Death, Quivering Palm, Disintegrate, Lay to Rest and similar; fully immune to instant-kill and Charm. Elites take 80%. (triage Flag 4) |
| D25 | Autosave | One rolling autosave slot on entering a town or dungeon; manual saves anywhere outside combat; autosave never overwrites manual slots. (triage Flag 5) |
| D26 | Enemy content | Enemies and bosses beyond the prototype set are authored per region during world-building (triage Flag 6). |
| D27 | Initiative | Rolled once per battle; order fixed; Hold swaps with the next unit once per round (review R1). |
| D28 | Downed and Fallen | Downed has a 3-round timer to Fallen; Stabilize pauses it; winning stands Downed units up at 1 HP without a Wound; fleeing makes them Fallen (review R2). |
| D29 | Wounds | Only from Fallen revival (-1 to a random attribute, up to 3), cured at inn, temple or Restore (review R2). |
| D30 | Plate armor | -1 Step; needs Heavy armor mastery 5; Heavy Carrier and Armor Mastery reduce it (review R3). |
| D31 | Enemy HP template | Base `12 + 9L` (tentative; verify in simulator) (review R5). |
| D32 | Skill XP weights | See E26 in doc 25 (review R4). |
| D33 | Tone | High fantasy (decided for Part 2). |
| D34 | Cooldown meaning | `cd N` means **N full rounds are skipped between uses**: stored as N+1 and decremented at the start of the unit's own turn. A cd 2 skill is used every third round, a cd 1 skill every other round. Self-buff durations ('3 rounds') count the caster's next three turns. Fixed during the M3 build. |
| D35 to D45 | M5 build rules | Status riders apply only on a landed hit; self-buff duration +1; stun rules; Guard/Bodyguard intercepts; once-per-round reactions; facing and back arc; Taunt vs Duel; damage-modifier cap order; killing-blow rules; poison and bleed; push rules. Full table in `50-m5-implementation-notes.md` section 2. |
| D46 to D55 | M4 build rules | Spell damage from the doc 12 table with stat scaling; never misses, ignores armor; chain falloff; friendly fire on area damage; healing 1.1x; Raise at 25%; Sleep and Haste rules; Cure and Dispel rules; Imbue edges. Full table in `51-m4-spells-and-healing-notes.md` section 3. |

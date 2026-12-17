# Progression UI Spec (DRAFT v0.1)

Character creation, character sheet, skill-point shop, level-up and formation screens. Includes data structures.

## 1. Character creation

```
+--------------------------------------------------------------+
| NEW CHARACTER  (slot 2 of 4 custom)                          |
| Name: [Mira______]    Portrait: [<] (sprite) [>]             |
| Race:  ( Human ) ( Elf ) ( Dwarf ) ( Halfling ) ( Wildkin )  |
| Class: Warrior Rogue Mage Cleric | Paladin Ranger Bard ...   |
|                                                              |
| STR 14  DEX 11  INT 8  WIS 9  VIT 14   Points left: 6 [+][-] |
| Race caps shown as ticks on the bar (e.g. Elf STR cap 70)    |
|                                                              |
| Signature skill: Guard  (free at level 1)                    |
| Description / preview panel                                  |
|                       [ Back ]       [ Confirm ]             |
+--------------------------------------------------------------+
```

- The **Leader** is created first and marked with a crown; cannot be dismissed.
- Custom members: Leader + 3 custom (D13/Q2); 2 slots reserved for recruits.
- Validation: a party summary shows role coverage (Frontline, Healer, Ranged, Damage). Warning (not blocking) if no healer.
- Appearance: sprite palette swaps by race and class; a few hair/colour options.
- Final step: confirm the party; can **re-roll the seed** for the RNG used by skill reveals (see section 6).

## 2. Character sheet

```
+--------------------------------------------------------------+
| Mira  Human Warrior  Level 8   XP 8,412 / 10,009  SP 4       |
| HP 168/168  MP -     Steps 4   Evasion 10   Armor 9          |
| STR 22 DEX 14 INT 8 WIS 9 VIT 22   Wounds: 1 (-1 DEX)       |
| Weapon: Steel Sword (Keen)   Off-hand: Iron Shield           |
| Skills: Guard, Shield Bash, Power Strike, Brace  [Shop]      |
| Ranks: Sword 5, Shield 3, Heavy Armor 4                     |
| Statuses: —                                                  |
+--------------------------------------------------------------+
```

Tabs: **Stats**, **Equipment**, **Skills** (with skill levels and XP bars), **Spells** (casters), **Masteries** (weapon, armor, field skills, race skill, class mastery), **Biography**. Comparison tooltips show the stat change when hovering equipment.

## 3. Skill-point shop

```
+--------------------------------------------------------------+
| SKILL SHOP: Mira (Warrior, Lv 9)       Banked SP: 5          |
|                                                              |
| TIER 1 (1 SP)       TIER 2 (4 SP, opens Lv 8)                |
| [OWNED] Guard       [ ] Cleave        4 SP  [Buy]            |
| [ ] Power Strike 1  [ ] Taunt         4 SP  [Buy]            |
| [ ] Brace        1  [LOCKED: reveal pending]                 |
|                                                              |
| TIER 3 (9 SP, opens Lv 16) [LOCKED until level 16]           |
| TIER 4 (16 SP, opens Lv 24) [LOCKED until level 24]          |
|                                                              |
| Detail panel: Cleave: hit two adjacent enemies... cd 3       |
|                                    [ Close ]                 |
+--------------------------------------------------------------+
```

- Shows only **revealed** skills (1 new per level-up) and **owned** skills. Unrevealed skills appear as "?" count: "3 more to discover in Tier 1".
- **Buy** confirms with "Skill purchases are permanent (no respec)". Disabled if SP is insufficient (shows "needs N more SP").
- **Banked SP** and a progress line toward the next affordable tier skill.
- Tier panels are greyed with the unlock level until opened.

## 4. Level-up flow

1. Victory screen announces "Level up!".
2. **Automatic:** attribute gains (2 automatic, 1 free), HP/MP, spell unlocks.
3. **Choice:** assign the 1 free attribute point (default pre-selected: class's main stat).
4. **SP:** +SP per band shown (1/2/3/4).
5. **Reveal:** one new skill from open tiers is revealed with a short animation (the **tier-opening guarantee** at levels 8, 16, 24 picks from the newly opened tier).
6. The player may open the shop immediately or later (button badge shows "new").
7. All pending level-ups queue in order; in-battle level-ups apply after the fight.

## 5. Formation / party screen

```
+--------------------------------------------------------------+
| PARTY FORMATION (6 active)             Reserve: [Kael][Sera]  |
|   BACK ROW:   [Mage]   [Cleric]  [Ranger]                    |
|   FRONT ROW:  [Warrior][Paladin] [Rogue]                     |
| Drag members to swap. Formation sets starting positions.    |
| Leader: Mira (crown)    Recruits: 1 of 2 joined              |
+--------------------------------------------------------------+
```

- **Swap** between active and reserve only outside combat and dungeons (inns, camps, towns).
- **Auto-formation** button: sorts by class role.
- Preview of the starting positions on a mini grid.

## 6. Data structures (JSON sketches)

**Character record**
```json
{
  "id": "char_001",
  "name": "Mira",
  "race": "human",
  "class": "warrior",
  "level": 8,
  "xp": 8412,
  "attributes": {"str": 22, "dex": 14, "int": 8, "wis": 9, "vit": 22},
  "freePoints": 0,
  "hp": 168, "mp": 0,
  "wounds": [{"attr": "dex", "amount": 1}],
  "statuses": [],
  "equipment": {"weapon": "item_steel_sword_keen", "offhand": "item_iron_shield"},
  "skillLevels": {"guard": {"level": 6, "xp": 412, "forms": {"5": "wide_guard"}, "breakthrough": false}},
  "masteries": {"sword": 5, "shield": 3, "heavy_armor": 4},
  "field": {"search": {"level": 3, "xp": 40}, "lockpick": {"level": 1, "xp": 5}, "persuade": {"level": 2, "xp": 22}, "forage": {"level": 1, "xp": 3}},
  "raceSkill": {"id": "quick_study", "level": 4, "xp": 90},
  "classMastery": {"id": "bulwark_training", "level": 5, "xp": 130},
  "skills": {"owned": ["guard", "shield_bash"], "revealed": ["power_strike", "brace", "cleave"]},
  "sp": {"banked": 4, "totalEarned": 15},
  "revealRng": {"seed": 918273, "draws": 8},
  "leader": true
}
```

**Shop reveal state**
```json
{"tiersOpen": [1, 2], "pool": {"1": ["hardy", "weapon_drill", "shove", "heavy_carrier"], "2": ["taunt", "riposte", "charge"]},
 "revealed": ["power_strike", "brace", "cleave"], "owned": ["guard", "shield_bash"]}
```

## 7. Reveal RNG (reproducibility)

- Each character has its own **seed**, set at creation. A skill reveal draws from a seeded generator (`mulberry32`) advanced by the number of reveals made. Loading a save restores `revealRng.draws`, so the same level-up always reveals the same skill (no save-scumming for better reveals).
- Reveal selection: uniformly random from unrevealed skills in open tiers; guaranteed tier-opening reveal at levels 8, 16, 24 from the new tier.
- If the open pool is empty, no reveal occurs and the player is told.

## 8. Evolve screen (new)

```
+--------------------------------------------------------------+
| EVOLVE: Magic Missile  reached Level 5                       |
|  Choose one form (permanent):                                |
|  +----------------------+   +------------------------------+ |
|  | Twin Missiles        |   | Seeking Missile              | |
|  | Two darts that can   |   | One dart, +2 range, curves   | |
|  | split targets.       |   | around cover.                | |
|  +----------------------+   +------------------------------+ |
|  Next evolution: Level 10                                    |
|                       [ Confirm ]    [ Decide later ]        |
+--------------------------------------------------------------+
```

- Evolution prompts queue; "Decide later" keeps the skill at its current form (no penalty beyond waiting) and the badge stays on the character sheet.
- Non-showcase skills evolve automatically with a toast and no choice.
- Breakthrough: a skill at level 15 shows a lock panel listing known routes (stone, trainer, quest) and which are in the inventory.

## 9. Field skill display

The Masteries tab lists Search, Lockpick, Persuade and Forage with level, XP bar, next evolution, class head start, and the **odds shown for the next typical obstacle** to teach the numbers.

# Combat UI/UX Spec (DRAFT v0.1)

Browser game, mouse-first, keyboard-complete, touch-friendly. Pixel art 16x16 tiles scaled by integers (D6).

## 1. Combat screen layout (desktop, 1280x720 reference)

```
+------------------------------------------------------------------+
| INITIATIVE BAR: [W1][E1][R1][E2][C1][E3][M1][E4]...  Round 3     |
+---------------------------------------------+--------------------+
|                                             | PARTY PANEL        |
|                                             | W Warrior  HP ####-|
|            11 x 11 BATTLE GRID              | R Rogue    HP ###--|
|            (tiles, units, telegraphs)       | M Mage  HP ##### MP|
|                                             | C Cleric   HP ####-|
|                                             | P Paladin  HP ####-|
|                                             | A Ranger   HP ####-|
|                                             +--------------------+
|                                             | ACTIVE: Warrior    |
|                                             | [Move 3/4 Steps]   |
|                                             | [Attack][Skills]   |
|                                             | [Cast][Item][Defend]|
|                                             | [Hold][Flee]       |
+---------------------------------------------+--------------------+
| COMBAT LOG: Warrior hits Orc for 14. Orc is bleeding.            |
| TOOLTIP: Orc Warrior L7  HP 82/110  Armor 6  Weak: Holy          |
+------------------------------------------------------------------+
```

- **Initiative bar:** next ~10 actors with portraits; enemies tinted red; current actor highlighted. A "winding up" icon marks units with a pending telegraph. Hover a portrait to highlight the unit on the grid.
- **Grid:** each tile 48-64 px at display scale; grid lines optional. Units show HP bars and status icons (small, up to 3, then "+N").
- **Party panel:** HP and MP bars, status icons, and a skill-cooldown dot; click to inspect the character sheet.
- **Active panel:** large action buttons with hotkeys; disabled actions grey out with the reason in the tooltip (e.g., "Cooldown 2", "Needs shield").
- **Log:** colour-coded, scrollable, expandable to a full history. Can be filtered (damage / status / system).
- **Tooltip bar:** always shows the hovered unit or tile: name, level, HP, armor, resists, weaknesses (if known via Detect Magic or after being hit by that type).

## 2. Input flows

### Mouse
1. **Move:** click a reachable tile (highlighted blue); path preview; costs shown ("3 Steps"). Click again or press Enter to confirm. Drag a unit as a shortcut.
2. **Attack:** click an enemy in range (highlighted red). Hover shows **hit % and damage range**. **Right-click** (or hold Shift) selects a **called shot**: a small body diagram appears; choose region.
3. **Skills/Spells:** open the menu, hover a skill for details, click to enter targeting mode; valid tiles light up; area shapes preview (translucent) with friendly-fire warnings (allies in the area flash orange).
4. **Items:** pick item; valid targets highlight.
5. **Defend / Hold / Flee:** buttons; Flee asks for confirmation with the odds shown.
6. **Undo move:** a button and `Z` undo your last movement until you attack or end your turn.
7. **End turn:** button or `Space`. If Steps and action are both unspent, ask only once per battle (setting).

### Keyboard
- **Arrow keys / WASD:** move the cursor; `Enter` confirm; `Esc` cancel.
- `A` Attack, `C` Cast, `S` Skills, `I` Item, `D` Defend, `H` Hold, `F` Flee, `Tab` next target, `Shift+Tab` previous, `1-9` quick-skill slots, `Z` undo, `Space` end turn, `?` help overlay.
- All keys rebindable in Settings.

### Touch (tablet/phone)
- Tap a unit to select, tap a tile to move (confirm bar appears at the bottom). Long-press shows tooltip and called-shot diagram.
- Action menu docked at the bottom; larger hit targets (min 44 px); pinch-zoom and drag-pan the grid; landscape recommended.

## 3. Previews and feedback

- **Hit %:** shown near the cursor as "78%"; damage as "12-18" (and "x2" for flank).
- **Flank indicator:** a small arrow on the target showing front vs. side vs. back arcs when the cursor is over a valid attacking tile.
- **Zone of control:** a faint red outline around enemies; moving through costs extra, shown in the path preview.
- **Cover/LOS:** tiles blocking line of sight shaded; hovering a target out of sight shows "No line of sight".
- **Telegraph tiles:** pulsing red; a skull/icon if lethal to someone in the party; hover shows who is affected.
- **Area spells:** affected units get outlines (green allies, red enemies, orange allies in blast).
- **Animations:** short (150-300 ms), skippable; critical hits and kills get brief screen shake and numbers.
- **Floating numbers:** damage red, healing green, status text white.
- **Sound (optional):** UI clicks, hit sounds, a rising tone for telegraphs.

## 4. Speed and QoL

- **Fast-forward** toggle (2x / 4x). **Skip animations** setting.
- **Auto-battle:** only when all enemies are 5+ levels below party average and none have telegraphs; runs a simple party AI with `Esc` to interrupt. XP is normal.
- **Confirmations:** minimal; destructive actions (Flee, Use consumable rare items) confirm.
- **Quick-skill bar:** each character can pin up to 9 skills/spells to number keys.
- **Remember last action:** `.` repeats the last action on the same target if valid.
- **Party heal command (outside combat):** a button that casts available heals efficiently across the party (Nahlakh QoL).
- **Outside combat undo:** none (combat only).

## 5. Accessibility

- **Colour-blind safe:** units and statuses use shape and pattern plus colour; presets for protanopia/deuteranopia/tritanopia; telegraphs also use hatching.
- **Text size:** 3 sizes; combat log can be enlarged.
- **Reduced motion:** disables screen shake and fades.
- **Key remapping**, **high-contrast mode**, **screen-reader-friendly log** (ARIA live region announcing turns and results).
- **No time pressure:** the game is fully turn-based; no timed inputs.

## 6. Wireframes for other combat-adjacent screens

### 6.1 Party Lost

```
+--------------------------------------------+
|                                            |
|        Your party has been lost.           |
|                                            |
|   Last save: Ashford Inn - 2 hours ago     |
|                                            |
|         [ Load Save ]  [ Quit to Title ]   |
|                                            |
+--------------------------------------------+
```

### 6.2 Victory summary

```
+--------------------------------------------+
| VICTORY                                    |
| XP: +187 each     Gold: 142                |
| Loot: Iron Sword (Keen), 2 Healing Herbs   |
| Level up! Mira reached level 8             |
|   +1 SP (banked: 4)   New skill revealed!  |
| Skill ranks: Sword 3 -> 4                  |
|                                [ Continue ]|
+--------------------------------------------+
```

### 6.3 Flee prompt

```
+------------------------------+
| Retreat? Chance: 65%         |
| (Costs this round)           |
|      [ Retreat ] [ Stay ]    |
+------------------------------+
```

## 7. Technical notes for the UI layer

- The renderer reads **combat state snapshots** (pure data) and **event streams**; it never mutates state.
- Input handlers emit **commands** (move, attack, cast, end turn) validated by the engine; invalid commands return a reason string used in tooltips.
- Previews call the same engine functions used in resolution (`previewHit`, `previewDamage`, `previewArea`) to guarantee numbers match.

## 8. Skill levels in combat (from the skill evolution system)

- **Skill levels on buttons:** each skill and spell button shows its level as a small badge (`Lv 7`) and a thin XP bar under the icon.
- **Level-up toasts:** when a skill levels during a battle, a brief non-blocking toast appears ("Magic Missile reached level 6"). Evolutions are **not** chosen mid-battle; a red dot marks "evolution ready" and the choice screen opens after the fight (E15).
- **Evolution screen (after battle or at rest):** shows the skill's current form, the two choices side by side with a description and a **preview animation** (or a short text summary), and a confirm button that says "Permanent." Breakthrough levels show a lock icon with the route needed (stone, trainer or quest).
- **Tooltips:** show evolved effects (for example "Twin Missiles: two darts") and the next evolution level.
- **Field skills in the explore UI:** actions show the odds ("Lockpick 62%") using the best member; a small portrait indicates who acts.
- **Accessibility:** XP bars and badges have text equivalents; the evolution screen is fully keyboard operable.

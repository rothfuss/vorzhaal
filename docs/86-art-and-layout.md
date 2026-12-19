# 86 — Art and layout (Codex theme)

- `src/ui/art.js`: procedural avatars for heroes (class looks, skin/hair by name hash), all 56 enemies and 13 bosses (18 body families), biome tiles, world tiles and town/site landmarks. No image assets.
- `gallery.html`: review page (`?s=heroes|m1|m2|tiles`).
- `src/ui/worldview.js`: textured overworld with avatar tokens, roamers and outlined labels.
- `index.html`: Codex layout: top bar, stage, side panel (active hero, party, world/camp), command footer; stacked layout under 900px.
- Not done: damage numbers, hit flashes, walk animation, portraits in dialogs, nicer dragon snouts.

## Polish pass
- Battle FX in `main.js`: floating damage/heal/miss numbers (crits larger and gold), hit flash and shake, green flash on heals, smooth unit movement (eased display positions).
- Town and companion dialogs show a portrait and flavour text; the menu is wider and scrolls.
- Dragon heads redrawn with a body-coloured muzzle and teeth.
- Fixed a crash in the status line when the Attack button was pressed.
- Attack lunges, arrow shots, spell orbs with trails and impact rings (coloured by element); damage numbers and flashes now land when the projectile does. `window.__vz()` exposes battle state for browser tests.
- Area visuals by spell shape: burst blast, self-area nova, line/cone beam, chain-lightning bolts, and persistent animated ground flames for fire walls and embers.

## Phone layout
- Root cause of the tiny board: no viewport meta tag, so phones rendered the desktop page at 980px. Added `width=device-width`.
- Portrait: topbar, full-width square board, party strip (swipe), then either the d-pad with Camp/Journal/Horn/Menu (overworld) or scrolling skill and spell rows with Undo/End turn (battle); the log fills the rest. The menu button opens campaign, roster, gear and shop as a full-screen sheet.
- Landscape: board on the left, controls on the right.
- `body[data-mode]` is `world` or `battle`.

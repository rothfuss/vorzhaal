# 79 — Release: hosting, how to play, save robustness (task #69)

- **Hosting**: the game is a static site (`index.html` + `src/`). `.github/workflows/pages.yml` runs the tests and deploys to GitHub Pages on every push to `main`. One-time setup by the repo owner: Settings, Pages, Source = GitHub Actions. (Private repos need a plan that allows Pages.) Any static host works too: `node tools/serve.js 8080` for local play.
- **How to play**: a collapsible panel under the game explains goals, overworld keys (arrows/WASD, `C` camp, `H` Horn), battle controls, growth and saving.
- **Saves**: manual slot, an autosave after every fight, Export/Import files. `migrate()` fills fields that older saves lack; damaged files return `{ok:false}` instead of throwing; an unknown region falls back to Greenmarch. Saves are version 1; a future format change must bump `SAVE_VERSION` and add a step to `migrate`.
- **Not done**: a title screen, music or sound, mobile layout, accessibility pass, localization, analytics.

## Browser verification (headless Chromium)

`tools/ui-mksave.mjs <town> <region> <out.json>` writes a level-16, late-game save; `tools/ui-menus.mjs <save.json> "<button text>" ...` loads it on a local `node tools/serve.js 8080`, steps onto the town and clicks the named menu buttons (needs Playwright). Checked, with no page errors: Hearthmoor menu (training, herb, stone purchase, promotion trial start, well descent) and Saltmere sailing to Aelindor. The final-boss ending is covered by engine test `m26`, not a browser run.
Known nit: Saltmere's flavor text still says "No ship yet" after the ship is repaired.

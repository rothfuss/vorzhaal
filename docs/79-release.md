# 79 — Release: hosting, how to play, save robustness (task #69)

- **Hosting**: the game is a static site (`index.html` + `src/`). `.github/workflows/pages.yml` runs the tests and deploys to GitHub Pages on every push to `main`. One-time setup by the repo owner: Settings, Pages, Source = GitHub Actions. (Private repos need a plan that allows Pages.) Any static host works too: `node tools/serve.js 8080` for local play.
- **How to play**: a collapsible panel under the game explains goals, overworld keys (arrows/WASD, `C` camp, `H` Horn), battle controls, growth and saving.
- **Saves**: manual slot, an autosave after every fight, Export/Import files. `migrate()` fills fields that older saves lack; damaged files return `{ok:false}` instead of throwing; an unknown region falls back to Greenmarch. Saves are version 1; a future format change must bump `SAVE_VERSION` and add a step to `migrate`.
- **Not done**: a title screen, music or sound, mobile layout, accessibility pass, localization, analytics.

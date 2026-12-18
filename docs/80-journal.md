# 80 — Journal, prologue and main-quest tracker (task #57)

- `src/data/journal.json`: a 3-line prologue (printed when a new game starts) and 27 ordered main-quest steps, each with a flag, a place and one sentence.
- `src/engine/journal.js`: `nextStep` (first unfinished step, with place, region and map coordinates), `mainSteps`, `progress`, `sideQuests` (every town quest, marked ready to turn in), `notes` (Warden relics, stones, revive relics).
- UI: press `J` on the overworld to print the journal into the log. There is no separate window or map marker yet; the next step names the place and region.
- Not built: Notes tab for free text, bounty board, dialogue skill-check tags (doc 44 section 6), tutorial prompts (doc 44 section 7).

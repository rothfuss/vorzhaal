# 72 — Breakthrough sources (task #61)

Levels 16-20 need a Breakthrough per skill (doc 29). Engine rule unchanged: the skill must be level 15 (`grantBreakthrough`). New sources:

- **Stones** (`src/data/trainers.json`): eight families (Bulwark, Strength, Shadows, Arcane, Light, Wild, Song, Flame), each listing the capstone skills it works for. Stored in `world.stones`; spent with `useStone(game, family, member, skill)` from the town menu.
- **Boss drop**: the first win at each boss site grants one stone (family fixed by the site id).
- **Shop**: one stone per region at 1500 gold, player chooses the family (`buyStone`).
- **Trainer trials**: seven trainers in seven towns each run a no-flee fight against elite foes (party level + 1). First win grants their family's stone; repeat attempts are refused. The trial twists from doc 29 (shrinking arena, no healing, etc.) are not built; trials are plain hard fights.
- **Skill quests** (doc 29 section 4): not built separately. The trials stand in for them.
- **Skill books, Field Manuals, Training Tomes, Evolution Elixir** (doc 29 section 5): not built. Skill potions already exist.
- Flame stone has no trainer yet (forge smith waits for a lava region).

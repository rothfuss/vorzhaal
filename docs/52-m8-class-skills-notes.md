# 52. M8 notes: the remaining eight class skill lists

Status: built. All ten classes now have 28 skills (8/8/7/5 by tier), 280 in total (`src/data/skills.json`).
Warrior and Rogue come from M5; the other eight were added in M8 from the doc 10 and 11 designs.

## What was built
- Mage, Cleric, Paladin, Ranger, Bard, Monk, Druid, Spellblade: 28 skills each, generated from a small DSL kept outside the repo; `skills.json` is now authoritative.
- Engine groundwork (`ops2.js`, `combat.js`, `skills.js`, `cast.js`): auras and songs, summons, ground patches and zones, absorb shields, Defend, a haste bonus action, once-per-battle `uses`, compound skills (`hitAndCast`, `dualCast`), and imbue bursts.
- Tests: `m8a` (Mage, Cleric, Paladin), `m8b` (Ranger, Bard, Monk), `m8c` (Druid, Spellblade). The suite is 238 tests, all passing.
- `loadouts.json` now has a greedy SP-budget buy order for all ten classes (signature first, then by tier, working skills before stubs and inert passives).
- Party AI (`ai.js`): a generic fallback picks skills with no hand-written rule by targeting type (songs, self buffs, single target, area, ally heals), best tier first.

## Known gaps (carried forward)
- 21 stub skills refuse to run. They need cast times and delayed effects (M4b), enemy spellcasters (M9), the Fallen state, or spell storage: Warrior 2, Rogue 4, Mage 6, Cleric 2, Bard 2, Monk 1, Druid 1 (Rebirth), Spellblade 3 (Disrupt, Channel, Unleash).
- 20 inert passives record their effect for later (items, tracking and exploration skills, field skills, the armor casting penalty). They do nothing in combat yet.
- Simplifications: Storm Call hits once instead of lingering; Lifebloom has no overflow to adjacent allies; Rune Mark omits the MP discount; Eclipse Edge is a flat +15% imbue bonus.
- Tier 5-6 spells and skill evolutions (levels 5/10/15) are still unbuilt.

## Balance probe (6 members, equal level, 30 seeds)
- Warrior/Rogue/Cleric with Mage, Ranger, Paladin: 100% at L5-20.
- Druid and Spellblade party: 80-100%, weakest in the L20 siege line (80%).
- Bard and Monk party: weak at L10 against the siege line (33%). The AI does not yet pick the best songs in context.
- No-cleric party: loses the siege line from L10 (40-43%), so healing remains the design's pressure point.
- Fights still run longer than the 6-8 round target in the harder formations.

## UI not yet updated
Summons are not auto-played, there is no Defend button, no element picker for imbue-style skills, and patches are not drawn.

# Decision and resolution queue

Problems hit while working autonomously. Each has the default I applied (so work continued) and what needs a human call.

| # | Task | Problem | Default applied | Needs decision |
|---|---|---|---|---|
| D1 | #60 | Doc 19 signature skills need ~15 new mechanics (Death Mark, Primal Form, Bastion aura, free Reshape...). | Approximated each with existing passive keys (see doc 73). | Decide which 4-6 signatures deserve their real mechanic (suggest Death Mark, Bastion, Primal Form, Blood Pact). |
| D2 | #61 | Trial twists and skill quests from doc 29 are unbuilt; flame stone has no trainer. | Trials are plain hard fights. | Author twists/quests when regions 3-5 exist. |
| D3 | #62 | Recall spell (doc 44) and Emberbrand/Lantern secret-door perks need dark rooms and secret doors that do not exist. | Horn is the only fast travel; Emberbrand deferred to #63; Lantern reveals chests. | Decide whether to add a Recall field spell and secret doors. |
| D4 | #64 | Skathrel won 0% in the boss probe at any damage: the Airborne phase lasted 99 rounds and melee could not reach it. | Airborne now lasts 4 rounds and dmgMult went 2.2 to 1.1 (about 50% win in the probe). | Decide whether fliers should re-take flight periodically (needs an ability) and whether bosses at 0% (Lich Queen, L29) are intentional. |
| D5 | #65 | Necromancer-heavy fights (two necromancers, or necromancer with acolytes) win only 10-40% at level, but a boss-style summoner is probably intended to be scary. | Removed them from random zones and site fights; one necromancer per fight remains. | Decide whether necromancer needs its own retune (summon cap) rather than being avoided. |
| D6 | #66 | Doc 44 places Elowen/Aldric/Kesh/Isolde in Acts 4-5 and the islands, but #53 homed them in early towns and tests/dialogue depend on it. | Left them where they are. | Decide: keep early recruits, or move them to Stormrest, Gravewatch, Sundrop Landing, Black Harbor (re-gate with level). |
| D7 | #66 | Late-game gold reaches 23k-37k in the sim with nothing to spend it on. | Left as is. | Decide gold sinks in #68 (higher shop tiers, promotion/ship fees, repair costs). |
| D8 | #67 | Lich Queen won 0% (circular arena) and Vorzhaal gimmicks tied to relics were untested end to end. | Moved Lich Queen to the lagoon arena, dmgMult 1.6 to 1.0; sim now clears 2/3 with retries. | Decide whether the Lich Queen should stay a wall that needs a retry, and whether bosses need per-boss arenas as a rule. |


## Resolutions (pass after #70)

| # | Status | Resolution |
|---|---|---|
| D1 | Partly resolved | Real mechanics built for four signatures: **Bastion** (allies within 2 take 8% less), **Death Mark** (first hit marks; assassin's later hits +35%), **Blood Pact** (spells cost HP instead of MP while above half HP, +30% power), **Rage** (+5% damage per 10% HP lost, up to +50%). Primal Form stays an approximation (a full shapechange is out of Ultima-sized scope). The other 15 remain passive-key approximations. |
| D2 | Partly resolved | Flame stone now has a trainer (the Forge-Master, Ashfall). Trial twists and skill quests are cut; trials stay plain hard fights. |
| D3 | Decided | No Recall spell and no secret doors: the Horn is the one fast-travel route, which keeps travel meaningful. Emberbrand and Lantern perks stay as built. |
| D4 | Decided | Fliers do not re-take flight (one airborne phase is enough). Bosses are allowed to be hard: a boss under 50% in the probe is tuned, one that needs a retry is accepted. |
| D5 | Decided | Necromancers stay at one per fight; no retune. |
| D6 | Decided | Companions stay in their early homes. Moving them would break dialogue and tests for little gain. |
| D7 | Decided | The gold sinks from #68 (potions, tomes, manuals, fees) stand. Leftover late-game gold is acceptable. |
| D8 | Decided | The Lich Queen stays a wall that needs a retry. Boss arenas are chosen per boss when a map causes a 0% win rate. |

Post-#70 checks: 430 tests pass; boss-probe and world-sim unchanged from before ZOC (Greenmarch 6/6, Cinderholds 4/6).

## Resolutions (pass after #87)

| # | Status | Resolution |
|---|---|---|
| D1 | Resolved | **Primal Form** is now a real shapechange: when a Shapeshifter drops below 50% HP (once per battle) they enter Primal Form for 4 rounds: +30% damage and +20% damage reduction. The remaining signatures stay as working passives; all of them are live in the engine. |
| D2 | Resolved | Promotion trials have twists: rogue, cleric, ranger and bard fight in darkness (Trial of Shadows); warrior, paladin, monk and druid face one extra challenger; mage and spellblade stay plain (necromancer-heavy). Mage trial retuned (wraith, gargoyle, vampire). Skill quests stay cut. `tools/trial-probe.js`: nearly all 100%, spellblade about 70%. |
| D3 | Resolved | Dark rooms now exist (doc 87), so Emberbrand has a real perk. Recall and secret doors stay out: the Horn remains the one fast-travel route. |

# Research Notes: Tactical RPG Ideas to Borrow (DRAFT v0.1)

**Honesty note:** web search this session returned mostly overview articles and listicles. Items marked **[sourced]** come from a search result; items marked **[memory]** come from general knowledge and were not re-verified. Nahlakh's step-movement details could **not** be confirmed from the web (one search returned nothing on the game); our step system is therefore an adaptation of the general description that characters have "a limited number of movement steps per turn" (from an earlier search), not a copy of its rules.

## Game-by-game

### Nahlakh (1994) [sourced earlier in session]
- Borrow: party of 8, no random encounters, use-based skill growth, body-part targeting, injury states, automap, heal-whole-party command, huge item variety from materials and properties.
- Pitfalls: 200 hours; single save slot; one mistake can kill quickly.
- Adopted: visible encounters, called shots (simplified), movement-budget turns, use-based ranks, item generation, party heal command.

### Ultima III / IV / V [partly sourced, partly memory]
- Borrow: party as one icon, separate tactical screen on a tile grid, race caps on stats, hybrid classes. (Ultima III facts sourced earlier.)
- Memory: Ultima IV's virtue system (a morality layer) and ships/moongates could inspire world-building; not combat.
- Pitfalls: menu-heavy input; classes unable to use ranged weapons.

### Wizardry, The Bard's Tale, Might and Magic [sourced, general]
- Wizardry is described as the first true party-based CRPG; command-driven combat influenced The Bard's Tale and Dragon Quest; Might and Magic added surface exploration ([Den of Geek](https://www.denofgeek.com/games/wizardry-forgotten-innovations-rpg-history), [CRPG Addict on Bard's Tale](https://crpgaddict.blogspot.com/2021/08/revisiting-bards-tale-1985.html)).
- Memory: front/back row systems, dungeon attrition. Search could not confirm the front-row history.
- Borrow: party-as-unit identity, strong class roles. Avoid: unfair instant death, unmapped mazes.

### Shining Force [sourced]
- Grid combat with varied stage layouts; recruiting up to 30 characters, many optional ([Inverse](https://www.inverse.com/gaming/shining-force), [Kotaku](https://kotaku.com/shining-force-s-brilliant-use-of-geography-and-tactics-1825563927)).
- Borrow: every map has its own geography; a large optional cast to recruit; visible movement ranges.
- Pitfall: a big recruit pool where most are rarely used. Our 6 companions and a cap of 6 active avoid that.

### Fire Emblem [sourced]
- Groups player and enemy moves into phases; combat is closer to a tactical puzzle than a traditional RPG ([Game Developer: 7 great tactical RPGs](https://www.gamedeveloper.com/design/7-great-tactical-rpgs-that-every-developer-should-study)).
- Borrow: clear threat range display (enemy attack range overlay), predictable outcomes via forecast (our hover previews).
- Pitfall: permanent death by default (we chose recoverable); rule-driven rather than creative play.

### Tactics Ogre / Final Fantasy Tactics [sourced]
- Tactics Ogre is built around the squad rather than one strong unit ([Hardcore Gaming 101](https://www.hardcoregaming101.net/tactics-ogre/)); Final Fantasy Tactics is cited as a master class in adapting an existing design (Game Developer link above).
- Borrow: [memory] the class/job promotion feel (our promotions), and squad-building identity. Possible: facing and height (elevation is parked for v2).
- Pitfall: [memory] grinding and spiky difficulty late game.

### Divinity: Original Sin 2 [sourced]
- Elements and statuses interact (fire on a poison surface explodes); environmental hazards make fights about positioning ([TurnBasedLovers list](https://turnbasedlovers.com/lists/10-games-featuring-an-amazing-turn-based-combat-systems/)).
- Borrow: terrain-element interaction (our fire/forest, water/shock, wet/cold rules). Pitfall: gridless freedom would complicate our classic 11x11 look.

### Battle Brothers [sourced]
- Lets the player fail; stats like Initiative drive tactics; invites loss ([PC Gamer](https://www.pcgamer.com/battle-brothers-is-turn-based-mount-blade-meets-xcom)).
- Borrow: an initiative-driven order and a morale concept (see ideas below). Pitfall: very punishing for new players.

### Wasteland 2 [limited]
- Search returned little. Memory: a party of squad members with skill-use growth; no design lessons verified.

## Ranked shortlist of ideas to consider (all optional)

| Rank | Idea | Source | Effort | Why |
|---|---|---|---|---|
| 1 | **Enemy threat range overlay** (toggle shows tiles each enemy can attack next turn) | Fire Emblem [sourced] | Low | Fits "fair brutality"; removes guesswork |
| 2 | **Surface/element interactions** (oil + fire, water + shock, poison + fire) | Divinity OS2 [sourced] | Medium | Rewards positioning; builds on terrain doc |
| 3 | **Varied map geography per encounter** with 3-5 templates per biome | Shining Force [sourced] | Medium | Already planned in doc 21 |
| 4 | **Morale for enemies** (flee at low HP or when leaders die) | Battle Brothers [sourced stat idea; memory] | Low-Medium | Shortens fights; classic fairness; adds a reason to focus leaders |
| 5 | **Optional recruit pool beyond the 6** (cameos) | Shining Force [sourced] | Medium | Replay value; careful not to bloat |
| 6 | **Elevation** | Tactics Ogre / FFT [memory] | High | Parked for v2 |
| 7 | **Morality or virtue layer** | Ultima IV [memory] | Medium | World-building topic, not combat |
| 8 | **Phase-based turn order option** (all party then all enemies) | Fire Emblem [sourced] | Medium | Alternative to initiative; probably skip, since initiative bar is the signature |
| 9 | **Syllable-composed spells** | Nahlakh (earlier search) | High | Interesting discovery system; park |
| 10 | **Fixed squad class-change mid-game** | Final Fantasy I [sourced earlier] | Done | Covered by promotions |

## Open questions to verify later

- Nahlakh's exact step and fatigue rules (play a copy or find a manual).
- How Wasteland 2's skill-use growth and Wizardry's rows affect pacing.
- Whether a threat-range overlay should be always on, toggle, or hold-key (UI task).

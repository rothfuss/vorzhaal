# 85 - Island trainers, tutorial hints, audio, New Game Plus

- **Island trainers**: Sunpriest (Sundrop Landing, Stone of Light), Harbor Fence (Black Harbor, Shadows), Frost Warden (Frostholm, Bulwark), Tide Druid (Pearlgate, Wild). Same trial rules as the mainland trainers (`trainers.json`).
- **Tutorial hints**: one-time log tips for the first battle, town, chest, camp, level-up and sea voyage (`HINTS` in main.js, remembered in localStorage `rpg.hints`).
- **Audio** (`src/ui/audio.js`): synthesized WebAudio blips for hits, crits, misses, steps, spells, heals, downs, victory and defeat. No asset files. A Sound on/off button in the Campaign panel; the choice is remembered.
- **New Game Plus**: after `game.won`, Hearthmoor offers it. The party, gear, skills, gold, stones and herbs carry over; the world, story flags, relics and cleared sites reset. Each loop adds 10 levels to ordinary foes (cap 30) and +40% HP / +20% damage to bosses (`foesFor(enc, ng)`).
- **Cut for scope**: Emberbrand dark rooms and the diving bell. The Emberbrand and Aegis still strip their Vorzhaal gimmicks and the Lantern still reveals chests.

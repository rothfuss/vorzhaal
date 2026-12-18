# 83 - Title screen, mobile layout, sea encounters

- **Title screen** (`#title` in index.html): New Game, Continue (disabled without a save), Battle Sandbox. New Game and Continue land on the overworld.
- **Mobile**: under 760px the layout stacks, the canvas scales to the screen width and an on-screen d-pad (arrows plus Camp, Journal, Horn) sends the same keys as the keyboard.
- **Stale text**: Saltmere's port text changes once the Dawnrider is repaired.
- **Sea encounters** (`seaEncounter`, `SEA_FOES` in world.js): 70% of voyages meet a pack on the ship deck (21_ship_deck), level = party average - 1, themed per destination (nagas and serpents, ghost pirates, sea hags, drowned dead). Sea fights pay +50% gold and have a 15% chance of a Phoenix Feather. Fled or lost fights follow the normal rules. Win rate for a healthy level-16 party: 79 of 80.

# 69 · Level-20 capstones (M16)
A skill or spell at level 20 (which needs a Breakthrough, doc 23) gains its capstone from `evolutions.json` → `capstones`, merged after the player's level 5/10/15 picks.

Behavior capstones (flagship spells, doc 26):
- **Starfall** (Magic Missile): ten darts at 50% spread over every enemy in reach; MP −3.
- **Divine Restoration** (Heal): target to full HP and cleansed, chaining to the two most hurt allies within 3 tiles.
- **Briar Lance** (Thorn): also strikes enemies adjacent to the target at 60% and roots them 2 rounds.
- **Aria of Ages** (Lilt): all allies heal 30%, are cleansed and hasted 1 round.
- **Sunblade** (Fire Edge): lasts the whole battle (99 rounds), +30% damage, reach.

Numeric capstones (the ten showcase skills with authored forms): Immortal Bulwark (Guard), Death's Kiss (Backstab), Zen Mind (Concentrate), Bulwark Eternal (Ward), Titan's Blow (Smite), Phantom (Longshot), Saint's Hands (Song of Rest), Viper's Kiss (Flurry), Master Shaper (Entangle), Archmage's Surge (Imbue) add power, duration, range, or cooldown reductions. Their full written behaviors in doc 27 are still future work; the other 20 showcase skills have no capstone yet.

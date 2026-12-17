// Balance probe (M5): Warrior and Rogue use a full SP-budget skill loadout (progression.js); other classes have only their
// signature skill. All skills are at skill level 1 (no evolutions, M7b). No spells, healing items, mastery or enchanted gear.
import { readFileSync } from 'node:fs';
import { autoBattle } from './simulate.js';
import { buildCharacter, makeEnemy } from '../src/engine/characters.js';
import { loadout } from '../src/engine/progression.js';

const MAP = JSON.parse(readFileSync(new URL('../src/data/maps/03_plains_with_boulders.json', import.meta.url))).tiles;
// Six active members (D1/Q1). Parties are named by their non-obvious members.
const PARTIES = {
  'war/rogue/cleric/mage/ranger/paladin': ['warrior', 'rogue', 'cleric', 'mage', 'ranger', 'paladin'],
  'war/rogue/cleric/mage/bard/monk': ['warrior', 'rogue', 'cleric', 'mage', 'bard', 'monk'],
  'war/rogue/cleric/druid/spellblade/ranger': ['warrior', 'rogue', 'cleric', 'druid', 'spellblade', 'ranger'],
  'war/rogue/paladin/monk/ranger/spellblade (no cleric)': ['warrior', 'rogue', 'paladin', 'monk', 'ranger', 'spellblade'],
  'war/rogue/cleric/ranger (4 only)': ['warrior', 'rogue', 'cleric', 'ranger'],
};
let CLASSES_IN_USE = null;
const party = (L) => CLASSES_IN_USE.map((c, i) => buildCharacter({ id: 'p' + i, name: c, cls: c, level: L, skills: loadout(c, L).skills }));
// Doc 13 section 4 formations (archetype stand-ins; no specials yet).
const groups = {
  'wall and bow (2B 2A)': () => [['brute'], ['brute'], ['archer'], ['archer']],
  'pack hunt (4 skirm)': () => Array(4).fill(['skirmisher']),
  'siege line (3B 2A +1)': () => [['brute'], ['brute'], ['brute'], ['archer'], ['archer'], ['skirmisher']],
  'swarm (6)': () => Array(6).fill(['swarm']),
};
const N = Number(process.env.N ?? 200);
const LEVELS = (process.env.LEVELS ?? '1,3,5,10,15,20').split(',').map(Number);
const ONLY = process.env.PARTY;
for (const [pname, cl] of Object.entries(PARTIES)) {
if (ONLY && !pname.includes(ONLY)) continue;
CLASSES_IN_USE = cl;
console.log(`\nparty ${pname}, enemies of equal level (Warrior/Rogue have SP-budget loadouts; casters know every spell their level unlocks)`);
for (const L of LEVELS) {
  for (const [gname, g] of Object.entries(groups)) {
    let wins = 0, rounds = 0, lostMembers = 0;
    for (let s = 1; s <= N; s++) {
      const enemies = g(L).map(([a], i) => makeEnemy({ id: 'e' + i, name: a, level: L, archetype: a }));
      const r = autoBattle({ tiles: MAP, units: [...party(L), ...enemies], seed: s, maxRounds: 40 });
      if (r.state.over === 'victory') wins++;
      rounds += r.state.round;
      lostMembers += Object.values(r.state.units).filter((u) => u.side === 'party' && u.down).length;
    }
    console.log(`L${String(L).padEnd(2)} ${gname.padEnd(18)} win ${(100 * wins / N).toFixed(0).padStart(3)}%  avg rounds ${(rounds / N).toFixed(1).padStart(5)}  avg party downed ${(lostMembers / N).toFixed(2)}`);
  }
}
}

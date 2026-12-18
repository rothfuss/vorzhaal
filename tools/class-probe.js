// Per-class basic-attack probe: hit rate and average damage per swing against a level-matched foe. Env: LEVEL, FOE.
import { readFileSync } from 'node:fs';
import { createCombat, applyCommand } from '../src/engine/combat.js';
import { buildCharacter } from '../src/engine/characters.js';
import { loadout } from '../src/engine/progression.js';
import { spawnEnemy } from '../src/engine/bestiary.js';
const MAP = JSON.parse(readFileSync(new URL('../src/data/maps/03_plains_with_boulders.json', import.meta.url))).tiles;
const L = Number(process.env.LEVEL ?? 5), FOE = process.env.FOE ?? 'orc_warrior';
const CL = ['warrior', 'rogue', 'cleric', 'mage', 'ranger', 'paladin', 'bard', 'monk', 'druid', 'spellblade'];
console.log(`L${L} vs ${FOE}`);
for (const c of CL) {
  let hits = 0, dmg = 0, n = 0, foeHp = 0, info = '';
  for (let seed = 1; seed <= 400; seed++) {
    const h = buildCharacter({ id: 'h', name: c, cls: c, level: L, glyph: 'H', skills: loadout(c, L).skills });
    const e = spawnEnemy(FOE, { uid: 'e0', level: L });
    const { state } = createCombat({ tiles: MAP, units: [h, e], seed });
    const s = structuredClone(state); const u = s.units.h, t = s.units.e0;
    u.x = 5; u.y = 5; t.x = 5 + Math.min(1, u.range ?? 1); t.y = 5; s.active = 'h'; s.acted = false; s.stepsLeft = 6; s.movedThisTurn = 0;
    foeHp = t.maxHp; const hp0 = t.hp;
    const r = applyCommand(s, { type: 'attack', unit: 'h', target: 'e0' });
    n++; const hit = r.events.find((x) => x.type === 'attackHit'); if (hit) { hits++; dmg += hp0 - r.state.units.e0.hp; }
    info = `wpn ${u.weapon} base ${u.weaponBase} str ${u.str} dex ${u.dex} range ${u.range}`;
  }
  console.log(c.padEnd(10), `hit ${(100 * hits / n).toFixed(0)}%`, `avg/swing ${(dmg / n).toFixed(1)}`, `foeHP ${foeHp}`, `swings to kill ${(foeHp / (dmg / n || 1)).toFixed(1)}`, info);
}

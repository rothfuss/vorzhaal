import { readFileSync } from 'node:fs';
import { createCombat, applyCommand } from '../src/engine/combat.js';
import { buildCharacter, makeEnemy } from '../src/engine/characters.js';

export const MAP = JSON.parse(readFileSync(new URL('../src/data/maps/03_plains_with_boulders.json', import.meta.url))).tiles;
export const mk = (units, seed = 3) => createCombat({ tiles: MAP, units, seed }).state;

// Put units where we want and make `active` the acting unit with a fresh turn.
export function arrange(state, pos, active) {
  const s = structuredClone(state);
  for (const [id, [x, y]] of Object.entries(pos)) { s.units[id].x = x; s.units[id].y = y; }
  s.active = active; s.acted = false; s.movedThisTurn = 0; s.stepsLeft = s.units[active].steps;
  return s;
}
export const hero = (cls, id = 'h', extra = {}) => buildCharacter({ id, name: cls, cls, level: 5, ...extra });
export const dummy = (id = 'd', extra = {}) => ({ ...makeEnemy({ id, name: 'Dummy', level: 5, archetype: 'brute' }), hp: 9999, maxHp: 9999, dex: 1, ...extra });
export const ev = (r, type) => r.events.filter((e) => e.type === type);

// Re-run a command over seeds until `pred(result)` holds (to avoid depending on one lucky roll).
export function until(state, cmd, pred, seeds = 300) {
  for (let seed = 1; seed <= seeds; seed++) {
    const s = structuredClone(state); s.rng = seed;
    const r = applyCommand(s, cmd);
    if (r.events[0]?.type !== 'rejected' && pred(r)) return r;
  }
  throw new Error('no seed satisfied the predicate for ' + JSON.stringify(cmd));
}
export const hits = (r) => r.events.filter((e) => e.type === 'attackHit' && e.skill !== 'riposte');
export { applyCommand };

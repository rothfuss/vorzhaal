// Skill-point economy (doc 01 section 2.5.1) and a greedy loadout builder for tests and simulations.
import { SKILLS } from './skills.js';

import LOADOUTS from '../data/loadouts.json' with { type: 'json' };
export const tierCost = [0, 1, 4, 9, 16];
export const tierOpensAt = [0, 1, 8, 16, 24];
export const incomeAt = (level) => (level >= 24 ? 4 : level >= 16 ? 3 : level >= 8 ? 2 : 1);
export const skillPoints = (level) => { let t = 0; for (let l = 1; l <= level; l++) t += incomeAt(l); return t; };

// Skills a character of this class and level could plausibly own (signature is free and handled by buildCharacter).
export function loadout(cls, level) {
  let sp = skillPoints(level);
  const out = [];
  for (const id of LOADOUTS[cls] ?? []) {
    const k = SKILLS[id];
    if (level >= tierOpensAt[k.tier] && sp >= tierCost[k.tier]) { out.push(id); sp -= tierCost[k.tier]; }
  }
  return { skills: out, spent: skillPoints(level) - sp, left: sp };
}

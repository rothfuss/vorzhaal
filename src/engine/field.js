// Field skills (doc 28 section 1): Search, Lockpick, Persuade, Forage. The best living party member makes the check
// and earns the XP. A failure is a cost, never a dead end. Levels 1-15 on half the skill curve (doc 28 section 6).
import { skillNeed } from './party.js';

export const FIELD = ['search', 'lockpick', 'persuade', 'forage'];
// Class head start: flat bonus levels (doc 28 section 1.1).
const HEAD = { lockpick: { rogue: 4 }, search: { ranger: 4, rogue: 2 }, persuade: { bard: 4, paladin: 2 }, forage: { ranger: 4, druid: 4 } };

export function fieldLevelOf(xp = 0) {
  let lv = 1;
  while (lv < 15 && xp >= Math.round(skillNeed(lv) / 2)) { xp -= Math.round(skillNeed(lv) / 2); lv++; }
  return lv;
}
export const fieldLevel = (rec, skill) => fieldLevelOf(rec.field?.[skill] ?? 0) + (HEAD[skill]?.[rec.cls] ?? 0);

export function bestField(game, skill) {
  let best = null;
  for (const m of game.party.filter((q) => !q.fallen)) {
    const lv = fieldLevel(m, skill);
    if (!best || lv > best.level) best = { rec: m, level: lv };
  }
  return best ?? { rec: null, level: 0 };
}
// chance = clamp(40 + 4 x level - difficulty, 5, 95). (Stats are not modelled on records, so level stands in.)
export function fieldChance(game, skill, difficulty = 0) {
  const b = bestField(game, skill);
  return Math.max(5, Math.min(95, 40 + 4 * b.level - difficulty));
}
export function fieldTry(game, skill, difficulty, rng) {
  const b = bestField(game, skill), pct = fieldChance(game, skill, difficulty);
  const success = rng.int(1, 100) <= pct;
  if (b.rec) {
    const hard = difficulty >= 16, xp = success ? (hard ? 6 : 3) : (hard ? 1.5 : 0);
    game.party = game.party.map((m) => (m.id === b.rec.id ? { ...m, field: { ...(m.field ?? {}), [skill]: (m.field?.[skill] ?? 0) + xp } } : m));
  }
  return { success, pct, by: b.rec?.id ?? null };
}
// Persuade: 5% better shop prices per 5 levels (doc 28 section 1.3), at most 15%.
export const persuadeDiscount = (game) => Math.min(15, Math.floor(bestField(game, 'persuade').level / 5) * 5);

// Builds party members and enemies from data (doc 14 sections 2 and 4, doc 13 section 1, doc 16).
import { makeUnit, stepsFor } from './units.js';
import { maxHpFor } from './formulas.js';
import { spellsFor } from './spells.js';

import CLASSES_DATA from '../data/classes.json' with { type: 'json' };
import GEAR_DATA from '../data/gear.json' with { type: 'json' };
export const CLASSES = CLASSES_DATA;
export const GEAR = GEAR_DATA;
const KEYS = ['str', 'dex', 'int', 'wis', 'vit'];

export function attributesAt(cls, level) {
  const c = CLASSES[cls];
  const out = {};
  KEYS.forEach((k, i) => {
    const free = c.free === k ? 1 : 0;
    out[k] = Math.round(c.start[i] + (level - 1) * (c.growth[i] + free));
  });
  return out;
}

export const tierOf = (level) => Math.min(5, Math.floor((level - 1) / 5));

export const SIGNATURE = { warrior: 'guard', rogue: 'backstab', mage: 'concentrate', cleric: 'ward', paladin: 'smite', ranger: 'longshot', bard: 'song_of_rest', monk: 'flurry', druid: 'entangle', spellblade: 'imbue' };
const SHIELD_CLASSES = new Set(['warrior', 'paladin', 'cleric']);

// Class weapon proficiency: scales every weapon hit (basic attacks and weapon skills alike). Tuned with tools/class-probe.js so each
// class's at-will swing is comparable; real differences come from skills, spells, gear and the matchup.
export const WEAPON_MULT = { warrior: 1.4, paladin: 1.4, spellblade: 1.4, monk: 2.0, ranger: 1.8, cleric: 2.0, rogue: 3.0, bard: 3.2, mage: 5, druid: 5 };

export function buildCharacter({ id, name, cls, level = 1, weapon, armor, glyph, ...opts }) {
  const c = CLASSES[cls];
  const a = { ...attributesAt(cls, level) };
  for (const k of opts.wounds ?? []) if (a[k] !== undefined) a[k] = Math.max(1, a[k] - 1); // D29: each Wound is -1 to one attribute
  const wName = weapon ?? c.weapon, aName = armor ?? c.armor;
  const w = GEAR.weapons[wName], ar = GEAR.armor[aName];
  const tier = tierOf(level);
  const mid = (w.dmg[0] + w.dmg[1]) / 2;
  const hp = maxHpFor(a.vit, level);
  const mp = c.mp ? Math.round((a[c.cast] * 1.5 + 3 * level) * c.mp) : 0;
  const u = makeUnit({
    id, side: 'party', name, glyph: glyph ?? name[0], dex: a.dex, hp, level,
    steps: stepsFor(a.dex, ar.stepPenalty), weapon: wName, armor: aName,
    str: a.str, weaponBase: Math.round(mid * GEAR.weaponTierMult[tier]), armorReduction: ar.reduction[tier],
    range: w.range, ai: c.ai, mastery: 1,
    mp, castStat: c.cast ? a[c.cast] : 10, spells: opts.spells ?? spellsFor(cls, level),
    skills: [SIGNATURE[cls], ...(opts.skills ?? [])], shield: opts.shield ?? (SHIELD_CLASSES.has(cls) ? [2, 3, 4, 5, 6, 6][tier] : 0),
  });
  return { ...u, cls, attrs: a, speedMod: w.speed, armorInit: ar.init, weaponMult: WEAPON_MULT[cls] ?? 1 };
}

// Enemy templates: doc 13 section 1 (HP = (12 + 9L) x mult; damage = (4 + 1.8L) x mult).
export const ARCHETYPES = {
  brute: { hp: 1.4, dmg: 1.3, steps: 3, range: 1, armor: 0.12 },
  skirmisher: { hp: 0.9, dmg: 1.0, steps: 5, range: 1, armor: 0.05 },
  archer: { hp: 0.8, dmg: 1.0, steps: 3, range: 4, armor: 0.03 },
  caster: { hp: 0.7, dmg: 1.2, steps: 3, range: 4, armor: 0 },
  swarm: { hp: 0.4, dmg: 0.6, steps: 4, range: 1, armor: 0 },
  boss: { hp: 8, dmg: 1.5, steps: 4, range: 1, armor: 0.1 },
};
export function makeEnemy({ id, name, level, archetype, glyph }) {
  const t = ARCHETYPES[archetype];
  const hp = Math.round((12 + 9 * level) * t.hp);
  const dmg = (4 + 1.8 * level) * t.dmg;
  // Enemy "weaponBase" is the final hit before the (STR-10)/2 term, so set str 10.
  return makeUnit({
    id, side: 'enemy', name, glyph: glyph ?? name[0], level, hp, dex: 10 + level, str: 10,
    steps: t.steps, range: t.range, weaponBase: Math.round(dmg), armorReduction: Math.round(level * t.armor * 2),
    ai: archetype === 'caster' ? 'archer' : archetype, mastery: 1,
  });
}

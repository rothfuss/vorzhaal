// M9 bestiary (doc 13, 46, 56): enemy templates with spell-like abilities, and bosses with phases.
import { makeEnemy } from './characters.js';
import DATA from '../data/enemies.json' with { type: 'json' };
import { ABILITIES } from './spells.js';

export { ABILITIES };
export const BESTIARY = DATA.enemies;
export const BOSSES = DATA.bosses;

// Build an enemy (or boss) unit by id. Bosses ignore `level` and use their own.
// A status definition from data becomes a real status; hotPct (regeneration) is a share of max HP.
export const grant = (u, st) => ({ ...st, ...(st.hotPct ? { hot: Math.max(1, Math.round(u.maxHp * st.hotPct / 100)) } : {}), buff: true, src: u.id });

// Elites (doc 46 section 3): +30% HP, +15% damage and one extra rule: 'shield', 'haste' or 'rally'.
export const ELITE_RULES = ['shield', 'haste', 'rally'];
export function makeElite(u, rule) {
  u.maxHp = u.hp = Math.round(u.maxHp * 1.3);
  u.weaponBase = Math.round(u.weaponBase * 1.15);
  u.name = `Elite ${u.name}`; u.elite = rule;
  if (rule === 'shield') u.statuses.push({ id: 'absorb', absorb: Math.round(u.maxHp * 0.25), rounds: 99, buff: true, src: u.id });
  if (rule === 'haste') u.steps += 2;
  if (rule === 'rally') u.abilities = [...(u.abilities ?? []), 'rally'];
  return u;
}

// Each Warden relic the party carries removes one of Vorzhaal's phase gimmicks (doc 41). A missing relic leaves it in place.
function applyRelics(u, relics) {
  if (relics.includes('aegis')) u.statuses = u.statuses.filter((s) => s.id !== 'plated');
  if (relics.includes('emberbrand')) u.resist = u.resist.filter((r) => r !== 'fire');
  for (const p of u.phases ?? []) {
    if (relics.includes('chalice') && p.name === 'Regenerating') p.statuses = [];
    if (relics.includes('horn') && p.name === 'Airborne') p.statuses = [];
    if (relics.includes('lantern') && p.name === 'Illusory') p.spawn = [];
  }
}
export const ENEMY_HP_SCALE = 1.15, BOSS_HP_SCALE = 1.2;
export function spawnEnemy(id, { uid, level = 1, x, y, elite, relics = [] } = {}) {
  const b = BOSSES[id];
  const t = b ?? BESTIARY[id];
  if (!t) throw new Error(`unknown enemy ${id}`);
  const lv = b ? b.level : level;
  const u = makeEnemy({ id: uid ?? id, name: t.name, level: lv, archetype: b ? 'boss' : t.archetype, glyph: t.glyph });
  if (b) { u.hp = u.maxHp = Math.round((12 + 9 * lv) * b.hpMult); u.boss = true; u.weaponBase = Math.round(u.weaponBase * (b.dmgMult ?? 1)); }
  Object.assign(u, { tags: [...t.tags], weak: [...t.weak], resist: [...t.resist], abilities: [...t.abilities], template: id });
  if (!b && t.hpMult) u.hp = u.maxHp = Math.round(u.maxHp * t.hpMult);
  if (t.reach) u.range = t.reach;
  if (t.stepsOverride) u.steps = t.stepsOverride;
  // Party weapon proficiency raised player damage; enemy health keeps pace (tuned with tools/boss-probe.js).
  const hpScale = b ? BOSS_HP_SCALE : ENEMY_HP_SCALE; u.hp = u.maxHp = Math.round(u.maxHp * hpScale);
  if (t.stationary) u.stationary = true;
  if (t.personality) u.personality = t.personality;
  if (t.phases) { u.phases = structuredClone(t.phases); u.phase = 0; }
  for (const st of t.statuses ?? []) u.statuses.push(grant(u, st));
  if (id === 'vorzhaal') applyRelics(u, relics);
  if (elite) makeElite(u, elite);
  if (x !== undefined) { u.x = x; u.y = y; }
  return u;
}

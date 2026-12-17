// Skill data access and rule helpers (M5). Behaviour is data-driven (effects list in data/skills.json);
// combat.js executes the ops. Passives are read through pSum / pAny / pList.
import { hasLineOfSight, parseGrid } from './grid.js';
import SKILLS_DATA from '../data/skills.json' with { type: 'json' };

import EVOL from '../data/evolutions.json' with { type: 'json' };

export const SKILLS = SKILLS_DATA;
for (const [id, k] of Object.entries(SKILLS)) k.id ??= id;

// ---- M7b: skill levels and evolutions (doc 25, doc 54) --------------------------------------------------------
// Unit fields: skillLv {id: 1..20} and forms {id: ['5A', '10B', ...]}. Missing means level 1 with no forms.
// powerCtx is set by combat.js while the acting unit's skill or spell resolves; damage, healing and shields read it.
export const powerCtx = { unit: null, mult: 1, dur: 0 };
export const SKILL_MAX = 20, EVOLVE_AT = [5, 10, 15];
const GENERIC = {
  5: [{ name: 'Empowered', power: 0.20 }, { name: 'Swift', cd: -1, dur: 1, power: 0.05 }],
  10: [{ name: 'Mastered', power: 0.25 }, { name: 'Swift II', cd: -1, dur: 1, power: 0.10 }],
  15: [{ name: 'Perfected', power: 0.30 }, { name: 'Swift III', cd: -1, dur: 1, power: 0.15 }],
};
const GENERIC_PASSIVE = { 5: [{ name: 'Deepened', power: 0.25 }, { name: 'Hardened', power: 0.15 }], 10: [{ name: 'Deepened II', power: 0.30 }, { name: 'Hardened II', power: 0.20 }], 15: [{ name: 'Deepened III', power: 0.35 }, { name: 'Hardened III', power: 0.25 }] };
// Two forms offered at an evolution level (5, 10 or 15). Form ids are '<level><A|B>'.
export function formOptions(id, at) {
  if (!EVOLVE_AT.includes(at)) return [];
  const k = SKILLS[id] ?? {};
  const authored = EVOL.authored[id];
  const spellForm = EVOL.spells?.[id]?.[at];
  if (spellForm) return spellForm.map((f, i) => ({ id: `${at}${'AB'[i]}`, name: f.name, fx: f.fx ?? {}, mods: { power: 0, cd: 0, range: 0, dur: 0, mp: 0, ...(f.mods ?? {}) } }));
  return [0, 1].map((i) => {
    let f = at === 5 && authored ? authored[i] : null;
    if (!f) {
      f = (k.type === 'passive' ? GENERIC_PASSIVE : GENERIC)[at][i];
      const s = authored ? authored[i] : null;
      if (s) f = { ...f, name: `${s.name} ${'I'.repeat(at / 5)}` };
    }
    // A cooldown-less skill cannot gain -1 cooldown: it gets duration or a little power instead.
    if (f.cd && !k.cd) f = { ...f, cd: 0, power: (f.power ?? 0) + 0.1 };
    return { id: `${at}${'AB'[i]}`, name: f.name, mods: { power: f.power ?? 0, cd: f.cd ?? 0, range: f.range ?? 0, dur: f.dur ?? 0, mp: f.mp ?? 0 } };
  });
}
// Behavior changes from authored spell evolutions (doc 26): the chosen forms' fx merged in level order.
// Numeric/list keys are combined as documented in cast.js; `darts` sets the list, addDarts appends, doubleDarts repeats it.
export function spellFx(u, id) {
  const fs = [...(u.forms?.[id] ?? [])].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const fx = {};
  for (const f of fs) {
    const o = formOptions(id, parseInt(f, 10)).find((x) => x.id === f);
    if (!o?.fx) continue;
    for (const [k, v] of Object.entries(o.fx)) {
      if (k === 'addDarts') fx.darts = [...(fx.darts ?? [1]), ...v];
      else if (k === 'doubleDarts') fx.darts = [...(fx.darts ?? [1]), ...(fx.darts ?? [1])];
      else if (k === 'imbueBonus') fx.imbueBonus = (fx.imbueBonus ?? 0) + v;
      else if (k === 'cure') fx.cure = [...(fx.cure ?? []), ...v];
      else fx[k] = v;
    }
  }
  const cap = capstoneOf(u, id);
  if (cap?.fx) Object.assign(fx, cap.fx);
  return fx;
}
// Level-20 capstone (doc 26, 27): a single authored form on top of the picks. Skill levels past 15 need a Breakthrough, so this only exists for those.
export const capstoneOf = (u, id) => ((u.skillLv?.[id] ?? 1) >= 20 ? EVOL.capstones?.[id] ?? null : null);
export function skillMods(u, id) {
  const lv = u.skillLv?.[id] ?? 1, k = SKILLS[id] ?? {};
  const m = { lv, power: 1 + 0.04 * (Math.min(lv, 15) - 1) + (lv > 15 ? 0.25 * (lv - 15) : 0), cd: 0, range: 0, dur: 0, mp: lv >= 8 ? -1 : 0 };
  if (k.cd) { if (lv >= 8) m.cd -= 1; if (lv >= 13) m.cd -= 1; }
  for (const f of u.forms?.[id] ?? []) {
    const o = formOptions(id, parseInt(f, 10)).find((x) => x.id === f);
    if (!o) continue;
    for (const key of ['power', 'cd', 'range', 'dur', 'mp']) m[key] += o.mods[key];
  }
  const cap = capstoneOf(u, id);
  if (cap?.mods) for (const key of ['power', 'cd', 'range', 'dur', 'mp']) m[key] += cap.mods[key] ?? 0;
  return m;
}
// Effective cooldown N for a skill after level and form reductions (never below 1 when it had one).
export const cdFor = (u, id, base) => base ? Math.max(1, base + skillMods(u, id).cd) : 0;
export const hasSkill = (u, id) => u.skills.includes(id);
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Cooldown rule (D34): "cd N" means N full rounds are skipped between uses.
// Stored as N + 1 and decremented at the start of the unit's own turn.
export const cdStart = (n) => n + 1;

const passives = (u) => u.skills.map((id) => SKILLS[id]).filter((k) => k && k.passive && !k.stub && needsOk(u, k.needs));
// A passive's numeric bonuses grow with its skill level and forms (doc 25 section 3).
export const pSum = (u, key) => passives(u).reduce((a, k) => {
  const v = k.passive[key] ?? 0;
  return a + (typeof v === 'number' && (u.skillLv || u.forms) ? v * skillMods(u, k.id).power : v);
}, 0);
export const pAny = (u, key) => passives(u).some((k) => k.passive[key]);
export const pList = (u, key) => passives(u).flatMap((k) => k.passive[key] ?? []);

const MELEE = new Set(['dagger', 'sword', 'axe', 'mace', 'spear', 'great', 'staff', 'unarmed']);
export function needsOk(u, needs = []) {
  return needs.every((n) => ({
    melee: MELEE.has(u.weapon), shield: u.shield > 0, dagger: u.weapon === 'dagger',
    shieldOrGreat: u.shield > 0 || u.weapon === 'great',
    staff: u.weapon === 'staff', ranged: u.range > 1, unarmored: u.armor === 'cloth' || u.armor === 'none', unarmed: u.weapon === 'unarmed',
    bow: u.weapon === 'bow' || u.weapon === 'crossbow',
  }[n] ?? true));
}

export function effectiveRange(u) {
  let r = u.range;
  for (const id of u.skills) {
    const k = SKILLS[id];
    if (k?.passive?.rangeBonus && k.passive.weapons.includes(u.weapon)) r += k.passive.rangeBonus;
  }
  if (u.statuses.some((x) => x.id === 'imbue') && u.skills.includes('magic_reach')) r = Math.max(r, 2);
  return r;
}
export const flankMultFor = (u) => (u.skills.includes('backstab') && needsOk(u, ['melee']) ? 1.5 : 1.25);

// Damage soaking (absorb shields, Mana Shield) applied after all percentage modifiers.
export function soak(v, total) {
  const ab = v.statuses.find((x) => x.id === 'absorb');
  if (ab && total > 0) { const take = Math.min(ab.absorb, total); ab.absorb -= take; total -= take; if (ab.absorb <= 0) v.statuses = v.statuses.filter((x) => x !== ab); }
  if (v.statuses.some((x) => x.id === 'manashield') && total > 0) { const pay = Math.min(v.mp, Math.round(total * 0.5)); v.mp -= pay; total -= pay; }
  return total;
}
export const dmgTakenOf = (v) => v.statuses.reduce((a, st) => a + (st.dmgTaken ?? 0), 0);
export const evilOf = (u) => u.tags.includes('undead') || u.tags.includes('demon');

export const statusOf = (u, id) => u.statuses.find((x) => x.id === id);
export const hasStatus = (u, id) => !!statusOf(u, id);
export function addStatus(u, st) {
  const cur = statusOf(u, st.id);
  if (cur) { Object.assign(cur, st, { rounds: Math.max(cur.rounds, st.rounds) }); } else u.statuses.push({ ...st });
}
export const removeStatus = (u, id) => { u.statuses = u.statuses.filter((x) => x.id !== id); };

// "Back arc": the attacker stands behind the target relative to the target's facing.
export const inBackArc = (atk, tgt) => (tgt.facing.x * (atk.x - tgt.x) + tgt.facing.y * (atk.y - tgt.y)) < 0;

export const unitsNear = (s, x, y, r, pred = () => true) =>
  Object.values(s.units).filter((u) => !u.down && Math.abs(u.x - x) + Math.abs(u.y - y) <= r && pred(u));

export function zoneReduction(s, target) {
  let dr = 0;
  for (const z of s.zones ?? []) if (z.side === target.side && dist(z, target) <= z.radius) dr += z.damageReduction;
  return dr;
}

const straight = (a, b) => (a.x === b.x || a.y === b.y);

// Returns null when usable, else a short reason string.
export function canUse(s, u, id, cmd) {
  const k = SKILLS[id];
  if (!k || !hasSkill(u, id)) return 'unknown skill';
  if (k.stub) return `not implemented (${k.stub})`;
  if (k.type === 'passive' || k.type === 'reaction') return 'not usable';
  if (!needsOk(u, k.needs)) return 'missing equipment';
  if (u.cooldowns[id] > 0) return `cooldown ${u.cooldowns[id]}`;
  if (k.once && u.onceUsed.filter((x) => x === id).length >= (skillMods(u, id).lv >= 12 ? 2 : 1)) return 'once per battle';
  if (k.uses && u.onceUsed.filter((x) => x === id).length >= k.uses + pSum(u, 'trapperUses')) return 'no uses left';
  if (!k.freeAction && s.acted && !s.bonusAction) return 'already acted';
  const duel = statusOf(u, 'duel');
  const range = (k.range === 'weapon' ? effectiveRange(u) : k.range) + (u.skillLv || u.forms ? skillMods(u, id).range : 0);
  if (k.targeting === 'enemy') {
    const t = s.units[cmd.target];
    if (!t || t.down || t.side === u.side) return 'invalid target';
    if (hasStatus(t, 'vanish')) return 'untargetable';
    if (hasStatus(t, 'airborne') && range <= 1) return 'airborne';
    if (duel && cmd.target !== duel.src) return 'dueling';
    if (dist(u, t) > range) return 'out of range';
    if (k.requires === 'backArc' && !inBackArc(u, t)) return 'needs back arc';
    if (k.requires === 'casting' && !t.casting) return 'target is not casting';
    if (k.effects.some((e) => e.op === 'charge') && (dist(u, t) > 1 && !(straight(u, t) && dist(u, t) <= range))) return 'needs a straight line';
    if (k.effects.some((e) => e.op === 'coup') && !t.boss) {
      const e = k.effects[0];
      if (!(t.hp / t.maxHp < e.hpBelow && (hasStatus(t, 'stun') || hasStatus(t, 'slow') || hasStatus(t, 'sleep')))) return 'target not weakened';
    }
  }
  if (k.targeting === 'downed') {
    const t = s.units[cmd.target];
    if (!t || !t.down || t.side !== u.side) return 'invalid target';
    if (dist(u, t) > range) return 'out of range';
  }
  if (k.targeting === 'line' && (typeof cmd.x !== 'number' || (cmd.x === u.x && cmd.y === u.y) || !straight(u, cmd))) return 'needs a straight line';
  if (k.targeting === 'ally') {
    const t = s.units[cmd.target];
    if (!t || t.down || t.side !== u.side || (t.id === u.id && !k.allowSelf)) return 'invalid target';
    if (dist(u, t) > range) return 'out of range';
  }
  if (k.targeting === 'tile') {
    if (typeof cmd.x !== 'number' || dist(u, cmd) > range) return 'out of range';
    if (k.effects?.some((e) => e.op === 'teleport') || id === 'shadow_step') {
      const occ = Object.values(s.units).some((x) => !x.down && x.x === cmd.x && x.y === cmd.y);
      const g = parseGrid(s.rows);
      const ch = g.rows[cmd.y]?.[cmd.x];
      if (occ || !ch || '#~M'.includes(ch)) return 'tile blocked';
      if (!hasLineOfSight(g, u, cmd)) return 'no line of sight';
    }
  }
  if (k.elements && !k.fixedElement && !k.elements.includes(cmd.element) && !k.effects.some((e) => e.op === 'imbueBurst')) return 'choose an element';
  if (k.effects?.some((e) => e.op === 'imbueBurst') && !hasStatus(u, 'imbue')) return 'needs an imbue';
  if (k.effects?.some((e) => e.op === 'slay')) {
    const t = s.units[cmd.target], e = k.effects.find((x) => x.op === 'slay');
    if (!t || t.boss || !t.tags.includes(e.tag) || t.hp / t.maxHp >= e.hpBelow) return 'target not slayable';
  }
  if (k.effects?.some((e) => e.op === 'reviveAll') && !Object.values(s.units).some((x) => x.side === u.side && x.down && !x.fallen)) return 'no one to revive';
  if (k.needsImbueOrSpell && !u.spells?.length) return 'no spells';
  if (k.effects?.some((e) => e.op === 'bladeDance') && !Object.values(s.units).some((x) => x.side !== u.side && !x.down && dist(u, x) <= 6)) return 'no targets';
  return null;
}

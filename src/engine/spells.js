// Spell data and rules (M4, doc 12). Spells are learned automatically by level; casting costs MP.
// Tiers 5 and 6 are cast-time spells (k.cast = 1): they resolve at the start of the caster's next turn (M4b, doc 55).
import SPELLS_DATA from '../data/spells.json' with { type: 'json' };
import { dist, hasStatus, unitsNear, pSum, pAny, skillMods, spellFx } from './skills.js';
import { TILES } from './grid.js';

import ENEMY_DATA from '../data/enemies.json' with { type: 'json' };

export const SPELLS = SPELLS_DATA;
// Enemy abilities are spell-like objects (data/enemies.json); anything that casts looks them up with getSpell.
export const ABILITIES = ENEMY_DATA.abilities;
for (const [id, a] of Object.entries(ABILITIES)) a.id ??= id;
export const getSpell = (id) => SPELLS[id] ?? ABILITIES[id];
for (const [id, k] of Object.entries(SPELLS)) k.id ??= id;
export const TIER_DMG = [null, [8, 12], [14, 20], [22, 32], [34, 48], [55, 75], [85, 120]];
export const SHAPE_SCALE = { single: 1, burst: 0.6, selfArea: 0.6, cone: 0.6, line: 0.7, chain: 0.7 };
export const HARMFUL = ['poison', 'bleed', 'slow', 'stun', 'sleep', 'blind', 'silence', 'root', 'fear', 'disarmed'];

const LETTER = { mage: 'M', cleric: 'C', paladin: 'P', druid: 'D', ranger: 'R', bard: 'B', spellblade: 'S' };
const HYBRID = new Set(['paladin', 'ranger', 'bard', 'spellblade']);
const FULL_UNLOCK = [1, 5, 10, 15, 20, 25];
const HYBRID_UNLOCK = [1, 8, 13, 18, 23, 28]; // hybrids unlock each tier 3 levels later (doc 12), tier 1 at level 1

export const tierUnlock = (cls, tier) => (HYBRID.has(cls) ? HYBRID_UNLOCK : FULL_UNLOCK)[tier - 1];

// Spells a class knows at a level (working spells only; stubs are listed separately).
export function spellsFor(cls, level, { stubs = false } = {}) {
  const l = LETTER[cls];
  if (!l) return [];
  return Object.entries(SPELLS)
    .filter(([, k]) => k.who.includes(l) && level >= tierUnlock(cls, k.tier) && (stubs || !k.stub))
    .map(([id]) => id);
}

const straight = (a, b) => a.x === b.x || a.y === b.y;
export const lineDir = (u, c) => ({ x: Math.sign(c.x - u.x), y: Math.sign(c.y - u.y) });

// The tiles a telegraphed area covers (doc 13 section 3). Burst/self/line/cone only; single targets have none.
export function areaTiles(s, u, k, cmd) {
  const out = [];
  const add = (x, y) => { if (s.rows[y]?.[x] !== undefined) out.push({ x, y }); };
  const diamond = (cx, cy, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r) add(cx + dx, cy + dy); };
  switch (k.shape) {
    case 'burst': diamond(cmd.x, cmd.y, k.radius ?? 0); break;
    case 'selfArea': diamond(u.x, u.y, k.radius ?? 0); break;
    case 'line': { const d = lineDir(u, cmd); for (let i = 1; i <= k.length; i++) add(u.x + d.x * i, u.y + d.y * i); break; }
    case 'cone': {
      const d = lineDir(u, cmd), perp = d.x ? { x: 0, y: 1 } : { x: 1, y: 0 };
      for (let i = 1; i <= k.length; i++) for (let j = -Math.floor(i / 2); j <= Math.floor(i / 2); j++) add(u.x + d.x * i + perp.x * j, u.y + d.y * i + perp.y * j);
      break;
    }
    default: break;
  }
  return out;
}

// Every living unit the spell would touch (both sides).
export function affected(s, u, k, cmd) {
  const live = Object.values(s.units).filter((x) => !x.down);
  switch (k.shape) {
    case 'single': { const t = cmd.target ? s.units[cmd.target] : u; return t ? [t] : []; }
    case 'burst': return unitsNear(s, cmd.x, cmd.y, k.radius);
    case 'selfArea': return unitsNear(s, u.x, u.y, k.radius);
    case 'line': {
      const d = lineDir(u, cmd), out = [];
      for (let i = 1; i <= k.length; i++) out.push(...live.filter((x) => x.x === u.x + d.x * i && x.y === u.y + d.y * i));
      return out;
    }
    case 'cone': {
      const d = lineDir(u, cmd), out = [];
      const perp = d.x ? { x: 0, y: 1 } : { x: 1, y: 0 };
      for (let i = 1; i <= k.length; i++) for (let j = -Math.floor(i / 2); j <= Math.floor(i / 2); j++) {
        const x = u.x + d.x * i + perp.x * j, y = u.y + d.y * i + perp.y * j;
        out.push(...live.filter((t) => t.x === x && t.y === y));
      }
      return out;
    }
    case 'chain': {
      const first = s.units[cmd.target];
      if (!first) return [];
      const hit = [first];
      while (hit.length < k.radius) {
        const last = hit[hit.length - 1];
        const next = live.filter((x) => x.side !== u.side && !hit.includes(x) && dist(x, last) <= 3)
          .sort((a, b) => dist(a, last) - dist(b, last) || a.id.localeCompare(b.id))[0];
        if (!next) break;
        hit.push(next);
      }
      return hit;
    }
    default: return [];
  }
}

const isHeal = (k) => k.effects?.some((e) => e.op === 'heal' || e.op === 'hot');
// MP cost after skills and statuses (Archmage's Focus, Ascension, Triage, Field Medicine).
// Companion passives (Old Magic, Last Rites): the first eligible cast of a battle is free.
export function freeKey(u, k) {
  if (!u.free) return null;
  const used = u.freeUsed ?? [];
  const n = (key) => (u.free[key] === true ? 1 : Number(u.free[key]) || 0), count = (key) => used.filter((x) => x === key).length;
  if (u.free.raise && count('raise') < n('raise') && k.effects?.some((e) => e.op === 'revive')) return 'raise';
  if (u.free.spell && count('spell') < n('spell') && k.mp > 0) return 'spell';
  return null;
}
export function mpCost(s, u, k) {
  if (hasStatus(u, 'ascension')) return 0;
  if (freeKey(u, k)) return 0;
  let c = k.mp;
  if (k.tier <= 2 && c > 1) c = Math.max(1, c - pSum(u, 'lowTierMp'));
  if (hasStatus(u, 'halfmp')) c = Math.ceil(c / 2);
  if (k.effects?.some((e) => e.op === 'revive')) c = Math.round(c * (1 + pSum(u, 'raiseMpPct') / 100));
  if (isHeal(k) && pSum(u, 'triage') && !s.reactUsed.includes(u.id + ':triage')) c = Math.max(1, c - pSum(u, 'triage'));
  if (u.skillLv || u.forms) c += skillMods(u, k.id).mp * (c > 1 ? 1 : 0);
  return Math.max(0, c);
}
export const spellRange = (u, k) => k.range + (k.range > 1 ? pSum(u, 'spellRange') + (u.skillLv || u.forms ? skillMods(u, k.id).range : 0) : 0);

// Returns null when castable, else a short reason.
// Blood Pact (Warlock): while above half HP (after paying), spells cost HP instead of MP and hit 30% harder.
export const bloodPact = (u, cost) => pAny(u, 'bloodPact') && u.hp - cost > u.maxHp * 0.5;

export function canCast(s, u, id, cmd) {
  const k = SPELLS[id];
  if (!k || !(u.spells ?? []).includes(id)) return 'unknown spell';
  if (k.stub) return `not implemented (${k.stub})`;
  if (hasStatus(u, 'silence')) return 'silenced';
  if (hasStatus(u, 'stun') || hasStatus(u, 'sleep')) return 'cannot act';
  if (s.acted && !s.bonusAction) return 'already acted';
  const cost = mpCost(s, u, k);
  if (u.mp < cost && !bloodPact(u, cost) && !(pAny(u, 'manaOverflow') && u.hp > (cost - u.mp) * 2)) return 'not enough MP';
  const tgt = cmd.target ? s.units[cmd.target] : null;
  if (k.effects?.some((e) => e.op === 'imbueBurst') && !hasStatus(u, 'imbue')) return 'needs an imbue';
  if (k.effects?.some((e) => e.op === 'gateStep')) {
    const occupied = Object.values(s.units).some((x) => !x.down && x.id !== u.id && x.x === cmd.x && x.y === cmd.y);
    const ch = s.rows[cmd.y]?.[cmd.x];
    if (!ch || occupied || TILES[ch].cost === Infinity) return 'blocked tile';
  }
  switch (k.targeting) {
    case 'enemy':
      if (!tgt || tgt.down || tgt.side === u.side) return 'invalid target';
      if (hasStatus(tgt, 'vanish')) return 'untargetable';
      if (dist(u, tgt) > spellRange(u, k)) return 'out of range';
      break;
    case 'ally':
      if (!tgt || tgt.side !== u.side || (tgt.down && (tgt.fallen || !(u.forms?.[k.id]?.length && spellFx(u, k.id).raise)))) return 'invalid target';
      if (dist(u, tgt) > spellRange(u, k)) return 'out of range';
      break;
    case 'downed':
      if (!tgt || !tgt.down || tgt.side !== u.side) return 'invalid target';
      if (tgt.fallen && !k.effects?.some((e) => e.fallen)) return 'Fallen: needs a temple or Resurrection';
      if (dist(u, tgt) > spellRange(u, k)) return 'out of range';
      break;
    case 'tile':
      if (typeof cmd.x !== 'number' || typeof cmd.y !== 'number' || dist(u, cmd) > spellRange(u, k)) return 'out of range';
      break;
    case 'line':
      if (typeof cmd.x !== 'number' || (cmd.x === u.x && cmd.y === u.y) || !straight(u, cmd)) return 'needs a straight line';
      break;
    default: break;
  }
  return null;
}

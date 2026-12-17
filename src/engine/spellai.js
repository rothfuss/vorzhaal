// Spell choice for party AI (M4). Scores every legal cast by estimated value and picks the best one
// whose value clears a per-MP threshold. Value is in "HP-equivalents": damage dealt, HP healed, control worth.
import { SPELLS, canCast, affected, HARMFUL } from './spells.js';
import { spellDamage, healAmount } from './cast.js';
import { dist, hasStatus, statusOf } from './skills.js';

const MIN_VALUE_PER_MP = 1.8;

function candidates(s, u, k, foes, allies, downed) {
  const out = [];
  switch (k.targeting) {
    case 'enemy': for (const f of foes) out.push({ target: f.id }); break;
    case 'ally': for (const a of allies) out.push({ target: a.id }); break;
    case 'downed': for (const a of downed) out.push({ target: a.id }); break;
    case 'self': out.push({}); break;
    case 'tile': {
      const seen = new Set();
      for (const c of [...foes, ...allies]) { const key = `${c.x},${c.y}`; if (!seen.has(key)) { seen.add(key); out.push({ x: c.x, y: c.y }); } }
      break;
    }
    case 'line': for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.push({ x: u.x + dx, y: u.y + dy }); break;
    default: break;
  }
  return out;
}

function value(s, u, k, cmd) {
  const area = affected(s, u, k, cmd);
  const foes = area.filter((t) => t.side !== u.side && !t.down);
  const friends = area.filter((t) => t.side === u.side && !t.down);
  let v = 0;
  for (const e of k.effects) {
    switch (e.op) {
      case 'damage': {
        let i = 0;
        for (const t of area) {
          if (t.down || t.id === u.id) continue;
          if (e.evilOnly && !(t.tags.includes('undead') || t.tags.includes('demon'))) continue;
          const d = spellDamage(u, k, e, t, null, { chainIndex: k.shape === 'chain' ? i++ : 0 });
          if (t.side !== u.side) v += Math.min(d, t.hp) + (d >= t.hp ? 8 : 0);
          else if (e.ff !== false && k.shape !== 'single') v -= Math.min(d, t.hp) * 2.5;
        }
        break;
      }
      case 'heal': {
        const amt = healAmount(u, k, e.power ?? 1);
        for (const t of friends) { const m = t.maxHp - t.hp; v += Math.min(m, amt) * (t.hp / t.maxHp < 0.4 ? 1.5 : 1) - (m < amt * 0.5 ? 6 : 0); }
        break;
      }
      case 'hot': for (const t of friends) v += Math.min(t.maxHp - t.hp, healAmount(u, k) * (e.total ?? 1) * 0.7) * (statusOf(t, 'regen') ? 0 : 1); break;
      case 'revive': { const t = s.units[cmd.target]; v += 60 + t.maxHp * 0.25 + (t.downRounds ?? 0) * 40; break; }
      case 'cure': for (const t of friends) { const ids = e.ids ?? HARMFUL; if (t.statuses.some((st) => ids.includes(st.id))) v += 22; } break;
      case 'dispel': for (const t of foes) v += 15 * t.statuses.filter((st) => st.buff).length; break;
      case 'push': v += foes.length * 2; break;
      case 'imbueSelf': v += statusOf(u, 'imbue') ? 0 : 20; break;
      case 'status': {
        const list = e.to === 'enemies' ? foes : e.to === 'allies' ? friends : e.to === 'self' ? [u] : [s.units[cmd.target]].filter(Boolean);
        for (const t of list) {
          if (t.down || hasStatus(t, e.id)) continue;
          if (e.to === 'enemies' && (t.boss && ['sleep', 'stun'].includes(e.id))) continue;
          if (e.id === 'silence' && !t.spells?.length) continue;
          let w = e.ai ?? 8;
          if (e.id === 'haste' && t.spells?.length) w = 6;
          v += w;
        }
        break;
      }
      default: break;
    }
  }
  return v;
}

// Returns a cast command for the unit (a scratch copy at its planned position) or null.
export function planCast(s, u, foes, allies) {
  if (!u.spells?.length || hasStatus(u, 'silence')) return null;
  const downed = Object.values(s.units).filter((x) => x.side === u.side && x.down);
  const anyFoeNear = foes.some((f) => dist(u, f) <= 8);
  let best = null;
  for (const id of u.spells) {
    const k = SPELLS[id];
    if (k.stub || u.mp < k.mp) continue;
    for (const args of candidates(s, u, k, foes, allies, downed)) {
      const cmd = { type: 'cast', unit: u.id, spell: id, ...args };
      if (canCast(s, u, id, cmd)) continue;
      const isBuff = k.effects.some((e) => e.op === 'status' && e.buff) || k.effects.some((e) => e.op === 'imbueSelf');
      if (isBuff && !anyFoeNear) continue;
      const v = value(s, u, k, cmd);
      if (v < k.mp * MIN_VALUE_PER_MP) continue;
      const score = v - k.mp * 0.9;
      if (!best || score > best.score) best = { cmd, score };
    }
  }
  return best?.cmd ?? null;
}

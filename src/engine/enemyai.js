// M9 enemy ability AI (doc 13 section 2 and 3). Each ability is tried in listed order; the first with a worthwhile
// target wins. Telegraphed abilities (cast: 1) are simply ordinary candidates: they start now and land next turn.
import { ABILITIES, affected, areaTiles, getSpell } from './spells.js';
import { hasStatus } from './skills.js';

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function candidates(u, k, foes, allies) {
  switch (k.targeting) {
    case 'enemy': return foes.filter((f) => dist(u, f) <= k.range).map((f) => ({ target: f.id }));
    case 'ally': return allies.filter((a) => dist(u, a) <= k.range).map((a) => ({ target: a.id }));
    case 'tile': return foes.filter((f) => dist(u, f) <= k.range).map((f) => ({ x: f.x, y: f.y }));
    case 'line': return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: u.x + dx, y: u.y + dy }));
    default: return [{}];
  }
}

// How worthwhile a cast is: foes hit, or HP healed, or 1 for a summon.
function value(s, u, k, cmd, foes, allies) {
  const rule = k.ai?.rule;
  if (rule === 'heal') { const t = s.units[cmd.target]; return t && t.hp / t.maxHp < 0.7 ? t.maxHp - t.hp : 0; }
  if (rule === 'fade') return foes.length && !hasStatus(u, 'vanish') ? 1 : 0;
  if (rule === 'buffAllies') return allies.filter((a) => a.id !== u.id && dist(a, u) <= (k.radius ?? 4) && !a.statuses.some((x) => x.id === 'frenzy')).length;
  if (rule === 'summon') return allies.filter((a) => !a.boss).length < (k.ai.maxAllies ?? 6) ? 1 : 0;
  const area = affected(s, u, k, cmd);
  return area.filter((t) => t.side !== u.side && !t.down).length;
}

// Returns an `ability` command for the unit (a scratch copy at its planned position) or null.
export function planAbility(s, u, foes, allies) {
  if (!u.abilities?.length || u.casting) return null;
  for (const id of u.abilities) {
    const k = ABILITIES[id];
    if (!k || u.cooldowns[id] > 0) continue;
    if (k.kind === 'spell' && hasStatus(u, 'silence')) continue;
    let best = null;
    for (const args of candidates(u, k, foes, allies)) {
      const cmd = { type: 'ability', unit: u.id, ability: id, ...args };
      const v = value(s, u, k, cmd, foes, allies);
      if (v >= (k.ai?.min ?? 1) && (!best || v > best.v)) best = { cmd, v };
    }
    if (best) return best.cmd;
  }
  return null;
}

// Tiles that a winding-up area attack from the other side will hit when it lands (for dodging and for the UI).
export function dangerMap(s, side) {
  const out = new Map();
  for (const c of Object.values(s.units)) {
    if (!c.casting || c.down || c.side === side) continue;
    const k = getSpell(c.casting.spell);
    const est = Math.round(c.weaponBase * (k.scale ?? 1));
    for (const t of areaTiles(s, c, k, c.casting.cmd)) out.set(`${t.x},${t.y}`, Math.max(out.get(`${t.x},${t.y}`) ?? 0, est));
  }
  return out;
}
export const dangerTiles = (s, side) => new Set(dangerMap(s, side).keys());

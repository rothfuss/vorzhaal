// Deterministic AI (doc 13 section 2, simplified). Returns a command list for the active unit.
// Party members use the same planner in simulations; skills are picked by a priority table.
import { parseGrid, findPath, reachable } from './grid.js';
import { blockedSet, occupiedSet, zocExtra } from './combat.js';
import { ABILITIES } from './spells.js';
import { planCast } from './spellai.js';
import { planAbility, dangerMap } from './enemyai.js';
import { SKILLS, effectiveRange, statusOf, hasStatus, canUse, inBackArc } from './skills.js';

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const defaultCmp = (a, b) => a.armorReduction - b.armorReduction || a.hp - b.hp || a.id.localeCompare(b.id);
// Enemy personality flags (doc 13 section 2) change only who is targeted: Bloodthirsty = lowest HP, Hunter = casters first,
// Territorial = whoever hit it last.
let CMP = defaultCmp;
const casterRank = (x) => (x.spells?.length || x.maxMp > 0 ? 0 : 1);
const personalityCmp = (u) => u.personality === 'bloodthirsty' ? (a, b) => a.hp - b.hp || defaultCmp(a, b)
  : u.personality === 'hunter' ? (a, b) => casterRank(a) - casterRank(b) || defaultCmp(a, b)
  : u.personality === 'territorial' ? (a, b) => (b.id === u.lastHitBy) - (a.id === u.lastHitBy) || defaultCmp(a, b)
  : defaultCmp;
const lowArmorLowHp = (a, b) => CMP(a, b);
const byHighHp = (a, b) => b.maxHp - a.maxHp || a.id.localeCompare(b.id);

// Priority order; the first skill whose condition holds and that canUse accepts is used.
const PRIORITY = [
  'last_stand', 'second_wind', 'vanish', 'unstoppable', 'warlords_challenge', 'earthshaker', 'blade_dance', 'mark_for_death',
  'coup_de_grace', 'execute', 'whirlwind', 'cleave', 'shield_wall', 'battle_cry', 'taunt', 'bodyguard', 'venom_blade', 'decoy',
  'smoke_bomb', 'cheap_shot', 'hamstring', 'rend', 'disarming_strike', 'shield_bash', 'charge', 'power_strike', 'feint',
  'double_stab', 'slip_strike', 'throwing_knife',
  'imbue', 'song_of_rest', 'ward', 'entangle', 'smite', 'flurry',
];

function candidate(id, s, u, foes, allies) {
  const hpPct = u.hp / u.maxHp, rng = effectiveRange(u);
  const inRange = foes.filter((f) => dist(u, f) <= rng && !hasStatus(f, 'vanish')).sort(lowArmorLowHp);
  const adj = foes.filter((f) => dist(u, f) === 1);
  const near = (r) => foes.filter((f) => dist(u, f) <= r);
  const first = inRange[0];
  switch (id) {
    case 'last_stand': return hpPct < 0.35 && adj.length ? { } : null;
    case 'second_wind': return hpPct < 0.5 ? { } : null;
    case 'vanish': return hpPct < 0.4 && adj.length ? { } : null;
    case 'unstoppable': return adj.length >= 2 || hasStatus(u, 'root') ? { } : null;
    case 'warlords_challenge': { const t = near(6).sort(byHighHp)[0]; return t && t.maxHp > u.maxHp ? { target: t.id } : null; }
    case 'earthshaker': return near(2).length >= 3 ? { } : null;
    case 'blade_dance': return near(6).length >= 2 ? { } : null;
    case 'mark_for_death': { const t = near(6).sort(byHighHp)[0]; return t ? { target: t.id } : null; }
    case 'coup_de_grace': { const t = inRange.find((f) => f.boss || (f.hp / f.maxHp < 0.4 && ['stun', 'slow', 'sleep'].some((x) => hasStatus(f, x)))); return t ? { target: t.id } : null; }
    case 'execute': { const t = inRange.find((f) => f.hp / f.maxHp < 0.3); return t ? { target: t.id } : null; }
    case 'whirlwind': return adj.length >= 3 ? { } : null;
    case 'cleave': return first && adj.length >= 2 ? { target: adj.sort(lowArmorLowHp)[0].id } : null;
    case 'shield_wall': return adj.length && allies.some((a) => a.id !== u.id && dist(a, u) === 1) ? { } : null;
    case 'battle_cry': return near(6).length && allies.filter((a) => dist(a, u) <= 3).length >= 3 ? { } : null;
    case 'taunt': return near(4).length >= 2 && allies.length > 1 ? { } : null;
    case 'bodyguard': { const a = allies.filter((x) => x.id !== u.id && dist(u, x) <= 4 && x.hp / x.maxHp < 0.6).sort((x, y) => x.hp - y.hp)[0]; return a && near(6).length ? { target: a.id } : null; }
    case 'venom_blade': return near(5).length ? { } : null;
    case 'decoy': return adj.length ? { } : null;
    case 'smoke_bomb': { const t = near(3).sort(byHighHp)[0]; return t && foes.filter((f) => dist(f, t) <= 1).length >= 2 ? { x: t.x, y: t.y } : null; }
    case 'cheap_shot': { const t = inRange.find((f) => inBackArc(u, f)); return t ? { target: t.id } : null; }
    case 'hamstring': case 'rend': case 'feint': return first ? { target: inRange.sort(byHighHp)[0].id } : null;
    case 'disarming_strike': { const t = inRange.sort((a, b) => b.weaponBase - a.weaponBase)[0]; return t ? { target: t.id } : null; }
    case 'shield_bash': return first && (first.boss ? false : true) ? { target: first.id } : null;
    case 'charge': { const t = foes.find((f) => dist(u, f) > 1 && dist(u, f) <= 4 && (f.x === u.x || f.y === u.y)); return t ? { target: t.id } : null; }
    case 'power_strike': case 'double_stab': case 'slip_strike': case 'smite': case 'flurry': return first ? { target: first.id } : null;
    case 'throwing_knife': return first && dist(u, first) > 1 ? { target: first.id } : null;
    case 'imbue': { if (statusOf(u, 'imbue') || !foes.length) return null; const f = foes[0];
      const el = ['fire', 'cold', 'shock', 'holy', 'shadow', 'poison'].find((e) => f.weak.includes(e)) ?? ['fire', 'cold', 'shock'].find((e) => !f.resist.includes(e)); return { element: el }; }
    case 'song_of_rest': return !u.songActive && allies.some((a) => a.hp < a.maxHp) ? { } : null;
    case 'ward': { let best = null; for (const a of allies) { const n = allies.filter((b) => dist(a, b) <= 1).length; if (dist(u, a) <= 4 && (!best || n > best.n)) best = { x: a.x, y: a.y, n }; }
      return best && best.n >= 2 && near(6).length ? { x: best.x, y: best.y } : null; }
    case 'entangle': { let best = null; for (const f of foes) { const n = foes.filter((g) => dist(f, g) <= 1).length; if (dist(u, f) <= 5 && !allies.some((a) => dist(a, f) <= 1) && (!best || n > best.n)) best = { x: f.x, y: f.y, n }; }
      return best && best.n >= 2 ? { x: best.x, y: best.y } : null; }
    default: return null;
  }
}

// Generic rules for skills without a hand-written entry (M8 classes): chosen by targeting type, best tier first.
function generic(id, s, u, foes, allies) {
  const k = SKILLS[id];
  if (k.stub || k.inert || k.type === 'passive' || k.type === 'reaction' || k.elements) return null;
  const rng = effectiveRange(u), near = (r) => foes.filter((f) => dist(u, f) <= r);
  const inRange = foes.filter((f) => dist(u, f) <= (k.range === 'weapon' || !k.range ? rng : k.range) && !hasStatus(f, 'vanish')).sort(lowArmorLowHp);
  if (k.type === 'aura') return !(u.songs ?? []).includes(id) && (u.songs ?? []).length < (k.twoSongs ? 2 : 1) && near(8).length ? { } : null;
  const hurt = allies.filter((a) => a.hp / a.maxHp < 0.7).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  switch (k.targeting) {
    case 'self': return near(6).length ? { } : null;
    case 'enemy': return inRange[0] ? { target: inRange[0].id } : null;
    case 'ally': { const a = hurt.find((x) => (k.allowSelf || x.id !== u.id) && dist(u, x) <= (k.range ?? 4)); return a ? { target: a.id } : null; }
    case 'line': case 'tile': {
      const t = near(k.range ?? 5).sort((a, b) => foes.filter((f) => dist(f, b) <= 1).length - foes.filter((f) => dist(f, a) <= 1).length)[0];
      return t && !allies.some((a) => dist(a, t) <= 1) ? { x: t.x, y: t.y, target: t.id } : null;
    }
    default: return null;
  }
}

// Choose a skill for u (a scratch copy at its planned position). `freeOnly` restricts to free actions.
function chooseSkill(s, u, foes, allies, freeOnly) {
  for (const id of PRIORITY) {
    if (!u.skills.includes(id)) continue;
    const k = SKILLS[id];
    if (freeOnly !== !!k.freeAction) continue;
    const args = candidate(id, s, u, foes, allies);
    if (!args) continue;
    const cmd = { type: 'skill', unit: u.id, skill: id, ...args };
    if (!canUse(s, u, id, cmd)) return cmd;
  }
  const rest = u.skills.filter((id) => !PRIORITY.includes(id) && SKILLS[id]).sort((a, b) => SKILLS[b].tier - SKILLS[a].tier);
  for (const id of rest) {
    const k = SKILLS[id];
    if (freeOnly !== !!k.freeAction) continue;
    const args = generic(id, s, u, foes, allies);
    if (!args) continue;
    const cmd = { type: 'skill', unit: u.id, skill: id, ...args };
    if (!canUse(s, u, id, cmd)) return cmd;
  }
  return null;
}

export function planTurn(s) {
  const id = s.active, u = { ...s.units[id] };
  CMP = personalityCmp(u);
  if (u.stationary) return [{ type: 'endTurn', unit: id }];
  let foes = Object.values(s.units).filter((x) => x.side !== u.side && !x.down);
  if (effectiveRange(u) <= 1) foes = foes.filter((f) => !hasStatus(f, 'airborne')); // melee cannot reach a flier
  if (!foes.length) return [{ type: 'endTurn', unit: id }];
  const duel = statusOf(u, 'duel');
  if (duel && s.units[duel.src] && !s.units[duel.src].down) foes = [s.units[duel.src]];
  const allies = Object.values(s.units).filter((x) => x.side === u.side && !x.down);
  const g = parseGrid(s.rows);
  const cmds = [];
  const nearest = (from) => foes.slice().sort((a, b) => dist(from, a) - dist(from, b) || a.hp - b.hp || a.id.localeCompare(b.id))[0];

  // Free-action skills first (Unstoppable, Venom Blade, Decoy, Imbue, Vanish...), at most two.
  for (let i = 0; i < 2; i++) {
    const free = chooseSkill(s, u, foes, allies, true);
    if (!free) break;
    cmds.push(free);
    if (free.skill === 'imbue') u.statuses = [...u.statuses, { id: 'imbue' }];
    else { u.cooldowns = { ...u.cooldowns, [free.skill]: 9 }; u.onceUsed = [...u.onceUsed, free.skill]; }
  }
  // The Leader's Rally: raise a Downed ally (level 30), else clear debuffs from the worst-afflicted ally.
  if (u.leader && !u.down && (u.rallies ?? 0) < (u.level >= 10 ? 2 : 1)) {
    const mates = Object.values(s.units).filter((x) => x.side === u.side);
    const dn = u.level >= 30 ? mates.find((x) => x.down && !x.fallen) : null;
    const sick = mates.filter((x) => !x.down && ['stun', 'sleep', 'blind', 'fear', 'root', 'silence', 'slow'].some((k) => hasStatus(x, k))).sort((a, b) => a.id.localeCompare(b.id))[0];
    if (dn) cmds.push({ type: 'rally', unit: id, target: dn.id, mode: 'revive' });
    else if (sick) cmds.push({ type: 'rally', unit: id, target: sick.id, mode: 'cleanse' });
    if (dn || sick) u.rallies = (u.rallies ?? 0) + 1;
  }
  const caster = u.spells?.length > 0 || u.abilities?.length > 0;
  const dmap = dangerMap(s, u.side), danger = new Set(dmap.keys());
  const act = () => {
    const ab = planAbility(s, u, foes, allies);
    if (ab) return ab;
    const cast = caster ? planCast(s, u, foes, allies) : null;
    if (cast) return cast;
    const sk = chooseSkill(s, u, foes, allies, false);
    if (sk) return sk;
    const t = foes.filter((f) => dist(u, f) <= effectiveRange(u) && !hasStatus(f, 'vanish')).sort(lowArmorLowHp)[0];
    return t ? { type: 'attack', unit: id, target: t.id } : null;
  };
  // A telegraphed area is on our tile: step out of it first (the whole point of the one-round warning).
  // Ranged units and the hurt step aside; a healthy melee fighter may stand and trade blows with a heavy hit (est. damage vs HP).
  const est = dmap.get(`${u.x},${u.y}`) ?? 0;
  const mustDodge = est > 0 && s.stepsLeft > 0 && !hasStatus(u, 'root') && (u.range > 1 || u.hp / u.maxHp < 0.7 || u.hp < est * 2.5);
  let action = mustDodge ? null : act();
  if (!action) {
    // Move toward the nearest foe, ending on the best tile within range (archers keep distance).
    const occ = blockedSet(s, id), stand = occupiedSet(s, id);
    const steps = hasStatus(u, 'root') ? 0 : s.stepsLeft;
    const reach = reachable(g, { x: u.x, y: u.y }, steps, occ, zocExtra(s, u));
    const target = nearest(u);
    const kite = u.spells?.length > 0 || (u.abilities?.length > 0 && effectiveRange(u) > 1);
    const want = kite ? Math.max(5, effectiveRange(u)) : effectiveRange(u);
    let best = null;
    for (const k of reach.keys()) {
      if (stand.has(k)) continue;
      const [x, y] = k.split(',').map(Number);
      const d = dist({ x, y }, target);
      const score = (d <= want ? 0 : d) * 10 + reach.get(k) + ((u.ai === 'archer' || kite) && d < 3 ? 50 : 0) + (danger.has(k) ? 500 : 0);
      if (!best || score < best.score) best = { x, y, score };
    }
    if (best && (best.x !== u.x || best.y !== u.y)) {
      const p = findPath(g, { x: u.x, y: u.y }, best, occ, zocExtra(s, u));
      if (p) cmds.push({ type: 'move', unit: id, path: p.path.slice(1) });
      u.x = best.x; u.y = best.y;
    }
    action = act();
  }
  if (action) cmds.push(action);
  if (action && u.boss) {
    // A boss's second action: the first one's cooldown and wind-up are already spent.
    if (action.type === 'ability') { const k = ABILITIES[action.ability]; if (k.cd) u.cooldowns = { ...u.cooldowns, [action.ability]: k.cd + 1 }; if (k.cast) u.casting = { spell: action.ability }; }
    const second = act();
    if (second) cmds.push(second);
  }
  cmds.push({ type: 'endTurn', unit: id });
  return cmds;
}

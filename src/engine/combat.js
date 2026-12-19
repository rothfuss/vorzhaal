// Combat state machine (M1 to M5). State is plain JSON; applyCommand returns a new state and events (doc 22 s4).
import { createRng } from './rng.js';
import { parseGrid, moveCost, hasLineOfSight, TILES } from './grid.js';
import { initiativeScore } from './units.js';
import { WEAPON_TRAITS } from './items.js';
import { SPELLS, ABILITIES, getSpell, canCast, mpCost, freeKey, bloodPact } from './spells.js';
import { runSpell, zoneTick, enemyBehind } from './cast.js';
import { toHitPct, critPct, damage, evasion, flanked } from './formulas.js';
import {
  SKILLS, hasSkill, dist, cdStart, effectiveRange, flankMultFor, statusOf, hasStatus, addStatus, removeStatus,
  canUse, unitsNear, zoneReduction, pSum, pAny, pList, needsOk, soak, dmgTakenOf, evilOf, powerCtx, skillMods, cdFor,
} from './skills.js';
import { HARMFUL } from './spells.js';
import { runExtraOp, expireSummons, triggerPatches, spawnAdds, startingSummon } from './ops2.js';
import { grant } from './bestiary.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const TIER_SHIELD = [2, 3, 4, 5, 6, 6];

export const ENRAGE_ROUND = 30;
export function createCombat({ tiles, units, seed = 1 }) {
  const grid = parseGrid(tiles);
  const rng = createRng(seed);
  const placed = {};
  const sides = { party: grid.starts.P.slice(), enemy: grid.starts.E.concat(grid.starts.B) };
  for (const u of units) {
    const spot = sides[u.side].shift();
    if (!spot) throw new Error(`no start tile for ${u.id}`);
    const c = { ...structuredClone(u), x: spot.x, y: spot.y };
    const hp = c.bonusApplied ? 0 : pSum(c, 'hpPct');
    if (hp) { c.maxHp = Math.round(c.maxHp * (1 + hp / 100)); c.hp = c.maxHp; }
    const mpp = c.bonusApplied ? 0 : pSum(c, 'mpPct');
    if (mpp && c.maxMp) { c.maxMp = Math.round(c.maxMp * (1 + mpp / 100)); c.mp = c.maxMp; }
    placed[u.id] = c;
  }
  // Initiative: rolled once per battle (D27). Ambush Training always acts first.
  const scored = Object.values(placed).map((u) => ({
    id: u.id, dex: u.dex,
    s: initiativeScore(u, rng.int(1, 10)) + (pAny(u, 'firstInit') ? 1000 : 0) + (pAny(u, 'armorPenaltyReduce') && u.armor === 'plate' ? 1 : 0),
  }));
  scored.sort((a, b) => b.s - a.s || b.dex - a.dex || a.id.localeCompare(b.id));
  const order = scored.map((s) => s.id);
  const state = {
    round: 1, turn: 0, order, units: placed, rows: tiles, rng: rng.getState(), zones: [], reactUsed: [],
    active: order[0], stepsLeft: 0, startPos: { x: 0, y: 0 }, movedThisTurn: 0, acted: false, log: [], over: false, patches: [], bonusAction: false,
  };
  const events = [{ type: 'roundStart', round: 1 }];
  CUR = state;
  for (const u of Object.values(placed)) if (u.startSummon) startingSummon(state, u, u.startSummon);
  beginTurn(state, events, rng);
  state.rng = rng.getState();
  return { state, events };
}

// Zone of control: stepping out of a tile adjacent to a living foe, onto one not adjacent to it,
// costs +1 Step (+2 against Hold the Line). Deft Defense trims 1. Fliers and Unstoppable ignore it.
export function zocExtra(s, u) {
  if (hasStatus(u, 'wings') || hasStatus(u, 'unstoppable') || hasStatus(u, 'airborne') || pAny(u, 'ignoreZoc')) return () => 0;
  const foes = Object.values(s.units).filter((o) => !o.down && o.side !== u.side);
  const cut = pSum(u, 'zocReduce');
  return (x, y, nx, ny) => {
    let pen = 0;
    for (const f of foes) {
      if (Math.abs(f.x - x) + Math.abs(f.y - y) !== 1) continue;
      if (Math.abs(f.x - nx) + Math.abs(f.y - ny) === 1) continue;
      pen = Math.max(pen, 1 + (pAny(f, 'zocPlus') ? 1 : 0));
    }
    return pen ? Math.max(0, pen - cut) : 0;
  };
}

export const blockedSet = (s, id) => {
  const me = s.units[id];
  const set = new Set(Object.values(s.units).filter((u) => !u.down && u.side !== me.side).map((u) => `${u.x},${u.y}`));
  // Sanctuary tiles (enemies of the caster cannot enter).
  for (const z of s.zones ?? []) if (z.blocks && z.side !== me.side) for (let dy = -z.radius; dy <= z.radius; dy++) for (let dx = -z.radius; dx <= z.radius; dx++) if (Math.abs(dx) + Math.abs(dy) <= z.radius) set.add(`${z.x + dx},${z.y + dy}`);
  return set;
};
export const occupiedSet = (s, except) =>
  new Set(Object.values(s.units).filter((u) => !u.down && u.id !== except).map((u) => `${u.x},${u.y}`));

export function checkEnd(s) {
  const alive = (side) => Object.values(s.units).some((u) => (u.charmedFrom ?? u.side) === side && !u.down); // a charmed unit still counts for its own side
  if (!alive('enemy')) return 'victory';
  if (!alive('party')) return 'defeat';
  return null;
}
export const livingOrder = (s) => s.order.filter((id) => !s.units[id].down);
export function upcoming(s, n = 10) {
  const live = livingOrder(s);
  if (!live.length) return [];
  const i = live.indexOf(s.active);
  return Array.from({ length: n }, (_, k) => live[(i + k) % live.length]);
}

// ---- derived values (passives, statuses and bard auras) ------------------------------------------
// CUR is the state of the command being processed; auras and conditional passives read positions from it.
let CUR = null;
const tileCharAt = (s, u) => s?.rows?.[u.y]?.[u.x];
function auraSum(u, key) {
  if (!CUR) return 0;
  let v = 0;
  for (const b of Object.values(CUR.units)) {
    if (b.down || !b.songs?.length) continue;
    for (const id of b.songs) {
      const a = SKILLS[id]?.aura;
      if (!a || a.mods?.[key] === undefined || (a.side === 'allies') !== (b.side === u.side)) continue;
      if (dist(b, u) <= a.radius + pSum(b, 'songRadius')) v += a.mods[key] * (hasStatus(b, 'crescendo') ? 2 : 1);
    }
  }
  return v;
}
const auraImmune = (u, id) => !!CUR && Object.values(CUR.units).some((b) => !b.down && b.side === u.side && (b.songs ?? []).some((sid) => {
  const a = SKILLS[sid]?.aura; return a?.immune?.includes(id) && dist(b, u) <= a.radius + pSum(b, 'songRadius');
}));
const sumStatus = (u, key) => u.statuses.reduce((a, st) => a + (st[key] ?? 0), 0) + auraSum(u, key);
function dynArmor(u) {
  let a = 0;
  if (pAny(u, 'ironBody') && (u.armor === 'cloth' || u.armor === 'none')) a += Math.round(2 + u.level / 10);
  if (pSum(u, 'imbueArmor') && hasStatus(u, 'imbue')) a += pSum(u, 'imbueArmor');
  const w = pSum(u, 'weakArmor');
  if (w && CUR && Object.values(CUR.units).some((x) => !x.down && x.id !== u.id && x.side === u.side && dist(x, u) === 1 && x.hp < u.hp)) a += w;
  return a;
}
export const effArmor = (u) => u.armorReduction + pSum(u, 'armorFlat') + sumStatus(u, 'armor') + dynArmor(u);
export const effEvasion = (u) => evasion(u.dex, u.evasionGear) + pSum(u, 'evasion') + sumStatus(u, 'evasion') - (hasStatus(u, 'sleep') ? 20 : 0)
  + (pSum(u, 'forestEvasion') && tileCharAt(CUR, u) === 'T' ? pSum(u, 'forestEvasion') : 0);
export function effSteps(u) {
  let st = u.steps + pSum(u, 'steps') + sumStatus(u, 'steps') - (hasStatus(u, 'slow') ? 2 : 0);
  if (pAny(u, 'armorPenaltyReduce') && (u.armor === 'plate' || u.armor === 'chain')) st += 1;
  return Math.max(1, st);
}
export const elemMult = (t, el) => (t.weak.includes(el) ? 1.5 : t.resist.includes(el) ? 0.5 : 1);
const immune = (u, id) => (id === 'poison' || id === 'bleed') && (u.tags.includes('undead') || u.tags.includes('construct'));

// ---- statuses -----------------------------------------------------------------------------------
// Apply a status. Rules (doc 15): hard control has no back-to-back and bosses may resist; Unbreakable halves
// Stun/Slow/Fear; durations a unit applies to itself get +1 so "N rounds" means N later turns (D34).
export function applyStatus(s, rng, src, tgt, spec, events) {
  if (immune(tgt, spec.id)) return false;
  const imm = [...pList(tgt, 'immune'), ...tgt.statuses.flatMap((x) => x.immune ?? [])];
  if (imm.includes(spec.id) || (src.id !== tgt.id && auraImmune(tgt, spec.id))) { events.push({ type: 'statusResisted', unit: tgt.id, status: spec.id, why: 'immune' }); return false; }
  if (spec.id === 'fear' && src.id !== tgt.id && Object.values(s.units).some((b) => !b.down && b.side === tgt.side && pAny(b, 'courageAura') && dist(b, tgt) <= 2)) { events.push({ type: 'statusResisted', unit: tgt.id, status: 'fear', why: 'courage' }); return false; }
  if (src.id !== tgt.id && HARMFUL.includes(spec.id)) {
    const sr = pSum(tgt, 'statusResist') + (['fear', 'curse'].includes(spec.id) ? pSum(tgt, 'fearResist') : 0) + (tgt.statusResistBonus ?? 0) + (spec.id === 'slow' ? pSum(tgt, 'pushSlowResist') : 0);
    if (sr && rng.chance(sr)) { events.push({ type: 'statusResisted', unit: tgt.id, status: spec.id, why: 'resist' }); return false; }
  }
  if (tgt.casting && ['stun', 'sleep', 'silence'].includes(spec.id)) interruptCast(tgt, events, spec.id);
  if (spec.id === 'fear') spec = { toHit: -25, steps: -2, ...spec };
  if (spec.id === 'charm') { // Charmed units fight for the caster's side until the status ends; bosses are immune
    if (tgt.boss || tgt.side === src.side) { events.push({ type: 'statusResisted', unit: tgt.id, status: 'charm', why: tgt.boss ? 'boss' : 'ally' }); return false; }
    tgt.charmedFrom ??= tgt.side; tgt.side = src.side;
  }
  let rounds = spec.rounds;
  if (rounds && powerCtx.unit === src.id && powerCtx.dur && spec.buff !== false) rounds += powerCtx.dur;
  if (spec.id === 'stun') {
    if (s.round - tgt.lastStunRound <= 1) { events.push({ type: 'statusResisted', unit: tgt.id, status: 'stun', why: 'back-to-back' }); return false; }
    if (tgt.boss && rng.chance(50)) { events.push({ type: 'statusResisted', unit: tgt.id, status: 'stun', why: 'boss' }); return false; }
    tgt.lastStunRound = s.round;
  }
  if (pList(tgt, 'halfDurations').includes(spec.id)) rounds = Math.max(1, Math.floor(rounds / 2));
  if (src.id === tgt.id) rounds += 1;
  const st = { ...spec, rounds, src: src.id };
  addStatus(tgt, st);
  events.push({ type: 'statusApplied', unit: tgt.id, status: spec.id, rounds });
  return true;
}

// Central healing: Healing Touch, Divine Favor, Beacon of Hope and Avatar of Light all apply here.
// M7b use XP (doc 25 section 2): 2 per use, x3 for cooldown 3+ or once skills, x2 for tier 4+ spells; x2 decisive (a kill),
// x0.5 against targets 5+ levels below, x0.25 for 10+; nothing if the use did nothing. Only party units earn it.
const NOOP = new Set(['skillUsed', 'spellCast', 'rejected', 'attackMiss', 'moved', 'move']);
function creditUse(s, u, id, cmd, events) {
  if (u.side !== 'party') return;
  if (!events.some((e) => !NOOP.has(e.type) && !(e.type === 'heal' && !e.amount))) return;
  const k = SKILLS[id] ?? SPELLS[id] ?? {};
  let xp = 2;
  if ((k.cd ?? 0) >= 3 || k.once) xp *= 3; else if ((k.cd ?? 0) === 2 || (SPELLS[id] && k.tier >= 4)) xp *= 2;
  if (events.some((e) => e.type === 'unitDowned' && s.units[e.unit]?.side !== u.side)) xp *= 2;
  const tgt = s.units[cmd.target];
  if (tgt && tgt.side !== u.side) { const gap = u.level - tgt.level; xp *= gap >= 10 ? 0.25 : gap >= 5 ? 0.5 : 1; }
  const kind = SPELLS[id] ? SPELLS[id].school : u.weapon;
  const boost = pList(u, 'xpKind').includes(kind) ? pSum(u, 'xpPct') : 0;
  const party = Object.values(s.units).filter((b) => b.side === u.side && !b.down).reduce((a, b) => a + pSum(b, 'partyXpPct'), 0);
  xp *= 1 + (boost + party) / 100;
  const m = (s.useXp[u.id] ??= {});
  m[id] = (m[id] ?? 0) + xp;
}

export function applyHeal(s, src, t, base, source, events) {
  let amt = base * (1 + (src ? pSum(src, 'healPct') / 100 : 0)) * (1 + pSum(t, 'healRecvPct') / 100);
  if (src && powerCtx.unit === src.id) amt *= powerCtx.mult;
  if (src && hasStatus(src, 'avatar')) amt *= 2;
  const beacon = Math.max(0, ...Object.values(s.units).filter((b) => !b.down && b.side === t.side && dist(b, t) <= 3).map((b) => pSum(b, 'beaconPct')));
  amt = Math.round(amt * (1 + beacon / 100));
  const before = t.hp;
  t.hp = Math.min(t.maxHp, t.hp + amt);
  events.push({ type: 'heal', unit: src?.id ?? t.id, target: t.id, amount: t.hp - before, source });
  return t.hp - before;
}

export function hurt(s, u, amount, kind, events) {
  if (u.down || amount <= 0) return;
  u.hp = Math.max(0, u.hp - amount);
  events.push({ type: 'dot', unit: u.id, kind, damage: amount });
  if (u.hp === 0) { u.down = true; events.push({ type: 'unitDowned', unit: u.id }); }
}

// After any damage: Last Stand, Immortal Discipline, Undying Oath, then Downed handling.
export function damageEnd(s, rng, src, t, events) {
  if (src && src.side !== t.side) t.lastHitBy = src.id;
  if (t.hp > 0 && !t.down && pAny(t, 'primalForm') && !t.onceUsed.includes('primalForm') && t.hp / t.maxHp < 0.5) { t.onceUsed.push('primalForm'); addStatus(t, { id: 'primalForm', rounds: 4, src: t.id }); events.push({ type: 'primalForm', unit: t.id }); } // Primal Form: shapechange at half HP
  if (t.hp > 0 || t.down) return false;
  if (hasStatus(t, 'laststand')) { t.hp = 1; return false; }
  if (hasSkill(t, 'immortal_discipline') && !t.onceUsed.includes('immortal_discipline')) { t.onceUsed.push('immortal_discipline'); t.hp = 1; events.push({ type: 'survived', unit: t.id, skill: 'immortal_discipline' }); return false; }
  t.down = true; t.casting = null; events.push({ type: 'unitDowned', unit: t.id });
  if (hasSkill(t, 'undying_oath') && !t.onceUsed.includes('undying_oath')) {
    t.onceUsed.push('undying_oath'); t.down = false; t.hp = Math.max(1, Math.round(t.maxHp * 0.3));
    events.push({ type: 'revived', unit: t.id, target: t.id, hp: t.hp, source: 'undying_oath' });
    return false;
  }
  onDowned(s, src, t, events, rng);
  return true;
}

// ---- turn bookkeeping ---------------------------------------------------------------------------
function dot(s, u, amount, kind, events) {
  const d = Math.max(1, Math.round(u.maxHp * amount));
  u.hp = Math.max(0, u.hp - d);
  events.push({ type: 'dot', unit: u.id, kind, damage: d });
  if (u.hp === 0) { u.down = true; events.push({ type: 'unitDowned', unit: u.id }); }
}

// ---- M4b: cast times (doc 12 rules, doc 55) ------------------------------------------------------------------
export function interruptCast(u, events, why) {
  if (!u.casting) return;
  events.push({ type: 'castInterrupted', unit: u.id, spell: u.casting.spell, why });
  u.casting = null;
}
// The spell takes effect at the start of the caster's next turn. A single-target spell fizzles if its target is gone.
function resolveCast(s, u, events) {
  const c = u.casting; u.casting = null;
  const k = getSpell(c.spell);
  const one = ['enemy', 'ally', 'downed'].includes(k.targeting);
  const t = one ? s.units[c.cmd.target] : null;
  if ((hasStatus(u, 'silence') && k.kind !== 'attack') || hasStatus(u, 'stun') || hasStatus(u, 'sleep') || (one && (!t || (k.targeting === 'downed' ? !t.down : t.down)))) {
    events.push({ type: 'castFizzled', unit: u.id, spell: c.spell });
    return;
  }
  events.push({ type: 'castResolved', unit: u.id, spell: c.spell });
  const m = skillMods(u, c.spell);
  powerCtx.unit = u.id; powerCtx.mult = m.power; powerCtx.dur = m.dur;
  const cmd = { ...c.cmd, type: 'cast', unit: u.id, spell: c.spell };
  const start = events.length;
  runSpell(ops, s, CURRNG, u, k, cmd, events);
  creditUse(s, u, c.spell, cmd, events.slice(start));
  powerCtx.unit = null;
}
// Boss phases (doc 13 section 5): when HP falls to a threshold the boss changes abilities, gains or loses statuses and calls adds.
function checkPhases(s, events) {
  for (const u of Object.values(s.units)) {
    // A ward bound to a kind of unit (Lich Queen's phylacteries) falls when the last of them dies.
    for (const st of u.statuses.filter((x) => x.bind)) if (!Object.values(s.units).some((x) => !x.down && x.template === st.bind)) { removeStatus(u, st.id); events.push({ type: 'wardBroken', unit: u.id }); }
    if (!u.phases || u.down) continue;
    while (u.phase < u.phases.length && u.hp / u.maxHp <= u.phases[u.phase].at) {
      const p = u.phases[u.phase++];
      events.push({ type: 'phaseChange', unit: u.id, name: p.name, announce: p.announce });
      if (p.abilities) u.abilities = [...p.abilities];
      if (p.resist) u.resist = [...p.resist];
      if (p.weak) u.weak = [...p.weak];
      if (p.heal) applyHeal(s, null, u, Math.round(u.maxHp * p.heal / 100), 'phase', events);
      for (const id of p.remove ?? []) removeStatus(u, id);
      for (const st of p.statuses ?? []) addStatus(u, grant(u, st));
      for (const sp of p.spawn ?? []) spawnAdds(s, u, sp.enemy, sp.count, events);
    }
  }
}
function pullToward(s, t, cx, cy, tiles, events) {
  if (t.boss || t.tags.includes('huge') || hasStatus(t, 'unstoppable')) return;
  const grid = parseGrid(s.rows);
  for (let i = 0; i < tiles; i++) {
    const dx = cx - t.x, dy = cy - t.y;
    if (!dx && !dy) return;
    const tries = Math.abs(dx) >= Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy)]] : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
    const step = tries.find(([sx, sy]) => (sx || sy) && free(s, t.x + sx, t.y + sy, grid, t.id));
    if (!step) return;
    t.x += step[0]; t.y += step[1];
    events.push({ type: 'pushed', unit: t.id, to: { x: t.x, y: t.y } });
  }
}

function beginTurn(s, events) {
  const u = s.units[s.active];
  s.startPos = { x: u.x, y: u.y }; s.acted = false; s.bonusAction = false; s.movedThisTurn = 0;
  for (const id of Object.keys(u.cooldowns)) if (u.cooldowns[id] > 0) u.cooldowns[id] -= 1;
  u.statuses = u.statuses.filter((st) => !st.untilTurn);
  u.prevMoved = u.lastMoved;
  events.push({ type: 'turnStart', unit: u.id });
  if (!u.down && u.casting) resolveCast(s, u, events);
  if (hasStatus(u, 'poison')) dot(s, u, 0.03, 'poison', events);
  if (!u.down && hasStatus(u, 'burning')) dot(s, u, 0.04, 'burning', events);
  if (!u.down && hasStatus(u, 'bleed')) dot(s, u, 0.02 + 0.02 * u.lastMoved, 'bleed', events);
  if (!u.down) triggerPatches(ops, s, u, u.x, u.y, events, true);
  // Planted spells (Delayed Blast, Spell Echo) go off at the start of the owner's next turn.
  if (!u.down && s.delayed?.some((d) => d.kind === 'spell' && d.owner === u.id && d.round < s.round)) {
    const due = s.delayed.filter((d) => d.kind === 'spell' && d.owner === u.id && d.round < s.round);
    s.delayed = s.delayed.filter((d) => !due.includes(d));
    for (const d of due) {
      if (u.down) break;
      if (d.power !== 1) addStatus(u, { id: 'power', mult: d.power, rounds: 1, src: u.id });
      runSpell(ops, s, CURRNG, u, SPELLS[d.spell], { unit: u.id, spell: d.spell, x: d.x, y: d.y, target: d.target }, events);
      removeStatus(u, 'power');
      events.push({ type: 'spellReleased', unit: u.id, spell: d.spell });
    }
  }
  u.lastMoved = 0;
  s.stepsLeft = effSteps(u);
  if (hasStatus(u, 'root')) s.stepsLeft = 0;
  s.bonusAction = hasStatus(u, 'haste') && s.round % 2 === 0;
  if (hasStatus(u, 'timewarp')) { s.bonusAction = true; removeStatus(u, 'timewarp'); }
  if (u.rallyExtra) { s.bonusAction = true; u.rallyExtra = false; }
  if (u.boss) s.bonusAction = true; // bosses act twice per turn (doc 13 section 5, D69)
  if (hasStatus(u, 'stun')) { s.acted = true; s.bonusAction = false; s.stepsLeft = Math.min(1, s.stepsLeft); }
  if (hasStatus(u, 'sleep')) { s.acted = true; s.bonusAction = false; s.stepsLeft = 0; }
  if (!u.down) for (const st of u.statuses.filter((x) => x.hot)) applyHeal(s, s.units[st.src] ?? null, u, st.hot, 'regen', events);
  if (!u.down) for (const z of s.zones) {
    if (!z.healPct && !z.undeadPct) continue;
    if (dist(z, u) > z.radius) continue;
    if (z.healPct && u.side === z.side) applyHeal(s, null, u, Math.max(1, Math.round(u.maxHp * z.healPct / 100)), 'ground', events);
    if (z.undeadPct && u.side !== z.side && u.tags.includes('undead')) hurt(s, u, Math.max(1, Math.round(u.maxHp * z.undeadPct / 100)), 'holy ground', events);
  }
  // Song of Rest heals nearby allies at the start of the bard's turn; Requiem harms undead.
  if (!u.down && u.songActive) {
    for (const a of unitsNear(s, u.x, u.y, (u.songRadius ?? 3) + pSum(u, 'songRadius'), (x) => x.side === u.side)) {
      const amt = Math.max(1, Math.round(a.maxHp * (u.songHeal ?? 2) * (hasStatus(u, 'crescendo') ? 2 : 1) / 100));
      applyHeal(s, null, a, amt, 'song_of_rest', events);
    }
  }
  if (!u.down && u.songs?.includes('requiem')) {
    for (const f of unitsNear(s, u.x, u.y, SKILLS.requiem.aura.radius + pSum(u, 'songRadius'), (x) => x.side !== u.side && x.tags.includes('undead')))
      hurt(s, f, Math.max(1, Math.round(f.maxHp * 0.05 * (hasStatus(u, 'crescendo') ? 2 : 1))), 'requiem', events);
  }
}

function endTurnTick(u) {
  for (const st of u.statuses) if (!st.untilTurn) st.rounds -= 1;
  u.statuses = u.statuses.filter((st) => st.rounds > 0);
  if (u.charmedFrom && !u.statuses.some((st) => st.id === 'charm')) { u.side = u.charmedFrom; delete u.charmedFrom; }
}

// ---- hit resolution -----------------------------------------------------------------------------
const free = (s, x, y, grid, except) => {
  const ch = grid.rows[y]?.[x];
  if (!ch || TILES[ch].cost === Infinity) return false;
  return !Object.values(s.units).some((u) => !u.down && u.id !== except && u.x === x && u.y === y);
};

function tryEvade(s, atk, tgt, events) {
  if (!hasSkill(tgt, 'evade') || tgt.cooldowns.evade > 0 || s.reactUsed.includes(tgt.id + ':evade')) return false;
  if (hasStatus(tgt, 'stun') || hasStatus(tgt, 'sleep') || hasStatus(tgt, 'root')) return false;
  const grid = parseGrid(s.rows);
  for (const [dx, dy] of DIRS) {
    const x = tgt.x + dx, y = tgt.y + dy;
    if (free(s, x, y, grid, tgt.id) && dist({ x, y }, atk) >= 2) {
      events.push({ type: 'evaded', unit: tgt.id, attacker: atk.id, to: { x, y } });
      tgt.x = x; tgt.y = y; tgt.cooldowns.evade = cdStart(SKILLS.evade.cd);
      s.reactUsed.push(tgt.id + ':evade');
      return true;
    }
  }
  return false;
}

function findGuardian(s, target, attacker) {
  return Object.values(s.units).find((g) =>
    g.id !== target.id && !g.down && g.side === target.side && dist(g, target) === 1 && hasSkill(g, 'guard') &&
    needsOk(g, ['shieldOrGreat']) && (pAny(g, 'guardUnlimited') || !s.reactUsed.includes(g.id + ':guard')) && g.id !== attacker.id &&
    !hasStatus(g, 'stun') && !hasStatus(g, 'sleep'));
}

// One hit. Returns { hit, victim, total, killed }.
// Options: scale, toHit, ranged, power, skill, bonus, dmgMult, autoHit, autoCrit, armorIgnore, evilMult, leech, flat, stunOnCrit, onHit.
function resolveHit(s, rng, atk, tgt, events, o = {}) {
  const dd = dist(atk, tgt);
  const melee = dd === 1 && !o.ranged;
  if (melee && hasStatus(tgt, 'sanctuary')) { events.push({ type: 'negated', unit: tgt.id, attacker: atk.id, skill: 'sanctuary_field' }); return { hit: false }; }
  if (melee && !o.noReact && tryEvade(s, atk, tgt, events)) return { hit: false };
  const ready = (id) => hasSkill(tgt, id) && !(tgt.cooldowns[id] > 0) && !hasStatus(tgt, 'stun') && !hasStatus(tgt, 'sleep') && !tgt.down;
  if (!melee && !o.noReact) {
    for (const id of ['catch_arrow', 'spell_parry']) if (ready(id)) {
      tgt.cooldowns[id] = cdStart(SKILLS[id].cd);
      events.push({ type: 'negated', unit: tgt.id, attacker: atk.id, skill: id });
      return { hit: false };
    }
  }
  const allies = Object.values(s.units).filter((x) => x.side === atk.side);
  const flank = melee && flanked(tgt, atk, allies);
  let mod = (o.toHit ?? 0) + sumStatus(atk, 'toHit');
  if (hasStatus(atk, 'blind')) mod -= 40;
  if (atk.side === 'party' && Object.values(s.units).some((x) => x.leader && x.down)) mod -= 5; // the Leader is down: morale hit
  for (const t of atk.statuses.filter((x) => x.id === 'taunt')) if (t.src !== tgt.id) mod -= t.penalty ?? 20;
  if (!melee) {
    if (hasStatus(tgt, 'prey')) mod += 10;
    if (atk.prevMoved === 0) mod += pSum(atk, 'steadyToHit');
    mod += pSum(atk, 'rangedHit');
  }
  const weakened = hasStatus(tgt, 'stun') || hasStatus(tgt, 'slow') || hasStatus(tgt, 'sleep');
  if (weakened) mod += pSum(atk, 'oppToHit');
  if (s.dark && atk.side === 'party' && dd > 3) mod -= 15; // dark chamber: foes beyond torchlight are hard to hit (Emberbrand lights the room)
  if (atk.side === 'party') mod += 5 + Math.min(24, 8 * (atk.missStreak ?? 0)); // party accuracy edge and the miss-streak bonus
  const wt = atk.side === 'party' ? WEAPON_TRAITS[atk.weapon] : null;
  if (wt?.toHit) mod += wt.toHit;
  const hit = toHitPct({ mastery: atk.mastery, attackerDex: atk.dex, flank, targetEvasion: effEvasion(tgt), mod });
  const roll = rng.int(1, 100);
  atk.facing = { x: Math.sign(tgt.x - atk.x), y: Math.sign(tgt.y - atk.y) };
  if (!o.autoHit && roll > hit) {
    atk.missStreak = (atk.missStreak ?? 0) + 1;
    events.push({ type: 'attackMiss', unit: atk.id, target: tgt.id, hit, roll });
    const canReact = melee && !o.noReact && !tgt.down && !hasStatus(tgt, 'stun') && !hasStatus(tgt, 'sleep');
    if (canReact && hasSkill(tgt, 'riposte') && !s.reactUsed.includes(tgt.id + ':riposte') && needsOk(tgt, ['melee'])) {
      s.reactUsed.push(tgt.id + ':riposte');
      events.push({ type: 'riposte', unit: tgt.id, target: atk.id });
      resolveHit(s, rng, tgt, atk, events, { scale: 0.5, noReact: true, skill: 'riposte' });
    } else if (canReact && hasSkill(tgt, 'counter_strike') && !s.reactUsed.includes(tgt.id + ':counter')) {
      s.reactUsed.push(tgt.id + ':counter');
      events.push({ type: 'riposte', unit: tgt.id, target: atk.id });
      for (let i = 0; i < 2 && !atk.down; i++) resolveHit(s, rng, tgt, atk, events, { scale: 0.6, noReact: true, skill: 'counter_strike' });
    }
    return { hit: false };
  }
  atk.missStreak = 0;
  // Decoy absorbs the hit entirely.
  if (hasStatus(tgt, 'decoy')) { removeStatus(tgt, 'decoy'); events.push({ type: 'decoyPopped', unit: tgt.id, attacker: atk.id }); return { hit: true, victim: tgt, total: 0 }; }

  const critChance = critPct({ bonus: (wt?.crit ?? 0) + pSum(atk, 'crit') + (atk.critBonus ?? 0) + (weakened ? pSum(atk, 'oppCrit') : 0) + (dd >= 4 ? pSum(atk, 'farCrit') : 0), flank });
  let crit = rng.chance(critChance);
  if (pAny(atk, 'firstCrit') && !atk.ghostUsed && !o.noReact) { crit = true; atk.ghostUsed = true; }
  if (o.autoCrit) crit = true;
  // Redirects: Bodyguard (status on the protected ally) then Guard.
  let victim = tgt, block = 0, extraDr = 0, guarded = null;
  const bg = statusOf(tgt, 'bodyguard');
  const bgUnit = bg && s.units[bg.src];
  if (bgUnit && !bgUnit.down && bgUnit.id !== atk.id) { victim = bgUnit; extraDr += bg.dr ?? 0.25; guarded = bgUnit; }
  else {
    const g = findGuardian(s, tgt, atk);
    if (g) {
      victim = g; guarded = g;
      const tierShield = TIER_SHIELD[Math.min(5, Math.floor((g.level - 1) / 5))];
      block = Math.round((g.shield > 0 ? g.shield : Math.max(1, Math.round(tierShield / 2))) * (1 + pSum(g, 'shieldBlockPct') / 100));
      extraDr += pSum(g, 'guardReduce');
      s.reactUsed.push(g.id + ':guard');
    }
  }
  const critArmor = crit ? pSum(atk, 'critArmorIgnore') : 0;
  const armor = Math.round(effArmor(victim) * (1 - critArmor) * (1 - (o.armorIgnore ?? 0)) * (1 - (wt?.armorIgnore ?? 0)));
  let dmgMult = o.dmgMult ?? 1;
  if (atk.side === 'party') dmgMult *= atk.weaponMult ?? 1; // class weapon proficiency (characters.js)
  if (powerCtx.unit === atk.id) dmgMult *= powerCtx.mult;
  if (hasStatus(atk, 'disarmed')) dmgMult *= statusOf(atk, 'disarmed').dmgMult ?? 0.75;
  if (s.round === 1) dmgMult *= 1 + pSum(atk, 'round1Dmg');
  if (hasStatus(atk, 'primalForm')) dmgMult *= 1.3;
  if (pAny(atk, 'rage')) dmgMult *= 1 + Math.min(0.5, 0.5 * (1 - atk.hp / atk.maxHp)); // Rage: +5% per 10% HP lost
  const mark = statusOf(tgt, 'deathMark');
  if (mark && mark.src === atk.id) dmgMult *= 1.35;
  dmgMult *= 1 + (atk.avenger ?? 0) * pSum(atk, 'avenger');
  dmgMult *= 1 + sumStatus(atk, 'dmgPct') / 100;
  if (atk.weapon === 'unarmed') dmgMult *= 1 + pSum(atk, 'unarmedPct') / 100;
  if (tgt.tags.includes('beast') || hasStatus(tgt, 'prey')) dmgMult *= 1 + pSum(atk, 'huntDmg') / 100;
  if (!tgt.actedOnce) dmgMult *= 1 + pSum(atk, 'ambushDmg') / 100;
  if (o.evilMult && evilOf(tgt)) dmgMult *= o.evilMult;
  if (evilOf(tgt)) dmgMult *= 1 + pSum(atk, 'evilPct') / 100;
  const reso = melee && statusOf(atk, 'resonance');
  if (reso) { dmgMult *= 1 + reso.dmgNext; removeStatus(atk, 'resonance'); }
  const duelOnVictim = statusOf(victim, 'duel');
  if (duelOnVictim && duelOnVictim.src === atk.id) dmgMult *= 1.3;
  const duelOnAtk = statusOf(atk, 'duel');
  let dr = zoneReduction(s, victim) + extraDr;
  for (const st of victim.statuses) if (st.dr && st.id !== 'bodyguard') dr += st.dr;
  if (duelOnAtk && duelOnAtk.src === victim.id) dr += 0.3;
  if (victim.hp / victim.maxHp < 0.25) dr += pSum(victim, 'lowHpDr');
  if (!melee && !o.noReact && hasSkill(victim, 'deflect') && !s.reactUsed.includes(victim.id + ':deflect')) { s.reactUsed.push(victim.id + ':deflect'); dr += 0.5; }
  if (victim.stonewall && !Object.values(s.units).some((a) => a.side === victim.side && a.id !== victim.id && !a.down && dist(a, victim) <= 1)) dr += typeof victim.stonewall === 'number' ? victim.stonewall : 0.2; // Brannoch's Stonewall
  dr += pSum(victim, 'racialDr') / 100;
  for (const a of Object.values(s.units)) if (a.side === victim.side && a.id !== victim.id && !a.down && dist(a, victim) <= 2) dr += pSum(a, 'auraDr'); // Bastion
  if (hasStatus(victim, 'primalForm')) dr += 0.2;
  dr = Math.min(dr, 0.6); // D23 cap

  const enr = atk.enrage ?? 1;
  let dmg = damage({ base: atk.weaponBase * (o.scale ?? 1) * enr, stat: atk.str, mastery: atk.mastery, flank,
    flankMult: flankMultFor(atk), crit, armor, power: o.power ?? 1 });
  dmg = Math.max(1, Math.round(dmg * dmgMult));
  let extra = o.flat ?? 0;
  const imb = statusOf(atk, 'imbue');
  if (imb) {
    const m = imb.mult ?? 1;
    extra += Math.round(dmg * (imb.bonusPct + pSum(atk, 'imbueBonus')) * elemMult(victim, imb.element) * m);
    if (imb.element2) extra += Math.round(dmg * imb.bonusPct * elemMult(victim, imb.element2) * m);
    extra += pSum(atk, 'imbueFlat');
  }
  if (atk.weaponElem) extra += Math.round(dmg * atk.weaponElem.pct * elemMult(victim, atk.weaponElem.element));
  if (atk.undeadBonus && victim.tags.includes('undead')) extra += Math.round(dmg * atk.undeadBonus);
  if (o.bonus) {
    const b = o.bonus;
    extra += Math.round((b.flat + b.perLevel * atk.level) * (victim.tags.includes('undead') ? b.undeadMult : 1) * elemMult(victim, b.element));
  }
  let total = dmg + extra;
  if (dr) total = Math.round(total * (1 - dr));
  total = Math.round(total * (1 + dmgTakenOf(victim)));
  total = Math.max(1, total - block);
  total = soak(victim, total);
  victim.hp = Math.max(0, victim.hp - total);
  removeStatus(victim, 'sleep');
  if (guarded) events.push({ type: 'guarded', unit: guarded.id, target: tgt.id, blocked: block });
  if (atk.side === 'party' && !atk.charmedFrom) {
    const mx = (s.useXp[atk.id] ??= {}), key = 'mastery:' + atk.weapon;
    mx[key] = (mx[key] ?? 0) + 2 * (1 + (pList(atk, 'xpKind').includes(atk.weapon) ? pSum(atk, 'xpPct') / 100 : 0));
  }
  events.push({ type: 'attackHit', unit: atk.id, target: victim.id, damage: total, crit, flank, hit, roll, extra, skill: o.skill });
  if (pAny(atk, 'deathMark') && victim.hp > 0 && victim.side !== atk.side && !statusOf(victim, 'deathMark')) addStatus(victim, { id: 'deathMark', rounds: 99, src: atk.id }); // Death Mark
  if (o.leech && total > 0) applyHeal(s, atk, atk, Math.round(total * o.leech), o.skill, events);
  if (atk.leechPct && total > 0 && !o.noReact) applyHeal(s, atk, atk, Math.max(1, Math.round(total * atk.leechPct)), 'vampiric', events);
  if (atk.poisonChance && victim.hp > 0 && !o.noReact && rng.chance(atk.poisonChance)) applyStatus(s, rng, atk, victim, { id: 'poison', rounds: 3 }, events);
  // Reflection and thorns (melee only).
  if (melee && !o.noReact && total > 0) {
    if (pAny(victim, 'thorns')) hurt(s, atk, Math.max(1, Math.round(3 + victim.level / 2)), 'thorns', events);
    if (hasSkill(victim, 'shield_of_justice') && victim.shield > 0 && !s.reactUsed.includes(victim.id + ':sofj')) {
      s.reactUsed.push(victim.id + ':sofj'); hurt(s, atk, Math.max(1, Math.round(total * 0.25)), 'reflect', events);
    }
  }
  for (const spec of o.onHit ?? []) applyStatus(s, rng, atk, victim, spec, events);
  if (crit && o.stunOnCrit) applyStatus(s, rng, atk, victim, { id: 'stun', rounds: 1 }, events);
  const venom = statusOf(atk, 'venom');
  if (venom && venom.charges > 0 && !o.noReact) {
    applyStatus(s, rng, atk, victim, { id: 'poison', rounds: 3 }, events);
    venom.charges -= 1; if (venom.charges <= 0) removeStatus(atk, 'venom');
  }
  const wasBurning = hasStatus(victim, 'burning');
  if (imb && victim.hp > 0) {
    if (imb.burnChance && rng.chance(imb.burnChance)) applyStatus(s, rng, atk, victim, { id: 'burning', rounds: 3 }, events);
    if (imb.trail) { (s.patches ??= []).push({ x: victim.x, y: victim.y, kind: 'ember', side: atk.side, owner: atk.id, rounds: 2, dmgPct: 0.03 }); events.push({ type: 'patchPlaced', unit: atk.id, kind: 'ember', tiles: 1 }); }
  }
  if (imb?.reach && !o.noReact) {
    const behind = enemyBehind(s, atk, victim);
    if (behind) { hurt(s, behind, Math.max(1, Math.round(total * 0.5)), 'flame reach', events); damageEnd(s, rng, atk, behind, events); }
  }
  const killed = damageEnd(s, rng, atk, victim, events);
  if (killed && imb?.phoenix && wasBurning) applyHeal(s, atk, atk, Math.round(atk.maxHp * imb.phoenix), 'phoenix edge', events);
  return { hit: true, victim, total, killed };
}

export function onDowned(s, killer, victim, events, rng) {
  for (const a of Object.values(s.units)) {
    if (!a.down && a.side === victim.side && pSum(a, 'avenger') && dist(a, victim) <= 4) a.avenger = Math.min(3, (a.avenger ?? 0) + 1);
  }
  if (killer && killer.side !== victim.side && pAny(killer, 'spree') && !killer.spreeUsed) {
    killer.spreeUsed = true;
    for (const id of Object.keys(killer.cooldowns)) killer.cooldowns[id] = 0;
    events.push({ type: 'killingSpree', unit: killer.id });
  }
  // Rebuke: a paladin within 2 tiles of a Downed ally strikes the attacker for double damage.
  if (killer && !killer.down && killer.side !== victim.side && rng) {
    const pal = Object.values(s.units).find((a) => !a.down && a.side === victim.side && hasSkill(a, 'rebuke') && !a.onceUsed.includes('rebuke') && dist(a, victim) <= 2 && dist(a, killer) <= effectiveRange(a));
    if (pal) { pal.onceUsed.push('rebuke'); events.push({ type: 'skillUsed', unit: pal.id, skill: 'rebuke' }); resolveHit(s, rng, pal, killer, events, { dmgMult: 2, noReact: true, skill: 'rebuke' }); }
  }
}

// Consume Concentrate / Empower / Overchannel multipliers.
export function consumePower(u) {
  let m = 1;
  for (const id of ['power', 'empower', 'overchannel']) {
    const p = statusOf(u, id);
    if (p) { m *= p.mult ?? 1; removeStatus(u, id); }
  }
  return m;
}

const stepOff = (u, tgt) => ({ x: Math.sign(tgt.x - u.x), y: Math.sign(tgt.y - u.y) });

export function pushUnit(s, src, tgt, tiles, events, rng) {
  if (hasStatus(tgt, 'unstoppable') || sumStatus(tgt, 'noPush') || pAny(tgt, 'noPush') || tgt.boss || tgt.tags.includes('huge') || (rng && pSum(tgt, 'pushSlowResist') && rng.chance(pSum(tgt, 'pushSlowResist')))) { events.push({ type: 'pushResisted', unit: tgt.id }); return; }
  const grid = parseGrid(s.rows);
  const d = stepOff(src, tgt);
  for (let i = 0; i < tiles; i++) {
    const x = tgt.x + d.x, y = tgt.y + d.y;
    if (!free(s, x, y, grid, tgt.id)) { events.push({ type: 'pushBlocked', unit: tgt.id }); return; }
    tgt.x = x; tgt.y = y;
    events.push({ type: 'pushed', unit: tgt.id, to: { x, y } });
    if (grid.rows[y][x] === '^') dot(s, tgt, 0.05, 'hazard', events);
  }
}

function nearestFreeAdjacent(s, grid, around, from) {
  let best = null;
  for (const [dx, dy] of DIRS) {
    const x = around.x + dx, y = around.y + dy;
    if (!free(s, x, y, grid, from.id)) continue;
    const d = dist(from, { x, y });
    if (!best || d < best.d) best = { x, y, d };
  }
  return best;
}

// ---- skill effect execution ---------------------------------------------------------------------
function runEffects(s, rng, u, k, cmd, events) {
  const grid = parseGrid(s.rows);
  const tgt = cmd.target ? s.units[cmd.target] : null;
  let power = consumePower(u);
  const hasHitOp = k.effects.some((e) => e.op === 'hit');
  let landed = false;
  for (const e of k.effects) {
    switch (e.op) {
      case 'hit': {
        if (!tgt || tgt.down) break;
        const targets = [tgt];
        if (e.also?.adjacentToSelf) {
          const other = Object.values(s.units).filter((x) => x.side !== u.side && !x.down && x.id !== tgt.id && dist(u, x) === 1)
            .sort((a, b) => a.hp - b.hp || a.id.localeCompare(b.id))[0];
          if (other) targets.push(other);
        }
        for (const t of targets) {
          let mult = 1;
          if (e.ifTargetHpBelow && t.hp / t.maxHp < e.ifTargetHpBelow) mult = t.boss ? e.bossMult : e.mult;
          for (let i = 0; i < (e.hits ?? 1) && !t.down; i++) {
            let flat = 0;
            if (e.spendMp && u.mp >= e.spendMp) { u.mp -= e.spendMp; flat = e.spendMp * (e.perMp ?? 2); }
            const r = resolveHit(s, rng, u, t, events, { scale: e.scale, toHit: e.toHit, ranged: e.ranged, power, skill: cmd.skill, bonus: e.bonus, dmgMult: mult,
              autoHit: e.autoHit, autoCrit: e.autoCrit, armorIgnore: e.armorIgnore, evilMult: e.evilMult, leech: e.leech, flat, stunOnCrit: e.stunOnCrit });
            if (t === tgt && r.hit) landed = true;
            power = 1;
          }
        }
        break;
      }
      case 'hitAll': {
        for (const t of unitsNear(s, u.x, u.y, e.radius, (x) => x.side !== u.side)) {
          const r = resolveHit(s, rng, u, t, events, { scale: e.scale, power, skill: cmd.skill, ranged: e.radius > 1 });
          power = 1;
          if (e.status && !t.down) applyStatus(s, rng, u, t, e.status, events);
        }
        break;
      }
      case 'status': {
        const spec = { ...e }; delete spec.op; delete spec.to; delete spec.radius; delete spec.useElement; delete spec.tag;
        if (e.useElement) spec.element = cmd.element;
        if (e.to === 'target' && tgt) { if (!hasHitOp || landed) applyStatus(s, rng, u, tgt, spec, events); }
        else if (e.to === 'self') applyStatus(s, rng, u, u, spec, events);
        else if (e.to === 'allies') {
          let list = unitsNear(s, u.x, u.y, e.radius, (x) => x.side === u.side && (e.radius > 1 || x.id !== u.id));
          if (k.name === 'Shield Wall') list = list.filter((x) => x.id !== u.id).slice(0, 2);
          for (const a of list) applyStatus(s, rng, u, a, spec, events);
        } else if (e.to === 'enemies') {
          for (const f of unitsNear(s, u.x, u.y, e.radius, (x) => x.side !== u.side && (!e.tag || x.tags.includes(e.tag)))) applyStatus(s, rng, u, f, spec, events);
        }
        break;
      }
      case 'statusArea': {
        const spec = { id: e.id, rounds: e.rounds };
        for (const f of unitsNear(s, cmd.x, cmd.y, e.radius, (x) => x.side !== u.side)) applyStatus(s, rng, u, f, spec, events);
        break;
      }
      case 'heal': {
        applyHeal(s, u, u, Math.round(u.maxHp * e.pct / 100), cmd.skill, events);
        break;
      }
      case 'push': if (tgt) pushUnit(s, u, tgt, e.tiles, events); break;
      case 'moveFar': {
        if (!tgt) break;
        const d = stepOff(u, tgt), x = tgt.x + d.x, y = tgt.y + d.y;
        if (free(s, x, y, grid, u.id)) { events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x, y }, cost: 0 }); u.x = x; u.y = y; }
        break;
      }
      case 'charge': {
        if (!tgt || dist(u, tgt) === 1) break;
        const d = stepOff(u, tgt);
        let x = u.x, y = u.y, n = 0;
        while (dist({ x, y }, tgt) > 1 && n < e.tiles) {
          const nx = x + d.x, ny = y + d.y;
          if (!free(s, nx, ny, grid, u.id)) break;
          x = nx; y = ny; n++;
        }
        if (dist({ x, y }, tgt) === 1) { events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x, y }, cost: 0, charge: true }); u.x = x; u.y = y; }
        else { events.push({ type: 'chargeBlocked', unit: u.id }); return 'abort'; }
        break;
      }
      case 'teleport': {
        events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x: cmd.x, y: cmd.y }, cost: 0, teleport: true });
        u.x = cmd.x; u.y = cmd.y; break;
      }
      case 'bladeDance': {
        const foes = Object.values(s.units).filter((x) => x.side !== u.side && !x.down && !hasStatus(x, 'vanish') && dist(u, x) <= 6)
          .sort((a, b) => dist(u, a) - dist(u, b) || a.id.localeCompare(b.id)).slice(0, e.targets);
        for (const f of foes) {
          if (f.down) continue;
          const spot = nearestFreeAdjacent(s, grid, f, u);
          if (spot && !(dist(u, f) === 1)) { events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x: spot.x, y: spot.y }, cost: 0, teleport: true }); u.x = spot.x; u.y = spot.y; }
          resolveHit(s, rng, u, f, events, { scale: 1.0, power, skill: cmd.skill });
          power = 1;
        }
        break;
      }
      case 'coup': {
        if (tgt.boss) { resolveHit(s, rng, u, tgt, events, { scale: 1.0, dmgMult: e.bossMult, skill: cmd.skill }); break; }
        tgt.hp = 0; tgt.down = true;
        events.push({ type: 'attackHit', unit: u.id, target: tgt.id, damage: 9999, crit: false, flank: false, hit: 100, roll: 0, extra: 0, skill: cmd.skill });
        events.push({ type: 'unitDowned', unit: tgt.id });
        onDowned(s, u, tgt, events);
        break;
      }
      case 'stabilize': addStatus(tgt, { id: 'stabilized', rounds: 99, buff: true, src: u.id }); tgt.downRounds = 0; events.push({ type: 'statusApplied', unit: tgt.id, status: 'stabilized', rounds: 99 }); break;
      case 'concentrate': s.stepsLeft = 0; addStatus(u, { id: 'power', mult: 1.25, rounds: 2, src: u.id }); break;
      case 'imbue': applyStatus(s, rng, u, u, { id: 'imbue', element: e.element ?? cmd.element, ...(cmd.element2 && e.twin ? { element2: cmd.element2 } : {}), bonusPct: e.bonusPct, rounds: e.rounds }, events); break;
      case 'sing': { const cap = pAny(u, 'twoSongs') ? 2 : 1; if (u.songs?.length) u.prevSong = u.songs[u.songs.length - 1]; u.lastSong = cmd.skill; u.songs = [...(u.songs ?? []).filter((x) => x !== cmd.skill), cmd.skill].slice(-cap); events.push({ type: 'songStarted', unit: u.id, skill: cmd.skill }); break; }
      case 'song': u.songActive = true; u.songRadius = e.radius; u.songHeal = e.healPct; u.songMove = e.endsOnMoveOver; break;
      case 'zone': s.zones.push({ x: cmd.x, y: cmd.y, radius: e.radius, rounds: e.rounds + 1, side: u.side, damageReduction: e.dr }); break;
      default: {
        const r = runExtraOp(ops, s, rng, u, k, e, cmd, events, { landed, hasHitOp });
        if (r === 'abort') return 'abort';
        if (!r) throw new Error(`unknown op ${e.op}`);
      }
    }
  }
  return null;
}

// Heaven's Grace and Aura of Devotion act at the start of each round.
function roundStartHeals(s, events) {
  for (const u of Object.values(s.units)) {
    if (u.down) continue;
    const grace = pSum(u, 'roundHeal');
    if (grace) {
      const low = Object.values(s.units).filter((a) => !a.down && a.side === u.side && a.hp < a.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (low) applyHeal(s, u, low, Math.round(low.maxHp * grace / 100), 'heavens_grace', events);
    }
    if (u.muse) for (const a of unitsNear(s, u.x, u.y, 1, (x) => x.side === u.side && x.id !== u.id && x.maxMp)) a.mp = Math.min(a.maxMp, a.mp + Math.max(1, Math.round(a.maxMp * (typeof u.muse === 'number' ? u.muse : 0.02)))); // Isolde's Muse
    const dev = pSum(u, 'auraHeal');
    if (dev) for (const a of unitsNear(s, u.x, u.y, 2, (x) => x.side === u.side)) applyHeal(s, u, a, Math.max(1, Math.round(a.maxHp * dev / 100)), 'aura_of_devotion', events);
  }
}

// Spend the action; a Haste bonus action is used up only when the normal action is gone.
function spend(s) { if (!s.acted) s.acted = true; else s.bonusAction = false; }

// ---- commands -----------------------------------------------------------------------------------
let CURRNG = null;
// Context handed to the extra-op and spell modules.
const ops = {
  resolveHit, applyStatus, applyHeal, hurt, damageEnd, onDowned, consumePower, sumStatus, interruptCast,
  pushUnit: (s, u, t, n, ev) => pushUnit(s, u, t, n, ev, CURRNG),
  allySpellDr: (s, t) => Object.values(s.units).filter((b) => !b.down && b.side === t.side && dist(b, t) <= 3).reduce((a, b) => a + pSum(b, 'allySpellDr'), 0),
  pullToward: (s, t, cx, cy, n, ev) => pullToward(s, t, cx, cy, n, ev),
  runExtra: (s, rng, u, k, e, cmd, ev) => runExtraOp(ops, s, rng, u, k, e, cmd, ev),
  tileAt: (s, u) => s.rows[u.y]?.[u.x],
  terrainBonus: (s, u) => (pSum(u, 'terrainSpell') && ['T', ','].includes(s.rows[u.y]?.[u.x]) ? pSum(u, 'terrainSpell') : 0),
};

export function applyCommand(prev, cmd) {
  const s = structuredClone(prev);
  const events = [];
  const fail = (reason) => ({ state: prev, events: [{ type: 'rejected', cmd, reason }] });
  if (s.over) return fail('combat over');
  if (cmd.unit !== s.active) return fail('not this unit\'s turn');
  const u = s.units[cmd.unit];
  const rng = createRng(1); rng.setState(s.rng);
  CUR = s; CURRNG = rng; s.patches ??= []; s.useXp ??= {}; powerCtx.unit = null; powerCtx.mult = 1; powerCtx.dur = 0;
  const finish = () => {
    checkPhases(s, events);
    s.rng = rng.getState();
    const out = checkEnd(s);
    if (out) { s.over = out; events.push({ type: 'combatEnd', result: out }); }
    return { state: s, events };
  };
  const endSong = () => { if (pAny(u, 'keepSongs')) return; if (u.songActive || u.songs?.length) { u.songActive = false; u.songs = []; events.push({ type: 'songEnded', unit: u.id }); } };

  if (cmd.type === 'move') {
    const grid = parseGrid(s.rows);
    const occ = blockedSet(s, u.id), stand = occupiedSet(s, u.id);
    if (!Array.isArray(cmd.path) || !cmd.path.length) return fail('empty path');
    if (hasStatus(u, 'root') && !hasStatus(u, 'unstoppable')) return fail('rooted');
    const rough = pAny(u, 'ignoreRough') || hasStatus(u, 'wings');
    let cx = u.x, cy = u.y, cost = 0, last = null;
    for (const p of cmd.path) {
      if (Math.abs(p.x - cx) + Math.abs(p.y - cy) !== 1) return fail('path not contiguous');
      let c = moveCost(grid, p.x, p.y, occ);
      if (c === Infinity) return fail('blocked tile');
      if (rough && c === 2) c = 1;
      c += zocExtra(s, u)(cx, cy, p.x, p.y);
      cost += c; last = { x: p.x - cx, y: p.y - cy }; cx = p.x; cy = p.y;
    }
    if (stand.has(`${cx},${cy}`)) return fail('tile occupied');
    if (cost > s.stepsLeft) return fail('not enough Steps');
    s.stepsLeft -= cost; s.movedThisTurn += cost; u.lastMoved += cost; u.facing = last;
    events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x: cx, y: cy }, cost });
    u.x = cx; u.y = cy;
    for (const p of cmd.path) { triggerPatches(ops, s, u, p.x, p.y, events); if (u.down) break; }
    if (u.down) return finish();
    if ((u.songActive || u.songs?.length) && s.movedThisTurn > (u.songMove ?? 2)) endSong();
    return { state: s, events };
  }

  if (cmd.type === 'undoMove') {
    if (s.acted || s.movedThisTurn === 0) return fail('nothing to undo');
    if (hasStatus(u, 'power')) return fail('Concentrate committed');
    u.x = s.startPos.x; u.y = s.startPos.y; s.stepsLeft = effSteps(u); s.movedThisTurn = 0; u.lastMoved = 0;
    events.push({ type: 'moveUndone', unit: u.id });
    return { state: s, events };
  }

  if (cmd.type === 'attack') {
    if (s.acted && !s.bonusAction) return fail('already acted');
    const t = s.units[cmd.target];
    if (!t || t.down || t.side === u.side) return fail('invalid target');
    if (hasStatus(t, 'vanish')) return fail('untargetable');
    const duel = statusOf(u, 'duel');
    if (duel && cmd.target !== duel.src) return fail('dueling');
    if (dist(u, t) > effectiveRange(u)) return fail('out of range');
    if (hasStatus(t, 'airborne') && effectiveRange(u) <= 1) return fail('airborne');
    spend(s);
    resolveHit(s, rng, u, t, events, { power: consumePower(u) });
    endSong();
    return finish();
  }

  if (cmd.type === 'skill') {
    const k = SKILLS[cmd.skill];
    const why = canUse(s, u, cmd.skill, cmd);
    if (why) return fail(why);
    if (!k.freeAction) spend(s);
    const compound = k.effects.find((e) => e.op === 'hitAndCast' || e.op === 'dualCast');
    if (compound) {
      const names = compound.op === 'dualCast' ? [[cmd.spell, { target: cmd.target, x: cmd.x, y: cmd.y }], [cmd.spell2, { target: cmd.target2, x: cmd.x2, y: cmd.y2 }]] : [[cmd.spell, cmd]];
      let need = 0;
      for (const [sp, c] of names) {
        const spell = SPELLS[sp];
        if (!spell || (compound.maxTier && spell.tier > compound.maxTier)) return fail('invalid spell');
        const w = canCast({ ...s, acted: false }, u, sp, { ...c, unit: u.id });
        if (w) return fail(w);
        need += mpCost(s, u, spell);
      }
      if (u.mp < need) return fail('not enough MP');
    }
    const mods = skillMods(u, cmd.skill);
    powerCtx.unit = u.id; powerCtx.mult = mods.power; powerCtx.dur = mods.dur;
    if (k.cd) u.cooldowns[cmd.skill] = Math.max(0, cdStart(cdFor(u, cmd.skill, k.cd)) - (k.class === 'monk' ? pSum(u, 'cdReduce') : 0));
    if (pSum(u, cmd.skill + 'Cd') && k.cd) u.cooldowns[cmd.skill] = cdStart(pSum(u, cmd.skill + 'Cd'));
    if (k.once || k.uses) u.onceUsed.push(cmd.skill);
    events.push({ type: 'skillUsed', unit: u.id, skill: cmd.skill });
    const aborted = runEffects(s, rng, u, k, cmd, events);
    if (aborted) { s.acted = false; u.cooldowns[cmd.skill] = 0; if (k.once || k.uses) u.onceUsed.pop(); events.length = 0; events.push({ type: 'rejected', cmd, reason: 'blocked' }); return { state: prev, events }; }
    if (k.effects.some((e) => ['hit', 'hitAll', 'bladeDance', 'coup'].includes(e.op))) endSong();
    creditUse(s, u, cmd.skill, cmd, events);
    return finish();
  }

  if (cmd.type === 'ability') {
    const k = ABILITIES[cmd.ability];
    if (!k || !(u.abilities ?? []).includes(cmd.ability)) return fail('unknown ability');
    if (s.acted && !s.bonusAction) return fail('already acted');
    if (hasStatus(u, 'stun') || hasStatus(u, 'sleep')) return fail('cannot act');
    if (k.kind === 'spell' && hasStatus(u, 'silence')) return fail('silenced');
    if (u.cooldowns[cmd.ability] > 0) return fail(`cooldown ${u.cooldowns[cmd.ability]}`);
    if (u.casting) return fail('already casting');
    const tgt = cmd.target ? s.units[cmd.target] : null;
    if (k.targeting === 'enemy' && (!tgt || tgt.down || tgt.side === u.side || dist(u, tgt) > k.range)) return fail('invalid target');
    if (k.targeting === 'ally' && (!tgt || tgt.down || tgt.side !== u.side || dist(u, tgt) > k.range)) return fail('invalid target');
    if (k.targeting === 'tile' && (typeof cmd.x !== 'number' || dist(u, cmd) > k.range)) return fail('out of range');
    if (k.targeting === 'line' && (typeof cmd.x !== 'number' || (cmd.x === u.x && cmd.y === u.y) || (cmd.x !== u.x && cmd.y !== u.y))) return fail('needs a straight line');
    spend(s);
    if (k.cd) u.cooldowns[cmd.ability] = cdStart(k.cd);
    const c = { target: cmd.target, x: cmd.x, y: cmd.y };
    events.push({ type: 'abilityUsed', unit: u.id, ability: cmd.ability, target: cmd.target, x: cmd.x, y: cmd.y });
    if (k.cast) {
      u.casting = { spell: cmd.ability, cmd: c, ability: true, round: s.round };
      events.push({ type: 'castStarted', unit: u.id, spell: cmd.ability, ...c });
      return finish();
    }
    runSpell(ops, s, rng, u, k, { ...c, type: 'cast', unit: u.id, spell: cmd.ability }, events);
    return finish();
  }

  if (cmd.type === 'defend') {
    if (s.acted && !s.bonusAction) return fail('already acted');
    spend(s);
    addStatus(u, { id: 'defend', rounds: 1, untilTurn: true, armor: 3, evasion: 10, src: u.id });
    if (pSum(u, 'defendHeal')) applyHeal(s, u, u, Math.round(u.maxHp * pSum(u, 'defendHeal') / 100), 'defend', events);
    if (pSum(u, 'defendMp') && u.maxMp) u.mp = Math.min(u.maxMp, u.mp + Math.round(u.maxMp * pSum(u, 'defendMp') / 100));
    events.push({ type: 'defended', unit: u.id });
    return finish();
  }

  if (cmd.type === 'cast') {
    const k = SPELLS[cmd.spell];
    const why = canCast(s, u, cmd.spell, cmd);
    if (why) return fail(why);
    let kUse = k, extra = 0;
    if (cmd.shape && hasStatus(u, 'reshape') && ['burst', 'line', 'cone'].includes(k.shape) && ['burst', 'line', 'cone'].includes(cmd.shape) && cmd.shape !== k.shape) {
      kUse = { ...k, shape: cmd.shape, radius: k.radius ?? 1, length: k.length ?? 4 }; extra = 1; removeStatus(u, 'reshape');
    }
    const cost = mpCost(s, u, k) + extra;
    const fk = freeKey(u, k); if (fk) (u.freeUsed ??= []).push(fk);
    spend(s);
    const pact = bloodPact(u, cost);
    if (pact) hurt(s, u, cost, 'blood pact', events);
    else if (u.mp >= cost) u.mp -= cost;
    else { const short = cost - u.mp; u.mp = 0; hurt(s, u, short * 2, 'overflow', events); }
    if (k.effects.some((e) => e.op === 'heal' || e.op === 'hot') && pSum(u, 'triage')) s.reactUsed.push(u.id + ':triage');
    const oc = statusOf(u, 'overchannel');
    if (oc) hurt(s, u, Math.max(1, Math.round(cost * 0.2)), 'overchannel', events);
    events.push({ type: 'spellCast', unit: u.id, spell: cmd.spell, mp: cost, target: cmd.target, x: cmd.x, y: cmd.y });
    if (u.down) return finish();
    if (k.cast && !pAny(u, 'castFaster')) {
      u.casting = { spell: cmd.spell, cmd: { target: cmd.target, x: cmd.x, y: cmd.y, element: cmd.element }, round: s.round };
      events.push({ type: 'castStarted', unit: u.id, spell: cmd.spell, target: cmd.target, x: cmd.x, y: cmd.y });
      return finish();
    }
    powerCtx.unit = u.id; powerCtx.mult = skillMods(u, cmd.spell).power * (pact ? 1.3 : 1); powerCtx.dur = skillMods(u, cmd.spell).dur;
    runSpell(ops, s, rng, u, kUse, cmd, events);
    if (k.effects.some((e) => e.op === 'damage') && ['enemy', 'tile'].includes(k.targeting)) u.stored = [...(u.stored ?? []), cmd.spell].slice(-3);
    creditUse(s, u, cmd.spell, cmd, events);
    if (pAny(u, 'resonance')) addStatus(u, { id: 'resonance', rounds: 2, dmgNext: 0.25, src: u.id });
    return finish();
  }

  // The Leader's Rally (doc 20, D72): free, once per battle (twice from level 10). Modes: 'extra' (ally gets a bonus action next turn),
  // 'cleanse' (remove every debuff, heal 10%; Banner from level 20 also covers allies within 2 tiles), 'revive' (level 30: raise a Downed ally at 10%).
  if (cmd.type === 'rally') {
    if (!u.leader || u.down) return fail('only the Leader can rally');
    if ((u.rallies ?? 0) >= (u.level >= 10 ? 2 : 1)) return fail('no Rally left');
    const t = s.units[cmd.target];
    if (!t || t.side !== u.side) return fail('invalid target');
    const cleanse = (x) => { x.statuses = x.statuses.filter((st) => st.buff); x.hp = Math.min(x.maxHp, x.hp + Math.round(x.maxHp * 0.1)); };
    if (cmd.mode === 'extra') { if (t.down) return fail('invalid target'); t.rallyExtra = true; }
    else if (cmd.mode === 'cleanse') {
      if (t.down) return fail('invalid target');
      cleanse(t);
      if (u.level >= 20) for (const x of Object.values(s.units)) if (x.side === u.side && !x.down && x.id !== t.id && dist(x, t) <= 2) cleanse(x);
    } else if (cmd.mode === 'revive') {
      if (u.level < 30 || !t.down || t.fallen) return fail('cannot revive');
      t.down = false; t.downRounds = 0; t.hp = Math.max(1, Math.round(t.maxHp * 0.1)); t.statuses = [];
    } else return fail('unknown Rally');
    u.rallies = (u.rallies ?? 0) + 1;
    events.push({ type: 'rally', unit: u.id, target: t.id, mode: cmd.mode });
    return finish();
  }

  if (cmd.type === 'endTurn') {
    u.actedOnce = true;
    endTurnTick(u);
    // Advance to the next living unit; a unit that drops from poison or bleeding at turn start loses the turn.
    for (let guard = 0; guard < 200; guard++) {
      let i = s.order.indexOf(s.active);
      do {
        i = (i + 1) % s.order.length;
        if (i === 0) {
          s.round += 1; s.reactUsed = [];
          for (const z of s.zones) if (z.tick && z.rounds > 1) zoneTick(ops, s, rng, z, events);
          for (const z of s.zones) z.rounds -= 1;
          s.zones = s.zones.filter((z) => z.rounds > 0);
          expireSummons(s, events);
          // Enrage (D70): fights that drag past round 30 get +15% enemy damage per extra round, so stalls and kiting always end.
          if (s.round >= ENRAGE_ROUND) {
            if (s.round === ENRAGE_ROUND) events.push({ type: 'enrage', round: s.round });
            for (const x of Object.values(s.units)) if (x.side === 'enemy') x.enrage = 1 + 0.15 * (s.round - ENRAGE_ROUND + 1);
          }
          // Quivering Palm: delayed strikes land when due.
          if (s.delayed?.some((d) => d.kind === 'palm' && s.round >= d.due)) {
            const due = s.delayed.filter((d) => d.kind === 'palm' && s.round >= d.due);
            s.delayed = s.delayed.filter((d) => !due.includes(d));
            for (const d of due) {
              const o = s.units[d.owner], t = s.units[d.target];
              if (o && t && !o.down && !t.down) resolveHit(s, rng, o, t, events, { scale: d.scale, autoHit: true, dmgMult: t.boss ? 0.5 : 1, skill: 'quivering_palm' });
            }
          }
          // D28: a Downed party member who is not revived within 3 rounds becomes Fallen.
          for (const x of Object.values(s.units)) if (x.side === 'party' && x.down && !x.fallen && !hasStatus(x, 'stabilized')) {
            x.downRounds = (x.downRounds ?? 0) + 1;
            if (x.downRounds >= 3) { x.fallen = true; events.push({ type: 'unitFallen', unit: x.id }); }
          }
          roundStartHeals(s, events);
          events.push({ type: 'roundStart', round: s.round });
        }
      } while (s.units[s.order[i]].down);
      s.active = s.order[i];
      beginTurn(s, events);
      if (!s.units[s.active].down) break;
      if (checkEnd(s)) break;
    }
    return finish();
  }

  return fail(`unknown command ${cmd.type}`);
}

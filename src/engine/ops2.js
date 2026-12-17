// Extra skill effect ops added in M8 (summons, ground patches, terrain edits, lines and areas, compound actions).
// combat.js passes its internals in `ctx`.
import { parseGrid, TILES } from './grid.js';
import { SPELLS, canCast, mpCost } from './spells.js';
import { runSpell } from './cast.js';
import { spawnEnemy } from './bestiary.js';
import { makeUnit } from './units.js';
import { powerCtx, SKILLS, dist, hasStatus, statusOf, addStatus, removeStatus, unitsNear, pSum } from './skills.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const SUMMONS = {
  wolf: { hp: 0.7, dmg: 0.9, steps: 5, range: 1, glyph: 'w' },
  bear: { hp: 1.3, dmg: 1.1, steps: 3, range: 1, glyph: 'b' },
  hawk: { hp: 0.4, dmg: 0.8, steps: 6, range: 1, glyph: 'h' },
  elemental: { hp: 1.0, dmg: 1.2, steps: 3, range: 3, glyph: 'e' },
  echo: { hp: 0.0, dmg: 0.0, steps: 0, range: 1, glyph: '~', fixedHp: 20 },
};
export const summonKeys = Object.keys(SUMMONS);

const inGrid = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h;
const tilesBurst = (g, cx, cy, r) => {
  const out = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r && inGrid(g, cx + dx, cy + dy)) out.push({ x: cx + dx, y: cy + dy });
  return out;
};
const lineTiles = (g, u, c, len) => {
  const d = { x: Math.sign(c.x - u.x), y: Math.sign(c.y - u.y) }, out = [];
  for (let i = 1; i <= len; i++) { const x = u.x + d.x * i, y = u.y + d.y * i; if (inGrid(g, x, y)) out.push({ x, y }); }
  return out;
};

export function triggerPatches(ctx, s, u, x, y, events, atStart = false) {
  for (const p of s.patches ?? []) {
    if (p.x !== x || p.y !== y || p.side === u.side || u.down) continue;
    if (atStart && !p.onStart) continue;
    const dmg = Math.max(1, Math.round(u.maxHp * (p.dmgPct ?? 0.05)));
    events.push({ type: 'patchTriggered', unit: u.id, kind: p.kind });
    if (p.dmgPct !== 0) ctx.hurt(s, u, dmg, p.kind, events);
    if (p.slow && !u.down) ctx.applyStatus(s, { chance: () => false, int: () => 1 }, s.units[p.owner] ?? u, u, { id: 'slow', rounds: p.slow }, events);
    if (p.root && !u.down) ctx.applyStatus(s, { chance: () => false, int: () => 1 }, s.units[p.owner] ?? u, u, { id: 'root', rounds: p.root }, events);
    if (p.once) s.patches = s.patches.filter((q) => q !== p);
  }
}

// Called at every round start: summons expire, patches age.
export function expireSummons(s, events) {
  for (const u of Object.values(s.units)) if (u.expires && !u.down && s.round > u.expires) { u.down = true; events.push({ type: 'summonExpired', unit: u.id }); }
  s.patches = (s.patches ?? []).map((p) => ({ ...p, rounds: p.rounds - 1 })).filter((p) => p.rounds > 0);
}

function freeTile(s, g, x, y, except) {
  const ch = g.rows[y]?.[x];
  if (!ch || TILES[ch].cost === Infinity) return false;
  return !Object.values(s.units).some((u) => !u.down && u.id !== except && u.x === x && u.y === y);
}
function nearestFree(s, g, around, from) {
  let best = null;
  for (const [dx, dy] of DIRS) {
    const x = around.x + dx, y = around.y + dy;
    if (!freeTile(s, g, x, y, from.id)) continue;
    const d = dist(from, { x, y });
    if (!best || d < best.d) best = { x, y, d };
  }
  return best;
}

// Enemy summons and boss adds (M9): new enemy-side units placed on the nearest free tiles, acting after their owner.
export function spawnAdds(s, owner, enemyId, count, events) {
  const g = parseGrid(s.rows);
  const spots = [];
  for (let r = 1; r <= 4 && spots.length < count; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) !== r) continue;
    const x = owner.x + dx, y = owner.y + dy;
    if (freeTile(s, g, x, y, owner.id) && !spots.some((p) => p.x === x && p.y === y)) spots.push({ x, y });
  }
  for (let i = 0; i < count && i < spots.length; i++) {
    const id = `sp${Object.keys(s.units).length}`;
    const m = spawnEnemy(enemyId === '@self' ? owner.template : enemyId, { uid: id, level: Math.max(1, owner.level - (owner.boss ? 5 : 2)), x: spots[i].x, y: spots[i].y });
    if (owner.boss) m.weaponBase = Math.round(m.weaponBase * 0.7); // boss adds are fodder, not co-bosses
    m.side = owner.side;
    s.units[id] = m;
    s.order.splice(s.order.indexOf(owner.id) + 1, 0, id);
    events.push({ type: 'summoned', unit: owner.id, summon: id, key: enemyId });
  }
}

// A companion's opening ally (Kesh's Wild Ally): placed on a free tile next to its owner when the battle starts.
export function startingSummon(s, owner, key) {
  const g = parseGrid(s.rows), spot = nearestFree(s, g, owner, owner);
  if (!spot) return;
  const id = `sm_${owner.id}`, m = makeSummon(s, owner, key, id);
  m.x = spot.x; m.y = spot.y; m.summon = true;
  s.units[id] = m; s.order.splice(s.order.indexOf(owner.id) + 1, 0, id);
}
export function makeSummon(s, owner, key, id, expires) {
  const T = SUMMONS[key], L = owner.level;
  const hp = T.fixedHp ?? Math.round((12 + 9 * L) * T.hp);
  return makeUnit({
    id, side: owner.side, name: key[0].toUpperCase() + key.slice(1), glyph: T.glyph, level: L, hp, dex: 10 + L, str: 10,
    steps: T.steps, range: T.range, weaponBase: Math.round((4 + 1.8 * L) * T.dmg), armorReduction: Math.round(L * 0.1), ai: 'skirmisher', mastery: 1,
  });
}

export function runExtraOp(ctx, s, rng, u, k, e, cmd, events, st = {}) {
  const g = parseGrid(s.rows);
  const tgt = cmd.target ? s.units[cmd.target] : null;
  switch (e.op) {
    case 'shield': {
      const list = e.to === 'self' ? [u] : e.to === 'allies' ? unitsNear(s, u.x, u.y, e.radius ?? 99, (x) => x.side === u.side) : [tgt].filter(Boolean);
      for (const t of list) { addStatus(t, { id: 'absorb', absorb: Math.round((e.base + (e.perLevel ?? 0) * u.level) * (powerCtx.unit === u.id ? powerCtx.mult : 1)), rounds: e.rounds ?? 99, buff: true, src: u.id }); events.push({ type: 'statusApplied', unit: t.id, status: 'absorb', rounds: e.rounds ?? 99 }); }
      return true;
    }
    case 'slay': {
      if (!tgt || tgt.down) return true;
      tgt.hp = 0;
      events.push({ type: 'attackHit', unit: u.id, target: tgt.id, damage: 9999, crit: false, flank: false, hit: 100, roll: 0, extra: 0, skill: cmd.skill });
      ctx.damageEnd(s, rng, u, tgt, events);
      return true;
    }
    case 'reviveAll': {
      for (const t of Object.values(s.units).filter((x) => x.side === u.side && x.down && !x.fallen)) {
        t.down = false; t.hp = Math.max(1, Math.round(t.maxHp * e.pct / 100)); t.statuses = [];
        events.push({ type: 'revived', unit: u.id, target: t.id, hp: t.hp, source: cmd.skill });
      }
      return true;
    }
    case 'regenSelf': {
      addStatus(u, { id: 'regen', hot: Math.max(1, Math.round(u.maxHp * e.pct / 100)), rounds: e.rounds + 1, buff: true, src: u.id });
      events.push({ type: 'statusApplied', unit: u.id, status: 'regen', rounds: e.rounds });
      return true;
    }
    case 'encore': {
      if (!u.prevSong) return true;
      u.songs = [...new Set([...(u.songs ?? []), u.prevSong])];
      events.push({ type: 'songStarted', unit: u.id, skill: u.prevSong });
      return true;
    }
    case 'restoreMp': u.mp = Math.min(u.maxMp, u.mp + Math.round(u.maxMp * e.pct / 100)); events.push({ type: 'mpRestored', unit: u.id, mp: u.mp }); return true;
    case 'stopMove': s.stepsLeft = 0; return true;
    case 'grantSteps': s.stepsLeft += e.n; return true;
    case 'bonusAction': s.bonusAction = true; return true;
    case 'cureSelf': { const f = u.statuses.find((x) => ['poison', 'bleed', 'slow', 'stun', 'sleep', 'blind', 'silence', 'root', 'fear', 'burning', 'disarmed'].includes(x.id)); if (f) { removeStatus(u, f.id); events.push({ type: 'statusCured', unit: u.id, status: f.id }); } return true; }
    case 'strip': {
      if (!tgt) return true;
      for (const x of tgt.statuses.filter((q) => q.buff || ['battlecry', 'shieldwall', 'haste', 'bless', 'protect', 'hymn', 'power', 'imbue'].includes(q.id))) { removeStatus(tgt, x.id); events.push({ type: 'statusCured', unit: tgt.id, status: x.id, dispelled: true }); }
      return true;
    }
    case 'magic': {
      const pk = { name: k.name, tier: e.tier, shape: e.shape ?? 'single', radius: e.radius, length: e.length, mp: 0, effects: e.effects, school: 'skill' };
      runSpell(ctx, s, rng, u, pk, cmd, events);
      return true;
    }
    case 'teleportBehind': {
      if (!tgt) return 'abort';
      const d = { x: Math.sign(tgt.x - u.x), y: Math.sign(tgt.y - u.y) }, x = tgt.x + d.x, y = tgt.y + d.y;
      if (!freeTile(s, g, x, y, u.id)) { events.push({ type: 'chargeBlocked', unit: u.id }); return 'abort'; }
      events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x, y }, cost: 0, teleport: true }); u.x = x; u.y = y;
      u.facing = d; return true;
    }
    case 'teleportAdj': {
      if (!tgt) return 'abort';
      if (dist(u, tgt) === 1) return true;
      const spot = nearestFree(s, g, tgt, u);
      if (!spot) { events.push({ type: 'chargeBlocked', unit: u.id }); return 'abort'; }
      events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x: spot.x, y: spot.y }, cost: 0, teleport: true }); u.x = spot.x; u.y = spot.y;
      return true;
    }
    case 'hitArea': {
      for (const t of unitsNear(s, cmd.x, cmd.y, e.radius, (x) => x.side !== u.side)) {
        ctx.resolveHit(s, rng, u, t, events, { scale: e.scale, ranged: true, skill: cmd.skill, toHit: e.toHit, onHit: e.status ? [{ ...e.status }] : undefined });
      }
      return true;
    }
    case 'hitLine': {
      const tiles = lineTiles(g, u, cmd, e.length);
      for (const tl of tiles) {
        const t = Object.values(s.units).find((x) => !x.down && x.side !== u.side && x.x === tl.x && x.y === tl.y);
        if (t) ctx.resolveHit(s, rng, u, t, events, { scale: e.scale, ranged: true, skill: cmd.skill, armorIgnore: e.armorIgnore, bonus: e.bonus, onHit: e.status ? [{ ...e.status }] : undefined });
      }
      return true;
    }
    case 'transferHeal': {
      if (!tgt) return true;
      const spend = Math.min(u.hp - 1, Math.round(u.maxHp * e.spendPct / 100));
      u.hp -= spend;
      ctx.applyHeal(s, u, tgt, Math.round(spend * e.ratio), cmd.skill, events);
      return true;
    }
    case 'spawn': spawnAdds(s, u, e.enemy, e.count ?? 1, events); return true;
    case 'dash': {
      const d = { x: Math.sign((cmd.x ?? u.x) - u.x), y: Math.sign((cmd.y ?? u.y) - u.y) };
      for (let i = 0; i < e.tiles; i++) {
        const x = u.x + d.x, y = u.y + d.y;
        if (!freeTile(s, g, x, y, u.id)) break;
        u.x = x; u.y = y; events.push({ type: 'moved', unit: u.id, charge: true });
      }
      return true;
    }
    case 'interrupt': {
      if (!tgt || !tgt.casting) return true;
      if (tgt.boss && !rng.chance(60)) { events.push({ type: 'interruptResisted', unit: tgt.id }); return true; }
      ctx.interruptCast(tgt, events, k.name);
      return true;
    }
    case 'summon': {
      const target = cmd.x !== undefined ? { x: cmd.x, y: cmd.y } : u;
      for (let i = 0; i < (e.count ?? 1); i++) {
        const spot = nearestFree(s, g, target, u) ?? nearestFree(s, g, u, u);
        if (!spot) break;
        const id = `sm${Object.keys(s.units).length}`;
        const key = e.keys ? e.keys[i % e.keys.length] : e.key;
        const m = makeSummon(s, u, key, id);
        m.x = spot.x; m.y = spot.y; m.summon = true; m.expires = e.rounds ? s.round + e.rounds : undefined;
        s.units[id] = m;
        const at = s.order.indexOf(u.id);
        s.order.splice(at + 1, 0, id);
        events.push({ type: 'summoned', unit: u.id, summon: id, key });
      }
      return true;
    }
    case 'patch': {
      const tiles = e.shape === 'line' ? lineTiles(g, u, cmd, e.length) : tilesBurst(g, cmd.x ?? u.x, cmd.y ?? u.y, e.radius ?? 0);
      for (const tl of tiles) {
        if (TILES[g.rows[tl.y][tl.x]].cost === Infinity) continue;
        if (e.onlyTiles && !e.onlyTiles.includes(g.rows[tl.y][tl.x])) continue;
        s.patches.push({ x: tl.x, y: tl.y, kind: e.kind, side: u.side, owner: u.id, rounds: e.rounds + 1, dmgPct: e.dmgPct, root: e.root, slow: e.slow, once: e.once, onStart: e.onStart });
      }
      events.push({ type: 'patchPlaced', unit: u.id, kind: e.kind, tiles: tiles.length });
      return true;
    }
    case 'terrain': {
      const rows = s.rows.map((r) => r.split(''));
      const to = e.to === 'chosen' ? cmd.tile : e.to;
      const cx = e.at === 'self' ? u.x : cmd.x, cy = e.at === 'self' ? u.y : cmd.y;
      for (const tl of tilesBurst(g, cx, cy, e.radius ?? 0)) {
        if (Object.values(s.units).some((x) => !x.down && x.x === tl.x && x.y === tl.y)) continue;
        const ch = rows[tl.y][tl.x];
        if ('PEBD#M'.includes(ch)) continue;
        if (e.toggle) { rows[tl.y][tl.x] = ch === 'R' ? '.' : ch === '.' ? 'R' : ch; continue; }
        if (e.from && !e.from.includes(ch)) continue;
        if (to && TILES[to]) rows[tl.y][tl.x] = to;
      }
      s.rows = rows.map((r) => r.join(''));
      events.push({ type: 'terrainChanged', unit: u.id });
      return true;
    }
    case 'pull': {
      if (!tgt || tgt.boss) return true;
      const d = { x: Math.sign(u.x - tgt.x), y: Math.sign(u.y - tgt.y) };
      let n = 0;
      while (n < e.tiles && dist(u, tgt) > 1) {
        const x = tgt.x + d.x, y = tgt.y + d.y;
        if (!freeTile(s, g, x, y, tgt.id)) break;
        tgt.x = x; tgt.y = y; n++; events.push({ type: 'pushed', unit: tgt.id, to: { x, y } });
      }
      if (e.rootOn && s.rows[tgt.y][tgt.x] === e.rootOn) ctx.applyStatus(s, rng, u, tgt, { id: 'root', rounds: 1 }, events);
      return true;
    }
    case 'groundFx': {
      const x = e.at === 'self' ? u.x : cmd.x, y = e.at === 'self' ? u.y : cmd.y;
      s.zones.push({ x, y, radius: e.radius, rounds: e.rounds + 1, side: u.side, damageReduction: 0, healPct: e.healPct, undeadPct: e.undeadPct, blocks: e.blocks });
      events.push({ type: 'groundFx', unit: u.id, x, y });
      return true;
    }
    case 'imbueBurst': {
      const im = statusOf(u, 'imbue');
      if (!im) return 'abort';
      const pk = { name: k.name, tier: e.tier ?? 2, shape: 'burst', radius: e.radius ?? 1, mp: 0, school: 'skill', effects: [{ op: 'damage', element: im.element, ff: false }] };
      runSpell(ctx, s, rng, u, pk, { ...cmd, x: cmd.x ?? u.x, y: cmd.y ?? u.y }, events);
      removeStatus(u, 'imbue');
      return true;
    }
    case 'hitAndCast': {
      ctx.resolveHit(s, rng, u, tgt, events, { scale: e.scale ?? 1, skill: cmd.skill });
      const sp = SPELLS[cmd.spell];
      u.mp -= mpCost(s, u, sp);
      events.push({ type: 'spellCast', unit: u.id, spell: cmd.spell, mp: sp.mp, target: cmd.target, x: cmd.x, y: cmd.y });
      runSpell(ctx, s, rng, u, sp, cmd, events);
      return true;
    }
    case 'dualCast': {
      for (const [spell, c] of [[cmd.spell, { target: cmd.target, x: cmd.x, y: cmd.y }], [cmd.spell2, { target: cmd.target2, x: cmd.x2, y: cmd.y2 }]]) {
        const sp = SPELLS[spell];
        u.mp -= mpCost(s, u, sp);
        events.push({ type: 'spellCast', unit: u.id, spell, mp: sp.mp, target: c.target, x: c.x, y: c.y });
        runSpell(ctx, s, rng, u, sp, { ...c, spell, unit: u.id }, events);
      }
      return true;
    }
    case 'moveTrap': { // Trap Master: pick up an adjacent trap and put it down within range
      const tr = (s.patches ?? []).find((q) => (q.once || ['snare', 'caltrops', 'trap'].includes(q.kind)) && Math.abs(q.x - u.x) + Math.abs(q.y - u.y) <= 1);
      if (!tr || cmd.x === undefined || !inGrid(g, cmd.x, cmd.y) || TILES[g.rows[cmd.y][cmd.x]].cost === Infinity) return 'abort';
      tr.x = cmd.x; tr.y = cmd.y; events.push({ type: 'trapMoved', unit: u.id, x: cmd.x, y: cmd.y });
      return true;
    }
    case 'siphon': { // enemy casters have no MP, so Siphon delays their abilities and refills ours
      if (!tgt || tgt.down || !(tgt.abilities?.length)) return 'abort';
      for (const a of tgt.abilities) tgt.cooldowns[a] = (tgt.cooldowns[a] ?? 0) + e.cd;
      u.mp = Math.min(u.maxMp, u.mp + Math.round(u.maxMp * e.mpPct / 100));
      events.push({ type: 'siphoned', unit: u.id, target: tgt.id });
      return true;
    }
    case 'plant': case 'echo': { // Delayed Blast / Spell Echo: cast stored for the owner's next turn
      const sp = SPELLS[cmd.spell];
      if (!sp || !u.spells?.includes(cmd.spell)) return 'abort';
      if (e.op === 'plant' && (sp.targeting !== 'tile' || cmd.x === undefined || Math.abs(cmd.x - u.x) + Math.abs(cmd.y - u.y) > sp.range)) return 'abort';
      if (e.op === 'echo' && sp.cast) return 'abort';
      const cost = mpCost(s, u, sp); if (u.mp < cost) return 'abort';
      u.mp -= cost;
      events.push({ type: 'spellCast', unit: u.id, spell: cmd.spell, mp: cost, target: cmd.target, x: cmd.x, y: cmd.y });
      if (e.op === 'echo') runSpell(ctx, s, rng, u, sp, { ...cmd, unit: u.id }, events);
      (s.delayed ??= []).push({ kind: 'spell', owner: u.id, spell: cmd.spell, x: cmd.x, y: cmd.y, target: cmd.target, round: s.round, power: e.op === 'echo' ? 0.5 : 1 });
      events.push({ type: 'spellPlanted', unit: u.id, spell: cmd.spell, x: cmd.x, y: cmd.y });
      return true;
    }
    case 'palm': { // Quivering Palm: a delayed strike lands after 3 rounds
      if (!tgt || tgt.down) return 'abort';
      (s.delayed ??= []).push({ kind: 'palm', owner: u.id, target: tgt.id, due: s.round + (e.rounds ?? 3), scale: e.scale ?? 4 });
      events.push({ type: 'palmPlanted', unit: u.id, target: tgt.id });
      return true;
    }
    case 'martyr': { // Martyr: take an ally's Wound, heal them fully
      if (!tgt || tgt.down || tgt.id === u.id || !(tgt.woundCount > 0)) return 'abort';
      tgt.hp = tgt.maxHp; tgt.woundCount -= 1; tgt.woundCured = (tgt.woundCured ?? 0) + 1; u.woundNew = true;
      events.push({ type: 'martyr', unit: u.id, target: tgt.id });
      return true;
    }
    case 'tempo': { // one ally who has not yet acted moves up to act right after us
      if (!tgt || tgt.down || tgt.id === u.id) return 'abort';
      const ia = s.order.indexOf(u.id), it = s.order.indexOf(tgt.id);
      if (it <= ia) return 'abort';
      s.order.splice(it, 1); s.order.splice(ia + 1, 0, tgt.id);
      events.push({ type: 'tempo', unit: u.id, target: tgt.id });
      return true;
    }
    case 'gateStep': { // teleport up to 6 tiles, carrying one adjacent ally
      if (cmd.x === undefined || !inGrid(g, cmd.x, cmd.y) || Math.abs(cmd.x - u.x) + Math.abs(cmd.y - u.y) > (e.range ?? 6)) return 'abort';
      const occupied = Object.values(s.units).some((x) => !x.down && x.id !== u.id && x.x === cmd.x && x.y === cmd.y);
      if (occupied || TILES[g.rows[cmd.y][cmd.x]].cost === Infinity) return 'abort';
      const ally = Object.values(s.units).filter((x) => x.side === u.side && !x.down && x.id !== u.id && Math.abs(x.x - u.x) + Math.abs(x.y - u.y) === 1).sort((a, b) => a.id.localeCompare(b.id))[0];
      events.push({ type: 'moved', unit: u.id, from: { x: u.x, y: u.y }, to: { x: cmd.x, y: cmd.y }, cost: 0, teleport: true });
      u.x = cmd.x; u.y = cmd.y;
      if (ally) { const spot = nearestFree(s, g, u, u); if (spot) { events.push({ type: 'moved', unit: ally.id, from: { x: ally.x, y: ally.y }, to: spot, cost: 0, teleport: true }); ally.x = spot.x; ally.y = spot.y; } }
      return true;
    }
    case 'unleash': { // Unleash: weapon strike plus the last three damage spells you cast, released together
      if (!tgt || tgt.down) return 'abort';
      ctx.resolveHit(s, rng, u, tgt, events, { scale: e.scale ?? 1, skill: cmd.skill });
      for (const id of (u.stored ?? []).slice(-3)) {
        if (tgt.down) break;
        const sp = SPELLS[id]; if (!sp) continue;
        runSpell(ctx, s, rng, u, { ...sp, mp: 0, cast: 0 }, { unit: u.id, spell: id, target: tgt.id, x: tgt.x, y: tgt.y }, events);
      }
      u.stored = [];
      return true;
    }
    case 'imbueTwin': {
      ctx.applyStatus(s, rng, u, u, { id: 'imbue', element: cmd.element ?? 'fire', element2: cmd.element2 ?? 'shock', bonusPct: 0.3, rounds: e.rounds ?? 4 }, events);
      return true;
    }
    case 'reshape': addStatus(u, { id: 'reshape', rounds: 2, buff: true, src: u.id }); return true;
    default: return false;
  }
}
export { canCast, SKILLS, pSum, hasStatus };

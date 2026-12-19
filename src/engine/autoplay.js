// Headless driver for the game loop (used by tests and tools/world-sim.js): walks the overworld by BFS and auto-fights every encounter.
import { readFileSync } from 'node:fs';
import { createCombat, applyCommand } from './combat.js';
import { planTurn } from './ai.js';
import { newCharacter, newGame, toUnit } from './party.js';
import { shopList, buySkill } from './party.js';
import * as W from './world.js';
import { slotOf, equipCheck } from './items.js';
import { inv, equipItem } from './inventory.js';

const mapTiles = (name) => JSON.parse(readFileSync(new URL('../data/maps/' + name, import.meta.url))).tiles;

export function newParty(classes = ['warrior', 'rogue', 'cleric', 'mage', 'ranger', 'paladin']) {
  return newGame(classes.map((c, i) => newCharacter({ id: 'p' + i, name: c[0].toUpperCase() + c.slice(1), cls: c, seed: 100 + i })));
}

// Spend every SP on the cheapest buyable skills (the sim's stand-in for a player at the shop).
export function autoShop(game) {
  game.party = game.party.map((m) => {
    let r = m;
    for (let i = 0; i < 40; i++) {
      const it = shopList(r).filter((x) => x.buyable && !x.stub).sort((a, b) => a.cost - b.cost)[0];
      if (!it) break;
      const b = buySkill(r, it.id); if (!b.ok) break; r = b.rec;
    }
    return r;
  });
}

// Stand-in for walking home: when the party is hurt, rest at the free Hearthmoor inn and pay the temple for the Fallen.
// (Teleporting is a simplification; `trips` counts how often a real player would have had to walk back.)
export const stats = { trips: 0 };
export function recover(game, threshold = 0.85) {
  const st = W.status(game);
  const avg = st.reduce((a, m) => a + (m.fallen ? 0 : m.hp / m.maxHp), 0) / st.length;
  const dry = st.some((m) => m.maxMp && !m.fallen && m.mp / m.maxMp < 0.4); // casters out of mana would walk home too
  if (avg >= threshold && !dry && !st.some((m) => m.fallen || m.hp / m.maxHp < 0.5)) return;
  stats.trips++;
  for (const m of game.party.filter((q) => q.fallen)) W.templeRevive(game, 'oakenford', m.id);
  W.rest(game, 'hearthmoor');
}
// Equip any item that makes the member's battle unit stronger (damage, armor, shield, properties), as a careful player would.
const power = (rec) => { const u = toUnit(rec); return u.weaponBase * 2 + u.armorReduction * 3 + u.shield * 2 + (u.steps * 4) + (u.critBonus ?? 0) + (u.leechPct ?? 0) * 40 + (u.poisonChance ?? 0) / 4 + (u.weaponElem ? 4 : 0) + (u.statusResistBonus ?? 0) / 5 + (u.range > 1 ? u.range : 0) * 3; };
export function autoGear(game) {
  if (process.env.NOGEAR) return;
  for (const m of game.party) for (const it of [...inv(game)]) {
    const cur = game.party.find((q) => q.id === m.id);
    if (equipCheck(cur.equip, it, cur.cls)) continue;
    const trial = { ...cur, equip: { ...(cur.equip ?? {}), [slotOf(it)]: it } };
    if (power(trial) > power(cur) + 0.5) equipItem(game, m.id, it.id);
  }
}
export function fight(game, enc, seed = 1) {
  recover(game);
  const units = W.battleUnits(game, enc);
  let { state: s } = createCombat({ tiles: mapTiles(enc.map), units, seed });
  if (enc.dark && !enc.lit) s.dark = true;
  for (let g = 0; g < 6000 && !s.over && s.round < 120; g++) for (const c of planTurn(s)) { if (s.over) break; s = applyCommand(s, c).state; }
  return s;
}

export function path(from, to, blockedGate = true, map = W.OVERWORLD) {
  const key = (x, y) => x + ',' + y, seen = new Map([[key(from.x, from.y), null]]), q = [[from.x, from.y]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to.x && y === to.y) { const out = []; let k = key(x, y); while (seen.get(k)) { out.unshift(seen.get(k).d); k = seen.get(k).from; } return out; }
    for (const [d, [dx, dy]] of Object.entries({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] })) {
      const nx = x + dx, ny = y + dy, t = W.tileAt(nx, ny, map);
      if (!t || 'mw'.includes(t) || (t === 'G' && blockedGate) || seen.has(key(nx, ny))) continue;
      seen.set(key(nx, ny), { from: key(x, y), d }); q.push([nx, ny]);
    }
  }
  return null;
}

// Walk to a place; fights random encounters; returns {arrived, wins, lost}.
export function walkTo(game, id, log = []) {
  const w = W.ensureWorld(game), map = Object.values(W.REGIONS).find((m) => m.places.some((p) => p.id === id)), place = map.places.find((p) => p.id === id);
  let wins = 0, guard = 0;
  while ((w.x !== place.at[0] || w.y !== place.at[1]) && guard++ < 400) {
    if (W.regionOf(w) !== map) { const toRegion = A_cross(game, map); if (!toRegion) return { arrived: false, wins, lost: false }; continue; }
    const p = path(w, { x: place.at[0], y: place.at[1] }, true, map);
    if (!p) return { arrived: false, wins, lost: false };
    for (const d of p) {
      const evs = W.step(game, d);
      const enc = evs.find((e) => e.type === 'encounter')?.encounter;
      if (enc) {
        const s = fight(game, enc, w.steps + 1);
        if (s.over !== 'victory') return { arrived: false, wins, lost: true };
        W.afterBattle(game, enc, s); wins++; autoShop(game); autoGear(game);
        break; // re-plan: roamers may have moved
      }
    }
  }
  return { arrived: w.x === place.at[0] && w.y === place.at[1], wins, lost: false };
}

// Pace between two tiles until the party reaches the wanted average level (fights whatever shows up).
export function grind(game, a, b, level, maxWins = 200) {
  const w = W.ensureWorld(game); let wins = 0, flip = false;
  const avg = () => game.party.reduce((s, m) => s + m.level, 0) / game.party.length;
  while (avg() < level && wins < maxWins) {
    const lvl = Math.floor(avg()); const pair = lvl < 3 ? [{ x: 5, y: 16 }, { x: 9, y: 16 }] : [a, b];
    const to = flip ? pair[0] : pair[1]; flip = !flip;
    const r = walkToTile(game, to.x, to.y); wins += r.wins;
    if (r.lost) return { ok: false, wins, lost: true };
  }
  return { ok: avg() >= level, wins };
}
export function walkToTile(game, x, y) {
  const w = W.ensureWorld(game); let wins = 0, guard = 0;
  while ((w.x !== x || w.y !== y) && guard++ < 400) {
    const p = path(w, { x, y }, true, W.regionOf(w)); if (!p) break;
    for (const d of p) {
      const evs = W.step(game, d), enc = evs.find((e) => e.type === 'encounter')?.encounter;
      if (enc) {
        const s = fight(game, enc, w.steps + 1);
        if (s.over !== 'victory') { if (process.env.DEBUG) console.error('LOST', enc.kind, enc.foes.map((f) => f.id + f.level).join(','), 'party', game.party.map((m) => m.level + ':' + (m.hp ?? 'F') + '/w' + (m.wounds ?? []).length + (m.fallen ? 'X' : '')).join(' ')); return { wins, lost: true }; }
        W.afterBattle(game, enc, s); wins++; autoShop(game); autoGear(game); break;
      }
    }
  }
  return { wins, lost: false };
}

export function clearSite(game, id) {
  let wins = 0, losses = 0; // RETRY=n lets the sim retry a lost fight n times, as a player would
  for (let guard = 0; guard < 12; guard++) {
    const e = W.enterSite(game, id);
    if (!e.ok) return { ok: false, reason: e.reason, wins };
    const s = fight(game, e.encounter, guard + 7);
    if (s.over !== 'victory') { if (++losses <= Number(process.env.RETRY ?? 0)) continue; return { ok: false, reason: 'lost', wins, lost: true, step: game.world.siteStep }; }
    const r = W.afterBattle(game, e.encounter, s); wins++; autoShop(game); autoGear(game);
    if (r.events.some((x) => x.type === 'siteCleared')) return { ok: true, wins };
  }
  return { ok: false, reason: 'too many fights', wins };
}

// Sail to an island: free and repair the ship first (the caller owns that), come home to Saltmere, then cross.
export function voyage(game, island) {
  const w = W.ensureWorld(game); let wins = 0;
  if (W.regionOf(w).island) W.sailHome(game);
  if (W.regionOf(w) !== W.REGIONS.veyrun || w.x !== W.REGIONS.veyrun.places.find((p) => p.id === 'saltmere').at[0]) { const t = walkTo(game, 'saltmere'); wins += t.wins; if (!t.arrived) return { ok: false, wins, lost: t.lost }; }
  const r = W.sail(game, island);
  if (r.ok && r.encounter) { const s = fight(game, r.encounter, 1); if (s.over !== 'victory') return { ok: false, reason: 'lost at sea', lost: true, wins }; W.afterBattle(game, r.encounter, s); wins++; }
  return { ok: r.ok, reason: r.reason, wins };
}

// Cross the gate that leads into `map` from the current region (walks there, then steps through). Only the Greenmarch-to-Veyrun bridge is needed so far.
function A_cross(game, map) {
  const w = W.ensureWorld(game), here = W.regionOf(w);
  // Breadth-first over the region graph so multi-hop trips (Greenmarch to Skyreach) pick the right first gate.
  const first = new Map([[here, null]]), q = [here];
  while (q.length) { const r = q.shift(); for (const g of r.gates.filter((x) => x.to)) { const n = W.REGIONS[g.to.region]; if (!first.has(n)) { first.set(n, first.get(r) ?? g); q.push(n); } } }
  const gate = first.get(map);
  if (!gate) return false;
  const p = path(w, { x: gate.at[0], y: gate.at[1] }, false, here); if (!p) return false;
  for (const d of p) { if (W.step(game, d).some((e) => e.type === 'region')) return true; }
  return W.regionOf(w) !== here;
}

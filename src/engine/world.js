// Overworld and game loop (M11, doc 59): walking, random and roaming encounters, towns, fight-sequence sites, gold, quest flags.
// Everything is pure data in -> events out, so the loop is testable headless. The UI turns an `encounter` event into a combat.
import { createRng } from './rng.js';
import { spawnEnemy } from './bestiary.js';
import { SKILLS } from './skills.js';
import PROMO from '../data/promotions.json' with { type: 'json' };
import WARDEN from '../data/relics.json' with { type: 'json' };
import TRAINERS from '../data/trainers.json' with { type: 'json' };
import { fieldTry, fieldLevel, bestField } from './field.js';
import { grantBreakthrough, gainXp, toUnit, finishBattle, useSkillPotion, SKILL_POTION, syncFromBattle, healRec, maxHpOf, partyStatus } from './party.js';
import { personalQuests, banterLine } from './roster.js';
import { generate } from './items.js';
import { addItem, rollDrops, luckPct, townStock, equipItem, unequip, sellItem, buyItem } from './inventory.js';
import MAP from '../data/overworld/greenmarch.json' with { type: 'json' };
import VEYRUN from '../data/overworld/veyrun.json' with { type: 'json' };
import CINDERHOLDS from '../data/overworld/cinderholds.json' with { type: 'json' };
import SKYREACH from '../data/overworld/skyreach.json' with { type: 'json' };
import ASHENMOOR from '../data/overworld/ashenmoor.json' with { type: 'json' };
import AELINDOR from '../data/overworld/aelindor.json' with { type: 'json' };
import BLACK_CAYS from '../data/overworld/black_cays.json' with { type: 'json' };
import HRIMGARD from '../data/overworld/hrimgard.json' with { type: 'json' };
import THALASSAR from '../data/overworld/thalassar.json' with { type: 'json' };
import HOLLOW from '../data/overworld/hollow_deep.json' with { type: 'json' };
import SITES from '../data/overworld/sites.json' with { type: 'json' };

export const REGIONS = { greenmarch: MAP, veyrun: VEYRUN, cinderholds: CINDERHOLDS, skyreach: SKYREACH, ashenmoor: ASHENMOOR, aelindor: AELINDOR, black_cays: BLACK_CAYS, hrimgard: HRIMGARD, thalassar: THALASSAR, hollow_deep: HOLLOW };
export const OVERWORLD = MAP, SITE_DATA = SITES;
export const regionOf = (w) => REGIONS[w?.region ?? 'greenmarch'];
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const BLOCK = new Set(['m', 'w']);
export const tileAt = (x, y, m = MAP) => m.rows[y]?.[x];
export const placeAt = (x, y, m = MAP) => m.places.find((p) => p.at[0] === x && p.at[1] === y);
// Training sinks (doc 29 section 5). Shop level gates the bigger items.
export const POTION_PRICE = { minor: 150, greater: 600, grand: 2500 };
export const POTION_SHOP_LEVEL = { minor: 1, greater: 10, grand: 20 };
export const TOME_PRICE = 400, MANUAL_PRICE = 100, TOME_XP = 300, MANUAL_XP = 200;
export const HERB_PRICE = 15, HERB_HEAL = 0.4, ATTRS = ['str', 'dex', 'int', 'wis', 'vit'];

export function newWorld(seed = 1) {
  return { x: MAP.start[0], y: MAP.start[1], gold: 50, steps: 0, sinceFight: 0, seed, rng: seed >>> 0, flags: {}, site: null, siteStep: 0, roamers: MAP.roamers.map((r) => ({ id: r.id, x: r.at[0], y: r.at[1], home: r.at, alive: true })) };
}
export function ensureWorld(game) {
  game.world ??= newWorld();
  const w = game.world;
  // A save from a build with a region this one lacks (or a hand-edited file) must not strand the party.
  if (w.region && !REGIONS[w.region]) { w.region = 'greenmarch'; w.x = MAP.start[0]; w.y = MAP.start[1]; w.site = null; }
  return w;
}
const R = (w) => { const r = createRng(w.rng); return { r, save: () => { w.rng = r.getState(); } }; };

export const zoneAt = (x, y, m = MAP) => m.zones.find((z) => x >= z.rect[0] && y >= z.rect[1] && x <= z.rect[2] && y <= z.rect[3]) ?? null;
const avgLevel = (game) => Math.max(1, Math.round(game.party.reduce((a, m) => a + m.level, 0) / game.party.length));

// Pick a weighted entry from a zone table.
function pickRow(r, table) {
  let n = r.int(1, table.reduce((a, t) => a + t.w, 0));
  for (const t of table) { n -= t.w; if (n <= 0) return t; }
  return table[0];
}
const mapFor = (x, y, m = MAP) => m.maps[tileAt(x, y, m)] ?? m.maps['.'];

export function makeEncounter(kind, foes, map, extra = {}) {
  return { kind, foes: foes.map(([id, level]) => ({ id, level })), map, canFlee: kind !== 'boss', ...extra };
}

// Move one tile. Returns events: moved, blocked, gate, encounter, enter (town or site), roamerMoved.
// Crossing a region gate: switch maps, stand on the target tile, and bring that region's roamers to life the first time.
function travel(game, to) {
  const w = ensureWorld(game);
  w.region = to.region; w.x = to.at[0]; w.y = to.at[1]; w.sinceFight = 0;
  for (const r of REGIONS[to.region].roamers ?? []) if (!w.roamers.some((q) => q.id === r.id)) w.roamers.push({ id: r.id, x: r.at[0], y: r.at[1], home: r.at, alive: true, region: to.region });
  return [{ type: 'region', region: to.region, name: REGIONS[to.region].name, x: w.x, y: w.y }];
}
// Sum a passive's numeric value over the active party's skill records (overworld effects: scouting, herbs).
export function partyPassive(game, key) {
  return (game.party ?? []).filter((m) => !m.fallen).reduce((a, m) => a + (m.skills ?? []).reduce((b, id) => b + (SKILLS[id]?.passive?.[key] ?? 0), 0), 0);
}
export function step(game, dir) {
  const w = ensureWorld(game), d = DIRS[dir], ev = [], MP = regionOf(w);
  if (!d || w.site) return [{ type: 'blocked', why: 'busy' }];
  const nx = w.x + d[0], ny = w.y + d[1], t = tileAt(nx, ny, MP);
  if (t === undefined || BLOCK.has(t)) return [{ type: 'blocked', why: t === 'w' ? 'water' : 'mountain' }];
  if (t === 'G') {
    const g = MP.gates.find((q) => q.at[0] === nx && q.at[1] === ny);
    if (g && g.needs && !w.flags[g.needs]) return [{ type: 'gate', text: g.text }];
    if (g?.to) return travel(game, g.to);
  }
  w.x = nx; w.y = ny; w.steps++; w.sinceFight++;
  if (w.steps % 2 === 0) regen(game);
  ev.push({ type: 'moved', x: nx, y: ny });
  const chest = (MP.chests ?? []).find((c) => c.at[0] === nx && c.at[1] === ny && !w.flags['chest.' + c.id]);
  if (chest) {
    const { r: cr, save: cs } = R(w); w.flags['chest.' + chest.id] = true;
    const it = generate(cr, { level: Math.max(1, avgLevel(game)), rarity: chest.rarity }); cs();
    const kept = addItem(game, it); w.gold += chest.gold;
    // Lockpick check (doc 28): a failure springs the lock's trap (10% max HP to the picker) but the chest still opens.
    const pick = fieldTry(game, 'lockpick', chest.lock ?? 8, cr);
    if (!pick.success && pick.by && fieldLevel(game.party.find((m) => m.id === pick.by), 'lockpick') < 5) game.party = game.party.map((m) => (m.id === pick.by ? { ...m, hp: Math.max(1, (m.hp ?? maxHpOf(m)) - Math.round(maxHpOf(m) * 0.1)) } : m));
    ev.push({ type: 'chest', id: chest.id, gold: chest.gold, item: kept ? game.inventory.at(-1) : null, lockpick: pick });
  }
  const place = placeAt(nx, ny, MP);
  if (place && SITES[place.id]?.type === 'town' && !(w.visited ?? []).includes(place.id)) w.visited = [...(w.visited ?? []), place.id];
  if (place) { ev.push({ type: 'enter', place: place.id, kind: SITES[place.id]?.type }); w.sinceFight = 0; for (const r of w.roamers) if (!r.alive) r.alive = true; return ev; }
  const { r, save } = R(w);
  // Roamers: chase within 3 tiles, otherwise wander near home.
  for (const m of w.roamers.filter((q) => q.alive && (q.region ?? 'greenmarch') === (w.region ?? 'greenmarch'))) {
    const dx = w.x - m.x, dy = w.y - m.y, near = Math.abs(dx) + Math.abs(dy) <= 3;
    let mx = 0, my = 0;
    if (near) { if (Math.abs(dx) >= Math.abs(dy)) mx = Math.sign(dx); else my = Math.sign(dy); }
    else if (r.chance(40)) { const o = r.pick(Object.values(DIRS)); mx = o[0]; my = o[1]; }
    const px = m.x + mx, py = m.y + my, pt = tileAt(px, py, MP);
    if (pt && !BLOCK.has(pt) && pt !== 'T' && pt !== 'D' && pt !== 'G' && Math.abs(px - m.home[0]) + Math.abs(py - m.home[1]) <= (near ? 8 : 4)) { m.x = px; m.y = py; }
    if (m.x === w.x && m.y === w.y) {
      const def = MP.roamers.find((q) => q.id === m.id), L = r.int(def.level[0], def.level[1]);
      save();
      return [...ev, { type: 'encounter', encounter: makeEncounter('roamer', def.enemies.map((id) => [id, L]), mapFor(w.x, w.y, MP), { roamer: m.id }) }];
    }
  }
  // Random encounters (not on the first steps after a fight, not on towns).
  const zone = zoneAt(nx, ny, MP), rate = MP.rates[t] ?? 5;
  if (zone && w.sinceFight > 3 && r.chance(Math.max(0, rate * (1 + partyPassive(game, 'encounterPct') / 100) * ((w.region ?? 'greenmarch') === 'veyrun' && hasWarden(game, 'chalice') ? 0.75 : 1)))) {
    const row = pickRow(r, zone.table), L = r.int(row.level[0], row.level[1]);
    w.sinceFight = 0; save();
    return [...ev, { type: 'encounter', encounter: makeEncounter('random', row.enemies.map((id) => [id, L]), mapFor(nx, ny, MP), { zone: zone.id }) }];
  }
  // Banter: a companion occasionally speaks while you walk (not too often).
  if ((w.steps - (w.lastBanter ?? -999)) >= 80 && r.chance(3)) { const b = banterLine(game, r); if (b) { w.lastBanter = w.steps; ev.push({ type: 'banter', ...b }); } }
  save();
  return ev;
}

// Sites: towns offer services, sites are sequences of fights (doc 48 section 3 simplified to a fight list).
export function siteInfo(id) { return SITES[id] ?? null; }

export function enterSite(game, id) {
  const w = ensureWorld(game), s = SITES[id];
  if (!s || s.type !== 'site') return { ok: false, reason: 'no such site' };
  if (s.requires && !w.flags[s.requires]) return { ok: false, reason: s.requiresText ?? 'locked' };
  if (w.flags[s.done]) return { ok: false, reason: `${s.name} is already cleared.` };
  if (w.site !== id) { w.site = id; w.siteStep = 0; }
  return { ok: true, encounter: siteEncounter(w, id) };
}
export function siteEncounter(w, id) {
  const s = SITES[id], f = s.fights[w.siteStep];
  return f ? makeEncounter(f.boss ? 'boss' : 'site', f.enemies.map((e) => [e, f.level]), s.map, { site: id, step: w.siteStep, of: s.fights.length, relics: f.boss ? Object.keys(WARDEN).filter((k) => w.flags[WARDEN[k].flag]) : [], dark: !!s.dark && w.siteStep < s.fights.length - 1, lit: !!w.flags[WARDEN.emberbrand.flag] }) : null;
}
export function leaveSite(game) { const w = ensureWorld(game); w.site = null; w.siteStep = 0; }

// ---- The ship (doc 44 section 4, doc 43): free the Dawnrider, repair it at Saltmere, sail by sea chart ----
export const SHIP_REPAIR = 800;
// Island -> the flag that hands over its sea chart, and its dock town. Order is suggested, not forced.
export const CHARTS = {
  aelindor: { name: 'Starlit Chart', needs: 'ship.repaired' },
  black_cays: { name: "Smuggler's Chart", needs: 'archivist.dead' },
  hrimgard: { name: 'Ice Compass', needs: 'redtide.dead' },
  thalassar: { name: 'Pearl of Breath', needs: 'redtide.dead' },
};
export const repairShip = (game) => {
  const w = ensureWorld(game);
  if (!w.flags['ship.freed']) return { ok: false, reason: 'You have no ship to repair.' };
  if (w.flags['ship.repaired']) return { ok: false, reason: 'The Dawnrider is already seaworthy.' };
  if (w.gold < SHIP_REPAIR) return { ok: false, reason: 'not enough gold' };
  w.gold -= SHIP_REPAIR; w.flags['ship.repaired'] = true; return { ok: true };
};
export const isDock = (townId) => !!SITES[townId]?.dock || townId === 'saltmere';
// Islands the party can sail to right now.
export const sailTargets = (game) => Object.entries(CHARTS).filter(([, c]) => ensureWorld(game).flags[c.needs]).map(([id, c]) => ({ id, name: REGIONS[id].name, chart: c.name }));
export function sail(game, island) {
  const w = ensureWorld(game), c = CHARTS[island], reg = REGIONS[island];
  if (!w.flags['ship.repaired']) return { ok: false, reason: 'The Dawnrider is not seaworthy.' };
  if (!c || !reg) return { ok: false, reason: 'no such island' };
  if (!w.flags[c.needs]) return { ok: false, reason: `You lack the ${c.name}.` };
  if (w.site) return { ok: false, reason: 'Not from inside a site.' };
  const here = (w.region ?? 'greenmarch');
  const atDock = regionOf(w).places.some((p) => p.at[0] === w.x && p.at[1] === w.y && isDock(p.id)) || (here === island);
  if (!atDock) return { ok: false, reason: 'Board the ship from a harbor town.' };
  w.region = island; w.x = reg.dock[0]; w.y = reg.dock[1]; w.sinceFight = 0;
  for (const r of reg.roamers ?? []) if (!w.roamers.some((q) => q.id === r.id)) w.roamers.push({ id: r.id, x: r.at[0], y: r.at[1], home: r.at, alive: true, region: island });
  return { ok: true, region: island, encounter: seaEncounter(game, island) };
}
// Sea encounters (task #75): most voyages meet something on the way. Fought on the ship deck; sea fights pay 50% extra gold
// and sometimes a Phoenix Feather. The party is already bound for the island, so a lost fight reloads the last save.
export const SEA_FOES = {
  aelindor: [['naga_sorceress', 'marsh_serpent', 'marsh_serpent'], ['sea_hag', 'drowned_dead', 'drowned_dead']],
  black_cays: [['ghost_pirate', 'ghost_pirate', 'drowned_dead'], ['ghost_pirate', 'sea_hag', 'drowned_dead']],
  hrimgard: [['sea_hag', 'drowned_dead', 'drowned_dead', 'marsh_serpent'], ['naga_sorceress', 'sea_hag']],
  thalassar: [['naga_sorceress', 'naga_sorceress', 'marsh_serpent'], ['sea_hag', 'naga_sorceress', 'drowned_dead']],
};
export function seaEncounter(game, island) {
  const w = ensureWorld(game), { r, save } = R(w);
  const roll = r.chance(70), row = r.pick(SEA_FOES[island] ?? SEA_FOES.aelindor); save();
  if (!roll) return null;
  return makeEncounter('sea', row.map((id) => [id, Math.max(1, avgLevel(game) - 1)]), '21_ship_deck.json', { sea: true, island });
}
// Sail home to Saltmere from any dock.
export function sailHome(game) {
  const w = ensureWorld(game), p = VEYRUN.places.find((q) => q.id === 'saltmere');
  if (!w.flags['ship.repaired']) return { ok: false, reason: 'The Dawnrider is not seaworthy.' };
  w.region = 'veyrun'; w.x = p.at[0]; w.y = p.at[1]; w.sinceFight = 0; return { ok: true };
}

// ---- The Hollow Deep and the ending (doc 43, doc 44 section 9) ----
export const canDescend = (game) => { const w = ensureWorld(game); return !!w.flags['ashen.key'] && wardensHeld(game).length === 5; };
export function descend(game) {
  const w = ensureWorld(game);
  if (!canDescend(game)) return { ok: false, reason: w.flags['ashen.key'] ? 'The seal needs all five Warden relics.' : 'The seal will not open. You need the Ashen Key and all five Warden relics.' };
  w.region = 'hollow_deep'; w.x = HOLLOW.dock[0]; w.y = HOLLOW.dock[1]; w.sinceFight = 0;
  for (const r of HOLLOW.roamers ?? []) if (!w.roamers.some((q) => q.id === r.id)) w.roamers.push({ id: r.id, x: r.at[0], y: r.at[1], home: r.at, alive: true, region: 'hollow_deep' });
  return { ok: true };
}
export function ascend(game) {
  const w = ensureWorld(game), p = MAP.places.find((q) => q.id === 'hearthmoor');
  w.region = 'greenmarch'; w.x = p.at[0]; w.y = p.at[1]; w.sinceFight = 0; return { ok: true };
}
// What changed, region by region, shown after Vorzhaal falls.
export function epilogue(game) {
  const f = ensureWorld(game).flags, out = ['Vorzhaal the Wyrm Sovereign is conquered, and the Hollow Deep falls silent.'];
  if (f['gravelmaw.dead']) out.push('Greenmarch: the roots hold, and Hearthmoor rebuilds its well.');
  if (f['maelthra.dead']) out.push('Veyrun Delta: the tide returns to its banks; Saltmere ships sail again.');
  if (f['ignarax.dead']) out.push('Cinderholds: the forges of Karak Dun burn for bread and plowshares.');
  if (f['skathrel.dead']) out.push('Skyreach: the Wildkin ride the storms by choice.');
  if (f['nyxiel.dead']) out.push('Ashenmoor: the lamps of Vigil End burn through the night, and no one is afraid.');
  if (f['redtide.dead']) out.push('The Black Cays: the Pirate Queen toasts a captain who sleeps at last.');
  if (f['frostmaw.dead']) out.push('Hrimgard: giants and dwarves share the last forge.');
  out.push("The Leader of the Wardens' line leads the party home. The story is yours to continue.");
  return out;
}

// ---- Class promotion (doc 19): level 15, a hall in the right town, a trial fight, a fee, then one of two paths ----
export const promotionFee = (rec) => PROMO.feePerLevel * rec.level;
export const pathsFor = (cls) => Object.entries(PROMO.paths).filter(([, p]) => p.cls === cls).map(([id, p]) => ({ id, ...p }));
export const hallClasses = (town) => PROMO.halls[town] ?? [];
export function promotionStatus(game, memberId, town) {
  const m = game.party.find((q) => q.id === memberId), w = ensureWorld(game);
  if (!m) return { ok: false, reason: 'no such member' };
  if (m.promo) return { ok: false, reason: `${m.name} has already become a ${PROMO.paths[m.promo].name}.` };
  if (!hallClasses(town).includes(m.cls)) return { ok: false, reason: 'No hall for that class here.' };
  if (m.level < PROMO.level) return { ok: false, reason: `${m.name} must reach level ${PROMO.level}.` };
  return { ok: true, trialDone: !!w.flags['promoTrial.' + memberId], fee: promotionFee(m) };
}
const TRIAL_DARK = new Set(['rogue', 'cleric', 'ranger', 'bard']), TRIAL_PLAIN = new Set(['mage', 'spellblade']); // caster-heavy trials are already brutal (D5)
export function startPromotionTrial(game, memberId, town) {
  const st = promotionStatus(game, memberId, town); if (!st.ok) return st;
  const m = game.party.find((q) => q.id === memberId), L = Math.max(avgLevel(game), m.level) + 1;
  // Trial twists (D2): casters and ranged classes fight in the dark; melee classes face one extra challenger.
  const foes = PROMO.trialFoes[m.cls].map((f) => [f, L]), dark = TRIAL_DARK.has(m.cls);
  const plain = TRIAL_PLAIN.has(m.cls);
  if (!dark && !plain) foes.push([PROMO.trialFoes[m.cls][PROMO.trialFoes[m.cls].length - 1], Math.max(1, L - 2)]);
  return { ok: true, encounter: makeEncounter('trial', foes, MAP.maps['.'], { promoTrial: memberId, canFlee: false, dark, lit: false, twist: dark ? 'Trial of Shadows: the hall is dark. You see only a few tiles, and distant foes are hard to hit.' : plain ? null : 'Trial of Challengers: one more opponent joins the ring.' }) };
}
export function promote(game, memberId, pathId, town) {
  const st = promotionStatus(game, memberId, town), w = ensureWorld(game);
  if (!st.ok) return st;
  const m = game.party.find((q) => q.id === memberId), p = PROMO.paths[pathId];
  if (!p || p.cls !== m.cls) return { ok: false, reason: 'not a path for this class' };
  if (!st.trialDone) return { ok: false, reason: 'Pass the promotion trial first.' };
  if (w.gold < st.fee) return { ok: false, reason: 'not enough gold' };
  w.gold -= st.fee;
  game.party = game.party.map((q) => (q.id === memberId ? { ...q, promo: pathId, skills: [...q.skills, p.sig] } : q));
  return { ok: true, path: p };
}

// ---- Breakthroughs (doc 29): stones, trainer trials, one stone per region in the shop ----------------------
export const STONE_PRICE = 1500;
const addStone = (w, family) => { w.stones = { ...(w.stones ?? {}), [family]: (w.stones?.[family] ?? 0) + 1 }; };
export const STONES = TRAINERS.stones;
export const trainersIn = (town) => Object.entries(TRAINERS.trainers).filter(([, t]) => t.town === town).map(([id, t]) => ({ id, ...t, done: false }));
export function startTrial(game, id) {
  const w = ensureWorld(game), t = TRAINERS.trainers[id];
  if (!t) return { ok: false, reason: 'no such trainer' };
  if (w.flags['trial.' + id]) return { ok: false, reason: `${t.name} has nothing more to teach you.` };
  const L = avgLevel(game) + 1;
  return { ok: true, encounter: makeEncounter('trial', t.foes.map((f) => [f, L]), MAP.maps['.'], { trial: id, canFlee: false }) };
}
export function buyStone(game, family) {
  const w = ensureWorld(game), key = 'stoneShop.' + (w.region ?? 'greenmarch');
  if (!TRAINERS.stones[family]) return { ok: false, reason: 'unknown stone' };
  if (w.flags[key]) return { ok: false, reason: 'The merchant has sold the only stone this region.' };
  if (w.gold < STONE_PRICE) return { ok: false, reason: 'not enough gold' };
  w.gold -= STONE_PRICE; w.flags[key] = true; addStone(w, family); return { ok: true };
}
// Spend a stone on one skill of its family that the member has at level 15.
export function useStone(game, family, memberId, skill) {
  const w = ensureWorld(game), st = TRAINERS.stones[family], m = game.party.find((q) => q.id === memberId);
  if (!st || !(w.stones?.[family] > 0)) return { ok: false, reason: 'no such stone' };
  if (!m || !st.skills.includes(skill)) return { ok: false, reason: `${st.name} does not work for that skill` };
  const g = grantBreakthrough(m, skill);
  if (!g.ok) return g;
  w.stones[family]--; game.party = game.party.map((q) => (q.id === memberId ? g.rec : q));
  return { ok: true };
}
// New Game Plus (task #80): each loop lifts ordinary foes by 10 levels (cap 30) and thickens bosses.
export const foesFor = (enc, ng = 0) => enc.foes.map((f, i) => {
  const boss = enc.kind === 'boss';
  const u = spawnEnemy(f.id, { uid: 'e' + i, level: boss ? f.level : Math.min(30, f.level + 10 * ng), relics: enc.relics ?? [] });
  if (ng && (boss || u.boss)) { u.hp = u.maxHp = Math.round(u.maxHp * (1 + 0.4 * ng)); u.weaponBase = Math.round(u.weaponBase * (1 + 0.2 * ng)); }
  return u;
});
export const battleUnits = (game, enc) => [...game.party.map((m, i) => ({ ...toUnit(m, { glyph: m.name[0].toUpperCase() }), ...(i === 0 ? { leader: true } : {}) })), ...foesFor(enc, game.world?.ng ?? 0)];
export const canNewGamePlus = (game) => !!ensureWorld(game).flags['game.won'];
// Restart the world keeping the party, gear, skills, gold and stones. Story flags, relics and cleared sites reset.
export function newGamePlus(game) {
  if (!canNewGamePlus(game)) return { ok: false, reason: 'Finish the game first.' };
  const old = game.world, w = newWorld((old.seed ?? 1) + 1);
  w.ng = (old.ng ?? 0) + 1; w.gold = old.gold; w.stones = { ...(old.stones ?? {}) }; w.herbs = old.herbs ?? 0;
  game.world = w;
  game.party = game.party.map((m) => ({ ...healRec(m, 'full') }));
  return { ok: true, ng: w.ng };
}
export const encounterGold = (enc) => enc.foes.reduce((a, f) => a + Math.round(2 + f.level * 1.5), 0);

// Called after a won battle. Applies XP (finishBattle), gold, roamer removal and site progress. Returns {game, events}.
export function afterBattle(game, enc, state) {
  const w = ensureWorld(game), events = [];
  const r = finishBattle(game.party, state);
  game.party = r.party;
  // Reserve members earn half the share (W37) so recruits do not fall behind.
  game.reserve = (game.reserve ?? []).map((m) => (m.fallen ? m : gainXp(m, Math.round(r.share / 2)).rec));
  events.push({ type: 'xp', share: r.share, events: r.events });
  const gold = Math.round(encounterGold(enc) * (1 + luckPct(game) / 100)); w.gold += gold; events.push({ type: 'gold', amount: gold });
  if (enc.roamer) { const m = w.roamers.find((q) => q.id === enc.roamer); if (m) m.alive = false; }
  if (enc.site) {
    const s = SITES[enc.site];
    w.siteStep++;
    if (w.siteStep >= s.fights.length) {
      w.flags[s.done] = true; w.flags[s.done.split('.')[0] + '.cleared'] = true;
      if (s.grant) w.flags[s.grant] = true;
      w.gold += s.gold; w.site = null; w.siteStep = 0;
      events.push({ type: 'siteCleared', site: enc.site, gold: s.gold, grant: s.grant });
      if (enc.site === 'vorzhaal_throne') events.push({ type: 'ending', lines: epilogue(game) });
    } else events.push({ type: 'siteProgress', site: enc.site, step: w.siteStep, of: s.fights.length });
  }
  if (enc.sea) {
    const bonus = Math.round(gold * 0.5); w.gold += bonus; events.push({ type: 'gold', amount: bonus });
    const { r, save } = R(w); if (r.chance(15)) { w.relics = { ...(w.relics ?? {}), feather: (w.relics?.feather ?? 0) + 1 }; events.push({ type: 'relic', kind: 'feather' }); } save();
  }
  if (enc.promoTrial) { w.flags['promoTrial.' + enc.promoTrial] = true; events.push({ type: 'promoTrialWon', member: enc.promoTrial }); }
  if (enc.trial) {
    const tr = TRAINERS.trainers[enc.trial];
    if (tr && !w.flags['trial.' + enc.trial]) { w.flags['trial.' + enc.trial] = true; addStone(w, tr.family); events.push({ type: 'stone', family: tr.family, why: 'trial' }); }
  }
  if (enc.kind === 'boss' && enc.site && !w.flags['stone.' + enc.site]) {
    w.flags['stone.' + enc.site] = true;
    const fams = Object.keys(TRAINERS.stones), fam = fams[[...enc.site].reduce((a, c) => a + c.charCodeAt(0), 0) % fams.length];
    addStone(w, fam); events.push({ type: 'stone', family: fam, why: 'boss' });
  }
  if (enc.kind === 'boss') { w.relics = { ...(w.relics ?? {}), feather: (w.relics?.feather ?? 0) + 1 }; events.push({ type: 'relic', kind: 'feather' }); }
  const lootRng = R(w);
  const cleared = events.some((e) => e.type === 'siteCleared');
  const drops = rollDrops(game, enc, lootRng.r, { cleared }); lootRng.save();
  if (drops.length) events.push({ type: 'loot', items: drops });
  return { game, events };
}
export { townStock, equipItem, unequip, sellItem, buyItem };

// Fleeing: 70% (not from bosses). Failure just means the fight goes on.
// `state` is the live battle: on a successful escape HP/MP are kept and Downed members become Fallen (D28).
export function flee(game, enc, state = null) {
  const w = ensureWorld(game);
  if (!enc.canFlee) return { ok: false, reason: 'No retreat!' };
  const { r, save } = R(w), ok = r.chance(70); save();
  if (ok && state) game.party = syncFromBattle(game.party, state, { fled: true });
  if (ok && enc.site) leaveSite(game);
  return { ok, reason: ok ? null : 'Could not get away!' };
}

// Town services.
// Inn: full HP and MP, cures every Wound, costs inn x average level. Fallen members stay Fallen (temple only).
export const innCost = (game, id) => (SITES[id]?.inn ?? 0) * (SITES[id]?.inn ? avgLevel(game) : 0);
export function rest(game, id) {
  const w = ensureWorld(game), s = SITES[id];
  if (s?.type !== 'town') return { ok: false, reason: 'no inn here' };
  const cost = innCost(game, id);
  if (w.gold < cost) return { ok: false, reason: 'not enough gold' };
  w.gold -= cost; w.lastInn = id; w.hornUsed = false;
  game.party = game.party.map((m) => ({ ...healRec(m, 'full'), wounds: m.fallen ? m.wounds : [] }));
  game.reserve = (game.reserve ?? []).map((m) => ({ ...healRec(m, 'full'), wounds: m.fallen ? m.wounds : [] }));
  return { ok: true, cost };
}
// Camping (doc 28 section 2): anywhere in the open. Restores HP and MP (Wounds stay), may be ambushed
// (15% - 0.5 x best Search level + terrain, 3-40%, +5% per consecutive camp without moving), and Forage may find herbs.
const CAMP_TERRAIN = { '.': 5, T: 0, '~': 10, ',': 10, '^': 10 };
export function camp(game) {
  const w = ensureWorld(game), MP = regionOf(w);
  if (w.site || placeAt(w.x, w.y, MP)) return { ok: false, reason: 'cannot camp in a town or site' };
  const t = tileAt(w.x, w.y, MP);
  w.hornUsed = false;
  w.campsHere = w.campX === w.x && w.campY === w.y ? (w.campsHere ?? 0) + 1 : 0; w.campX = w.x; w.campY = w.y;
  game.party = game.party.map((m) => ({ ...healRec(m, 'full') }));
  const { r, save } = R(w);
  const search = bestField(game, 'search').level;
  const ambush = r.chance(Math.max(3, Math.min(40, 15 - 0.5 * search + (CAMP_TERRAIN[t] ?? 0) + 5 * w.campsHere)));
  const fg = fieldTry(game, 'forage', 8, r);
  let herbs = 0;
  if (fg.success) { { const fl = fieldLevel(bestField(game, 'forage').rec, 'forage'); herbs = r.int(fl >= 10 ? 2 : 1, 1 + Math.floor(fl / 5)); } w.herbs = (w.herbs ?? 0) + herbs; }
  save();
  const out = { ok: true, ambush, herbs };
  const zone = zoneAt(w.x, w.y, MP);
  if (ambush && zone) {
    const row = pickRow(r, zone.table), L = r.int(row.level[0], row.level[1]); save();
    out.encounter = makeEncounter('random', row.enemies.map((id) => [id, L]), mapFor(w.x, w.y, MP), { zone: zone.id, ambush: true });
  }
  return out;
}
// Temple (doc 01 3.9, doc 16): raises a Fallen member at half HP with one Wound (max 3), 100 gold x level.
export const templeCost = (rec) => 100 * rec.level;
export function templeRevive(game, id, memberId) {
  const w = ensureWorld(game), s = SITES[id], m = game.party.find((q) => q.id === memberId);
  if (!s?.temple) return { ok: false, reason: 'no temple here' };
  if (!m?.fallen) return { ok: false, reason: 'not Fallen' };
  if (w.gold < templeCost(m)) return { ok: false, reason: 'not enough gold' };
  const { r, save } = R(w); w.gold -= templeCost(m);
  const wounds = [...(m.wounds ?? [])]; if (wounds.length < 3) wounds.push(r.pick(ATTRS)); save();
  const up = { ...m, fallen: false, wounds, hp: null, mp: null };
  up.hp = Math.max(1, Math.round(maxHpOf(up) * 0.5));
  game.party = game.party.map((q) => q.id === memberId ? up : q);
  return { ok: true, cost: templeCost(m) };
}
// Restore: temple cures all Wounds on one member for 50 gold x level.
export function templeRestore(game, id, memberId) {
  const w = ensureWorld(game), s = SITES[id], m = game.party.find((q) => q.id === memberId);
  if (!s?.temple || !m || m.fallen || !(m.wounds ?? []).length) return { ok: false, reason: 'nothing to restore' };
  const c = 50 * m.level; if (w.gold < c) return { ok: false, reason: 'not enough gold' };
  w.gold -= c; game.party = game.party.map((q) => q.id === memberId ? { ...q, wounds: [] } : q);
  return { ok: true, cost: c };
}
// Herbs: cheap field healing (the safety net, doc 16). 40% of max HP, not for the Fallen.
export function buyHerb(game, n = 1) { const w = ensureWorld(game); if (w.gold < HERB_PRICE * n) return { ok: false, reason: 'not enough gold' }; w.gold -= HERB_PRICE * n; w.herbs = (w.herbs ?? 0) + n; return { ok: true }; }
export function useHerb(game, memberId) {
  const w = ensureWorld(game), m = game.party.find((q) => q.id === memberId);
  if (!(w.herbs > 0)) return { ok: false, reason: 'no herbs' };
  if (!m || m.fallen) return { ok: false, reason: 'cannot heal' };
  w.herbs--; const herb = HERB_HEAL * (1 + partyPassive(game, 'herbPct') / 100);
  game.party = game.party.map((q) => q.id === memberId ? healRec(q, herb) : q);
  return { ok: true };
}
// Revive items (D71): Soul Candle raises a Fallen member at 50% HP with a Wound; Phoenix Feather does the same
// with no Wound (boss reward only); Angel's Tear cures every Wound on one member. Candle and Tear are sold in shops.
export const RELIC_PRICE = { candle: 250, tear: 150 };
export function buyRelic(game, kind) {
  const w = ensureWorld(game), c = RELIC_PRICE[kind];
  if (!c) return { ok: false, reason: 'not for sale' };
  if (w.gold < c) return { ok: false, reason: 'not enough gold' };
  w.gold -= c; w.relics = { ...(w.relics ?? {}), [kind]: (w.relics?.[kind] ?? 0) + 1 }; return { ok: true };
}
export function useRelic(game, kind, memberId) {
  const w = ensureWorld(game), m = game.party.find((q) => q.id === memberId);
  if (!m || !(w.relics?.[kind] > 0)) return { ok: false, reason: 'cannot use' };
  let up;
  if (kind === 'tear') { if (m.fallen || !(m.wounds ?? []).length) return { ok: false, reason: 'no wounds to cure' }; up = { ...m, wounds: [] }; }
  else if (kind === 'candle' || kind === 'feather') {
    if (!m.fallen) return { ok: false, reason: 'not Fallen' };
    const wounds = [...(m.wounds ?? [])];
    if (kind === 'candle' && wounds.length < 3) { const { r, save } = R(w); wounds.push(r.pick(ATTRS)); save(); }
    up = { ...m, fallen: false, wounds, hp: null, mp: null };
    up.hp = Math.max(1, Math.round(maxHpOf(up) * 0.5));
  } else return { ok: false, reason: 'unknown item' };
  w.relics = { ...w.relics, [kind]: w.relics[kind] - 1 };
  game.party = game.party.map((q) => q.id === memberId ? up : q);
  return { ok: true };
}
// Slow walking recovery: 1% of max HP every second step for each member who is standing (no fatigue system, D-rule).
function regen(game) { game.party = game.party.map((m) => (m.fallen || m.hp == null) ? m : healRec(m, 0.01)); }
export const status = (game) => partyStatus(game.party);
export const partyLost = (game) => game.party.every((m) => m.fallen || (m.hp ?? 1) <= 0);
export function buyPotion(game, memberId, skill, size) {
  const w = ensureWorld(game), price = POTION_PRICE[size];
  if (!price || !SKILL_POTION[size]) return { ok: false, reason: 'unknown potion' };
  if (w.gold < price) return { ok: false, reason: 'not enough gold' };
  const m = game.party.find((q) => q.id === memberId);
  if (!m || !m.skills.includes(skill) && !(m.skillLv?.[skill])) return { ok: false, reason: 'skill not owned' };
  const g = useSkillPotion(m, skill, size);
  w.gold -= price; game.party = game.party.map((q) => q.id === memberId ? g.rec : q);
  return { ok: true, events: g.events };
}
// Training Tome: +300 weapon-mastery XP for the weapon the member wields. Field Manual: +200 XP to a field skill.
export function buyTome(game, memberId) {
  const w = ensureWorld(game), m = game.party.find((q) => q.id === memberId);
  if (!m) return { ok: false, reason: 'no such member' };
  if (w.gold < TOME_PRICE) return { ok: false, reason: 'not enough gold' };
  const wp = toUnit(m).weapon;
  w.gold -= TOME_PRICE; game.party = game.party.map((q) => (q.id === memberId ? { ...q, mastery: { ...(q.mastery ?? {}), [wp]: (q.mastery?.[wp] ?? 0) + TOME_XP } } : q));
  return { ok: true, weapon: wp };
}
export function buyManual(game, memberId, skill) {
  const w = ensureWorld(game), m = game.party.find((q) => q.id === memberId);
  if (!m || !['search', 'lockpick', 'persuade', 'forage'].includes(skill)) return { ok: false, reason: 'unknown field skill' };
  if (w.gold < MANUAL_PRICE) return { ok: false, reason: 'not enough gold' };
  w.gold -= MANUAL_PRICE; game.party = game.party.map((q) => (q.id === memberId ? { ...q, field: { ...(q.field ?? {}), [skill]: (q.field?.[skill] ?? 0) + MANUAL_XP } } : q));
  return { ok: true };
}
export function turnInQuests(game, id) {
  const w = ensureWorld(game), out = [];
  for (const q of SITES[id]?.quests ?? []) if (!w.flags[q.flag] && w.flags[q.needs]) { w.flags[q.flag] = true; w.gold += q.gold; out.push({ id: q.id, gold: q.gold }); }
  const g = { value: w.gold };
  for (const p of personalQuests(game, { flags: w.flags, gold: g, inTown: SITES[id]?.type === 'town' })) out.push({ id: p.companion + ' quest', gold: 0, personal: p.text });
  w.gold = g.value;
  return out;
}

// Hidden chests (doc 67): invisible unless an active, standing Sera has finished her quest; then any unopened chest within 4 tiles shows.
// The five Warden relics (doc 41/44), earned by beating each Wyrm General. Overworld perks are small and flavorful.
export const WARDEN_RELICS = WARDEN;
export const hasWarden = (game, id) => !!ensureWorld(game).flags[WARDEN[id]?.flag];
export const wardensHeld = (game) => Object.keys(WARDEN).filter((id) => hasWarden(game, id));
export function visibleChests(game) {
  const w = ensureWorld(game);
  const sera = game.party.some((m) => m.companion === 'sera' && m.upgraded && !m.fallen);
  const sl = bestField(game, 'search').level, reach = Math.max(sl >= 10 ? 2 : 0, sera ? 4 : 0, hasWarden(game, 'lantern') ? 3 : 0, hasWarden(game, 'aegis') && (w.region ?? 'greenmarch') === 'greenmarch' ? 8 : 0);
  if (!reach) return [];
  return (regionOf(w).chests ?? []).filter((c) => !w.flags['chest.' + c.id] && Math.abs(c.at[0] - w.x) + Math.abs(c.at[1] - w.y) <= reach);
}
// Stormcaller's Horn: fast travel to any visited town, once per rest (inn or camp).
export function fastTravel(game, townId) {
  const w = ensureWorld(game), s = SITES[townId];
  if (!hasWarden(game, 'horn')) return { ok: false, reason: 'You have no way to travel by wind.' };
  if (w.hornUsed) return { ok: false, reason: 'The Horn has sounded already; rest first.' };
  if (w.site) return { ok: false, reason: 'Not from inside a site.' };
  if (s?.type !== 'town' || !(w.visited ?? []).includes(townId)) return { ok: false, reason: 'You have not been there.' };
  for (const [rid, reg] of Object.entries(REGIONS)) {
    const p = reg.places.find((q) => q.id === townId);
    if (p) { w.region = rid; w.x = p.at[0]; w.y = p.at[1]; w.sinceFight = 0; w.hornUsed = true; return { ok: true, region: rid }; }
  }
  return { ok: false, reason: 'unknown town' };
}
export const visitedTowns = (game) => (ensureWorld(game).visited ?? []).filter((id) => SITES[id]?.type === 'town');

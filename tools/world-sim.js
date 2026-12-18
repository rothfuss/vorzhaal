// Plays the whole Greenmarch slice headless: Barrow -> Whisperwood -> Mossgrave -> Roost (Gravelmaw). Env: N runs, PARTY.
import * as A from '../src/engine/autoplay.js';
import * as W from '../src/engine/world.js';
import { gainXp, xpToNext } from '../src/engine/party.js';
const N = Number(process.env.N ?? 5), CLS = process.env.PARTY?.split(',');
let done = 0;
for (let i = 0; i < N; i++) {
  const g = A.newParty(CLS); g.world = W.newWorld(i + 1); A.autoShop(g);
  let fights = 0, ok = true, why = '';
  // FROM=3|4|5 skips the earlier acts: their flags are set, the party starts at a typical level and stands in that region.
  const FROM = Number(process.env.FROM ?? 0);
  const SKIPPED = { 3: ['hollow_barrow', 'whisperwood', 'mossgrave', 'gravelmaws_roost', 'sunken_chapel', 'fenwick_undercellars', 'serpents_reach', 'maelthras_lagoon'], 4: ['karak_siege', 'magma_caverns', 'ember_spire'], 5: ['elowens_tower', 'thunder_cairns', 'skathrels_perch'], 6: ['aldrics_cathedral', 'moor_barrows', 'nyxiels_hollow'], 7: ['drownlight_harbor', 'star_library', 'withered_grove', 'sunken_armory', 'skull_rock_maw', 'glacier_halls', 'wyrmrest_barrow', 'sunken_forum', 'cinder_reliquary'] };
  const START = { 3: ['cinderholds', 6], 4: ['skyreach', 9], 5: ['ashenmoor', 12], 6: ['ashenmoor', 15], 7: ['hollow_deep', 26] };
  if (FROM) {
    for (const a of [3, 4, 5, 6, 7].filter((x) => x <= FROM)) for (const id of SKIPPED[a]) { const s = W.siteInfo(id); g.world.flags[s.done] = true; if (s.grant) g.world.flags[s.grant] = true; }
    if (FROM === 7) g.world.flags['ship.repaired'] = true;
    g.world.flags['bridge.open'] = g.world.flags['delta.free'] = true;
    g.party = g.party.map((m) => { let r = m; while (r.level < START[FROM][1]) r = gainXp(r, xpToNext(r.level)).rec; return r; });
    A.autoShop(g); A.autoGear(g); g.world.region = START[FROM][0]; g.world.x = 2; g.world.y = 12; g.world.gold = 1500;
    if (FROM === 7) { g.world.flags['ashen.key'] = true; for (const f of ['gravelmaw.dead', 'maelthra.dead', 'ignarax.dead', 'skathrel.dead', 'nyxiel.dead']) g.world.flags[f] = true; }
  }
  const NEED = { hollow_barrow: 1, whisperwood: 3, mossgrave: 4, gravelmaws_roost: 4, sunken_chapel: 4, fenwick_undercellars: 5, serpents_reach: 6, maelthras_lagoon: 6,
    drownlight_harbor: 15, star_library: 18, withered_grove: 16, sunken_armory: 18, skull_rock_maw: 20, glacier_halls: 21, wyrmrest_barrow: 22, sunken_forum: 23, cinder_reliquary: 24, ashen_descent: 26, hollow_sea: 28, vorzhaal_throne: 30,
    karak_siege: 6, magma_caverns: 7, ember_spire: 9, elowens_tower: 10, thunder_cairns: 11, skathrels_perch: 12, aldrics_cathedral: 13, moor_barrows: 14, nyxiels_hollow: 15 };
  const VEYS = ['sunken_chapel', 'fenwick_undercellars', 'serpents_reach', 'maelthras_lagoon'];
  const ACTS = { 3: ['karak_siege', 'magma_caverns', 'ember_spire'], 4: ['elowens_tower', 'thunder_cairns', 'skathrels_perch'], 5: ['aldrics_cathedral', 'moor_barrows', 'nyxiels_hollow'], 6: ['drownlight_harbor', 'star_library', 'withered_grove', 'sunken_armory', 'skull_rock_maw', 'glacier_halls', 'wyrmrest_barrow', 'sunken_forum', 'cinder_reliquary'], 7: ['ashen_descent', 'hollow_sea', 'vorzhaal_throne'] };
  // ACT=3|4|5 plays everything up to and including that act; VEY=1 plays through Veyrun.
  const act = Number(process.env.ACT ?? 0);
  const IDS = ['hollow_barrow', 'whisperwood', 'mossgrave', 'gravelmaws_roost', ...(process.env.VEY || act ? VEYS : []), ...[3, 4, 5, 6, 7].filter((a) => a <= act).flatMap((a) => ACTS[a])];
  for (const id of IDS.filter((x) => !FROM || ![3, 4, 5, 6, 7].filter((a) => a <= FROM).some((a) => SKIPPED[a].includes(x)))) {
    const vey = NEED[id] >= 5, home = Object.entries(W.REGIONS).find(([, m]) => m.places.some((p) => p.id === id))[1], far = home !== W.REGIONS.greenmarch;
    if (id === 'drownlight_harbor') g.world.flags['nyxiel.dead'] = true;
    if (far && home.hollow && W.regionOf(g.world) !== home) { W.descend(g.world.flags ? g : g); } else if (far && home.island && W.regionOf(g.world) !== home) { if (!g.world.flags['ship.repaired']) { g.world.gold = Math.max(g.world.gold, W.SHIP_REPAIR); W.repairShip(g); } const at = A.voyage(g, Object.entries(W.REGIONS).find(([, m]) => m === home)[0]); fights += at.wins; if (!at.ok) { ok = false; why = `sail to ${id}${at.lost ? ' (lost)' : ''}: ${at.reason ?? ''}`; break; } }
    else if (far && W.regionOf(g.world) !== home) { const at = A.walkTo(g, home.places[0].id); fights += at.wins; if (!at.arrived) { ok = false; why = `reach region of ${id}${at.lost ? ' (lost)' : ''}`; break; } }
    const gr = far ? A.grind(g, { x: 3, y: 12 }, { x: 8, y: 12 }, NEED[id]) : A.grind(g, NEED[id] <= 2 ? { x: 5, y: 16 } : { x: 11, y: 16 }, NEED[id] <= 2 ? { x: 10, y: 16 } : { x: 16, y: 16 }, NEED[id]);
    fights += gr.wins; if (!gr.ok) { ok = false; why = `grind for ${id}${gr.lost ? ' (lost)' : ''} after ${gr.wins}`; break; }
    if (id === 'gravelmaws_roost') { const t = A.walkTo(g, 'oakenford'); fights += t.wins; }
    const t = A.walkTo(g, id); fights += t.wins;
    if (!t.arrived) { ok = false; why = `walk to ${id}${t.lost ? ' (lost)' : ''}`; break; }
    const c = A.clearSite(g, id); fights += c.wins;
    if (!c.ok) { ok = false; why = `${id}: ${c.reason} at fight ${c.step}`; break; }
  }
  const lv = g.party.map((m) => m.level).join(',');
  console.log(`run ${i + 1}: ${ok ? 'CLEARED' : 'FAILED ' + why}  fights ${fights}  levels ${lv}  gold ${g.world.gold}  steps ${g.world.steps}`);
  if (ok) done++;
}
console.log(`${done}/${N} cleared`);

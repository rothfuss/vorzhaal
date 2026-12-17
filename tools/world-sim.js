// Plays the whole Greenmarch slice headless: Barrow -> Whisperwood -> Mossgrave -> Roost (Gravelmaw). Env: N runs, PARTY.
import * as A from '../src/engine/autoplay.js';
import * as W from '../src/engine/world.js';
const N = Number(process.env.N ?? 5), CLS = process.env.PARTY?.split(',');
let done = 0;
for (let i = 0; i < N; i++) {
  const g = A.newParty(CLS); g.world = W.newWorld(i + 1); A.autoShop(g);
  let fights = 0, ok = true, why = '';
  const NEED = { hollow_barrow: 1, whisperwood: 3, mossgrave: 4, gravelmaws_roost: 4, sunken_chapel: 4, fenwick_undercellars: 5, serpents_reach: 6, maelthras_lagoon: 6 };
  const IDS = ['hollow_barrow', 'whisperwood', 'mossgrave', 'gravelmaws_roost', ...(process.env.VEY ? ['sunken_chapel', 'fenwick_undercellars', 'serpents_reach', 'maelthras_lagoon'] : [])];
  for (const id of IDS) {
    const vey = NEED[id] >= 5;
    if (vey && W.regionOf(g.world) !== W.REGIONS.veyrun) { A.walkTo(g, 'sunken_chapel'); }
    const gr = vey ? A.grind(g, { x: 3, y: 12 }, { x: 8, y: 12 }, NEED[id]) : A.grind(g, NEED[id] <= 2 ? { x: 5, y: 16 } : { x: 11, y: 16 }, NEED[id] <= 2 ? { x: 10, y: 16 } : { x: 16, y: 16 }, NEED[id]);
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

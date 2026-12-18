import * as A from '../src/engine/autoplay.js';
import * as W from '../src/engine/world.js';
import { gainXp, xpToNext, serialize } from '../src/engine/party.js';
import fs from 'node:fs';
const [town, region] = [process.argv[2] ?? 'hearthmoor', process.argv[3] ?? 'greenmarch'];
const g = A.newParty(); g.world = W.newWorld(7);
g.party = g.party.map((m) => { let r = m; while (r.level < 16) r = gainXp(r, xpToNext(r.level)).rec; return r; });
A.autoShop(g); A.autoGear(g);
for (const id of ['hollow_barrow','whisperwood','mossgrave','gravelmaws_roost','sunken_chapel','fenwick_undercellars','serpents_reach','maelthras_lagoon','karak_siege','magma_caverns','ember_spire','elowens_tower','thunder_cairns','skathrels_perch','aldrics_cathedral','moor_barrows','nyxiels_hollow','drownlight_harbor','star_library','withered_grove','sunken_armory','skull_rock_maw','glacier_halls','wyrmrest_barrow','sunken_forum','cinder_reliquary']) { const s = W.siteInfo(id); g.world.flags[s.done] = true; if (s.grant) g.world.flags[s.grant] = true; }
for (const f of ['gravelmaw.dead','maelthra.dead','ignarax.dead','skathrel.dead','nyxiel.dead','ashen.key','ship.repaired','ship.freed','bridge.open','delta.free', ...(process.env.WON ? ['game.won'] : [])]) g.world.flags[f] = true;
g.world.gold = 30000; g.world.region = region;
const reg = W.REGIONS[region], p = reg.places.find((q) => q.id === town); g.world.x = p.at[0]; g.world.y = p.at[1];
g.world.visited = Object.values(W.REGIONS).flatMap((r) => r.places.filter((q) => W.siteInfo(q.id)?.type === 'town').map((q) => q.id));
fs.writeFileSync(process.argv[4] ?? '/tmp/save.json', serialize(g));
console.log('ok', town, g.party.length, g.party.map((m) => m.cls + m.level).join(' '));

// Promotion trial win rates at party level 15 (env N seeds). The sim fight() does not model darkness visibility, only the -15 distance penalty.
import * as A from '../src/engine/autoplay.js';
import * as W from '../src/engine/world.js';
import PROMO from '../src/data/promotions.json' with { type: 'json' };
import { gainXp, xpToNext } from '../src/engine/party.js';
const N = Number(process.env.N ?? 8);
for (const cls of ['warrior', 'rogue', 'mage', 'cleric', 'paladin', 'ranger', 'bard', 'monk', 'druid', 'spellblade']) {
  let win = 0;
  for (let i = 0; i < N; i++) {
    const g = A.newParty([...new Set([cls, 'warrior', 'cleric', 'mage', 'rogue', 'paladin', 'ranger'])].slice(0, 6)); g.world = W.newWorld(i + 1);
    g.party = g.party.map((m) => { let r = m; while (r.level < 15) r = gainXp(r, xpToNext(r.level)).rec; return r; });
    A.autoShop(g); A.autoGear(g);
    const m = g.party.find((q) => q.cls === cls) ?? g.party[0];
    const enc = W.startPromotionTrial(g, m.id, Object.entries(PROMO.halls).find(([, c]) => c.includes(cls))[0]);
    if (!enc.ok) { console.log(cls, enc.reason); break; }
    const r = A.fight(g, enc.encounter, i + 1); if (r.over === 'victory') win++;
  }
  console.log(cls.padEnd(12), `win ${Math.round(100 * win / N)}%`);
}

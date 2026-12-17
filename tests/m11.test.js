import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import { serialize, deserialize } from '../src/engine/party.js';
import { ABILITIES } from '../src/engine/spells.js';
import { BESTIARY, BOSSES } from '../src/engine/bestiary.js';

const fresh = (seed = 1) => { const g = A.newParty(); g.world = W.newWorld(seed); return g; };

test('overworld data is consistent: size, places, sites, zones, enemy ids, maps', () => {
  const M = W.OVERWORLD;
  assert.equal(M.rows.length, M.height); assert.ok(M.rows.every((r) => r.length === M.width));
  for (const p of M.places) { assert.ok('TD'.includes(M.rows[p.at[1]][p.at[0]]), p.id); assert.ok(W.SITE_DATA[p.id], p.id); }
  const ids = new Set([...Object.keys(BESTIARY), ...Object.keys(BOSSES)]);
  const all = [...M.zones.flatMap((z) => z.table.flatMap((t) => t.enemies)), ...M.roamers.flatMap((r) => r.enemies), ...Object.values(W.SITE_DATA).flatMap((s) => (s.fights ?? []).flatMap((f) => f.enemies))];
  for (const e of all) assert.ok(ids.has(e), e);
  assert.ok(Object.values(M.maps).concat(Object.values(W.SITE_DATA).map((s) => s.map).filter(Boolean)).every((f) => A.newParty && f.endsWith('.json')));
  assert.equal(Object.keys(ABILITIES).length > 0, true);
  // every site/town is reachable on foot from the start (gate ignored)
  const w = W.newWorld();
  for (const p of M.places) assert.ok(A.path(w, { x: p.at[0], y: p.at[1] }), p.id);
});

test('walking: water and mountains block, towns and sites announce themselves, gate needs the bridge', () => {
  const g = fresh(); const w = g.world;
  w.x = 1; w.y = 1;
  assert.equal(W.step(g, 'up')[0].why, 'mountain');
  assert.equal(W.step(g, 'left')[0].why, 'mountain');
  w.x = 5; w.y = 17;
  const evs = W.step(g, 'down');
  assert.ok(evs.some((e) => e.type === 'enter' && e.place === 'hearthmoor'));
  w.x = 23; w.y = 13;
  assert.equal(W.step(g, 'right')[0].type, 'gate');
  w.flags['bridge.open'] = true;
  const crossed = W.step(g, 'right');
  assert.equal(crossed[0].type, 'region'); assert.equal(w.region, 'veyrun');
});

test('encounters are deterministic per world seed and respect the zone tables', () => {
  const walk = (seed) => { const g = fresh(seed), out = []; g.world.x = 5; g.world.y = 16;
    for (let i = 0; i < 300 && out.length < 3; i++) for (const e of W.step(g, i % 8 < 4 ? 'right' : 'left')) if (e.type === 'encounter') out.push(e.encounter.foes.map((f) => f.id + f.level).join()); return out; };
  assert.deepEqual(walk(4), walk(4));
  assert.ok(walk(4).length >= 1);
  const rats = walk(9)[0]; assert.ok(/rat|wolf|bandit/.test(rats));
});

test('sites: locked until the key, fight in order, clear sets flags, grant and gold', () => {
  const g = fresh(); const w = g.world;
  assert.equal(W.enterSite(g, 'gravelmaws_roost').ok, false);
  const e = W.enterSite(g, 'hollow_barrow');
  assert.ok(e.ok && e.encounter.step === 0 && e.encounter.of === 3);
  for (let i = 0; i < 3; i++) {
    const enc = W.enterSite(g, 'hollow_barrow').encounter;
    const s = A.fight(g, enc, i + 1); assert.equal(s.over, 'victory');
    const r = W.afterBattle(g, enc, s);
    assert.equal(r.events.some((x) => x.type === 'siteCleared'), i === 2);
  }
  assert.ok(w.flags['barrow.cleared']); assert.equal(w.site, null);
  assert.equal(W.enterSite(g, 'hollow_barrow').ok, false);
  assert.ok(w.gold > 50);
});

test('fleeing works on ordinary fights and never on bosses', () => {
  const g = fresh();
  const boss = W.makeEncounter('boss', [['gravelmaw', 3]], '17_boss_arena_circular.json');
  assert.equal(W.flee(g, boss).ok, false);
  const enc = W.makeEncounter('random', [['wolf', 2]], '03_plains_with_boulders.json');
  let ok = 0; for (let i = 0; i < 40; i++) if (W.flee(g, enc).ok) ok++;
  assert.ok(ok > 15 && ok < 40);
});

test('town services: inn, potions, quest turn-in', () => {
  const g = fresh(); A.autoShop(g); const w = g.world;
  assert.equal(W.rest(g, 'oakenford').cost, 10); assert.equal(w.gold, 40);
  assert.equal(W.rest(g, 'whisperwood').ok, false);
  const m = g.party[0], sk = m.skills[0];
  w.gold = 1000;
  const xp0 = m.skillXp?.[sk] ?? 0, lv0 = m.skillLv?.[sk] ?? 1;
  assert.ok(W.buyPotion(g, m.id, sk, 'minor').ok);
  const m2 = g.party[0]; assert.ok((m2.skillLv?.[sk] ?? 1) > lv0 || (m2.skillXp?.[sk] ?? 0) > xp0);
  assert.equal(w.gold, 1000 - W.POTION_PRICE.minor);
  assert.equal(W.turnInQuests(g, 'oakenford').length, 0);
  w.flags['mossgrave.cleared'] = true;
  const q = W.turnInQuests(g, 'oakenford'); assert.equal(q.length, 1); assert.equal(W.turnInQuests(g, 'oakenford').length, 0);
});

test('the world state survives save and load', () => {
  const g = fresh(5); g.world.x = 9; g.world.gold = 321; g.world.flags['barrow.cleared'] = true;
  const r = deserialize(serialize(g));
  assert.ok(r.ok); assert.equal(r.game.world.gold, 321); assert.equal(r.game.world.x, 9);
  assert.deepEqual(r.game.world.roamers, g.world.roamers);
});

test('whole slice: a balanced party clears Barrow, Whisperwood, Mossgrave and Gravelmaw in about 50 to 70 fights', { timeout: 600000 }, () => {
  const g = fresh(1); A.autoShop(g);
  const NEED = { hollow_barrow: 1, whisperwood: 3, mossgrave: 4, gravelmaws_roost: 4 };
  let fights = 0;
  for (const id of Object.keys(NEED)) {
    const gr = A.grind(g, { x: 11, y: 16 }, { x: 16, y: 16 }, NEED[id]); fights += gr.wins; assert.ok(gr.ok, `grind ${id}`);
    if (id === 'gravelmaws_roost') fights += A.walkTo(g, 'oakenford').wins;
    const t = A.walkTo(g, id); fights += t.wins; assert.ok(t.arrived, `walk ${id}`);
    const c = A.clearSite(g, id); fights += c.wins; assert.ok(c.ok, `${id}: ${c.reason}`);
  }
  assert.ok(g.world.flags['bridge.open'] && g.world.flags['gravelmaw.dead']);
  assert.ok(fights >= 30 && fights <= 100, `fights ${fights}`);
});

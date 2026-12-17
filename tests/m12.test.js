import test from 'node:test';
import assert from 'node:assert/strict';
import { toUnit, finishBattle, syncFromBattle, maxHpOf, healRec, newCharacter, newGame, serialize, deserialize } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import { mk, arrange, hero, dummy, ev, applyCommand } from './helpers.js';

const rec = (cls = 'warrior', id = 'a') => ({ ...newCharacter({ id, name: id, cls }), skills: [] });
const fresh = () => { const g = A.newParty(); g.world = W.newWorld(1); return g; };

test('toUnit applies saved HP, MP, Fallen and Wounds', () => {
  const r = rec(); const full = toUnit(r);
  assert.equal(toUnit({ ...r, hp: 10 }).hp, 10);
  assert.equal(toUnit({ ...r, hp: 9999 }).hp, full.maxHp);
  const f = toUnit({ ...r, fallen: true });
  assert.ok(f.down && f.fallen && f.hp === 0);
  const w = toUnit({ ...r, wounds: ['str'] });
  assert.equal(w.attrs.str, full.attrs.str - 1);
  const m = rec('mage'); assert.equal(toUnit({ ...m, mp: 2 }).mp, 2);
});

test('a Downed member who is not revived within 3 rounds becomes Fallen; Raise cannot reach a Fallen member', () => {
  const c = hero('cleric', 'c', { level: 10 }), w = { ...hero('warrior', 'w'), hp: 0, down: true };
  let s = arrange(mk([c, w, dummy('d')], 5), { c: [3, 5], w: [4, 5], d: [9, 9] }, 'c');
  let events = [];
  for (let i = 0; i < 12 && !s.units.w.fallen; i++) { const r = applyCommand(s, { type: 'endTurn', unit: s.active }); s = r.state; events.push(...r.events); }
  assert.ok(s.units.w.fallen);
  assert.equal(events.filter((e) => e.type === 'unitFallen').length, 1);
  const r = applyCommand({ ...s, active: 'c', acted: false }, { type: 'cast', unit: 'c', spell: 'raise', target: 'w' });
  assert.equal(r.events[0].type, 'rejected');
});

test('after a win Downed members stand at 1 HP with no Wound; Fallen stay Fallen; HP and MP carry over', () => {
  const party = [rec('warrior', 'a'), rec('mage', 'b'), rec('cleric', 'c')];
  const s = arrange(mk([...party.map((p) => toUnit(p)), dummy('d')], 5), { a: [3, 5], b: [3, 6], c: [3, 4], d: [9, 9] }, 'a');
  s.units.a.hp = 7; s.units.b.hp = 0; s.units.b.down = true; s.units.c.hp = 0; s.units.c.down = true; s.units.c.fallen = true; s.units.b.mp = 1; s.units.d.hp = 0; s.units.d.down = true;
  const out = syncFromBattle(party, s);
  assert.equal(out[0].hp, 7); assert.equal(out[1].hp, 1); assert.equal(out[1].fallen, false); assert.equal((out[1].wounds ?? []).length, 0);
  assert.equal(out[1].mp, 1); assert.equal(out[2].fallen, true);
  const fled = syncFromBattle(party, s, { fled: true });
  assert.equal(fled[1].fallen, true);
});

test('inn heals everyone and cures Wounds but not the Fallen; cost scales with level', () => {
  const g = fresh(); g.world.gold = 500;
  g.party[0] = { ...g.party[0], hp: 3, wounds: ['str'] }; g.party[1] = { ...g.party[1], fallen: true, hp: 0 };
  g.party.forEach((m) => { m.level = 3; });
  assert.equal(W.innCost(g, 'oakenford'), 30);
  assert.ok(W.rest(g, 'oakenford').ok); assert.equal(g.world.gold, 470);
  assert.equal(g.party[0].hp, null); assert.deepEqual(g.party[0].wounds, []);
  assert.equal(g.party[1].fallen, true);
  assert.equal(W.innCost(g, 'hearthmoor'), 0);
});

test('temple revives a Fallen member at half HP with a Wound for 100 x level; Restore cures Wounds', () => {
  const g = fresh(); g.world.gold = 1000; g.party[0] = { ...g.party[0], level: 3, fallen: true, hp: 0 };
  assert.equal(W.templeRevive(g, 'briarwick', 'p0').ok, false);
  assert.equal(W.templeRevive(g, 'oakenford', 'p1').ok, false);
  assert.ok(W.templeRevive(g, 'oakenford', 'p0').ok);
  const m = g.party[0];
  assert.equal(g.world.gold, 700); assert.equal(m.fallen, false); assert.equal(m.wounds.length, 1);
  assert.ok(Math.abs(m.hp - Math.round(maxHpOf(m) * 0.5)) <= 1);
  assert.ok(W.templeRestore(g, 'oakenford', 'p0').ok); assert.equal(g.party[0].wounds.length, 0);
  assert.equal(W.templeRestore(g, 'oakenford', 'p0').ok, false);
});

test('wounds cap at 3', () => {
  const g = fresh(); g.world.gold = 9999;
  for (let i = 0; i < 5; i++) { g.party[0] = { ...g.party[0], fallen: true, hp: 0 }; W.templeRevive(g, 'oakenford', 'p0'); }
  assert.equal(g.party[0].wounds.length, 3);
});

test('herbs heal 40% and refuse the Fallen; walking regenerates a little', () => {
  const g = fresh(); const mx = maxHpOf(g.party[0]);
  g.party[0] = { ...g.party[0], hp: 1 }; g.world.gold = 100;
  assert.equal(W.useHerb(g, 'p0').ok, false);
  assert.ok(W.buyHerb(g, 2).ok); assert.equal(g.world.gold, 70);
  W.useHerb(g, 'p0'); assert.ok(Math.abs(g.party[0].hp - (1 + Math.round(mx * 0.4))) <= 1);
  g.party[1] = { ...g.party[1], fallen: true, hp: 0 }; assert.equal(W.useHerb(g, 'p1').ok, false);
  g.party[2] = { ...g.party[2], hp: 1 }; g.world.x = 5; g.world.y = 16;
  W.step(g, 'right'); W.step(g, 'right'); assert.ok(g.party[2].hp > 1);
});

test('party lost when everyone is Fallen or at 0; the whole persistent state saves and loads', () => {
  const g = fresh(); assert.equal(W.partyLost(g), false);
  g.party = g.party.map((m) => ({ ...m, fallen: true, hp: 0 })); assert.equal(W.partyLost(g), true);
  g.party[0] = { ...g.party[0], fallen: false, hp: 5, wounds: ['dex'] };
  const r = deserialize(serialize(g)); assert.ok(r.ok);
  assert.equal(r.game.party[0].hp, 5); assert.deepEqual(r.game.party[0].wounds, ['dex']); assert.equal(r.game.party[1].fallen, true);
});

test('a real fight leaves the party hurt: HP is persisted by afterBattle', () => {
  const g = fresh(); A.autoShop(g);
  const enc = W.makeEncounter('random', [['wolf', 2], ['wolf', 2]], '03_plains_with_boulders.json');
  let s; for (let seed = 1; seed < 12; seed++) { s = A.fight(g, enc, seed); if (Object.values(s.units).some((u) => u.side === 'party' && u.hp < u.maxHp)) break; }
  assert.equal(s.over, 'victory');
  W.afterBattle(g, enc, s);
  assert.ok(g.party.some((m) => m.hp != null && m.hp < maxHpOf(m)), 'someone is hurt');
});

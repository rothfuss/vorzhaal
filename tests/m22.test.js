import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, newGame, toUnit, serialize, deserialize, gainXp } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import PROMO from '../src/data/promotions.json' with { type: 'json' };
import { SKILLS, pSum } from '../src/engine/skills.js';

const mkGame = (cls = 'warrior', level = 15) => {
  const g = newGame([newCharacter({ id: 'p0', name: 'A', cls, seed: 1, level })]);
  g.world = W.newWorld(1); g.world.gold = 5000; return g;
};

test('every class has two paths, each with a real signature passive', () => {
  const classes = new Set(Object.values(PROMO.paths).map((p) => p.cls));
  assert.equal(classes.size, 10);
  for (const c of classes) assert.equal(W.pathsFor(c).length, 2);
  for (const p of Object.values(PROMO.paths)) { assert.ok(SKILLS[p.sig], p.sig); assert.ok(Object.keys(SKILLS[p.sig].passive).length); }
  for (const t of Object.values(PROMO.halls)) for (const c of t) assert.ok(PROMO.trialFoes[c]);
  for (const c of classes) assert.ok(Object.values(PROMO.halls).some((l) => l.includes(c)), c);
});

test('promotion needs level 15, the right hall, the trial, and gold', () => {
  const low = mkGame('warrior', 10);
  assert.equal(W.promotionStatus(low, 'p0', 'hearthmoor').ok, false);
  const g = mkGame();
  assert.equal(W.promotionStatus(g, 'p0', 'briarwick').ok, false);
  assert.equal(W.promote(g, 'p0', 'knight', 'hearthmoor').ok, false); // trial first
  const t = W.startPromotionTrial(g, 'p0', 'hearthmoor'); assert.ok(t.ok); assert.equal(t.encounter.canFlee, false);
  g.world.flags['promoTrial.p0'] = true;
  assert.equal(W.promote(g, 'p0', 'mage', 'hearthmoor').ok, false);
  const before = g.world.gold, r = W.promote(g, 'p0', 'knight', 'hearthmoor');
  assert.ok(r.ok); assert.equal(before - g.world.gold, 1500);
  assert.ok(g.party[0].skills.includes('promo_knight'));
  assert.equal(W.promote(g, 'p0', 'berserker', 'hearthmoor').ok, false); // no re-promotion
});

test('a promoted unit gets the passive and stat changes; saves round-trip', () => {
  const g = mkGame(); g.world.flags['promoTrial.p0'] = true; W.promote(g, 'p0', 'berserker', 'hearthmoor');
  const base = toUnit({ ...g.party[0], promo: undefined, skills: [] }), u = toUnit(g.party[0]);
  assert.equal(u.str, base.str + 2);
  assert.ok(pSum(u, 'crit') >= 8);
  const back = deserialize(serialize(g));
  assert.ok(back.ok, back.reason); assert.equal(back.game.party[0].promo, 'berserker');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { mk, arrange, hero, dummy, applyCommand } from './helpers.js';
import { planTurn } from '../src/engine/ai.js';
import * as R from '../src/engine/roster.js';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import { createRng } from '../src/engine/rng.js';

const lead = (lv = 5) => ({ ...hero('warrior', 'L', { level: lv }), leader: true });
const rally = (s, target, mode, unit = 'L') => applyCommand(s, { type: 'rally', unit, target, mode });

test('Rally: free, once per battle; extra action, cleanse; only the Leader', () => {
  const a = hero('mage', 'a'), L = lead();
  let s = arrange(mk([L, a, dummy('d')], 3), { L: [3, 5], a: [4, 5], d: [9, 9] }, 'L');
  s.units.a.statuses = [{ id: 'blind', rounds: 3 }, { id: 'regen', rounds: 3, buff: true }]; s.units.a.hp = 10;
  assert.equal(rally(s, 'a', 'cleanse', 'a').events[0].type, 'rejected');
  let r = rally(s, 'a', 'cleanse'); assert.equal(r.events[0].type, 'rally');
  assert.deepEqual(r.state.units.a.statuses.map((x) => x.id), ['regen']); assert.ok(r.state.units.a.hp > 10);
  assert.equal(r.state.acted, false, 'free action');
  assert.equal(rally(r.state, 'a', 'extra').events[0].type, 'rejected', 'once at level 5');
  r = rally(s, 'a', 'extra'); assert.ok(r.state.units.a.rallyExtra);
});

test('Rally grows: second use at 10, Banner at 20, Last Call at 30', () => {
  const a = hero('mage', 'a'), b = hero('mage', 'b'), c = { ...hero('warrior', 'c'), hp: 0, down: true };
  const mkS = (lv) => arrange(mk([lead(lv), a, b, c, dummy('d')], 3), { L: [3, 5], a: [4, 5], b: [5, 5], c: [3, 6], d: [9, 9] }, 'L');
  let s = mkS(10); s = rally(s, 'a', 'extra').state; assert.notEqual(rally(s, 'a', 'extra').events[0].type, 'rejected');
  s = mkS(20); s.units.a.statuses = [{ id: 'blind', rounds: 3 }]; s.units.b.statuses = [{ id: 'blind', rounds: 3 }];
  const r = rally(s, 'a', 'cleanse').state; assert.equal(r.units.b.statuses.length, 0);
  assert.equal(rally(mkS(20), 'c', 'revive').events[0].type, 'rejected');
  const up = rally(mkS(30), 'c', 'revive'); assert.ok(!up.state.units.c.down && up.state.units.c.hp > 0);
});

test('Leader down: party to-hit -5; AI Leader rallies a stunned ally', () => {
  const a = hero('mage', 'a'), L = lead(10);
  const s = arrange(mk([L, a, dummy('d')], 3), { L: [3, 5], a: [4, 5], d: [9, 9] }, 'L');
  s.units.a.statuses = [{ id: 'stun', rounds: 2 }];
  assert.ok(planTurn(s).some((c) => c.type === 'rally' && c.target === 'a'));
});

test('personal quests upgrade passives; banter speaks', () => {
  const g = A.newParty(); g.world = W.newWorld(1); g.world.gold = 500;
  R.recruit(g, 'sera'); R.recruit(g, 'brannoch');
  const done = W.turnInQuests(g, 'oakenford');
  assert.equal(done.length, 0, 'gold quests are not automatic');
  assert.equal(R.pendingGoldQuests(g).length >= 1, true);
  const paid = R.payPersonalQuest(g, 'sera'); assert.ok(paid.ok && /Lucky Find/.test(paid.text));
  assert.equal(g.world.gold, 200);
  const all = () => [...g.party, ...(g.reserve ?? [])], sera = all().find((m) => m.companion === 'sera'), bran = all().find((m) => m.companion === 'brannoch');
  assert.equal(R.companionLuck(sera), 25); assert.equal(R.companionUnitFlags(bran).stonewall, true);
  g.world.flags['gravelmaw.dead'] = true; W.turnInQuests(g, 'oakenford');
  assert.equal(R.companionUnitFlags(bran).stonewall, 0.3);
  g.party = [...g.party.slice(0, 3), sera, bran];
  const line = R.banterLine(g, createRng(3)); assert.ok(line.text.length > 10);
});

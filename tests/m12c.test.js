import test from 'node:test';
import assert from 'node:assert/strict';
import { syncFromBattle } from '../src/engine/party.js';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import { mk, arrange, hero, dummy, applyCommand } from './helpers.js';

const fell = (id) => ({ ...hero('warrior', id), hp: 0, down: true, fallen: true });

test('Stabilize pauses the Downed timer', () => {
  const c = hero('cleric', 'c', { level: 10, skills: ['stabilize'] }), w = { ...hero('warrior', 'w'), hp: 0, down: true };
  let s = arrange(mk([c, w, dummy('d')], 5), { c: [3, 5], w: [4, 5], d: [9, 9] }, 'c');
  let r = applyCommand(s, { type: 'skill', unit: 'c', skill: 'stabilize', target: 'w' });
  assert.notEqual(r.events[0].type, 'rejected', JSON.stringify(r.events[0]));
  s = r.state;
  for (let i = 0; i < 20; i++) s = applyCommand(s, { type: 'endTurn', unit: s.active }).state;
  assert.ok(!s.units.w.fallen);
});

test('Resurrect raises a Fallen member and marks a Wound; Raise cannot', () => {
  const c = hero('cleric', 'c', { level: 20 });
  const s = arrange(mk([c, fell('w'), dummy('d')], 5), { c: [3, 5], w: [4, 5], d: [9, 9] }, 'c');
  assert.equal(applyCommand(s, { type: 'cast', unit: 'c', spell: 'raise', target: 'w' }).events[0].type, 'rejected');
  const r = applyCommand(s, { type: 'cast', unit: 'c', spell: 'resurrect', target: 'w' });
  assert.notEqual(r.events[0].type, 'rejected', JSON.stringify(r.events[0]));
  let st = r.state;
  for (let i = 0; i < 12 && st.units.w.down; i++) st = applyCommand(st, { type: 'endTurn', unit: st.active }).state;
  const u = st.units.w;
  assert.ok(!u.down && !u.fallen && u.woundNew);
  const up = syncFromBattle([{ id: 'w', level: 20, wounds: [] }], st);
  assert.equal(up[0].wounds.length, 1);
});

test('Soul Candle, Phoenix Feather and Angel\'s Tear', () => {
  const g = A.newParty(); g.world = W.newWorld(1); g.world.gold = 1000;
  g.party[0] = { ...g.party[0], fallen: true, hp: 0 };
  const id = g.party[0].id;
  assert.equal(W.useRelic(g, 'candle', id).ok, false);
  assert.ok(W.buyRelic(g, 'candle').ok && W.buyRelic(g, 'tear').ok);
  assert.ok(W.useRelic(g, 'candle', id).ok);
  assert.equal(g.party[0].wounds.length, 1); assert.ok(!g.party[0].fallen);
  assert.ok(W.useRelic(g, 'tear', id).ok); assert.equal(g.party[0].wounds.length, 0);
  g.party[0] = { ...g.party[0], fallen: true, hp: 0 }; g.world.relics.feather = 1;
  assert.ok(W.useRelic(g, 'feather', id).ok); assert.equal(g.party[0].wounds.length, 0);
});

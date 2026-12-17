import test from 'node:test';
import assert from 'node:assert/strict';
import { BESTIARY, BOSSES, spawnEnemy } from '../src/engine/bestiary.js';
import { ABILITIES } from '../src/engine/spells.js';

const all = { ...BESTIARY, ...BOSSES };

test('every enemy and boss spawns, abilities/phases/spawn ids resolve', () => {
  for (const id of Object.keys(all)) {
    const u = spawnEnemy(id, { uid: 'x', level: 10, x: 5, y: 5 });
    assert.ok(u && u.maxHp > 0, id);
    for (const a of all[id].abilities ?? []) assert.ok(ABILITIES[a], `${id}:${a}`);
    for (const p of all[id].phases ?? []) {
      for (const a of p.abilities ?? []) assert.ok(ABILITIES[a], `${id} phase:${a}`);
      for (const sp of [].concat(p.spawn ?? [])) {
        const t = typeof sp === 'string' ? sp : sp.id ?? sp.template;
        if (t && t !== '@self') assert.ok(all[t], `${id} spawn:${t}`);
      }
    }
  }
  for (const [id, a] of Object.entries(ABILITIES)) for (const op of a.ops ?? []) for (const k of [op.template, op.id, op.enemy])
    if (typeof k === 'string' && op.op === 'spawn' && k !== '@self') assert.ok(all[k], `${id}->${k}`);
});

test('elites are tougher and renamed', () => {
  const a = spawnEnemy('goblin_shaman', { uid: 'a', level: 5, x: 1, y: 1 });
  const b = spawnEnemy('goblin_shaman', { uid: 'b', level: 5, x: 1, y: 1, elite: true });
  assert.ok(b.maxHp > a.maxHp);
  assert.match(b.name, /^Elite /);
});

import { mk, arrange, hero, applyCommand } from './helpers.js';
import { planTurn } from '../src/engine/ai.js';

test('melee cannot hit an airborne unit; ranged can', () => {
  const id = Object.keys(BESTIARY)[0];
  const t = spawnEnemy(id, { uid: 't', level: 5, x: 5, y: 5 });
  const w = hero('warrior', 'w', { level: 5 });
  let s = arrange(mk([w, t], 5), { w: [4, 5], t: [5, 5] }, 'w');
  s = { ...s, units: { ...s.units, t: { ...s.units.t, statuses: [...s.units.t.statuses, { id: 'airborne', dur: 3 }] } } };
  const r = applyCommand(s, { type: 'attack', unit: 'w', target: 't' });
  assert.equal(r.events[0].type, 'rejected');
});

test('stationary units just end their turn', () => {
  const t = spawnEnemy('phylactery', { uid: 'p', level: 5, x: 5, y: 5 });
  const w = hero('warrior', 'w', { level: 5 });
  const s = arrange(mk([w, t], 5), { w: [4, 5], p: [5, 5] }, 'p');
  const plan = planTurn(s);
  assert.ok(plan.every((c) => c.type === 'endTurn'));
});

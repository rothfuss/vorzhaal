import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/engine/roster.js';
import * as D from '../src/engine/dialogue.js';
import * as W from '../src/engine/world.js';
import * as A from '../src/engine/autoplay.js';
import { freeKey } from '../src/engine/spells.js';

const fresh = () => { const g = A.newParty(); g.world = W.newWorld(1); g.world.gold = 1000; return g; };
const TOWN = { elowen: 'dawnwatch', aldric: 'hearthmoor', kesh: 'briarwick', isolde: 'oakenford' };

test('four more companions live in towns and recruit through dialogue once their flag is set', () => {
  for (const [cid, town] of Object.entries(TOWN)) {
    const g = fresh();
    assert.ok(D.talkTargets(g, town).includes(cid), cid);
    const v = D.view(g, cid); assert.ok(v.choices.some((c) => c.index !== undefined));
    const join = D.view(g, cid).choices.find((c) => /Join/.test(c.label));
    assert.equal(join, undefined, 'locked before the site is cleared');
    for (const f of ['whisperwood.cleared', 'barrow.cleared', 'mossgrave.cleared']) g.world.flags[f] = true;
    const j = D.view(g, cid).choices.find((c) => /Join/.test(c.label)); assert.ok(j, cid);
    D.choose(g, cid, 'intro', j.index);
    const pay = D.view(g, cid, 'join').choices.find((c) => /Offer/.test(c.label));
    D.choose(g, cid, 'join', pay.index);
    assert.ok(R.isRecruited(g, cid), cid);
  }
});

test('personal quests upgrade the four passives', () => {
  const g = fresh(); for (const c of Object.keys(TOWN)) R.recruit(g, c);
  Object.assign(g.world.flags, { 'chest.c1': true, 'chest.c2': true, 'mossgrave.cleared': true });
  const done = W.turnInQuests(g, 'oakenford'); assert.equal(done.filter((q) => q.personal).length, 3, JSON.stringify(done));
  assert.ok(R.payPersonalQuest(g, 'isolde').ok);
  const m = (c) => [...g.party, ...g.reserve].find((x) => x.companion === c);
  const used = ['spell', 'spell'], k = { mp: 5, effects: [] };
  assert.equal(freeKey({ free: R.companionUnitFlags(m('elowen')).free, freeUsed: ['spell'] }, k), 'spell');
  assert.equal(freeKey({ free: R.companionUnitFlags(m('elowen')).free, freeUsed: used }, k), null);
  assert.equal(R.companionUnitFlags(m('kesh')).startSummon, 'bear');
  assert.equal(R.companionUnitFlags(m('isolde')).muse, 0.04);
  assert.equal(R.companionUnitFlags(m('aldric')).free.raise, 2);
});

test('upgraded companions carry their upgrade into battle units (toUnit)', async () => {
  const { toUnit } = await import('../src/engine/party.js');
  const g = fresh(); R.recruit(g, 'brannoch'); R.recruit(g, 'isolde'); R.recruit(g, 'kesh');
  const find = (c) => [...g.party, ...g.reserve].find((m) => m.companion === c);
  assert.equal(toUnit(find('brannoch')).stonewall, true);
  for (const c of ['brannoch', 'isolde', 'kesh']) find(c).upgraded = true;
  assert.equal(toUnit(find('brannoch')).stonewall, 0.3);
  assert.equal(toUnit(find('isolde')).muse, 0.04);
  assert.equal(toUnit(find('kesh')).startSummon, 'bear');
});

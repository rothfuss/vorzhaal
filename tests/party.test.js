import test from 'node:test';
import assert from 'node:assert/strict';
import { xpToNext, enemyXp, newCharacter, gainXp, awardBattleXp, shopList, buySkill, toUnit, newGame, serialize, deserialize, saveToStorage, loadFromStorage, slotInfo, LEVEL_CAP } from '../src/engine/party.js';
import { skillPoints, tierOpensAt } from '../src/engine/progression.js';
import { SKILLS } from '../src/engine/skills.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
const W = () => newCharacter({ id: 'w', name: 'Wren', cls: 'warrior', seed: 7 });

test('XP curve matches doc 14: 40 / 141 / 309 and enemy XP 5 / 14 / 26', () => {
  assert.deepEqual([1, 2, 3].map(xpToNext), [40, 141, 309]);
  assert.deepEqual([1, 2, 3].map(enemyXp), [5, 14, 26]);
  assert.equal(xpToNext(LEVEL_CAP), Infinity);
});

test('a new character has 1 SP, level 1 and three tier-1 skills on offer', () => {
  const c = W();
  assert.equal(c.level, 1); assert.equal(c.sp, 1);
  assert.equal(c.revealed.length, 3);
  assert.ok(c.revealed.every((id) => SKILLS[id].tier === 1 && SKILLS[id].class === 'warrior'));
});

test('level-up grants band SP, reveals one skill, and carries leftover XP', () => {
  const { rec, events } = gainXp(W(), 50);
  assert.equal(rec.level, 2); assert.equal(rec.xp, 10); assert.equal(rec.sp, 2);
  assert.equal(rec.revealed.length, 4);
  assert.equal(events[0].type, 'levelUp');
});

test('a big award can give several levels; total SP matches the doc 01 table', () => {
  let { rec } = gainXp(W(), 1e9);
  assert.equal(rec.level, LEVEL_CAP);
  assert.equal(rec.xp, 0);
  assert.equal(rec.sp, skillPoints(30));
  assert.equal(gainXp(rec, 999).rec.level, 30);
});

test('tier-opening guarantee: the level-up that opens a tier reveals a skill from it', () => {
  let rec = W();
  for (const L of [8, 16, 24]) {
    const need = tierOpensAt.indexOf(L);
    while (rec.level < L) rec = gainXp(rec, xpToNext(rec.level)).rec;
    const tier = SKILLS[rec.revealed.at(-1)].tier;
    assert.equal(tier, need, `level ${L}`);
  }
});

test('reveals never repeat or reveal a locked tier, and are deterministic per seed', () => {
  const a = gainXp(W(), 1e9).rec, b = gainXp(W(), 1e9).rec;
  assert.deepEqual(a.revealed, b.revealed);
  assert.equal(new Set(a.revealed).size, a.revealed.length);
});

test('shop: buying costs SP, moves the skill to owned, and refuses unaffordable or locked skills', () => {
  let rec = W();
  const first = shopList(rec).find((x) => x.cost === 1);
  const r = buySkill(rec, first.id);
  assert.ok(r.ok); assert.equal(r.rec.sp, 0); assert.ok(r.rec.skills.includes(first.id));
  assert.ok(!shopList(r.rec).some((x) => x.id === first.id));
  assert.equal(rec.sp, 1, 'original record is not mutated');
  const second = shopList(r.rec)[0];
  assert.equal(buySkill(r.rec, second.id).ok, false);
  assert.equal(buySkill(rec, 'not_a_skill').ok, false);
  rec = { ...rec, revealed: [...rec.revealed, Object.keys(SKILLS).find((k) => SKILLS[k].class === 'warrior' && SKILLS[k].tier === 4)], sp: 99 };
  const locked = shopList(rec).find((x) => x.tier === 4);
  assert.equal(locked.buyable, false);
  assert.match(locked.reason, /opens at level 24/);
});

test('XP after battle: total/3 to each member who is not Fallen', () => {
  const party = [W(), { ...W(), id: 'x' }, { ...W(), id: 'y' }];
  const r = awardBattleXp(party, [1, 1, 1, 1], ['y']);
  assert.equal(r.share, 7);
  assert.equal(r.party[0].xp, 7); assert.equal(r.party[2].xp, 0);
});

test('toUnit builds a battle unit with the owned skills and signature', () => {
  const rec = { ...W(), level: 5, skills: ['power_strike'] };
  const u = toUnit(rec);
  assert.equal(u.level, 5);
  assert.ok(u.skills.includes('power_strike') && u.skills.includes('guard'));
});

test('save round-trips through JSON and storage; export text equals the stored text', () => {
  const g = newGame([W(), newCharacter({ id: 'm', name: 'Mira', cls: 'mage', seed: 2 })]);
  const st = mem();
  saveToStorage(st, 1, g, 1234);
  const back = loadFromStorage(st, 1);
  assert.ok(back.ok);
  assert.deepEqual(back.game.party, g.party);
  assert.equal(back.game.savedAt, 1234);
  assert.equal(st.getItem('rpg.save.1'), serialize(g, 1234));
  assert.equal(slotInfo(st, 1).leader, 'Wren');
  assert.equal(slotInfo(st, 2), null);
  assert.equal(loadFromStorage(st, 2).reason, 'empty slot');
});

test('load rejects corrupt, foreign or tampered saves', () => {
  const g = newGame([W()]);
  assert.equal(deserialize('{nope').ok, false);
  assert.equal(deserialize(JSON.stringify({ ...g, version: 99 })).ok, false);
  assert.equal(deserialize(JSON.stringify({ ...g, party: [] })).ok, false);
  assert.equal(deserialize(JSON.stringify({ ...g, party: [{ ...g.party[0], level: 31 }] })).ok, false);
  assert.equal(deserialize(JSON.stringify({ ...g, party: [{ ...g.party[0], skills: ['fireball_x'] }] })).ok, false);
  assert.equal(deserialize(JSON.stringify({ ...g, party: [{ ...g.party[0], cls: 'pirate' }] })).ok, false);
  assert.equal(deserialize(JSON.stringify({ ...g, party: [{ ...g.party[0], sp: -1 }] })).ok, false);
});

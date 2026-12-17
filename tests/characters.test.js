import test from 'node:test';
import assert from 'node:assert/strict';
import { attributesAt, buildCharacter, makeEnemy } from '../src/engine/characters.js';

// Doc 14 section 6, Warrior table (Human, free point to STR).
const WAR = { 1: [14, 11, 14, 53], 5: [20, 12, 18, 85], 10: [28, 14, 24, 132], 15: [36, 15, 29, 182], 20: [44, 17, 35, 240], 30: [60, 20, 46, 370] };
test('Warrior attributes and HP reproduce the doc 14 table', () => {
  for (const [lv, [str, dex, vit, hp]] of Object.entries(WAR)) {
    const a = attributesAt('warrior', +lv);
    assert.deepEqual([a.str, a.dex, a.vit], [str, dex, vit], `level ${lv}`);
    assert.equal(buildCharacter({ id: 'w', name: 'W', cls: 'warrior', level: +lv }).maxHp, hp, `hp level ${lv}`);
  }
});
test('casters get MP, warriors do not; Mage L1 MP follows the formula', () => {
  assert.equal(buildCharacter({ id: 'w', name: 'W', cls: 'warrior' }).maxMp, 0);
  const m = buildCharacter({ id: 'm', name: 'M', cls: 'mage' });
  assert.equal(m.maxMp, Math.round(14 * 1.5 + 3));
});
test('enemy stats follow doc 13 archetype formulas', () => {
  const brute = makeEnemy({ id: 'b', name: 'Brute', level: 4, archetype: 'brute' });
  assert.equal(brute.maxHp, Math.round((12 + 36) * 1.4));
  assert.equal(brute.weaponBase, Math.round((4 + 7.2) * 1.3));
});

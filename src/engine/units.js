// Unit records. Pure data plus a few derived-stat helpers (doc 14).
export const stepsFor = (dex, armorPenalty = 0, bonus = 0) =>
  Math.max(1, 3 + Math.floor(dex / 25) + bonus - armorPenalty);

export const initiativeMod = { dagger: 4, sword: 0, axe: -2, great: -5, none: 0 };
export const armorInitMod = { none: 2, light: 0, heavy: -3, plate: -6 };

export function makeUnit(o) {
  const dex = o.dex ?? 30;
  const armorPenalty = o.armor === 'plate' ? 1 : 0;
  return {
    id: o.id, side: o.side, name: o.name, glyph: o.glyph ?? o.name[0],
    dex, hp: o.hp ?? 50, maxHp: o.hp ?? 50,
    steps: o.steps ?? stepsFor(dex, armorPenalty),
    weapon: o.weapon ?? 'sword', armor: o.armor ?? 'light',
    level: o.level ?? 1, str: o.str ?? 10, mastery: o.mastery ?? 1, range: o.range ?? 1,
    weaponBase: o.weaponBase ?? 6, armorReduction: o.armorReduction ?? 0, evasionGear: o.evasionGear ?? 0,
    xp: o.xp ?? 0, ai: o.ai ?? 'brute',
    skills: o.skills ?? [], shield: o.shield ?? 0, tags: o.tags ?? [], weak: o.weak ?? [], resist: o.resist ?? [],
    songActive: false, facing: o.side === 'enemy' ? { x: -1, y: 0 } : { x: 1, y: 0 }, boss: o.boss ?? false,
    onceUsed: [], lastStunRound: -9, ghostUsed: false, spreeUsed: false, avenger: 0, lastMoved: 0,
    x: -1, y: -1, down: false, statuses: [], cooldowns: {},
    mp: o.mp ?? 0, maxMp: o.mp ?? 0, spells: o.spells ?? [], castStat: o.castStat ?? 10,
  };
}

export const initiativeScore = (u, d10) =>
  u.dex + (initiativeMod[u.weapon] ?? 0) + (armorInitMod[u.armor] ?? 0) + d10;

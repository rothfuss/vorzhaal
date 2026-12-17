// Pure formulas from doc 14 section 5. No RNG here: callers pass rolls.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const evasion = (dex, gear = 0) => Math.floor((dex - 10) / 2) + 5 + gear;
export const maxHpFor = (vit, level) => Math.round(20 + 2 * vit + level * (4 + vit / 10));

export function toHitPct({ mastery = 1, attackerDex = 10, flank = false, targetEvasion = 5, cover = 0, calledShot = 0, mod = 0 }) {
  const v = mod + 70 + mastery + Math.floor((attackerDex - 10) / 2) + (flank ? 10 : 0) - targetEvasion - cover - calledShot;
  return clamp(v, 5, 95);
}

export const critPct = ({ bonus = 0, flank = false, luck = 0 } = {}) => clamp(5 + bonus + (flank ? 10 : 0) + luck, 0, 100);

// weapon base + stat bonus, times mastery and multipliers, minus flat armor (min 1).
export function damage({ base, stat = 10, mastery = 1, flank = false, flankMult = 1.25, crit = false, resistMult = 1, armor = 0, power = 1 }) {
  let d = (base + Math.floor((stat - 10) / 2)) * (1 + 0.01 * mastery);
  if (flank) d *= flankMult;
  d *= power;
  if (crit) d *= 2;
  d *= resistMult;
  return Math.max(1, Math.round(d) - armor);
}

export const flanked = (target, attacker, allies) => {
  // Flank: an ally of the attacker is on the opposite side of the target.
  const ox = target.x - (attacker.x - target.x), oy = target.y - (attacker.y - target.y);
  return allies.some((a) => a.id !== attacker.id && !a.down && a.x === ox && a.y === oy);
};

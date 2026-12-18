// M7: persistent characters, XP and level-up, the skill shop (SP + random reveals) and save/load (doc 01 sec 2.5, doc 14 sec 1).
// Pure functions over plain JSON records, so a save is just JSON (localStorage or an export file).
import { SKILLS, formOptions, SKILL_MAX, EVOLVE_AT, pSum } from './skills.js';
import { SPELLS } from './spells.js';
import PROMO from '../data/promotions.json' with { type: 'json' };
import { SIGNATURE, buildCharacter, tierOf } from './characters.js';
import { applyEquip } from './items.js';
import COMP from '../data/companions.json' with { type: 'json' };
import { createRng } from './rng.js';
import { tierCost, tierOpensAt, incomeAt } from './progression.js';

export const LEVEL_CAP = 30;
export const START_REVEALS = 3; // autonomous default: a new character sees 3 tier-1 skills at level 1 (D56)
export const SAVE_VERSION = 1;

const early = (L) => Math.min(1, 0.4 + 0.0667 * (L - 1));
export const xpToNext = (L) => L >= LEVEL_CAP ? Infinity : Math.round(100 * Math.pow(L, 1.6) * early(L));
export const enemyXp = (level) => Math.round(5 * Math.pow(level, 1.5));

const classSkills = (cls) => Object.entries(SKILLS).filter(([id, k]) => k.class === cls && id !== SIGNATURE[cls]).map(([id]) => id);

// Reveal n random unrevealed skills from tiers the level has opened; `tier` forces the tier (tier-opening guarantee).
function reveal(rec, rng, n, tier) {
  for (let i = 0; i < n; i++) {
    const pool = classSkills(rec.cls).filter((id) => !rec.revealed.includes(id) && !rec.skills.includes(id)
      && rec.level >= tierOpensAt[SKILLS[id].tier] && (!tier || SKILLS[id].tier === tier));
    if (!pool.length) return;
    rec.revealed.push(rng.pick(pool));
  }
}

export function newCharacter({ id, name, cls, race = 'human', seed = 1, ...rest }) {
  const rec = { id, name, cls, race, level: 1, xp: 0, sp: incomeAt(1), skills: [], revealed: [], seed, skillXp: {}, skillLv: {}, forms: {}, breakthrough: [], field: {}, mastery: {}, wounds: [], ...rest };
  const rng = createRng(seed);
  reveal(rec, rng, START_REVEALS, 1);
  rec.seed = rng.getState();
  return rec;
}

// Add XP; returns the new record and level-up events. Multiple levels can come from one award.
export function gainXp(rec, amount) {
  const r = structuredClone(rec), events = [];
  if (r.level >= LEVEL_CAP) return { rec: r, events };
  r.xp += amount;
  const rng = createRng(r.seed);
  while (r.level < LEVEL_CAP && r.xp >= xpToNext(r.level)) {
    r.xp -= xpToNext(r.level);
    r.level++;
    const gain = incomeAt(r.level);
    r.sp += gain;
    const opened = tierOpensAt.indexOf(r.level);
    reveal(r, rng, 1, opened > 1 ? opened : 0);
    events.push({ type: 'levelUp', id: r.id, level: r.level, sp: gain });
  }
  if (r.level >= LEVEL_CAP) r.xp = 0;
  r.seed = rng.getState();
  return { rec: r, events };
}

// Doc 14: total enemy XP / 3 goes to each active participant not Fallen at the end.
export function awardBattleXp(party, enemyLevels, fallenIds = []) {
  const share = Math.round(enemyLevels.reduce((a, L) => a + enemyXp(L), 0) / 3);
  const events = [];
  const out = party.map((m) => {
    if (fallenIds.includes(m.id)) return m;
    const g = gainXp(m, share); events.push(...g.events); return g.rec;
  });
  return { party: out, share, events };
}

// ---- Skill shop -----------------------------------------------------------------------------------------
export function shopList(rec) {
  return rec.revealed.filter((id) => !rec.skills.includes(id)).map((id) => {
    const k = SKILLS[id], cost = tierCost[k.tier];
    const reason = rec.level < tierOpensAt[k.tier] ? `opens at level ${tierOpensAt[k.tier]}` : rec.sp < cost ? 'not enough SP' : null;
    return { id, name: k.name, tier: k.tier, cost, stub: !!k.stub, buyable: !reason, reason };
  });
}
export function buySkill(rec, id) {
  const item = shopList(rec).find((x) => x.id === id);
  if (!item) return { ok: false, reason: 'not on offer' };
  if (!item.buyable) return { ok: false, reason: item.reason };
  const r = structuredClone(rec);
  r.sp -= item.cost; r.skills.push(id); r.revealed = r.revealed.filter((x) => x !== id);
  return { ok: true, rec: r };
}
// No respec (doc 01): there is deliberately no refund function.

// ---- Records to battle units ----------------------------------------------------------------------------
// Persistent condition (M12, doc 60): rec.hp / rec.mp (null = full), rec.fallen, rec.wounds (list of attribute keys).
// One racial passive each (doc 28 section 3), at their level-1 strength. Granted to the battle unit, not bought.
export const RACE_SKILL = { human: 'quick_study', elf: 'keen_sight', dwarf: 'stonebound', halfling: 'slip_past', wildkin: 'sure_footed' };
export const toUnit = (rec, opts = {}) => {
  const u = buildCharacter({ id: rec.id, name: rec.name, cls: rec.cls, level: rec.level, skills: rec.skills, weapon: rec.weapon, armor: rec.armor, wounds: rec.wounds, ...opts });
  if (rec.equip) Object.assign(u, applyEquip(u, rec.equip, rec.level, tierOf));
  // Passive HP/MP bonuses are applied here (not in createCombat) so saved HP/MP stay meaningful.
  const hpB = pSum(u, 'hpPct'), mpB = pSum(u, 'mpPct');
  if (hpB) { u.maxHp = Math.round(u.maxHp * (1 + hpB / 100)); u.hp = u.maxHp; }
  if (mpB && u.maxMp) { u.maxMp = Math.round(u.maxMp * (1 + mpB / 100)); u.mp = u.maxMp; }
  const pb = PROMO.paths[rec.promo]?.bonus;
  if (pb) { // Class promotion (doc 19): attribute growth after promotion, applied as flat bonuses
    if (pb.hp) { u.maxHp = Math.round(u.maxHp * (1 + pb.hp / 100)); u.hp = u.maxHp; }
    if (pb.mp && u.maxMp) { u.maxMp = Math.round(u.maxMp * (1 + pb.mp / 100)); u.mp = u.maxMp; }
    u.str += pb.str ?? 0; u.dex += pb.dex ?? 0; u.armorReduction = Math.max(0, (u.armorReduction ?? 0) + (pb.armor ?? 0));
  }
  u.bonusApplied = true;
  if (rec.companion && COMP[rec.companion]) { Object.assign(u, structuredClone(COMP[rec.companion].unit ?? {}), rec.upgraded ? structuredClone(COMP[rec.companion].upgradeUnit ?? {}) : {}); u.companion = rec.companion; }
  if (RACE_SKILL[rec.race] && !u.skills.includes(RACE_SKILL[rec.race])) u.skills = [...u.skills, RACE_SKILL[rec.race]];
  u.woundCount = (rec.wounds ?? []).length;
  u.mastery = masteryLevel(rec.mastery?.[u.weapon]);
  // Evolutions of weapon mastery (levels 5/10/15 of the wielded family) and of the racial skill (character levels 5/10/15).
  for (const lv of [5, 10, 15]) {
    if (u.mastery >= lv && SKILLS[`wm_${u.weapon}_${lv}`] && !u.skills.includes(`wm_${u.weapon}_${lv}`)) u.skills = [...u.skills, `wm_${u.weapon}_${lv}`];
    const rk = RACE_SKILL[rec.race] && `${RACE_SKILL[rec.race]}_${lv}`;
    if (rk && rec.level >= lv && SKILLS[rk] && !u.skills.includes(rk)) u.skills = [...u.skills, rk];
  }
  if (rec.hp != null) u.hp = Math.max(0, Math.min(u.maxHp, rec.hp));
  if (rec.mp != null) u.mp = Math.max(0, Math.min(u.maxMp, rec.mp));
  if (rec.fallen) { u.down = true; u.fallen = true; u.hp = 0; }
  if (Object.keys(rec.skillLv ?? {}).length) u.skillLv = { ...rec.skillLv };
  if (Object.keys(rec.forms ?? {}).length) u.forms = structuredClone(rec.forms);
  return u;
};

// Weapon mastery (doc 28 section 5): rec.mastery[family] = XP, level 1-15 on the skill curve. Level feeds u.mastery (+1 to-hit, +1% damage per level).
export function masteryLevel(xp = 0) { let lv = 1; while (lv < 15 && xp >= skillNeed(lv)) { xp -= skillNeed(lv); lv++; } return lv; }

// ---- M7b: skill levels, use XP, evolutions, Breakthrough (doc 25, doc 54) ------------------------------------
// XP to go from skill level N to N+1 (doc 25 section 2); past 15 it costs 1.5x more per level.
export const skillNeed = (N) => Math.round(4.5 * Math.pow(N, 1.9) * (N >= 15 ? Math.pow(1.5, N - 14) : 1) - 1e-6);
export const skillCap = (rec, id) => (rec.breakthrough ?? []).includes(id) ? SKILL_MAX : 15;
const owned = (rec, id) => rec.skills.includes(id) || id === SIGNATURE[rec.cls] || !!SPELLS[id];

// Add skill XP to one skill. Returns the new record and events (skillLevelUp, evolutionReady).
export function addSkillXp(rec, id, amount) {
  const r = structuredClone(rec), events = [];
  if (!owned(r, id) || amount <= 0) return { rec: r, events };
  r.skillLv ??= {}; r.skillXp ??= {}; r.forms ??= {};
  let lv = r.skillLv[id] ?? 1, xp = (r.skillXp[id] ?? 0) + amount;
  const cap = skillCap(r, id);
  while (lv < cap && xp >= skillNeed(lv)) {
    xp -= skillNeed(lv); lv++;
    events.push({ type: 'skillLevelUp', id: r.id, skill: id, level: lv });
    if (EVOLVE_AT.includes(lv)) events.push({ type: 'evolutionReady', id: r.id, skill: id, at: lv });
  }
  if (lv >= cap) xp = Math.min(xp, skillNeed(lv) - 1 > 0 ? skillNeed(lv) - 1 : 0); // banked up to the gate
  r.skillLv[id] = lv; r.skillXp[id] = xp;
  return { rec: r, events };
}
// Evolutions the character has reached but not yet chosen: [{skill, at, options}]
export function pendingEvolutions(rec) {
  const out = [];
  for (const [id, lv] of Object.entries(rec.skillLv ?? {})) for (const at of EVOLVE_AT) {
    if (lv >= at && !(rec.forms?.[id] ?? []).some((f) => parseInt(f, 10) === at)) out.push({ skill: id, at, options: formOptions(id, at) });
  }
  return out;
}
export function chooseForm(rec, id, formId) {
  const at = parseInt(formId, 10);
  const p = pendingEvolutions(rec).find((x) => x.skill === id && x.at === at);
  if (!p || !p.options.some((o) => o.id === formId)) return { ok: false, reason: 'no such evolution pending' };
  // Evolutions come in order: 5 before 10 before 15.
  if (pendingEvolutions(rec).some((x) => x.skill === id && x.at < at)) return { ok: false, reason: 'choose the earlier evolution first' };
  const r = structuredClone(rec);
  (r.forms ??= {})[id] = [...(r.forms[id] ?? []), formId];
  return { ok: true, rec: r };
}
// Breakthrough Stone, trainer trial or quest reward: unlocks levels 16-20 for one skill that is already level 15.
export function grantBreakthrough(rec, id) {
  if ((rec.skillLv?.[id] ?? 1) < 15) return { ok: false, reason: 'skill must be level 15' };
  if ((rec.breakthrough ?? []).includes(id)) return { ok: false, reason: 'already unlocked' };
  const r = structuredClone(rec); (r.breakthrough ??= []).push(id);
  return { ok: true, rec: addSkillXp(r, id, 0).rec };
}
export const SKILL_POTION = { minor: 100, greater: 400, grand: 1500 };
export const useSkillPotion = (rec, id, size) => addSkillXp(rec, id, SKILL_POTION[size] ?? 0);

// After a battle: character XP (see awardBattleXp) plus the use XP the combat state collected, plus 3 participation XP
// for each owned passive (autonomous default D60: passives level slowly just by taking part).
// Copy HP/MP/Fallen back from a finished (or abandoned) battle. On victory Downed members stand at 1 HP; if the party fled
// (or the caller says so) Downed members become Fallen (D28).
const WOUND_ATTRS = ['str', 'dex', 'int', 'wis', 'vit'];
export function syncFromBattle(party, state, { fled = false } = {}) {
  return party.map((m) => {
    const u = state.units[m.id]; if (!u) return m;
    const r = { ...m };
    r.mp = u.mp;
    if (u.fallen || m.fallen || (u.down && fled)) { r.fallen = true; r.hp = 0; }
    else { r.hp = u.down ? 1 : u.hp; r.fallen = false; }
    if (u.woundCured) r.wounds = (m.wounds ?? []).slice(u.woundCured);
    if (u.woundNew && !r.fallen) {
      m = { ...m, wounds: r.wounds ?? m.wounds };
      const w = [...(m.wounds ?? [])];
      if (w.length < 3) w.push(WOUND_ATTRS[(m.level + w.length + (u.hp | 0)) % WOUND_ATTRS.length]);
      r.wounds = w;
    }
    return r;
  });
}
export const maxHpOf = (rec) => toUnit({ ...rec, hp: null, mp: null, fallen: false }).maxHp;
export const maxMpOf = (rec) => toUnit({ ...rec, hp: null, mp: null, fallen: false }).maxMp;
export const partyStatus = (party) => party.map((m) => ({ id: m.id, name: m.name, hp: m.fallen ? 0 : (m.hp ?? maxHpOf(m)), maxHp: maxHpOf(m), mp: m.mp ?? maxMpOf(m), maxMp: maxMpOf(m), fallen: !!m.fallen, wounds: (m.wounds ?? []).length }));
// Heal one record: fraction of max HP, or everything ('full') which also restores MP. Fallen members are not touched.
export function healRec(rec, amount) {
  if (rec.fallen) return rec;
  const mx = maxHpOf(rec), r = { ...rec };
  if (amount === 'full') { r.hp = null; r.mp = null; } else r.hp = Math.min(mx, (rec.hp ?? mx) + Math.max(1, Math.round(mx * amount)));
  return r;
}

export function finishBattle(party, state) {
  const foes = Object.values(state.units).filter((u) => u.side === 'enemy');
  const fallen = Object.values(state.units).filter((u) => u.side === 'party' && u.down).map((u) => u.id);
  const base = awardBattleXp(party, foes.map((f) => f.level), fallen);
  const events = [...base.events];
  const out = base.party.map((m) => {
    let r = m;
    for (const [id, xp] of Object.entries(state.useXp?.[m.id] ?? {})) {
      if (id.startsWith('mastery:')) { r = { ...r, mastery: { ...(r.mastery ?? {}), [id.slice(8)]: (r.mastery?.[id.slice(8)] ?? 0) + Math.round(xp) } }; continue; }
      const g = addSkillXp(r, id, xp); r = g.rec; events.push(...g.events);
    }
    if (!fallen.includes(m.id)) for (const id of m.skills) if (SKILLS[id]?.type === 'passive') { const g = addSkillXp(r, id, 3); r = g.rec; events.push(...g.events); }
    return r;
  });
  return { party: syncFromBattle(out, state), share: base.share, events };
}

// ---- Save / load ----------------------------------------------------------------------------------------
export const newGame = (members, extra = {}) => ({ version: SAVE_VERSION, savedAt: 0, party: members, flags: {}, ...extra });
export const serialize = (game, now = Date.now()) => JSON.stringify({ ...game, version: SAVE_VERSION, savedAt: now });

// Fill in fields that older saves lack, so new releases never strand a save. Unknown extra fields are kept.
export function migrate(g) {
  if (!g || typeof g !== 'object' || !Array.isArray(g.party)) return g;
  for (const m of [...g.party, ...(Array.isArray(g.reserve) ? g.reserve : [])]) {
    if (!m || typeof m !== 'object') continue;
    m.skillXp ??= {}; m.skillLv ??= {}; m.forms ??= {}; m.breakthrough ??= []; m.wounds ??= []; m.revealed ??= []; m.field ??= {}; m.mastery ??= {};
  }
  if (g.world && typeof g.world === 'object') { const w = g.world; w.flags ??= {}; w.stones ??= {}; w.relics ??= {}; w.visited ??= []; w.roamers ??= []; w.region ??= 'greenmarch'; }
  return g;
}
export function deserialize(text) {
  try { return deserializeUnsafe(text); } catch { return { ok: false, reason: 'save file is damaged' }; }
}
function deserializeUnsafe(text) {
  let g;
  try { g = JSON.parse(text); } catch { return { ok: false, reason: 'not valid JSON' }; }
  migrate(g);
  if (!g || typeof g !== 'object') return { ok: false, reason: 'not a save file' };
  if (g.version !== SAVE_VERSION) return { ok: false, reason: `unsupported save version ${g.version}` };
  if (!Array.isArray(g.party) || !g.party.length || g.party.length > 12) return { ok: false, reason: 'bad party' };
  for (const m of g.party) {
    if (!m || typeof m.id !== 'string' || !SIGNATURE[m.cls]) return { ok: false, reason: 'bad character' };
    if (!Number.isInteger(m.level) || m.level < 1 || m.level > LEVEL_CAP) return { ok: false, reason: `bad level for ${m.id}` };
    if (![...(m.skills ?? []), ...(m.revealed ?? [])].every((id) => SKILLS[id]?.class === m.cls || (SKILLS[id]?.promo && SKILLS[id].promo === m.promo))) return { ok: false, reason: `unknown skill on ${m.id}` };
    if (!(m.sp >= 0)) return { ok: false, reason: `bad SP for ${m.id}` };
    for (const [id, lv] of Object.entries(m.skillLv ?? {})) {
      if (!SKILLS[id] && !SPELLS[id]) return { ok: false, reason: `unknown skill level on ${m.id}` };
      if (!Number.isInteger(lv) || lv < 1 || lv > SKILL_MAX || (lv > 15 && !(m.breakthrough ?? []).includes(id))) return { ok: false, reason: `bad skill level on ${m.id}` };
    }
    for (const [id, fs] of Object.entries(m.forms ?? {})) if (!Array.isArray(fs) || fs.some((f) => !formOptions(id, parseInt(f, 10)).some((o) => o.id === f) || (m.skillLv?.[id] ?? 1) < parseInt(f, 10))) return { ok: false, reason: `bad form on ${m.id}` };
  }
  return { ok: true, game: g };
}

// Storage is anything with getItem/setItem/removeItem (localStorage in the browser, a Map wrapper in tests).
export const SLOT_KEY = (slot) => `rpg.save.${slot}`;
export function saveToStorage(storage, slot, game, now) { storage.setItem(SLOT_KEY(slot), serialize(game, now)); }
export function loadFromStorage(storage, slot) {
  const t = storage.getItem(SLOT_KEY(slot));
  return t == null ? { ok: false, reason: 'empty slot' } : deserialize(t);
}
export const slotInfo = (storage, slot) => { const r = loadFromStorage(storage, slot); return r.ok ? { slot, savedAt: r.game.savedAt, leader: r.game.party[0].name, level: Math.max(...r.game.party.map((m) => m.level)) } : null; };
export const exportFileName = (game) => `save-${game.party[0].name.toLowerCase().replace(/\W+/g, '-')}-L${Math.max(...game.party.map((m) => m.level))}.json`;

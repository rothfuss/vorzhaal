// Companions and the roster (M14, doc 20, doc 62): recruit at the party's average level, up to 6 active and 6 in reserve.
import COMP from '../data/companions.json' with { type: 'json' };
import { newCharacter, gainXp, xpToNext, shopList, buySkill, LEVEL_CAP } from './party.js';

export const COMPANIONS = COMP;
export const ACTIVE_MAX = 6, ROSTER_MAX = 12;
export const reserve = (game) => (game.reserve ??= []);
export const isRecruited = (game, id) => [...game.party, ...reserve(game)].some((m) => m.companion === id);

// Spend every SP on the cheapest buyable skills: the companion's "pre-set build" until a designer authors real ones.
export function autoBuild(rec) {
  let r = rec;
  for (let i = 0; i < 60; i++) {
    const it = shopList(r).filter((x) => x.buyable && !x.stub).sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id))[0];
    if (!it) break;
    const b = buySkill(r, it.id); if (!b.ok) break; r = b.rec;
  }
  return r;
}
const avgLevel = (game) => Math.max(1, Math.round(game.party.reduce((a, m) => a + m.level, 0) / game.party.length));

export function makeCompanion(id, level) {
  const c = COMP[id];
  let r = { ...newCharacter({ id: 'c_' + id, name: c.name, cls: c.cls, race: c.race, seed: 500 + id.length * 7 }), companion: id };
  while (r.level < level && r.level < LEVEL_CAP) r = gainXp(r, xpToNext(r.level)).rec;
  return autoBuild(r);
}
// Adds to the active party when there is room, else to the reserve. Returns where the member went.
export function recruit(game, id) {
  if (!COMP[id]) return { ok: false, reason: 'unknown companion' };
  if (isRecruited(game, id)) return { ok: false, reason: 'already in the party' };
  if (game.party.length + reserve(game).length >= ROSTER_MAX) return { ok: false, reason: 'roster full' };
  const rec = makeCompanion(id, avgLevel(game));
  if (game.party.length < ACTIVE_MAX) { game.party = [...game.party, rec]; return { ok: true, where: 'party', rec }; }
  reserve(game).push(rec); return { ok: true, where: 'reserve', rec };
}
// Swap an active member with a reserve member (the Leader, party[0], cannot leave).
export function swap(game, activeId, reserveId) {
  const a = game.party.findIndex((m) => m.id === activeId), b = reserve(game).findIndex((m) => m.id === reserveId);
  if (a < 0 || b < 0) return { ok: false, reason: 'not found' };
  if (a === 0) return { ok: false, reason: 'the Leader cannot be dismissed' };
  const out = game.party[a]; game.party[a] = game.reserve[b]; game.reserve[b] = out;
  return { ok: true };
}
export function toReserve(game, id) {
  const i = game.party.findIndex((m) => m.id === id);
  if (i <= 0 || game.party.length <= 1) return { ok: false, reason: i === 0 ? 'the Leader cannot be dismissed' : 'not found' };
  if (reserve(game).length + game.party.length > ROSTER_MAX) return { ok: false, reason: 'roster full' };
  reserve(game).push(game.party.splice(i, 1)[0]); return { ok: true };
}
export const companionUnitFlags = (rec) => (rec.companion ? { ...(COMP[rec.companion]?.unit ?? {}), ...(rec.upgraded ? COMP[rec.companion]?.upgradeUnit ?? {} : {}) } : {});
export const companionLuck = (rec) => (rec.companion ? (rec.upgraded && COMP[rec.companion]?.upgradeLuck) || COMP[rec.companion]?.luck || 0 : 0);

// Personal quests (doc 20, doc 66): each recruited companion has one small goal in the slice; finishing it upgrades their passive.
// `ctx` = { flags, gold, inTown }. Returns [{companion, text, gold}] for each quest completed now; spends gold itself.
export function personalQuests(game, ctx) {
  const done = [];
  for (const m of [...game.party, ...reserve(game)]) {
    const q = m.companion && COMP[m.companion]?.personal;
    if (!q || m.upgraded) continue;
    if (q.needs && !ctx.flags[q.needs]) continue;
    if (q.town && !ctx.inTown) continue;
    if (q.gold) continue; // gold quests are paid by choice (payPersonalQuest)
    m.upgraded = true; done.push({ companion: m.companion, text: q.text, gold: q.gold ?? 0 });
  }
  return done;
}
// Gold-based personal quests are never taken automatically: the town menu offers them.
export function pendingGoldQuests(game) {
  return [...game.party, ...reserve(game)].filter((m) => m.companion && !m.upgraded && COMP[m.companion]?.personal?.gold).map((m) => ({ id: m.companion, name: m.name, gold: COMP[m.companion].personal.gold }));
}
export function payPersonalQuest(game, id) {
  const m = [...game.party, ...reserve(game)].find((x) => x.companion === id), q = COMP[id]?.personal;
  if (!m || !q?.gold || m.upgraded) return { ok: false, reason: 'nothing to pay' };
  if (game.world.gold < q.gold) return { ok: false, reason: 'not enough gold' };
  game.world.gold -= q.gold; m.upgraded = true; return { ok: true, text: q.text };
}
// Banter: a random line from a recruited, standing active companion.
export function banterLine(game, rng) {
  const pool = game.party.filter((m) => m.companion && !m.fallen && COMP[m.companion]?.banter?.length);
  if (!pool.length) return null;
  const m = rng.pick(pool); return { companion: m.companion, text: rng.pick(COMP[m.companion].banter) };
}

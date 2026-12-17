// Spell resolution (M4, extended in M8). combat.js passes in the helpers it owns (ctx) to avoid a circular import.
import { SPELLS, TIER_DMG, SHAPE_SCALE, HARMFUL, affected } from './spells.js';
import { spellFx, skillMods, powerCtx, statusOf, hasStatus, removeStatus, addStatus, zoneReduction, soak, dmgTakenOf, evilOf, pSum, pAny } from './skills.js';

const sum = (u, key) => u.statuses.reduce((a, st) => a + (st[key] ?? 0), 0);
const avg = (tier) => (TIER_DMG[tier][0] + TIER_DMG[tier][1]) / 2;

// Healing number for a spell (1.1x the damage table, scaled by the casting stat; doc 12 and doc 14).
export const healAmount = (u, k, power = 1) => k.enemy ? Math.round(u.weaponBase * (k.scale ?? 1) * power) :
  Math.round(avg(k.tier) * 1.1 * (SHAPE_SCALE[k.shape] ?? 1) * power * (1 + Math.max(0, u.castStat - 10) / 100));

export function spellDamage(u, k, e, t, rng, { chainIndex = 0, power = 1, terrain = 0 } = {}) {
  const [lo, hi] = TIER_DMG[k.tier] ?? [0, 0];
  let d;
  if (k.enemy) d = (rng ? rng.int(90, 110) / 100 : 1) * u.weaponBase * (k.scale ?? 1) * (e.power ?? 1) * (1 + sum(u, 'dmgPct') / 100);
  else {
    d = (rng ? rng.int(lo, hi) : (lo + hi) / 2) * (e.power ?? 1) * SHAPE_SCALE[k.shape];
    d *= (1 + Math.max(0, u.castStat - 10) / 100) * (1 + (sum(u, 'spellPct') + pSum(u, 'spellPct') + (e.element ? pSum(u, e.element + 'Dmg') : 0)) / 100) * (1 + sum(u, 'dmgPct') / 100) * power;
  }
  if (powerCtx.unit === u.id) d *= powerCtx.mult;
  if (u.enrage) d *= u.enrage;
  const at = statusOf(u, 'attune');
  if (at && e.element) d *= at.element === e.element ? 1.25 : 0.75;
  if (e.element === 'holy' && hasStatus(u, 'avatar')) d *= 2;
  if (terrain) d *= 1 + terrain / 100;
  d *= 0.75 ** chainIndex;
  if (t) {
    d *= t.weak.includes(e.element) ? 1.5 : t.resist.includes(e.element) ? 0.5 : 1;
    if (e.undeadMult && t.tags.includes('undead')) d *= e.undeadMult;
    if (e.bossMult && t.boss) d *= e.bossMult;
    if (e.evilMult && evilOf(t)) d *= e.evilMult;
  }
  return d;
}

// Enemy standing directly behind `t` as seen from `u` (used by Piercing Darts, Thornlash and Flame Reach).
export function enemyBehind(s, u, t) {
  const dx = Math.abs(t.x - u.x) >= Math.abs(t.y - u.y) ? Math.sign(t.x - u.x) : 0, dy = dx ? 0 : Math.sign(t.y - u.y);
  return Object.values(s.units).find((x) => !x.down && x.side !== u.side && x.x === t.x + dx && x.y === t.y + dy) ?? null;
}

export function runSpell(ctx, s, rng, u, k, cmd, events) {
  const fx = u.forms?.[k.id]?.length || (u.skillLv?.[k.id] ?? 1) >= 20 ? spellFx(u, k.id) : {};
  const area = affected(s, u, k, cmd);
  const power = ctx.consumePower(u);
  const foes = area.filter((t) => t.side !== u.side && !t.down);
  const friends = area.filter((t) => t.side === u.side && !t.down);
  const terrain = ctx.terrainBonus ? ctx.terrainBonus(s, u) : 0;
  for (const e of k.effects) {
    switch (e.op) {
      case 'damage': {
        let spared = pSum(u, 'ffExclude');
        const victims = area.filter((t) => {
          if (t.down || t.id === u.id) return false;
          if (t.side !== u.side) return true;
          if (k.enemy || e.ff === false || k.shape === 'single' || k.shape === 'chain') return false;
          if (spared > 0) { spared--; return false; }
          return true;
        });
        const strike = (t, e) => {
          if (t.down) return;
          if (t.side !== u.side && hasStatus(t, 'mirror') && !e.reflected && t.id !== u.id) { // Spell Mirror: bounce the first hostile spell back
            removeStatus(t, 'mirror'); events.push({ type: 'reflected', unit: t.id, from: u.id, spell: k.id });
            return strike(u, { ...e, reflected: true });
          }
          if (e.evilOnly && !evilOf(t)) return;
          const idx = k.shape === 'chain' ? foes.indexOf(t) : 0;
          let d = spellDamage(u, k, e, t, rng, { chainIndex: idx, power, terrain });
          let dr = zoneReduction(s, t) + pSum(t, 'spellDr') + ctx.sumStatus(t, 'spellDr') + (ctx.allySpellDr ? ctx.allySpellDr(s, t) : 0);
          for (const st of t.statuses) if (st.dr && st.id !== 'bodyguard') dr += st.dr;
          d *= 1 - Math.min(dr, 0.6);
          d *= 1 + dmgTakenOf(t);
          d = Math.max(1, Math.round(d));
          const real = soak(t, d);
          t.hp = Math.max(0, t.hp - real);
          removeStatus(t, 'sleep');
          if ((e.drain || fx.drain) && real > 0) u.hp = Math.min(u.maxHp, u.hp + Math.round(real * 0.5));
          if (e.undeadExecutePct && t.hp > 0 && t.tags.includes('undead') && t.hp / t.maxHp < e.undeadExecutePct / 100) { t.hp = 0; events.push({ type: 'banished', unit: t.id }); }
          events.push({ type: 'spellHit', unit: u.id, target: t.id, damage: real, element: e.element, spell: cmd.spell ?? cmd.skill, friendly: t.side === u.side });
          if (e.status && t.hp > 0 && rng.chance(fx.statusChance ?? e.chance ?? 100)) ctx.applyStatus(s, rng, u, t, { ...e.status }, events);
          if (fx.extraStatus && t.hp > 0) ctx.applyStatus(s, rng, u, t, { ...fx.extraStatus }, events);
          ctx.damageEnd(s, rng, u, t, events);
        };
        const multi = k.shape === 'single' && k.targeting === 'enemy' && (fx.darts || fx.lance || fx.volley || fx.heavy || fx.pierce || fx.starfall || fx.briar);
        if (!multi) { victims.forEach((t) => strike(t, e)); break; }
        // Evolved single-target damage spells: several darts, piercing, a lance, a volley (doc 26).
        const first = victims[0];
        if (!first) break;
        const inReach = (x) => !x.down && x.side !== u.side && Math.abs(x.x - u.x) + Math.abs(x.y - u.y) <= k.range + (u.skillLv || u.forms ? skillMods(u, k.id).range : 0);
        const darts = fx.starfall ? Array(10).fill(0.5) : fx.lance ? [2.2] : fx.volley ? Array(fx.volley).fill(0.5) : (fx.darts ?? [1]);
        const pool = Object.values(s.units).filter(inReach).sort((a, b) => (a === first ? -1 : b === first ? 1 : 0) || (Math.abs(a.x - u.x) + Math.abs(a.y - u.y)) - (Math.abs(b.x - u.x) + Math.abs(b.y - u.y)) || a.id.localeCompare(b.id));
        const alt = fx.split && cmd.target2 && inReach(s.units[cmd.target2] ?? {}) ? s.units[cmd.target2] : null;
        darts.forEach((p, i) => {
          let t = first;
          if (fx.starfall) t = pool[i % pool.length] ?? first;
          else if (fx.volley) t = pool[rng.int(0, pool.length - 1)] ?? first;
          else if (fx.spread) t = pool[i % Math.min(fx.spread, pool.length)] ?? first;
          else if (alt && i % 2 === 1) t = alt;
          const ee = { ...e, power: (e.power ?? 1) * p * (fx.heavy ?? 1) };
          if (fx.lance) { ee.status = { id: 'stun', rounds: 1 }; ee.chance = 25; }
          strike(t, ee);
          if (fx.pierce) { const b = enemyBehind(s, u, t); if (b) strike(b, { ...ee, status: undefined }); }
        });
        // Briar Lance: the thorns also tear every enemy next to the target and root them.
        if (fx.briar) for (const o of pool.filter((x) => x !== first && Math.abs(x.x - first.x) + Math.abs(x.y - first.y) <= 1)) { strike(o, { ...e, power: (e.power ?? 1) * 0.6 }); ctx.applyStatus(s, rng, u, o, { id: 'root', rounds: 2 }, events); }
        break;
      }
      case 'heal': {
        const base = Math.round(healAmount(u, k, e.power ?? 1) * (fx.healMult ?? 1));
        const src = cmd.spell ?? cmd.skill;
        const main = s.units[cmd.target];
        if (fx.raise && main?.down && !main.fallen && main.side === u.side) {
          main.down = false; main.hp = Math.max(1, Math.round(main.maxHp * fx.raise / 100)); main.statuses = [];
          events.push({ type: 'revived', unit: u.id, target: main.id, hp: main.hp, source: src });
          break;
        }
        const live = (x) => !x.down && x.side === u.side;
        if (fx.aria) { // Aria of Ages: everyone heals 30%, is cleansed and hasted for a round.
          for (const t of Object.values(s.units).filter(live)) {
            ctx.applyHeal(s, u, t, Math.round(t.maxHp * 0.3), src, events);
            for (const st of t.statuses.filter((q) => HARMFUL.includes(q.id))) { removeStatus(t, st.id); events.push({ type: 'statusCured', unit: t.id, status: st.id }); }
            ctx.applyStatus(s, rng, u, t, { id: 'haste', rounds: 1, buff: true }, events);
          }
          break;
        }
        const near = (c, r) => Object.values(s.units).filter((x) => live(x) && Math.abs(x.x - c.x) + Math.abs(x.y - c.y) <= r);
        const regen = (t, total, rounds) => { addStatus(t, { id: 'regen', hot: Math.max(1, Math.round(total / rounds)), rounds, buff: true, src: u.id }); events.push({ type: 'statusApplied', unit: t.id, status: 'regen', rounds }); };
        if (fx.renewal && main) { for (const t of near(main, fx.renewal.radius)) regen(t, base, fx.renewal.rounds); break; }
        for (const t of friends) {
          ctx.applyHeal(s, u, t, e.full || fx.restore ? t.maxHp : base, src, events);
          if (fx.restore) { // Divine Restoration: cleanse everything, then chain to the two most hurt allies nearby.
            for (const st of t.statuses.filter((q) => HARMFUL.includes(q.id))) { removeStatus(t, st.id); events.push({ type: 'statusCured', unit: t.id, status: st.id }); }
            for (const o of near(t, 3).filter((x) => x.id !== t.id).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id.localeCompare(b.id)).slice(0, 2)) {
              ctx.applyHeal(s, u, o, o.maxHp, src, events);
              for (const st of o.statuses.filter((q) => HARMFUL.includes(q.id))) removeStatus(o, st.id);
            }
          }
          if (fx.cure) for (const st of t.statuses.filter((q) => fx.cure.includes(q.id))) { removeStatus(t, st.id); events.push({ type: 'statusCured', unit: t.id, status: st.id }); }
          if (fx.cureOne) { const st = t.statuses.find((q) => HARMFUL.includes(q.id)); if (st) { removeStatus(t, st.id); events.push({ type: 'statusCured', unit: t.id, status: st.id }); } }
          if (fx.shield) { addStatus(t, { id: 'absorb', absorb: fx.shield.base + fx.shield.perLevel * u.level, rounds: 3, buff: true, src: u.id }); events.push({ type: 'statusApplied', unit: t.id, status: 'absorb', rounds: 3 }); }
          if (fx.hot) regen(t, base * 0.5, fx.hot);
          if (fx.buff) ctx.applyStatus(s, rng, u, t, { ...fx.buff }, events);
          if (fx.splash) for (const o of near(t, fx.splash.radius).filter((x) => x.id !== t.id).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id.localeCompare(b.id)).slice(0, fx.splash.max ?? 9))
            ctx.applyHeal(s, u, o, Math.round(base * fx.splash.pct), src, events);
        }
        break;
      }
      case 'hot': {
        const total = healAmount(u, k) * (e.total ?? 1) * (powerCtx.unit === u.id ? powerCtx.mult : 1);
        for (const t of friends) {
          const mult = e.forestMult && ctx.tileAt(s, t) === 'T' ? e.forestMult : 1;
          addStatus(t, { id: 'regen', hot: Math.max(1, Math.round(total * mult / e.rounds)), rounds: e.rounds, buff: true, src: u.id });
          events.push({ type: 'statusApplied', unit: t.id, status: 'regen', rounds: e.rounds });
        }
        break;
      }
      case 'revive': {
        const t = s.units[cmd.target];
        if (e.costHpPct) u.hp = Math.max(1, u.hp - Math.round(u.maxHp * e.costHpPct / 100));
        const wasFallen = t.fallen;
        if (t.fallen) { t.fallen = false; t.woundNew = !pAny(u, 'noWound'); }
        t.down = false; t.downRounds = 0; t.hp = Math.max(1, Math.round(t.maxHp * (e.pct + pSum(u, 'raiseHpBonus') + (wasFallen ? pSum(u, 'fallenHp') : 0)) / 100)); t.statuses = [];
        events.push({ type: 'revived', unit: u.id, target: t.id, hp: t.hp, source: cmd.spell ?? cmd.skill, wound: !!t.woundNew });
        break;
      }
      case 'reviveAll': {
        for (const t of Object.values(s.units).filter((x) => x.side === u.side && x.down && (!x.fallen || e.fallen) && Math.abs(x.x - u.x) + Math.abs(x.y - u.y) <= (e.radius ?? 99))) {
          if (t.fallen) { t.fallen = false; t.woundNew = !pAny(u, 'noWound'); }
          t.down = false; t.downRounds = 0; t.hp = Math.max(1, Math.round(t.maxHp * e.pct / 100)); t.statuses = [];
          events.push({ type: 'revived', unit: u.id, target: t.id, hp: t.hp, source: cmd.skill ?? cmd.spell });
        }
        break;
      }
      case 'reviveOne': {
        const t = Object.values(s.units).filter((x) => x.side === u.side && x.down && !x.fallen && Math.abs(x.x - u.x) + Math.abs(x.y - u.y) <= (e.radius ?? 99)).sort((a, b) => a.id.localeCompare(b.id))[0];
        if (t) { t.down = false; t.hp = Math.max(1, Math.round(t.maxHp * e.pct / 100)); t.statuses = []; events.push({ type: 'revived', unit: u.id, target: t.id, hp: t.hp, source: cmd.spell }); }
        break;
      }
      case 'pullCenter': for (const t of foes) ctx.pullToward(s, t, cmd.x, cmd.y, e.tiles, events); break;
      case 'zoneTick':
        s.zones.push({ x: cmd.x, y: cmd.y, radius: k.radius, rounds: e.rounds + 1, side: u.side, damageReduction: 0, tick: { spell: k.id, element: e.element, power: e.power }, caster: u.id });
        events.push({ type: 'groundFx', unit: u.id, x: cmd.x, y: cmd.y });
        break;
      case 'status': {
        const spec = { ...e }; for (const key of ['op', 'to', 'chance', 'ai', 'tag', 'radius']) delete spec[key];
        let list = [];
        if (e.to === 'enemies') list = foes;
        else if (e.to === 'allies') list = friends;
        else if (e.to === 'target') list = [s.units[cmd.target]].filter(Boolean);
        else if (e.to === 'self') list = [u];
        for (const t of list) {
          if (t.down) continue;
          if (e.tag && !t.tags.includes(e.tag)) continue;
          if (e.chance !== undefined && !rng.chance(e.chance)) continue;
          ctx.applyStatus(s, rng, u, t, spec, events);
        }
        break;
      }
      case 'absorb': {
        const list = e.to === 'self' ? [u] : e.to === 'allies' ? friends : [s.units[cmd.target]].filter(Boolean);
        for (const t of list) {
          addStatus(t, { id: 'absorb', absorb: e.base + (e.perLevel ?? 0) * u.level, rounds: e.rounds ?? 99, buff: true, src: u.id });
          events.push({ type: 'statusApplied', unit: t.id, status: 'absorb', rounds: e.rounds ?? 99 });
        }
        break;
      }
      case 'cure': {
        const ids = e.ids ?? HARMFUL;
        const list = e.all ? (k.shape === 'single' ? [s.units[cmd.target] ?? u] : friends) : [s.units[cmd.target] ?? u];
        for (const t of list) {
          const found = t.statuses.filter((st) => ids.includes(st.id));
          const take = e.ids || e.all ? found : found.slice(0, 1);
          take.forEach((st) => { removeStatus(t, st.id); events.push({ type: 'statusCured', unit: t.id, status: st.id }); });
        }
        break;
      }
      case 'dispel': {
        for (const t of foes) for (const st of t.statuses.filter((x) => x.buff)) { removeStatus(t, st.id); events.push({ type: 'statusCured', unit: t.id, status: st.id, dispelled: true }); }
        break;
      }
      case 'push': for (const t of foes) if (!t.down) ctx.pushUnit(s, u, t, e.tiles, events); break;
      case 'imbueSelf': {
        const spec = { id: 'imbue', element: e.element, bonusPct: 0.3 + (fx.imbueBonus ?? 0), rounds: fx.imbueRounds ?? e.rounds, burnChance: fx.burnChance, reach: fx.reach, trail: fx.trail, phoenix: fx.phoenix };
        ctx.applyStatus(s, rng, u, u, spec, events);
        if (fx.allies) for (const a of Object.values(s.units)) if (a.side === u.side && !a.down && a.id !== u.id && Math.abs(a.x - u.x) + Math.abs(a.y - u.y) <= 1) ctx.applyStatus(s, rng, u, a, { ...spec }, events);
        break;
      }
      default: if (ctx.runExtra && ctx.runExtra(s, rng, u, k, e, cmd, events)) break; throw new Error(`unknown spell op ${e.op}`);
    }
  }
}
export { SPELLS, pAny };

// A lingering storm zone (Storm of Ages) hits every enemy inside at each round start.
export function zoneTick(ctx, s, rng, z, events) {
  const caster = s.units[z.caster];
  if (!caster) return;
  const k = SPELLS[z.tick.spell];
  for (const t of Object.values(s.units)) {
    if (t.down || t.side === z.side || Math.abs(t.x - z.x) + Math.abs(t.y - z.y) > z.radius) continue;
    let d = spellDamage(caster, k, { element: z.tick.element, power: z.tick.power }, t, rng);
    d = Math.max(1, Math.round(d * (1 - Math.min(0.6, pSum(t, 'spellDr') + ctx.sumStatus(t, 'spellDr'))) * (1 + dmgTakenOf(t))));
    const real = soak(t, d);
    t.hp = Math.max(0, t.hp - real);
    removeStatus(t, 'sleep');
    events.push({ type: 'spellHit', unit: caster.id, target: t.id, damage: real, element: z.tick.element, spell: z.tick.spell, friendly: false });
    ctx.damageEnd(s, rng, caster, t, events);
  }
}

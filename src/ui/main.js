import { createCombat, applyCommand, upcoming, blockedSet, occupiedSet, zocExtra } from '../engine/combat.js';
import { buildCharacter, makeEnemy } from '../engine/characters.js';
import { loadout } from '../engine/progression.js';
import { parseGrid, findPath, reachable } from '../engine/grid.js';
import { planTurn } from '../engine/ai.js';
import { SKILLS, canUse, effectiveRange } from '../engine/skills.js';
import { SPELLS, canCast, affected, areaTiles, getSpell } from '../engine/spells.js';
import { spawnEnemy, BOSSES } from '../engine/bestiary.js';
import { ABILITIES } from '../engine/spells.js';
import * as W from '../engine/world.js';
import * as JR from '../engine/journal.js';
import * as V from '../engine/inventory.js';
import * as I from '../engine/items.js';
import * as R from '../engine/roster.js';
import * as D from '../engine/dialogue.js';
import { tile as artTile, avatar, avatarURL, heroKey, drawToken, biomeOf, MONSTERS } from './art.js';
import { sfx, eventSound, isMuted, setMuted } from './audio.js';
import { drawWorld } from './worldview.js';
import { newCharacter, newGame, toUnit, finishBattle, pendingEvolutions, chooseForm, shopList, buySkill, saveToStorage, loadFromStorage, serialize, deserialize, exportFileName, xpToNext } from '../engine/party.js';

const TILE = 48;
const COLORS = { '.': '#3d5a2a', T: '#1f3d1a', R: '#6b6b6b', '#': '#222', '~': '#1d3f7a', ',': '#3a6a8a', '^': '#b8431a', '=': '#8a6a3a', I: '#bfe3f0', M: '#9aa', S: '#7a5a34', D: '#6a4a2a', P: '#3d5a2a', E: '#3d5a2a', B: '#3d5a2a' };
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let biome = 'grass';
const imgs = new Map();
const avImg = (key, px = 48) => { const k = key + px; if (!imgs.has(k)) imgs.set(k, avatarURL(key, px * 2)); return imgs.get(k); };
const FALLBACK_FOE = { brute: 'orc_warrior', caster: 'dark_acolyte', archer: 'goblin_archer', skirmisher: 'wolf', swarm: 'giant_rat', boss: 'gravelmaw' };
export const avatarKeyOf = (u) => u.side === 'party' ? heroKey(u.cls ?? 'warrior', u.name) : (MONSTERS[u.template] ? u.template : FALLBACK_FOE[u.ai] ?? 'orc_warrior');
let mode = 'battle', enc = null;
const setMode = (v) => { mode = v; document.body.dataset.mode = v; };
document.body.dataset.mode = 'battle';
let state, seed = 1, hover = null, pending = null, level = 5, timer = null;
window.__vz = () => state;
const $ = (id) => document.getElementById(id);

const PARTY = ['warrior', 'rogue', 'cleric', 'mage', 'ranger', 'paladin'];
const ENCOUNTERS = {
  mixed: null,
  casters: [['goblin_shaman'], ['goblin_archer'], ['goblin_archer'], ['ogre'], ['banshee']],
  haunted: [['moor_hag'], ['banshee'], ['swamp_wisp'], ['swamp_wisp'], ['bandit_thug']],
  skies: [['thunder_drake'], ['cloud_elemental'], ['hill_giant'], ['frost_wyrmling']],
};
for (const id of ['gravelmaw', 'ignarax', 'ogre_chieftain', 'maelthra', 'skathrel', 'nyxiel', 'hollow_archivist', 'captain_redtide', 'frostmaw', 'vael_ashmourn', 'cindermaw', 'lich_queen', 'vorzhaal']) ENCOUNTERS['boss: ' + id] = [[id]];
let encounter = 'mixed';
const FOES = [['Brute', 'brute', 'B'], ['Brute', 'brute', 'B'], ['Archer', 'archer', 'a'], ['Archer', 'archer', 'a'], ['Skirmisher', 'skirmisher', 's']];

let game = null; // campaign mode: persistent character records (M7); null = the fixed-level demo
function roster() {
  const party = game ? game.party.map((m, i) => toUnit(m, { glyph: m.name[0].toUpperCase() })) : PARTY.map((c, i) => buildCharacter({ id: 'p' + i, name: c[0].toUpperCase() + c.slice(1), cls: c, level, glyph: c[0].toUpperCase(), skills: loadout(c, level).skills }));
  const lv = game ? Math.max(1, Math.round(game.party.reduce((a, m) => a + m.level, 0) / game.party.length)) : level;
  const foes = ENCOUNTERS[encounter] ? ENCOUNTERS[encounter].map(([id], i) => spawnEnemy(id, { uid: 'e' + i, level: lv })) : FOES.map(([n, a, g], i) => makeEnemy({ id: 'e' + i, name: n, level: lv, archetype: a, glyph: g }));
  return [...party, ...foes];
}

async function start() {
  const list = await (await fetch('src/data/maps/index.json')).json();
  list.forEach((f) => $('maps').add(new Option(f.replace('.json', ''), f)));
  for (const L of [1, 3, 5, 10, 15, 20, 30]) $('lvl').add(new Option('Level ' + L, L));
  $('lvl').value = level;
  for (const k of Object.keys(ENCOUNTERS)) $('enc').add(new Option(k, k));
  $('enc').onchange = () => { encounter = $('enc').value; load(); };
  $('maps').onchange = () => load();
  $('lvl').onchange = () => { level = +$('lvl').value; load(); };
  $('end').onclick = () => run({ type: 'endTurn', unit: state.active });
  $('undo').onclick = () => run({ type: 'undoMove', unit: state.active });
  $('reseed').onclick = () => { seed++; load(); };
  cv.onclick = onClick; cv.onmousemove = (e) => { hover = tileFrom(e); draw(); };
  $('maps').value = list[2];
  await load();
}

async function load() {
  const mapDoc = await (await fetch('src/data/maps/' + $('maps').value)).json();
  biome = biomeOf($('maps').value);
  ({ state } = createCombat({ tiles: mapDoc.tiles, units: roster(), seed }));
  pending = null; $('log').textContent = '';
  log(`${mapDoc.name}, level ${level}, seed ${seed}`);
  refresh(); scheduleEnemy();
}

const tileFrom = (e) => { const r = cv.getBoundingClientRect(), k = r.width / cv.width; return { x: Math.floor((e.clientX - r.left) / (TILE * k)), y: Math.floor((e.clientY - r.top) / (TILE * k)) }; };
const nameOf = (id) => state.units[id]?.name ?? id;

function describe(ev) {
  const n = (id) => nameOf(id);
  switch (ev.type) {
    case 'rejected': return 'Rejected: ' + ev.reason;
    case 'moved': return ev.teleport ? `${n(ev.unit)} teleports` : ev.charge ? `${n(ev.unit)} charges` : ev.cost ? `${n(ev.unit)} moves (${ev.cost} Steps)` : null;
    case 'skillUsed': return `${n(ev.unit)} uses ${SKILLS[ev.skill].name}`;
    case 'attackHit': return `${n(ev.unit)} hits ${n(ev.target)} for ${ev.damage}${ev.crit ? ' (crit)' : ''}${ev.flank ? ' (flank)' : ''}${ev.extra ? ` (+${ev.extra} bonus)` : ''}`;
    case 'attackMiss': return `${n(ev.unit)} misses ${n(ev.target)}`;
    case 'unitDowned': return `${n(ev.unit)} is Downed!`;
    case 'statusApplied': return `${n(ev.unit)} is ${ev.status} (${ev.rounds})`;
    case 'statusResisted': return `${n(ev.unit)} resists ${ev.status} (${ev.why})`;
    case 'guarded': return `${n(ev.unit)} takes the hit for ${n(ev.target)}`;
    case 'riposte': return `${n(ev.unit)} ripostes`;
    case 'evaded': return `${n(ev.unit)} slips away`;
    case 'decoyPopped': return `${n(ev.unit)}'s decoy absorbs the blow`;
    case 'abilityUsed': return ABILITIES[ev.ability].cast ? null : `${n(ev.unit)} uses ${ABILITIES[ev.ability].name}`;
    case 'phaseChange': return `*** ${ev.announce} (${ev.name}) ***`;
    case 'interruptResisted': return `${n(ev.unit)} shrugs off the interruption`;
    case 'castStarted': return `${n(ev.unit)} begins to cast ${getSpell(ev.spell).name}...`;
    case 'castResolved': return `${getSpell(ev.spell).name} takes effect!`;
    case 'castInterrupted': return `${n(ev.unit)}'s ${getSpell(ev.spell).name} is interrupted (${ev.why})`;
    case 'castFizzled': return `${n(ev.unit)}'s ${getSpell(ev.spell).name} fizzles`;
    case 'spellCast': return `${n(ev.unit)} casts ${getSpell(ev.spell).name} (${ev.mp} MP)`;
    case 'spellHit': return `  ${n(ev.target)} takes ${ev.damage} ${ev.element}${ev.friendly ? ' (friendly fire!)' : ''}`;
    case 'revived': return `${n(ev.target)} is raised with ${ev.hp} HP`;
    case 'statusCured': return `${n(ev.unit)} is cured of ${ev.status}`;
    case 'heal': return `${n(ev.target)} heals ${ev.amount}`;
    case 'dot': return `${n(ev.unit)} takes ${ev.damage} (${ev.kind})`;
    case 'killingSpree': return `${n(ev.unit)}: Killing Spree resets cooldowns`;
    case 'pushed': return `${n(ev.unit)} is pushed`;
    case 'turnStart': return `-- ${n(ev.unit)}'s turn`;
    case 'primalForm': return `*** ${n(ev.unit)} erupts into Primal Form! (+30% damage, +20% damage reduction, 4 rounds) ***`;
    case 'roundStart': return `=== Round ${ev.round}`;
    case 'combatEnd': return ev.result === 'victory' ? 'VICTORY' : 'Your party has been lost.';
    default: return null;
  }
}

function run(cmd) {
  const r = applyCommand(state, cmd);
  state = r.state; pending = null;
  r.events.forEach((ev) => { const t = describe(ev); if (t) log(t); });
  fxEvents(r.events);
  { const snd = r.events.map(eventSound).filter(Boolean); if (snd.length) sfx(snd.includes('crit') ? 'crit' : snd.includes('down') ? 'down' : snd[0]); }
  if (game && r.events.some((e) => e.type === 'combatEnd')) battleOver();
  refresh(); scheduleEnemy();
}

function scheduleEnemy() {
  clearTimeout(timer);
  if (state.over || state.units[state.active].side !== 'enemy') return;
  timer = setTimeout(() => {
    const cmds = planTurn(state);
    const step = () => { const c = cmds.shift(); if (!c || state.over) return; run(c); if (cmds.length) setTimeout(step, 250); };
    step();
  }, 350);
}

function onClick(e) {
  const t = tileFrom(e), u = state.units[state.active];
  if (state.over || u.side !== 'party') return;
  const foe = Object.values(state.units).find((x) => x.side === 'enemy' && !x.down && x.x === t.x && x.y === t.y);
  const ally = Object.values(state.units).find((x) => x.side === 'party' && !x.down && x.x === t.x && x.y === t.y);
  if (pending?.rally) {
    const tgt = pending.rally === 'revive' ? Object.values(state.units).find((x) => x.side === 'party' && x.down && x.x === t.x && x.y === t.y) : ally;
    const mode = pending.rally; pending = null;
    if (!tgt) return refresh();
    return run({ type: 'rally', unit: u.id, target: tgt.id, mode });
  }
  if (pending?.spell) {
    const k = SPELLS[pending.spell], cmd = { type: 'cast', unit: u.id, spell: pending.spell };
    const downed = Object.values(state.units).find((x) => x.side === 'party' && x.down && x.x === t.x && x.y === t.y);
    if (k.targeting === 'enemy' && foe) cmd.target = foe.id;
    else if (k.targeting === 'ally' && ally) cmd.target = ally.id;
    else if (k.targeting === 'downed' && downed) cmd.target = downed.id;
    else if (k.targeting === 'tile' || k.targeting === 'line') { cmd.x = t.x; cmd.y = t.y; }
    else { pending = null; return refresh(); }
    return run(cmd);
  }
  if (pending?.attack) { pending = null; if (foe) return run({ type: 'attack', unit: u.id, target: foe.id }); return refresh(); }
  if (pending) {
    const k = SKILLS[pending.skill], cmd = { type: 'skill', unit: u.id, skill: pending.skill, ...(pending.element ? { element: pending.element } : {}) };
    if (k.targeting === 'enemy' && foe) cmd.target = foe.id;
    else if (k.targeting === 'ally' && ally) cmd.target = ally.id;
    else if (k.targeting === 'tile') { cmd.x = t.x; cmd.y = t.y; }
    else { pending = null; return refresh(); }
    return run(cmd);
  }
  if (foe) return run({ type: 'attack', unit: u.id, target: foe.id });
  const g = parseGrid(state.rows);
  const p = findPath(g, { x: u.x, y: u.y }, t, blockedSet(state, u.id), zocExtra(state, u));
  if (!p || p.path.length < 2 || occupiedSet(state, u.id).has(`${t.x},${t.y}`)) return;
  run({ type: 'move', unit: u.id, path: p.path.slice(1) });
}

// One-time tutorial hints, remembered per browser.
const HINTS = {
  battle: 'Tip: click a yellow tile to move, then press Attack (always available) or pick a skill or spell. End turn when done. Leaving an enemy costs extra Steps.',
  town: 'Tip: rest at the inn to heal and save, shop for gear, and talk to companions. Towns also offer trials, training and (at level 15) promotions.',
  chest: 'Tip: hidden chests hold gold and gear. Rogues and rangers find and open them best.',
  camp: 'Tip: C makes camp anywhere to restore HP and MP, but ambushes are possible and herbs may be foraged.',
  levelup: 'Tip: spend skill points in the skill shop under the Campaign panel. Skills level by use and evolve at 5, 10 and 15.',
  sea: 'Tip: sea charts unlock voyages. Sail from harbor towns; the sea is not always empty.',
};
function hint(k) {
  try { const seen = JSON.parse(store()?.getItem('rpg.hints') ?? '[]'); if (seen.includes(k) || !HINTS[k]) return; seen.push(k); store()?.setItem('rpg.hints', JSON.stringify(seen)); log(HINTS[k]); } catch { /* ignore */ }
}
function log(s) { const l = $('log'); l.textContent += s + '\n'; l.scrollTop = l.scrollHeight; }

function skillBar(u) {
  const bar = $('skills'); bar.innerHTML = '';
  if (u.side !== 'party' || state.over) return;
  if (u.leader) {
    const left = (u.level >= 10 ? 2 : 1) - (u.rallies ?? 0);
    for (const [mode, label, ok] of [['extra', 'Rally: extra action', true], ['cleanse', u.level >= 20 ? 'Rally: Banner (cleanse)' : 'Rally: cleanse', true], ['revive', 'Rally: Last Call', u.level >= 30]]) {
      if (!ok) continue;
      const b = document.createElement('button'); b.textContent = `${label} (${Math.max(0, left)})`; b.disabled = left <= 0;
      b.onclick = () => { pending = { rally: mode }; log(`Click an ally for Rally (${mode}).`); refresh(); };
      bar.appendChild(b);
    }
  }
  { // The always-available basic attack: one foe in range attacks at once; otherwise click the target.
    const foes = Object.values(state.units).filter((x) => x.side === 'enemy' && !x.down && Math.abs(x.x - u.x) + Math.abs(x.y - u.y) <= effectiveRange(u));
    const b = document.createElement('button');
    b.className = 'pri'; b.innerHTML = `<b>Attack</b><small>${u.weapon} \u00b7 range ${effectiveRange(u)}${I.WEAPON_TRAITS[u.weapon] ? ' \u00b7 ' + I.WEAPON_TRAITS[u.weapon].text.split(':')[0] : ''} \u00b7 always ready</small>`; b.disabled = !!(state.acted && !state.bonusAction) || !foes.length;
    b.title = (foes.length ? 'Always available: strike a foe in range. ' : 'No foe in range: move closer first. ') + (I.WEAPON_TRAITS[u.weapon]?.text ?? '');
    b.onclick = () => { if (foes.length === 1) return run({ type: 'attack', unit: u.id, target: foes[0].id }); pending = { attack: true }; log('Click the enemy to attack.'); refresh(); };
    bar.appendChild(b);
  }
  for (const id of u.skills) {
    const k = SKILLS[id];
    if (k.type === 'passive' || k.type === 'reaction') continue;
    const b = document.createElement('button');
    const cd = u.cooldowns[id] > 0 ? ` (cd ${u.cooldowns[id]})` : k.once && u.onceUsed.includes(id) ? ' (used)' : '';
    b.innerHTML = `<b>${k.name}</b><small>${cd ? cd.trim().replace(/[()]/g, '') : k.once ? 'once per battle' : k.cd ? 'cooldown ' + k.cd : k.type === 'active' ? 'ready' : ''}${k.stub ? ' (stub)' : ''}</small>`;
    // Pre-check with a plausible target to grey out buttons that can never work right now
    const dead = u.cooldowns[id] > 0 || (k.once && u.onceUsed.includes(id)) || k.stub || (!k.freeAction && state.acted);
    b.disabled = !!dead;
    b.onclick = () => {
      if (k.targeting === 'self') {
        if (id === 'imbue') return run({ type: 'skill', unit: u.id, skill: id, element: $('element').value });
        return run({ type: 'skill', unit: u.id, skill: id });
      }
      pending = { skill: id, element: $('element').value };
      log(`Choose a ${k.targeting === 'tile' ? 'tile' : k.targeting} for ${k.name}`); refresh();
    };
    bar.appendChild(b);
  }
}

function spellBar(u) {
  const bar = $('spells'); bar.innerHTML = '';
  if (u.side !== 'party' || state.over) return;
  for (const id of u.spells ?? []) {
    const k = SPELLS[id];
    const b = document.createElement('button');
    b.innerHTML = `<b>${k.name}</b><small>${k.mp} MP \u00b7 ${k.shape ?? ''} \u00b7 range ${k.range}</small>`;
    b.title = `${k.shape}${k.radius ? ' ' + k.radius : ''}, range ${k.range}`;
    b.disabled = u.mp < k.mp || (state.acted && !state.bonusAction) || u.statuses.some((x) => x.id === 'silence');
    b.onclick = () => {
      if (k.targeting === 'self') return run({ type: 'cast', unit: u.id, spell: id });
      pending = { spell: id };
      log(`Choose a ${k.targeting === 'tile' || k.targeting === 'line' ? 'tile' : k.targeting} for ${k.name}`); refresh();
    };
    bar.appendChild(b);
  }
}

const pct = (a, b) => Math.max(0, Math.min(100, b ? (100 * a) / b : 0));
function unitCard(x, big) {
  const wt = I.WEAPON_TRAITS[x.weapon];
  const st = x.statuses.map((q) => `<span class="stat">${q.id}${q.rounds ? ' ' + q.rounds : ''}</span>`).join('');
  return `<div class="card ${big ? 'act' : 'sm'}${x.id === state.active && !big ? ' act' : ''}${x.down ? ' dn' : ''}"><div class="row"><img class="av" alt="" src="${avImg(avatarKeyOf(x), big ? 44 : 36)}"><div style="flex:1;min-width:0"><div class="nm">${x.name} <span class="sub">${x.cls ? x.cls[0].toUpperCase() + x.cls.slice(1) : x.ai ?? ''} L${x.level}</span></div>${big ? `<div class="sub">${x.weapon}${wt ? ' \u00b7 ' + wt.text : ''}${x.side === 'party' ? ` \u00b7 Steps ${state.active === x.id ? state.stepsLeft : x.steps}/${x.steps}` : ''}</div>` : ''}</div></div>` +
    `<div class="bar hp"><i style="width:${pct(x.hp, x.maxHp)}%"></i></div>${x.maxMp ? `<div class="bar mp"><i style="width:${pct(x.mp, x.maxMp)}%"></i></div>` : ''}<div class="lab"><span>HP ${x.hp}/${x.maxHp}${x.maxMp ? ` \u00b7 MP ${x.mp}/${x.maxMp}` : ''}</span><span>${x.down ? 'Down' : ''}</span></div>${st ? `<div>${st}</div>` : ''}</div>`;
}
function partyPanel() {
  const all = Object.values(state.units), act = state.units[state.active];
  $('active').innerHTML = unitCard(act, true);
  $('party').innerHTML = `<div class="plist" style="display:flex;flex-direction:column;gap:6px">${all.filter((x) => x.side === 'party').map((x) => unitCard(x, false)).join('')}</div>` +
    (all.some((x) => x.side === 'enemy' && !x.down) ? `<h4>Foes</h4><div class="flist" style="display:flex;flex-direction:column;gap:6px">${all.filter((x) => x.side === 'enemy' && !x.down).map((x) => unitCard(x, false)).join('')}</div>` : '');
}

function refresh() {
  const u = state.units[state.active];
  $('status').textContent = (state.over === 'victory' ? 'VICTORY. ' : state.over === 'defeat' ? 'YOUR PARTY HAS BEEN LOST. ' : '') +
    `Round ${state.round} | ${u.name} (${u.side}) | Steps ${state.stepsLeft}/${u.steps} | HP ${u.hp}/${u.maxHp}${state.acted ? ' | acted' : ''}${u.maxMp ? ` | MP ${u.mp}/${u.maxMp}` : ''}${state.bonusAction ? ' | bonus action' : ''}${pending ? ' | targeting ' + (pending.attack ? 'Attack' : pending.spell ? SPELLS[pending.spell].name : SKILLS[pending.skill].name) : ''}`;
  const bar = $('bar'); bar.innerHTML = '';
  upcoming(state, 10).forEach((id, i) => {
    const x = state.units[id], d = document.createElement('div');
    d.className = `chip ${x.side}${i === 0 ? ' active' : ''}`; d.title = x.name + (x.casting ? ' (casting)' : ''); d.innerHTML = `<img alt="" src="${avImg(avatarKeyOf(x), 36)}">`; bar.appendChild(d);
  });
  skillBar(u); spellBar(u); partyPanel();
  draw();
}

// ---- Battle FX: floating numbers, hit flashes, smooth movement ----
const fxList = [], flash = {}, disp = {};
let fxRaf = 0;
const fxNow = () => performance.now();
function fxNum(id, text, color, big, delay = 0) { const u = state.units[id]; if (u) fxList.push({ id, x: u.x, y: u.y, text, color, big, t0: fxNow() + delay + fxList.filter((f) => f.id === id && fxNow() - f.t0 < 300).length * 220 }); fxKick(); }
const ELCOL = { fire: '#ff8a3a', ice: '#9adfff', frost: '#9adfff', lightning: '#ffe86a', shock: '#ffe86a', holy: '#fff3b0', radiant: '#fff3b0', dark: '#a070d0', shadow: '#a070d0', necrotic: '#8fd08f', poison: '#9adf5a', nature: '#7fd07f', arcane: '#d29aff', physical: '#f1e4c8', water: '#6ab4ff', earth: '#b89a6a', wind: '#c8f0e0', neutral: '#d29aff', ember: '#ff8a3a', firewall: '#ff8a3a' };
const fxProj = [], lunge = {};
let chainPrev = null, chainN = 0, castShape = 'single', castDelay = 0;
function fxEvents(evs) {
  let caster = null;
  for (const e of evs) {
    const now = fxNow();
    if (e.type === 'spellCast' || e.type === 'castResolved') { caster = state.units[e.unit] ?? caster; chainPrev = caster ? { x: caster.x, y: caster.y } : null; chainN = 0; castShape = 'single'; castDelay = 0; }
    if (e.type === 'spellCast' && caster) {
      const k = getSpell(e.spell), el = k.effects?.find((f) => f.element)?.element ?? 'arcane', col = ELCOL[el] ?? '#d29aff';
      castShape = k.shape ?? 'single';
      const tu = e.target ? state.units[e.target] : null, tx = e.x ?? tu?.x, ty = e.y ?? tu?.y;
      if (castShape === 'burst' && tx != null) { const dist = Math.abs(caster.x - tx) + Math.abs(caster.y - ty); castDelay = 80 + dist * 40; fxProj.push({ ax: caster.x, ay: caster.y, tx, ty, t0: now, dur: castDelay, col, kind: 'orb' }); fxProj.push({ tx, ty, t0: now + castDelay, dur: 560, col, kind: 'blast', r: (k.radius ?? 1) + 0.5 }); }
      else if (castShape === 'selfArea') { castDelay = 60; fxProj.push({ tx: caster.x, ty: caster.y, t0: now, dur: 620, col, kind: 'nova', r: (k.radius ?? 2) + 0.6 }); }
      else if ((castShape === 'line' || castShape === 'cone') && tx != null) { castDelay = 90; fxProj.push({ ax: caster.x, ay: caster.y, tx, ty, t0: now, dur: 520, col, kind: 'beam', len: (k.length ?? k.range ?? 5) + 0.5, wide: castShape === 'cone' }); }
      else if (castShape === 'chain') castDelay = 60;
    }
    if (e.type === 'attackHit' || e.type === 'attackMiss') {
      const a = state.units[e.unit], t = state.units[e.target]; let delay = 0;
      if (a && t) { const dist = Math.abs(a.x - t.x) + Math.abs(a.y - t.y); if (dist > 1) { delay = 60 + dist * 35; fxProj.push({ ax: a.x, ay: a.y, tx: t.x, ty: t.y, t0: now, dur: delay, col: '#f1e4c8', kind: 'arrow' }); } else { delay = 110; lunge[a.id] = { dx: Math.sign(t.x - a.x), dy: Math.sign(t.y - a.y), t0: now }; } }
      e._d = delay;
    }
    if (e.type === 'spellHit' && e.target) {
      const t = state.units[e.target], col = ELCOL[e.element] ?? '#d29aff'; let delay = 0;
      if (t) {
        if (castShape === 'chain' && chainPrev) { delay = castDelay + chainN * 140; fxProj.push({ ax: chainPrev.x, ay: chainPrev.y, tx: t.x, ty: t.y, t0: now + delay - 120, dur: 220, col, kind: 'bolt' }); chainPrev = { x: t.x, y: t.y }; chainN++; }
        else if (castShape !== 'single') delay = castDelay + 60;
        else if (caster && caster.id !== t.id && (caster.x !== t.x || caster.y !== t.y)) { const dist = Math.abs(caster.x - t.x) + Math.abs(caster.y - t.y); delay = 80 + dist * 40; fxProj.push({ ax: caster.x, ay: caster.y, tx: t.x, ty: t.y, t0: now, dur: delay, col, kind: 'orb' }); }
        fxProj.push({ ax: t.x, ay: t.y, tx: t.x, ty: t.y, t0: now + delay, dur: 420, col, kind: 'ring' });
      }
      e._d = delay;
    }
    const d = e._d ?? 0;
    if (e.type === 'attackHit' || e.type === 'spellHit') { if (e.damage > 0) { fxNum(e.target, `${e.damage}${e.crit ? '!' : ''}`, e.crit ? '#ffd24a' : e.friendly ? '#ff9ad0' : '#ff6a5a', e.crit, d); } else if (e.damage === 0) fxNum(e.target, '0', '#ccc', false, d); flash[e.target] = now + d; }
    else if (e.type === 'attackMiss') fxNum(e.target, 'Miss', '#d8d0b8', false, d);
    else if (e.type === 'evaded') fxNum(e.unit, 'Dodge', '#d8d0b8');
    else if (e.type === 'negated') fxNum(e.unit, 'Negated', '#9ad0ff');
    else if (e.type === 'heal' && e.amount > 0) { fxNum(e.target, `+${e.amount}`, '#6fe08a'); flash[e.target] = -now; if (caster && caster.id !== e.target) fxProj.push({ ax: caster.x, ay: caster.y, tx: state.units[e.target].x, ty: state.units[e.target].y, t0: now, dur: 200, col: '#7dff9a', kind: 'orb' }); }
    else if (e.type === 'dot') { fxNum(e.unit, `${e.damage}`, e.kind === 'poison' ? '#9adf5a' : '#ff9a3a'); flash[e.unit] = now; }
    else if (e.type === 'unitDowned') flash[e.unit] = now + (e._d ?? 120);
  }
  fxKick();
}
function fxKick() { if (!fxRaf) fxRaf = requestAnimationFrame(fxTick); }
function fxTick() { fxRaf = 0; const t = fxNow(); for (let i = fxList.length - 1; i >= 0; i--) if (t - fxList[i].t0 > 1100) fxList.splice(i, 1); for (const k in flash) if (t - Math.abs(flash[k]) > 380) delete flash[k]; for (let i = fxProj.length - 1; i >= 0; i--) if (t - fxProj[i].t0 > fxProj[i].dur + 40) fxProj.splice(i, 1); for (const k in lunge) if (t - lunge[k].t0 > 260) delete lunge[k]; draw(); if (fxList.length || fxProj.length || Object.keys(flash).length || Object.keys(lunge).length || fxMoving) fxKick(); }
let fxMoving = false;
function dpos(x) {
  const d = disp[x.id] ?? (disp[x.id] = { x: x.x, y: x.y });
  const dx = x.x - d.x, dy = x.y - d.y;
  if (Math.abs(dx) + Math.abs(dy) > 0.02) { d.x += dx * 0.3; d.y += dy * 0.3; fxMoving = true; } else { d.x = x.x; d.y = x.y; }
  return d;
}

function draw() {
  fxMoving = false;
  const g = parseGrid(state.rows);
  g.rows.forEach((row, y) => [...row].forEach((c, x) => {
    ctx.drawImage(artTile(c, biome, x, y), x * TILE, y * TILE, TILE, TILE);
  }));
  for (const z of state.zones) {
    ctx.fillStyle = 'rgba(120,180,255,.25)';
    for (let dy = -z.radius; dy <= z.radius; dy++) for (let dx = -z.radius; dx <= z.radius; dx++)
      if (Math.abs(dx) + Math.abs(dy) <= z.radius) ctx.fillRect((z.x + dx) * TILE, (z.y + dy) * TILE, TILE, TILE);
  }
  for (const pt of state.patches ?? []) {
    const col = ELCOL[pt.kind] ?? '#ff8a3a', t = fxNow() / 140 + pt.x * 1.7 + pt.y;
    ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = col; ctx.fillRect(pt.x * TILE + 2, pt.y * TILE + 2, TILE - 4, TILE - 4); ctx.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) { const fx = pt.x * TILE + 10 + i * 14, h = 8 + 7 * Math.abs(Math.sin(t + i * 2)); ctx.fillStyle = i === 1 ? '#ffe08a' : col; ctx.beginPath(); ctx.moveTo(fx - 5, pt.y * TILE + 40); ctx.quadraticCurveTo(fx - 3, pt.y * TILE + 40 - h, fx, pt.y * TILE + 40 - h - 6); ctx.quadraticCurveTo(fx + 3, pt.y * TILE + 40 - h, fx + 5, pt.y * TILE + 40); ctx.fill(); }
    ctx.restore(); fxMoving = true;
  }
  const u = state.units[state.active];
  if (u.side === 'party' && !state.over && !pending) {
    const r = reachable(g, { x: u.x, y: u.y }, state.stepsLeft, blockedSet(state, u.id), zocExtra(state, u)), st = occupiedSet(state, u.id);
    ctx.fillStyle = 'rgba(255,230,120,.35)';
    r.forEach((_, k) => { if (st.has(k)) return; const [x, y] = k.split(',').map(Number); ctx.fillRect(x * TILE, y * TILE, TILE, TILE); });
    if (!state.acted) {
      ctx.strokeStyle = '#ff5050'; ctx.lineWidth = 3;
      Object.values(state.units).filter((x) => x.side === 'enemy' && !x.down && Math.abs(x.x - u.x) + Math.abs(x.y - u.y) <= effectiveRange(u))
        .forEach((x) => ctx.strokeRect(x.x * TILE + 2, x.y * TILE + 2, TILE - 4, TILE - 4));
      ctx.lineWidth = 1;
    }
  }
  if (pending?.spell && u.side === 'party') {
    const k = SPELLS[pending.spell];
    ctx.fillStyle = 'rgba(120,160,255,.22)';
    for (let y = 0; y < g.rows.length; y++) for (let x = 0; x < g.rows[0].length; x++) if (Math.abs(x - u.x) + Math.abs(y - u.y) <= k.range) ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    if (hover && k.shape === 'burst' && Math.abs(hover.x - u.x) + Math.abs(hover.y - u.y) <= k.range) {
      ctx.fillStyle = 'rgba(255,120,60,.35)';
      for (let dy = -k.radius; dy <= k.radius; dy++) for (let dx = -k.radius; dx <= k.radius; dx++) if (Math.abs(dx) + Math.abs(dy) <= k.radius) ctx.fillRect((hover.x + dx) * TILE, (hover.y + dy) * TILE, TILE, TILE);
    }
  }
  // Cast-time telegraph (M4b, M9): red for enemy wind-ups, blue for ours. Single targets outline the target's tile.
  for (const c of Object.values(state.units).filter((x) => x.casting && !x.down)) {
    const k = getSpell(c.casting.spell), cm = c.casting.cmd;
    const enemy = c.side === 'enemy';
    const tiles = areaTiles(state, c, k, cm).map((p) => [p.x, p.y]);
    if (!tiles.length && cm.target && state.units[cm.target]) tiles.push([state.units[cm.target].x, state.units[cm.target].y]);
    ctx.fillStyle = enemy ? 'rgba(255,60,40,.28)' : 'rgba(80,170,255,.22)'; ctx.strokeStyle = enemy ? '#ff6a4d' : '#7fd0ff'; ctx.lineWidth = 2;
    for (const [x, y] of tiles) { ctx.fillRect(x * TILE, y * TILE, TILE, TILE); ctx.strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6); }
    ctx.fillStyle = ctx.strokeStyle; ctx.font = '12px monospace'; ctx.fillText('*', c.x * TILE + 40, c.y * TILE + 12); ctx.lineWidth = 1;
  }
  Object.values(state.units).filter((x) => x.down).forEach((x) => { const d = dpos(x); drawToken(ctx, avatarKeyOf(x), d.x * TILE + 24, d.y * TILE + 24, 34, { side: x.side, down: true }); ctx.fillStyle = '#e8e0d0'; ctx.font = 'bold 26px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('\u2715', d.x * TILE + 24, d.y * TILE + 24); });
  const seen = (x) => !state.dark || x.side === 'party' || Object.values(state.units).some((p) => p.side === 'party' && !p.down && Math.abs(p.x - x.x) + Math.abs(p.y - x.y) <= 3);
  if (hover) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(hover.x * TILE + 1, hover.y * TILE + 1, TILE - 2, TILE - 2); ctx.lineWidth = 1; }
  Object.values(state.units).filter((x) => !x.down && seen(x)).forEach((x) => {
    const d = dpos(x), fl = flash[x.id], age = fl ? fxNow() - Math.abs(fl) : 999;
    const sh = fl > 0 && age >= 0 && age < 280 ? Math.sin(age * 0.09) * 4 * (1 - age / 280) : 0;
    const lg = lunge[x.id], la = lg ? (fxNow() - lg.t0) / 240 : 2, lk = la >= 0 && la < 1 ? Math.sin(la * Math.PI) * 14 : 0;
    const cx = d.x * TILE + 24 + sh + (lg ? lg.dx * lk : 0), cy = d.y * TILE + 22 + (lg ? lg.dy * lk : 0), act = x.id === state.active;
    drawToken(ctx, avatarKeyOf(x), cx, cy, act ? 40 : 38, { side: x.side, active: act });
    if (fl && age >= 0 && age < 320) { ctx.save(); ctx.globalAlpha = 0.65 * (1 - age / 320); ctx.fillStyle = fl > 0 ? '#ffffff' : '#7dff9a'; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, 7); ctx.fill(); ctx.restore(); }
    const w = 36, f = Math.max(0, x.hp / x.maxHp);
    ctx.fillStyle = '#1b120a'; ctx.fillRect(cx - w / 2 - 1, cy + 20, w + 2, 6);
    ctx.fillStyle = f > 0.5 ? '#5bb85b' : f > 0.25 ? '#d9a441' : '#d9483a'; ctx.fillRect(cx - w / 2, cy + 21, w * f, 4);
    if (x.maxMp && x.side === 'party') { ctx.fillStyle = '#4a78b5'; ctx.fillRect(cx - w / 2, cy + 25, w * (x.mp / x.maxMp), 2); }
    if (x.statuses.length) { ctx.font = '9px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fff3c0'; ctx.strokeStyle = '#1b120a'; ctx.lineWidth = 3; const t = x.statuses.map((q) => q.id.slice(0, 4)).join(' '); ctx.strokeText(t, cx, cy - 20); ctx.fillText(t, cx, cy - 20); ctx.lineWidth = 1; }
  });
  if (state.dark) {
    const lights = Object.values(state.units).filter((p) => p.side === 'party' && !p.down);
    ctx.fillStyle = 'rgba(6,4,14,0.78)';
    for (let y = 0; y < g.rows.length; y++) for (let x = 0; x < g.rows[0].length; x++) { const m = Math.min(...lights.map((p) => Math.abs(p.x - x) + Math.abs(p.y - y))); if (m > 3) ctx.fillRect(x * TILE, y * TILE, TILE, TILE); else if (m === 3) { ctx.fillStyle = 'rgba(6,4,14,0.4)'; ctx.fillRect(x * TILE, y * TILE, TILE, TILE); ctx.fillStyle = 'rgba(6,4,14,0.78)'; } }
  }
  const tn = fxNow();
  for (const q of fxProj) {
    const a = tn - q.t0; if (a < 0) continue; const k = Math.min(1, a / q.dur);
    ctx.save(); ctx.fillStyle = q.col; ctx.strokeStyle = q.col;
    if (q.kind === 'blast') { const cx = q.tx * TILE + 24, cy = q.ty * TILE + 24, r = q.r * TILE * (0.35 + 0.65 * Math.sqrt(k)); const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, q.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.85 * (1 - k * k); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); for (let i = 0; i < 8; i++) { const an = i * 0.785 + k * 1.5, rr = r * (0.5 + 0.5 * k); ctx.globalAlpha = 1 - k; ctx.fillStyle = q.col; ctx.fillRect(cx + Math.cos(an) * rr - 2, cy + Math.sin(an) * rr - 2, 4, 4); } }
    else if (q.kind === 'nova') { const cx = q.tx * TILE + 24, cy = q.ty * TILE + 24, r = q.r * TILE * Math.sqrt(k); ctx.globalAlpha = 0.9 * (1 - k); ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.25 * (1 - k); ctx.fill(); }
    else if (q.kind === 'beam') { const ang = Math.atan2(q.ty - q.ay, q.tx - q.ax) || 0, len = q.len * TILE * Math.min(1, k * 3), w = (q.wide ? 34 : 9) * (1 - k * 0.7); ctx.translate(q.ax * TILE + 24, q.ay * TILE + 24); ctx.rotate(ang); ctx.globalAlpha = 0.85 * (1 - k); const gr = ctx.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, q.col); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; if (q.wide) { ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(len, -w); ctx.lineTo(len, w); ctx.lineTo(0, 4); ctx.fill(); } else { ctx.fillRect(0, -w / 2, len, w); ctx.fillStyle = '#fff'; ctx.fillRect(0, -1.5, len, 3); } }
    else if (q.kind === 'bolt') { const x0 = q.ax * TILE + 24, y0 = q.ay * TILE + 24, x1 = q.tx * TILE + 24, y1 = q.ty * TILE + 24; ctx.globalAlpha = 1 - k * 0.6; ctx.lineWidth = 3; ctx.strokeStyle = q.col; ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i < 6; i++) { const f = i / 6; ctx.lineTo(x0 + (x1 - x0) * f + (Math.random() - 0.5) * 14, y0 + (y1 - y0) * f + (Math.random() - 0.5) * 14); } ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    else if (q.kind === 'ring') { const r = 8 + k * 30; ctx.globalAlpha = 1 - k; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(q.tx * TILE + 24, q.ty * TILE + 24, r, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.35 * (1 - k); ctx.fill(); }
    else { const x = (q.ax + (q.tx - q.ax) * k) * TILE + 24, y = (q.ay + (q.ty - q.ay) * k) * TILE + 24;
      if (q.kind === 'arrow') { const ang = Math.atan2(q.ty - q.ay, q.tx - q.ax); ctx.translate(x, y); ctx.rotate(ang); ctx.lineWidth = 3; ctx.strokeStyle = '#1b120a'; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke(); ctx.strokeStyle = q.col; ctx.lineWidth = 1.6; ctx.stroke(); }
      else { for (let i = 3; i >= 0; i--) { ctx.globalAlpha = 0.25 + 0.2 * (3 - i); const kk = Math.max(0, k - i * 0.05); ctx.beginPath(); ctx.arc((q.ax + (q.tx - q.ax) * kk) * TILE + 24, (q.ay + (q.ty - q.ay) * kk) * TILE + 24, 9 - i * 1.5, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); } }
    ctx.restore();
  }
  for (const f of fxList) {
    const a = tn - f.t0; if (a < 0 || a > 1100) continue;
    const k = a / 1100, cx = f.x * TILE + 24, cy = f.y * TILE + 4 - 30 * Math.min(1, k * 1.6);
    ctx.save(); ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold ${f.big ? 24 : 17}px Georgia`; ctx.lineWidth = 4; ctx.strokeStyle = '#1b120a'; ctx.fillStyle = f.color;
    const sc = a < 120 ? 1 + (1 - a / 120) * 0.5 : 1; ctx.translate(cx, cy); ctx.scale(sc, sc);
    ctx.strokeText(f.text, 0, 0); ctx.fillText(f.text, 0, 0); ctx.restore();
  }
}

// ---- Campaign: XP, skill shop, save/load/export (M7) -----------------------------------------------------
const store = () => { try { return window.localStorage; } catch { return null; } };
function battleOver() {
  if (state.over !== 'victory') { log('Your party has been lost.'); enc = null; menu([['Return to last save', () => { const r = store() ? loadFromStorage(store(), 1) : { ok: false, reason: 'no storage' }; if (r.ok) { game = r.game; campUi(); enterWorld(); } else log('No save to load: ' + r.reason); }]]); return; }
  let r;
  if (enc) {
    const a = W.afterBattle(game, enc, state), x = a.events.find((e) => e.type === 'xp');
    r = { share: x.share, events: x.events };
    a.events.forEach((e) => {
      if (e.type === 'gold') log(`Found ${e.amount} gold.`);
      if (e.type === 'loot') e.items.forEach((it) => log(`Loot: ${it.name} [${it.rarity}]`));
      if (e.type === 'siteProgress') log(`${W.siteInfo(e.site).name}: room ${e.step} of ${e.of} cleared.`);
      if (e.type === 'siteCleared') log(`${W.siteInfo(e.site).name} cleared! +${e.gold} gold${e.grant ? ' and ' + e.grant : ''}.`);
      if (e.type === 'ending') { e.lines.forEach((l) => log(l)); log('*** THE END (you may keep exploring) ***'); }
      if (e.type === 'promoTrialWon') log('The trial is passed. Return to the hall to choose a path.');
      if (e.type === 'stone') log(`You receive the ${W.STONES[e.family].name}!`);
    });
  } else { r = finishBattle(game.party, state); game.party = r.party; }
  log(`Victory! ${r.share} XP each.`);
  const who = (id) => game.party.find((m) => m.id === id).name;
  r.events.forEach((e) => {
    if (e.type === 'levelUp') { log(`${who(e.id)} reaches level ${e.level} (+${e.sp} SP)`); hint('levelup'); }
    else if (e.type === 'skillLevelUp') log(`${who(e.id)}'s ${SKILLS[e.skill]?.name ?? SPELLS[e.skill]?.name} is now level ${e.level}`);
    else if (e.type === 'evolutionReady') log(`${who(e.id)}'s ${SKILLS[e.skill]?.name ?? SPELLS[e.skill]?.name} can evolve!`);
  });
  campUi(); autosave(); if (enc) afterFight();
}
function campUi() {
  if (!game) { $('cinfo').textContent = 'Demo mode (fixed level). Press New to start a campaign.'; $('shop').innerHTML = ''; return; }
  const st = Object.fromEntries(W.status(game).map((x) => [x.id, x]));
  $('cinfo').innerHTML = game.party.map((m) => { const x = st[m.id]; return `${m.name} L${m.level} ${x.fallen ? '<span style="color:#c44">FALLEN</span>' : `HP ${x.hp}/${x.maxHp}`}${x.maxMp ? ` MP ${x.mp}/${x.maxMp}` : ''}${x.wounds ? ` <span style="color:#d90">wounds ${x.wounds}</span>` : ''} xp ${m.xp}/${xpToNext(m.level)} sp ${m.sp}`; }).join('<br>') + (game.world ? `<br>Herbs ${game.world.herbs ?? 0} · Candles ${game.world.relics?.candle ?? 0} · Feathers ${game.world.relics?.feather ?? 0} · Tears ${game.world.relics?.tear ?? 0} · Wardens ${W.wardensHeld(game).length}/5 · Stones ${Object.values(game.world.stones ?? {}).reduce((a, b) => a + b, 0)}` : '');
  $('shop').innerHTML = '';
  game.party.forEach((m) => {
    for (const p of pendingEvolutions(m)) for (const o of p.options) {
      const b = document.createElement('button');
      b.textContent = `${m.name}: evolve ${(SKILLS[p.skill] ?? SPELLS[p.skill]).name} (Lv${p.at}) -> ${o.name}`;
      b.onclick = () => { const r = chooseForm(m, p.skill, o.id); if (r.ok) { game.party = game.party.map((x) => x.id === m.id ? r.rec : x); campUi(); } };
      $('shop').append(b, document.createElement('br'));
    }
    for (const it of shopList(m)) {
      const b = document.createElement('button');
      b.textContent = `${m.name}: ${it.name} (T${it.tier}, ${it.cost} SP)${it.stub ? ' *' : ''}`;
      b.disabled = !it.buyable; b.title = it.reason ?? '';
      b.onclick = () => { const r = buySkill(m, it.id); if (r.ok) { game.party = game.party.map((x) => x.id === m.id ? r.rec : x); campUi(); } };
      $('shop').append(b, document.createElement('br'));
    }
  });
}
async function campStart() {
  game = newGame(PARTY.map((c, i) => newCharacter({ id: 'p' + i, name: c[0].toUpperCase() + c.slice(1), cls: c, seed: 100 + i })));
  campUi(); await load(); JR.prologue().forEach((l) => log(l));
}
$('cnew').onclick = campStart;
const autosave = () => { try { if (game && store()) saveToStorage(store(), 'auto', game); } catch { /* storage full or blocked: ignore */ } };
$('csave').onclick = () => { if (game && store()) { saveToStorage(store(), 1, game); log('Saved to slot 1.'); } };
$('cload').onclick = () => { let r = store() ? loadFromStorage(store(), 1) : { ok: false, reason: 'no storage' }; if (!r.ok && store()) { const a = loadFromStorage(store(), 'auto'); if (a.ok) { r = a; log('No manual save; loading the autosave.'); } } if (r.ok) { game = r.game; campUi(); load(); } else log('Load failed: ' + r.reason); };
$('cexp').onclick = () => {
  if (!game) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([serialize(game)], { type: 'application/json' })); a.download = exportFileName(game); a.click();
};
$('cimp').onclick = () => $('cfile').click();
$('cfile').onchange = async () => { const r = deserialize(await $('cfile').files[0].text()); if (r.ok) { game = r.game; campUi(); load(); } else log('Import failed: ' + r.reason); };

// ---- Overworld (M11) ---------------------------------------------------------------------------------
let shopTown = null; // set while standing in a town with a shop
function gearUi() {
  const g = $('gear'); g.innerHTML = '';
  if (!game) return;
  const line = (txt, btns = []) => { const d = document.createElement('div'); d.textContent = txt + ' '; for (const [l, fn, dis] of btns) { const b = document.createElement('button'); b.textContent = l; b.disabled = !!dis; b.onclick = fn; d.append(b); } g.append(d); };
  const refresh2 = () => { campUi(); gearUi(); };
  for (const m of game.party) {
    line(`${m.name}: ` + I.SLOTS.map((s) => `${s} ${m.equip?.[s]?.name ?? '-'}`).join(' | '),
      I.SLOTS.filter((s) => m.equip?.[s]).map((s) => [`x ${s}`, () => { V.unequip(game, m.id, s); refresh2(); }]));
  }
  line(`Stash (${(game.inventory ?? []).length}/${V.INV_CAP}):`, [['sort', () => { V.sortStash(game); refresh2(); }]]);
  for (const it of game.inventory ?? []) {
    line(`  ${it.name} [${it.rarity}] ${it.value}g`, [
      ...game.party.map((m) => { const bad = I.equipCheck(m.equip, it, m.cls); return [m.name.slice(0, 3) + (bad ? '' : ` (${V.compareText(V.compare(game, m.id, it.id))})`), () => { const r = V.equipItem(game, m.id, it.id); if (!r.ok) log(r.reason); refresh2(); }, bad]; }),
      ...(shopTown ? [[`sell ${I.sellPrice(it)}g`, () => { V.sellItem(game, it.id); refresh2(); worldDraw(); }]] : []),
    ]);
  }
}
function rosterUi() {
  const el = $('roster'); el.innerHTML = '';
  if (!game) return;
  const row = (txt, btns = []) => { const d = document.createElement('div'); d.textContent = txt + ' '; for (const [l, fn, dis] of btns) { const b = document.createElement('button'); b.textContent = l; b.disabled = !!dis; b.onclick = fn; d.append(b); } el.append(d); };
  const again = () => { campUi(); rosterUi(); gearUi(); };
  const inTown = !!shopTown || !!game.world?.atTown;
  row(`Active (${game.party.length}/${R.ACTIVE_MAX}):`);
  for (const m of game.party) row(`  ${m.name} ${m.cls} L${m.level}${m.companion ? ' [' + R.COMPANIONS[m.companion].passive + ']' : ''}`, [['to reserve', () => { const r = R.toReserve(game, m.id); if (!r.ok) log(r.reason); again(); }, !inTown || m.id === game.party[0].id]]);
  row(`Reserve (${R.reserve(game).length}):`);
  for (const m of R.reserve(game)) row(`  ${m.name} ${m.cls} L${m.level}${m.companion ? ' [' + R.COMPANIONS[m.companion].passive + ': ' + R.COMPANIONS[m.companion].text + ']' : ''}`, [
    ...(game.party.length < R.ACTIVE_MAX ? [['add to party', () => { game.reserve = R.reserve(game).filter((x) => x.id !== m.id); game.party = [...game.party, m]; again(); }, !inTown]] : []),
    ...game.party.slice(1).map((a) => [`swap ${a.name.slice(0, 4)}`, () => { R.swap(game, a.id, m.id); again(); }, !inTown]),
  ]);
}
function talk(cid, node) {
  const v = D.view(game, cid, node);
  log(v.text);
  menu(v.choices.map((c) => [c.label, () => {
    const r = D.choose(game, cid, v.node, c.index);
    for (const e of r.events) {
      if (e.type === 'check') log(`(Persuasion ${e.success ? 'succeeds' : 'fails'}: ${e.roll} vs ${e.chance})`);
      if (e.type === 'recruit') log(e.ok ? `${R.COMPANIONS[e.id].name} joins your ${e.where === 'party' ? 'party' : 'reserve (swap them in at a town)'}.` : e.reason);
    }
    campUi(); rosterUi(); worldDraw();
    if (r.end) { $('wmenu').innerHTML = ''; return; }
    talk(cid, r.node);
  }]), { title: R.COMPANIONS[cid]?.name ?? cid, text: v.text, key: heroKey(R.COMPANIONS[cid]?.cls ?? R.COMPANIONS[cid]?.class ?? 'warrior', R.COMPANIONS[cid]?.name ?? cid) });
}
function worldDraw() { if (game?.world) { campUi(); gearUi(); rosterUi(); drawWorld(ctx, game); $('wgold').textContent = `Gold ${game.world.gold} | (${game.world.x},${game.world.y})`; } }
function menu(items, head) {
  const m = $('wmenu'); m.innerHTML = '';
  if (head) { const h = document.createElement('div'); h.className = 'mhead'; if (head.key) { const im = document.createElement('img'); im.alt = ''; im.width = im.height = 56; im.src = avImg(head.key, 56); h.append(im); } const t = document.createElement('div'); t.innerHTML = `<b>${head.title}</b>${head.text ? `<p>${head.text}</p>` : ''}`; h.append(t); m.append(h); }
  for (const [label, fn] of items) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; m.append(b); } }
function enterWorld() {
  if (!game) { campStart().then(enterWorld); return; }
  W.ensureWorld(game); setMode('world'); enc = null; $('wmenu').innerHTML = ''; $('status').textContent = 'Overworld. Walk with the arrow keys.'; worldDraw();
}
async function startEncounter(e) {
  enc = e; setMode('battle');
  const mapDoc = await (await fetch('src/data/maps/' + e.map)).json();
  biome = biomeOf(e.map);
  ({ state } = createCombat({ tiles: mapDoc.tiles, units: W.battleUnits(game, e), seed: game.world.steps * 7 + 1 }));
  if (e.dark && !e.lit) state.dark = true;
  pending = null; $('log').textContent = '';
  if (e.twist) log(e.twist);
  else if (e.dark) log(e.lit ? 'Emberbrand blazes at your side and lights the whole chamber.' : 'The chamber is pitch dark. You see only a few tiles; foes beyond are hidden and hard to hit.');
  log(`${e.kind === 'boss' ? 'BOSS: ' : 'Encounter: '}${e.foes.map((f) => f.id).join(', ')} (${mapDoc.name})`); hint('battle'); if (e.sea) hint('sea');
  menu(e.canFlee ? [['Flee', () => { const r = W.flee(game, enc, state); log(r.ok ? 'You slip away.' + (Object.values(state.units).some((u) => u.side === 'party' && u.down) ? ' Downed allies are left behind and become Fallen.' : '') : r.reason); if (r.ok) { clearTimeout(timer); enc = null; campUi(); enterWorld(); } }]] : []);
  refresh(); scheduleEnemy();
}
function afterFight() {
  const e = enc; enc = null;
  const w = game.world;
  if (e.site && w.site) { menu([[`Go deeper (${W.siteInfo(e.site).name})`, () => { const n = W.enterSite(game, e.site); if (n.ok) startEncounter(n.encounter); }], ['Leave', () => { W.leaveSite(game); enterWorld(); }]]); }
  else menu([['Back to the overworld', enterWorld]]);
  campUi();
}
function townMenu(id) {
  hint('town');
  const s = W.siteInfo(id); log(s.shipwright && game.world.flags['ship.repaired'] ? 'A grey port village. The Dawnrider rides at anchor, her new sails full of wind.' : s.text);
  const items = [];
  const done = W.turnInQuests(game, id); done.forEach((q) => log(q.personal ? q.personal : `Quest ${q.id} complete! +${q.gold} gold.`));
  items.push([W.innCost(game, id) ? `Rest at the inn (${W.innCost(game, id)}g) and save` : 'Rest (free) and save', () => { const r = W.rest(game, id); if (!r.ok) return log(r.reason); if (store()) saveToStorage(store(), 1, game); log('You rest: HP, MP and wounds restored. Game saved to slot 1.'); campUi(); worldDraw(); }]);
  if (s.shop) items.push(['Training: potions, tomes, manuals', () => trainingMenu(id)]);
  shopTown = s.shopLevel ? id : (s.type === 'town' ? id : null); gearUi(); rosterUi();
  for (const cid of D.talkTargets(game, id)) items.push([`Talk to ${R.COMPANIONS[cid].name}`, () => talk(cid)]);
  if (s.shopLevel) items.push(['Browse the gear shop', () => shopMenu(id)]);
  if (s.shop) items.push([`Buy herb (${W.HERB_PRICE}g)`, () => { const r = W.buyHerb(game); log(r.ok ? 'Bought a herb.' : r.reason); campUi(); worldDraw(); }]);
  if (s.shop) for (const [k, n] of [['candle', 'Soul Candle'], ['tear', "Angel's Tear"]]) items.push([`Buy ${n} (${W.RELIC_PRICE[k]}g)`, () => { const r = W.buyRelic(game, k); log(r.ok ? `Bought ${n}.` : r.reason); campUi(); worldDraw(); townMenu(id); }]);
  for (const m of game.party) for (const [k, n] of [['feather', 'Phoenix Feather'], ['candle', 'Soul Candle'], ['tear', "Angel's Tear"]]) {
    if ((game.world.relics?.[k] ?? 0) > 0 && (k === 'tear' ? !m.fallen && (m.wounds ?? []).length : m.fallen)) items.push([`Use ${n} on ${m.name}`, () => { const r = W.useRelic(game, k, m.id); log(r.ok ? `${n} used on ${m.name}.` : r.reason); campUi(); worldDraw(); townMenu(id); }]);
  }
  if (id === 'hearthmoor' && game.world.flags['ashen.key']) items.push(['Descend the well into the Hollow Deep', () => { const r = W.descend(game); log(r.ok ? 'The five relics fill their sockets. The seal opens.' : r.reason); worldDraw(); $('wmenu').innerHTML = ''; }]);
  if (id === 'hearthmoor' && W.canNewGamePlus(game)) items.push([`Begin New Game Plus (loop ${(game.world.ng ?? 0) + 1}): keep your party, the world resets and foes grow stronger`, () => { const r = W.newGamePlus(game); log(r.ok ? `The world turns anew. New Game Plus ${r.ng} begins.` : r.reason); campUi(); autosave(); worldDraw(); $('wmenu').innerHTML = ''; }]);
  if (s.shrine) items.push(['Ascend to Hearthmoor', () => { W.ascend(game); log('You climb back into the daylight.'); worldDraw(); $('wmenu').innerHTML = ''; }]);
  if (s.shipwright && game.world.flags['ship.freed'] && !game.world.flags['ship.repaired']) items.push([`Repair the Dawnrider (${W.SHIP_REPAIR}g)`, () => { const r = W.repairShip(game); log(r.ok ? 'The shipwrights set to work. The Dawnrider is seaworthy!' : r.reason); campUi(); worldDraw(); }]);
  if (W.isDock(id) && game.world.flags['ship.repaired']) {
    for (const t of W.sailTargets(game)) if (t.id !== (game.world.region ?? 'greenmarch')) items.push([t.id === 'thalassar' ? `Ride the Diving Bell down to ${t.name} (${t.chart})` : `Sail to ${t.name} (${t.chart})`, () => { const r = W.sail(game, t.id); log(r.ok ? (t.id === 'thalassar' ? 'The bell seals with a hiss. The Pearl of Breath glows, and the dark water takes you down toward the drowned city.' : `The Dawnrider cuts the waves toward ${t.name}.`) : r.reason); worldDraw(); $('wmenu').innerHTML = ''; if (r.ok && r.encounter) { log('Something rises from the deep! Ambushed at sea!'); startEncounter(r.encounter); } }]);
    if (id !== 'saltmere') items.push(['Sail home to Saltmere', () => { const r = W.sailHome(game); log(r.ok ? 'You return to Saltmere harbor.' : r.reason); worldDraw(); $('wmenu').innerHTML = ''; }]);
  }
  if (s.type === 'town') for (const m of game.party) if (W.hallClasses(id).includes(m.cls) && m.level >= 15 && !m.promo) {
    const st = W.promotionStatus(game, m.id, id);
    if (!st.trialDone) items.push([`Promotion trial: ${m.name}`, () => { const r = W.startPromotionTrial(game, m.id, id); if (!r.ok) return log(r.reason); startEncounter(r.encounter); }]);
    else for (const p of W.pathsFor(m.cls)) items.push([`Promote ${m.name} to ${p.name} (${st.fee}g): ${p.desc}`, () => { const r = W.promote(game, m.id, p.id, id); log(r.ok ? `${m.name} becomes a ${p.name}!` : r.reason); campUi(); worldDraw(); }]);
  }
  if (s.type === 'town') for (const t of W.trainersIn(id)) items.push([`Trial: ${t.name} (${W.STONES[t.family].name})`, () => { const r = W.startTrial(game, t.id); if (!r.ok) return log(r.reason); startEncounter(r.encounter); }]);
  if (s.shop) for (const f of Object.keys(W.STONES)) items.push([`Buy ${W.STONES[f].name} (${W.STONE_PRICE}g, one per region)`, () => { const r = W.buyStone(game, f); log(r.ok ? `Bought ${W.STONES[f].name}.` : r.reason); campUi(); worldDraw(); }]);
  for (const [f, n] of Object.entries(game.world.stones ?? {})) if (n > 0) for (const m of game.party) for (const sk of W.STONES[f].skills) if ((m.skillLv?.[sk] ?? 1) >= 15 && !(m.breakthrough ?? []).includes(sk)) items.push([`Use ${W.STONES[f].name}: ${m.name}'s ${SKILLS[sk]?.name ?? sk}`, () => { const r = W.useStone(game, f, m.id, sk); log(r.ok ? `${m.name}'s ${SKILLS[sk]?.name ?? sk} breaks through its limit!` : r.reason); campUi(); worldDraw(); }]);
  if (s.type === 'town') for (const q of R.pendingGoldQuests(game)) items.push([`${q.name}: settle their old debt (${q.gold}g)`, () => { const r = R.payPersonalQuest(game, q.id); log(r.ok ? r.text : r.reason); campUi(); worldDraw(); townMenu(id); }]);
  if (s.temple) for (const m of game.party) {
    if (m.fallen) items.push([`Temple: raise ${m.name} (${W.templeCost(m)}g)`, () => { const r = W.templeRevive(game, id, m.id); log(r.ok ? `${m.name} returns, wounded.` : r.reason); campUi(); worldDraw(); townMenu(id); }]);
    else if ((m.wounds ?? []).length) items.push([`Temple: restore ${m.name} (${50 * m.level}g)`, () => { const r = W.templeRestore(game, id, m.id); log(r.ok ? `${m.name} is restored.` : r.reason); campUi(); worldDraw(); townMenu(id); }]);
  }
  items.push(['Leave', () => { $('wmenu').innerHTML = ''; }]);
  menu(items, { title: s.name, text: s.text ? s.text.slice(0, 150) : '', key: heroKey('bard', s.name) });
}
function trainingMenu(id) {
  const lvl = W.siteInfo(id).shopLevel ?? 1;
  menu([...game.party.slice(0, 6).map((m) => [m.name, () => {
    const o = [];
    for (const sz of ['minor', 'greater', 'grand']) if (lvl >= W.POTION_SHOP_LEVEL[sz] && m.skills[0]) o.push([`${sz} potion for ${SKILLS[m.skills[0]]?.name ?? m.skills[0]} (${W.POTION_PRICE[sz]}g)`, () => { const r = W.buyPotion(game, m.id, m.skills[0], sz); log(r.ok ? `${m.name} studies.` : r.reason); campUi(); worldDraw(); }]);
    if (lvl >= 8) o.push([`Training Tome (${W.TOME_PRICE}g)`, () => { const r = W.buyTome(game, m.id); log(r.ok ? `${m.name} drills with the ${r.weapon}.` : r.reason); campUi(); worldDraw(); }]);
    for (const f of ['search', 'lockpick', 'persuade', 'forage']) o.push([`Field Manual: ${f} (${W.MANUAL_PRICE}g)`, () => { const r = W.buyManual(game, m.id, f); log(r.ok ? `${m.name} studies the manual.` : r.reason); campUi(); worldDraw(); }]);
    o.push(['Back', () => trainingMenu(id)]); menu(o);
  }]), ['Back', () => townMenu(id)]]);
}
function shopMenu(id) {
  const stock = V.townStock(W.siteInfo(id), id);
  menu([...stock.map((it, i) => [`${it.name} ${V.priceOf(game, it)}g`, () => { const r = V.buyItem(game, stock, i); log(r.ok ? `Bought ${it.name}.` : r.reason); worldDraw(); }]), ['Back', () => townMenu(id)]]);
}
function worldKey(e) {
  if (mode !== 'world' || !game?.world) return;
  if (e.key === 'h' && game?.world) { const towns = W.visitedTowns(game); if (!W.hasWarden(game, 'horn')) return log('You hold no Horn.'); menu([...towns.map((t) => [`Wind to ${W.siteInfo(t).name}`, () => { const r = W.fastTravel(game, t); log(r.ok ? 'The wind carries you.' : r.reason); worldDraw(); $('wmenu').innerHTML = ''; }]), ['Cancel', () => { $('wmenu').innerHTML = ''; }]]); return; }
  if (e.key === 'j' && game?.world) {
    const n = JR.nextStep(game), p = JR.progress(game), nt = JR.notes(game);
    log(`JOURNAL (${p.done}/${p.total}) Next: ${n.text}${n.place ? ` [${n.place}, ${n.regionName}]` : ''}`);
    for (const q of JR.sideQuests(game).filter((x) => !x.done)) log(`  Side: ${q.text} (${q.town})${q.ready ? ' - ready to turn in' : ''}`);
    log('  Relics: ' + nt.relics.map((r) => (r.held ? '[x] ' : '[ ] ') + r.name).join(', '));
    if (nt.stones.length) log('  Stones: ' + nt.stones.join(', '));
    return;
  }
  if (e.key === 'c') { hint('camp'); const r = W.camp(game); if (!r.ok) return log(r.reason); log(`You make camp and rest.${r.herbs ? ` Foraged ${r.herbs} herb${r.herbs > 1 ? 's' : ''}.` : ''}`); if (r.encounter) { log('Ambushed in the night!'); startEncounter(r.encounter); return; } worldDraw(); return; }
  const d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key];
  if (!d) return;
  e.preventDefault(); $('wmenu').innerHTML = ''; shopTown = null;
  for (const ev of W.step(game, d)) {
    if (ev.type === 'gate') log(ev.text);
    if (ev.type === 'banter') log(ev.text);
    if (ev.type === 'region') log(`You cross into ${ev.name}.`);
    if (ev.type === 'chest') hint('chest');
    if (ev.type === 'chest') log(`A hidden chest! +${ev.gold} gold${ev.item ? ', ' + ev.item.name : ' (stash full)'}.${ev.lockpick && !ev.lockpick.success ? ' A trap in the lock stings someone.' : ''}`);
    if (ev.type === 'enter') {
      if (ev.kind === 'town') townMenu(ev.place);
      else { const s = W.siteInfo(ev.place); menu([[`Enter ${s.name}`, () => { const r = W.enterSite(game, ev.place); if (!r.ok) return log(r.reason); startEncounter(r.encounter); }], ['Not now', () => { $('wmenu').innerHTML = ''; }]]); log(`${s.name}.`); }
    }
    if (ev.type === 'encounter') { log('Ambush!'); startEncounter(ev.encounter); return; }
  }
  worldDraw();
}
document.addEventListener('keydown', worldKey);
$('cworld').onclick = enterWorld;
start().then(campUi);

// ---- Title screen --------------------------------------------------------------------------------------------
{
  const hasSave = () => { try { return !!(store() && (loadFromStorage(store(), 1).ok || loadFromStorage(store(), 'auto').ok)); } catch { return false; } };
  const hide = () => { $('title').style.display = 'none'; };
  $('tcont').disabled = !hasSave();
  $('tnote').textContent = hasSave() ? '' : 'No saved game found in this browser.';
  $('tnew').onclick = async () => { hide(); await campStart(); enterWorld(); };
  $('tcont').onclick = async () => { hide(); $('cload').click(); await new Promise((r) => setTimeout(r, 300)); if (game) enterWorld(); };
  $('tbox2').onclick = hide;
}
document.querySelectorAll('#dpad button, #wact button[data-k]').forEach((b) => { b.onclick = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: b.dataset.k })); });

{ const b = document.createElement('button'); b.id = 'mute'; b.textContent = isMuted() ? 'Sound: off' : 'Sound: on'; b.onclick = () => { setMuted(!isMuted()); b.textContent = isMuted() ? 'Sound: off' : 'Sound: on'; sfx('ui'); }; $('topbar').append(b); }

$('mobmenu').onclick = $('mobmenu2').onclick = () => { document.body.classList.add('sheet'); $('camp').open = true; };
$('camp').addEventListener('toggle', () => { if (!$('camp').open) document.body.classList.remove('sheet'); });

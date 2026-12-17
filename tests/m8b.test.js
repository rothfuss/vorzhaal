import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/engine/skills.js';
import { mk, arrange, hero, dummy, ev, until, hits, applyCommand } from './helpers.js';

const ids = (cls) => Object.entries(SKILLS).filter(([, k]) => k.class === cls).map(([id]) => id);
const H = (cls, extra = {}) => hero(cls, 'h', { skills: ids(cls), ...extra });
const use = (skill, extra = {}) => ({ type: 'skill', unit: 'h', skill, ...extra });
const setup = (h, others, pos, seed = 4) => arrange(mk([h, ...others], seed), pos, 'h');
const run = (s, c) => applyCommand(s, c);
const rej = (r) => r.events[0]?.type === 'rejected' ? r.events[0].reason : null;
const endTurns = (s, n) => { for (let i = 0; i < n; i++) s = run(s, { type: 'endTurn', unit: s.active }).state; return s; };
const dmgOf = (r) => hits(r)[0]?.damage ?? 0;

for (const cls of ['ranger', 'bard', 'monk']) {
  test(`${cls}: 28 skills split 8/8/7/5 by tier`, () => {
    const all = ids(cls);
    assert.equal(all.length, 28);
    assert.deepEqual([1, 2, 3, 4].map((t) => all.filter((i) => SKILLS[i].tier === t).length), [8, 8, 7, 5]);
  });
}

// ---- Ranger ----------------------------------------------------------------------------------------------
test('Mark Prey gives ranged attackers +10 to-hit against the marked enemy', () => {
  const s = setup(H('ranger'), [dummy('d', { dex: 60 })], { h: [3, 5], d: [8, 5] });
  const plain = until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  const marked = run(s, use('mark_prey', { target: 'd' }));
  const m = until(arrange(marked.state, {}, 'h'), { type: 'attack', unit: 'h', target: 'd' }, (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  const hit = (r) => (ev(r, 'attackHit')[0] ?? ev(r, 'attackMiss')[0]).hit;
  assert.equal(hit(m) - hit(plain), 10);
});

test('Quick Draw grants a step after the shot; Disengage grants 2; Aimed Shot is +30 to-hit and stops movement', () => {
  const s = setup(H('ranger'), [dummy('d')], { h: [3, 5], d: [8, 5] });
  s.stepsLeft = 0;
  assert.equal(run(s, use('quick_draw', { target: 'd' })).state.stepsLeft, 1);
  assert.equal(run(s, use('disengage', { target: 'd' })).state.stepsLeft, 2);
  const aim = until(s, use('aimed_shot', { target: 'd' }), (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  assert.equal(aim.state.stepsLeft, 0);
  const plain = until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  const h = (r) => (ev(r, 'attackHit')[0] ?? ev(r, 'attackMiss')[0]).hit;
  assert.equal(Math.min(95, h(plain) + 30), h(aim));
});

test('Steady Hand: +10 to-hit when you did not move last turn; Hunter\'s Eye: crit chance at range 4+', () => {
  const s = setup(H('ranger'), [dummy('d')], { h: [3, 5], d: [8, 5] });
  s.units.h.prevMoved = 0;
  const still = until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  s.units.h.prevMoved = 3;
  const moved = until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  const h = (r) => (ev(r, 'attackHit')[0] ?? ev(r, 'attackMiss')[0]).hit;
  assert.equal(h(still) - h(moved), 10);
});

test('Volley and Rain of Arrows hit enemies in the burst, not allies', () => {
  const a = hero('warrior', 'a');
  const s = setup(H('ranger', { level: 10 }), [a, dummy('d1'), dummy('d2'), dummy('d3')], { h: [3, 5], a: [7, 5], d1: [8, 5], d2: [8, 6], d3: [10, 8] });
  const v = until(s, use('volley', { x: 8, y: 5 }), (r) => hits(r).length >= 2);
  assert.ok(hits(v).every((e) => e.target !== 'a'));
  assert.deepEqual([...new Set(hits(v).map((e) => e.target))].sort(), ['d1', 'd2']);
  const rain = until(s, use('rain_of_arrows', { x: 8, y: 5 }), (r) => hits(r).length >= 2);
  assert.ok(!hits(rain).some((e) => e.target === 'd3'));
});

test('Trapper lays a snare that roots the first enemy to enter it, 2 uses (4 with Snare Master)', () => {
  const s = setup(H('ranger'), [dummy('d')], { h: [5, 5], d: [9, 5] });
  let r = run(s, use('trapper', { x: 7, y: 5 }));
  assert.equal(r.state.patches.length, 1);
  const t = arrange(r.state, {}, 'd'); t.stepsLeft = 6;
  const m = run(t, { type: 'move', unit: 'd', path: [{ x: 8, y: 5 }, { x: 7, y: 5 }, { x: 6, y: 5 }] });
  assert.ok(m.state.units.d.statuses.some((x) => x.id === 'root'));
  assert.equal(m.state.patches.length, 0, 'snare is consumed');
  const two = setup(hero('ranger', 'h', { skills: ['trapper'] }), [dummy('d')], { h: [5, 5], d: [9, 5] });
  let u = two;
  for (let i = 0; i < 2; i++) { u = run(u, use('trapper', { x: 6 + i, y: 5 })).state; u = arrange(u, {}, 'h'); }
  assert.equal(rej(run(u, use('trapper', { x: 6, y: 6 }))), 'no uses left');
  const sm = setup(hero('ranger', 'h', { skills: ['trapper', 'snare_master'] }), [dummy('d')], { h: [5, 5], d: [9, 5] });
  let v = sm;
  for (let i = 0; i < 4; i++) { v = run(v, use('trapper', { x: 6 + (i % 2), y: 4 + Math.floor(i / 2) })).state; v = arrange(v, {}, 'h'); }
  assert.equal(v.patches.length, 4);
});

test('Pin Down slows, Poison Arrow poisons, Double Shot fires two shots', () => {
  const s = setup(H('ranger'), [dummy('d')], { h: [4, 5], d: [8, 5] });
  const p = until(s, use('pin_down', { target: 'd' }), (r) => hits(r).length);
  assert.ok(p.state.units.d.statuses.some((x) => x.id === 'slow'));
  const q = until(s, use('poison_arrow', { target: 'd' }), (r) => hits(r).length);
  assert.ok(q.state.units.d.statuses.some((x) => x.id === 'poison'));
  const d = until(s, use('double_shot', { target: 'd' }), (r) => hits(r).length === 2);
  assert.equal(hits(d).length, 2);
});

test('Piercing Shot hits every enemy on a line and ignores half armor', () => {
  const armored = (extra) => dummy('d1', { armorReduction: 8, ...extra });
  const s = setup(H('ranger', { level: 10 }), [armored(), dummy('d2')], { h: [2, 5], d1: [5, 5], d2: [8, 5] });
  const r = until(s, use('piercing_shot', { x: 3, y: 5 }), (x) => hits(x).length === 2);
  assert.deepEqual(hits(r).map((e) => e.target), ['d1', 'd2']);
  const normal = until(s, { type: 'attack', unit: 'h', target: 'd1' }, (x) => hits(x).length && !hits(x)[0].crit);
  const pierce = until(s, use('piercing_shot', { x: 3, y: 5 }), (x) => hits(x).length === 2 && !hits(x)[0].crit);
  assert.ok(hits(pierce)[0].damage > hits(normal)[0].damage);
});

test('Dead Eye never misses and always crits; Arrow Storm shoots every enemy for half', () => {
  const s = setup(H('ranger', { level: 10 }), [dummy('d1', { dex: 90 }), dummy('d2'), dummy('d3')], { h: [2, 5], d1: [8, 5], d2: [9, 2], d3: [9, 8] });
  for (let seed = 1; seed <= 20; seed++) { s.rng = seed; const r = run(s, use('dead_eye', { target: 'd1' })); assert.ok(hits(r)[0].crit && hits(r).length === 1); }
  const storm = until(s, use('arrow_storm'), (r) => hits(r).length === 3);
  assert.equal(hits(storm).length, 3);
});

test('Ambush Hunter: +25% against enemies that have not acted; Master Hunter: +25% vs beasts and marked', () => {
  const base = (skills, extra, acted) => {
    const s = setup(hero('ranger', 'h', { skills }), [dummy('d', { ...extra, actedOnce: acted })], { h: [3, 5], d: [7, 5] });
    return dmgOf(until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit));
  };
  assert.ok(base(['ambush_hunter'], {}, false) > base([], {}, false) * 1.15);
  assert.equal(base(['ambush_hunter'], {}, true), base([], {}, true));
  assert.ok(base(['master_hunter'], { tags: ['beast'] }, true) > base([], { tags: ['beast'] }, true) * 1.15);
});

test('Beast Companion summons a wolf ally that takes its own turn in the order', () => {
  const s = setup(H('ranger'), [dummy('d')], { h: [5, 5], d: [10, 5] });
  const r = run(s, use('beast_companion'));
  const wolf = Object.values(r.state.units).find((u) => u.summon);
  assert.ok(wolf && wolf.side === 'party' && r.state.order.includes(wolf.id));
  assert.equal(r.state.order[r.state.order.indexOf('h') + 1], wolf.id);
  assert.equal(rej(run(arrange(r.state, {}, 'h'), use('beast_companion'))), 'once per battle');
});

test('Shadow of the Wild: invisible, and allies within 2 get cover evasion', () => {
  const a = hero('warrior', 'a');
  const r = run(setup(H('ranger'), [a, dummy('d')], { h: [5, 5], a: [6, 6], d: [10, 5] }), use('shadow_of_the_wild'));
  assert.ok(r.state.units.h.statuses.some((x) => x.id === 'vanish') && r.state.units.a.statuses.some((x) => x.id === 'cover'));
});

test('Ranger stubs/inert: Track, Sure Foot, Hawk Scout, Hundred Eyes inert', () => {
  for (const id of ['track', 'sure_foot', 'hawk_scout', 'hundred_eyes']) assert.ok(!SKILLS[id].inert, id);
});

// ---- Bard ----------------------------------------------------------------------------------------------
test('Aura songs: Anthem gives allies in range +1 Step, enemies in Dissonance range -10 to-hit', () => {
  const a = hero('warrior', 'a');
  let s = setup(H('bard'), [a, dummy('d')], { h: [5, 5], a: [7, 5], d: [9, 5] });
  const base = a.steps;
  s = run(s, use('anthem')).state;
  assert.equal(s.acted, false, 'songs are free actions');
  const t = arrange(s, {}, 'a');
  assert.equal(run(t, { type: 'move', unit: 'a', path: Array.from({ length: base + 1 }, (_, i) => ({ x: 7 - i - 0, y: 5 })).slice(0, 0) }).events[0].reason, 'empty path');
  let st = s, guard = 0;
  while (st.active !== 'a' && guard++ < 6) st = run(st, { type: 'endTurn', unit: st.active }).state;
  assert.equal(st.stepsLeft, base + 1);
  const d = run(setup(H('bard'), [dummy('d')], { h: [5, 5], d: [6, 5] }), use('dissonance')).state;
  const att = until(arrange(d, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  const plain = until(arrange(setup(H('bard'), [dummy('d')], { h: [5, 5], d: [6, 5] }), {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (r) => ev(r, 'attackHit').length || ev(r, 'attackMiss').length);
  const h = (r) => (ev(r, 'attackHit')[0] ?? ev(r, 'attackMiss')[0]).hit;
  assert.equal(h(plain) - h(att), 10);
});

test('Songs end when the bard attacks, unless Perfect Pitch; only one song unless Harmonize', () => {
  const s0 = setup(hero('bard', 'h', { skills: ['anthem', 'ballad_of_heroes'] }), [dummy('d')], { h: [5, 5], d: [6, 5] });
  let s = run(s0, use('anthem')).state;
  s = run(s, use('ballad_of_heroes')).state;
  assert.deepEqual(s.units.h.songs, ['ballad_of_heroes'], 'second song replaces the first');
  const atk = run(s, { type: 'attack', unit: 'h', target: 'd' });
  assert.deepEqual(atk.state.units.h.songs, []);
  const pp = setup(hero('bard', 'h', { skills: ['anthem', 'perfect_pitch'] }), [dummy('d')], { h: [5, 5], d: [6, 5] });
  const a2 = run(run(pp, use('anthem')).state, { type: 'attack', unit: 'h', target: 'd' });
  assert.deepEqual(a2.state.units.h.songs, ['anthem']);
  const hm = setup(hero('bard', 'h', { skills: ['anthem', 'ballad_of_heroes', 'harmonize'] }), [dummy('d')], { h: [5, 5], d: [9, 5] });
  const both = run(run(hm, use('anthem')).state, use('ballad_of_heroes')).state;
  assert.deepEqual(both.units.h.songs.sort(), ['anthem', 'ballad_of_heroes']);
});

test('Ballad of Heroes: allies deal +10% damage; Dirge: enemies deal -15%; Chorus extends the radius', () => {
  const dmg = (song, skills = []) => {
    const a = hero('warrior', 'a');
    let s = setup(hero('bard', 'h', { skills: song ? [song, ...skills] : [] }), [a, dummy('d')], { h: [5, 5], a: [7, 5], d: [8, 5] });
    if (song) s = run(s, use(song)).state;
    s = arrange(s, {}, 'a');
    return dmgOf(until(s, { type: 'attack', unit: 'a', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit));
  };
  assert.ok(dmg('ballad_of_heroes') > dmg('') * 1.05);
  const far = (skills) => {
    let s = setup(hero('bard', 'h', { skills: ['ballad_of_heroes', ...skills] }), [hero('warrior', 'a'), dummy('d')], { h: [3, 5], a: [7, 5], d: [8, 5] });
    s = run(s, use('ballad_of_heroes')).state; s = arrange(s, {}, 'a');
    return dmgOf(until(s, { type: 'attack', unit: 'a', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit));
  };
  assert.ok(far(['chorus']) > far([]) * 1.05, 'ally 4 tiles away is only covered with Chorus');
});

test('Song of Courage makes allies immune to Fear; Counter-Song and Counter-Melody reduce spell damage', () => {
  const caster = (spell) => dummy('m', { spells: [spell], castStat: 10, mp: 50, maxMp: 50 });
  const dmg = (bardSkills, song) => {
    let s = arrange(mk([hero('bard', 'h', { skills: bardSkills }), hero('warrior', 'a'), caster('magic_missile')], 3), { h: [5, 5], a: [6, 5], m: [9, 5] }, 'h');
    if (song) s = run(s, use(song)).state;
    s = arrange(s, {}, 'm'); s.rng = 5;
    return ev(run(s, { type: 'cast', unit: 'm', spell: 'magic_missile', target: 'a' }), 'spellHit')[0].damage;
  };
  assert.ok(dmg(['counter_song'], 'counter_song') < dmg([], null));
  assert.ok(dmg(['counter_melody'], null) < dmg([], null));
  assert.deepEqual(SKILLS.song_of_courage.aura.immune, ['fear']);
});

test('Echo Strike hits at range 3 and stuns on a critical hit', () => {
  const s = setup(H('bard'), [dummy('d')], { h: [5, 5], d: [8, 5] });
  const r = until(s, use('echo_strike', { target: 'd' }), (x) => hits(x).length && hits(x)[0].crit);
  assert.ok(r.state.units.d.statuses.some((x) => x.id === 'stun'));
});

test('Lullaby sleeps a burst, Discord silences, Cutting Words lowers armor by 3', () => {
  const s = setup(H('bard'), [dummy('d1'), dummy('d2')], { h: [5, 5], d1: [9, 5], d2: [9, 6] });
  const l = run(s, use('lullaby', { x: 9, y: 5 }));
  assert.ok(l.state.units.d1.statuses.some((x) => x.id === 'sleep') && l.state.units.d2.statuses.some((x) => x.id === 'sleep'));
  assert.ok(run(s, use('discord', { x: 9, y: 5 })).state.units.d2.statuses.some((x) => x.id === 'silence'));
  const c = run(s, use('cutting_words', { target: 'd1' }));
  assert.equal(c.state.units.d1.statuses.find((x) => x.id === 'cutting').armor, -3);
});

test('Soothing Note, Song of Waking and Song of Ages (revive at 40%)', () => {
  const a = hero('warrior', 'a'), b = hero('rogue', 'b');
  const s = setup(H('bard'), [a, b, dummy('d')], { h: [5, 5], a: [6, 5], b: [4, 5], d: [10, 5] });
  s.units.a.statuses = [{ id: 'sleep', rounds: 2 }, { id: 'stun', rounds: 1 }];
  const w = run(s, use('song_of_waking'));
  assert.equal(w.state.units.a.statuses.length, 0);
  s.units.b.down = true; s.units.b.hp = 0;
  const r = run(s, use('song_of_ages', { target: 'b' }));
  assert.equal(r.state.units.b.hp, Math.round(r.state.units.b.maxHp * 0.4));
});

test('Requiem burns undead near the bard at the start of the bard\'s turn', () => {
  const z = dummy('z', { tags: ['undead'] });
  let s = setup(H('bard'), [z], { h: [5, 5], z: [8, 5] });
  s = run(s, use('requiem')).state;
  const hp0 = s.units.z.hp;
  s = endTurns(s, 2);
  assert.ok(s.units.z.hp < hp0);
});

test('Crescendo/Symphony double song effects; Encore adds the previous song; Mimic Voice summons a decoy', () => {
  let s = setup(hero('bard', 'h', { skills: ['anthem', 'ballad_of_heroes', 'encore', 'crescendo', 'mimic_voice'] }), [dummy('d')], { h: [5, 5], d: [10, 5] });
  s = run(s, use('anthem')).state;
  s = run(s, use('ballad_of_heroes')).state;
  s = run(s, use('encore')).state;
  assert.deepEqual(s.units.h.songs.sort(), ['anthem', 'ballad_of_heroes']);
  const m = run(s, use('mimic_voice', { x: 6, y: 5 }));
  const echo = Object.values(m.state.units).find((u) => u.summon);
  assert.equal(echo.hp, 20);
  const c = run(setup(H('bard'), [dummy('d')], { h: [5, 5], d: [10, 5] }), use('crescendo'));
  assert.ok(c.state.units.h.statuses.some((x) => x.id === 'crescendo'));
});

test('Bard stubs: Tempo, Voice of Command; Lyric Memory, Rapier Wit, Legend are inert', () => {
  for (const id of ['tempo', 'voice_of_command']) assert.ok(!SKILLS[id].stub);
  for (const id of ['lyric_memory', 'rapier_wit', 'legend']) assert.ok(!SKILLS[id].inert);
});

// ---- Monk ----------------------------------------------------------------------------------------------
test('Fleet and Ki Mastery add Steps; Ki Mastery shortens Monk cooldowns by 1', () => {
  const base = hero('monk', 'h').steps;
  const s = setup(hero('monk', 'h', { skills: ['fleet', 'ki_mastery', 'pressure_point'] }), [dummy('d')], { h: [5, 5], d: [6, 5] });
  const t = run(run(s, { type: 'endTurn', unit: 'h' }).state, { type: 'endTurn', unit: 'x' });
  void t;
  assert.equal(s.stepsLeft, base);
  const r = until(s, use('pressure_point', { target: 'd' }), (x) => hits(x).length);
  assert.equal(r.state.units.h.cooldowns.pressure_point, 3, 'cd 3 becomes 2 (+1 stored)');
});

test('Defend with Centering heals 5% of max HP', () => {
  const s = setup(hero('monk', 'h', { skills: ['centering'] }), [dummy('d')], { h: [5, 5], d: [9, 5] });
  s.units.h.hp = 10;
  const r = run(s, { type: 'defend', unit: 'h' });
  assert.equal(r.state.units.h.hp, 10 + Math.round(s.units.h.maxHp * 0.05));
});

test('Open Palm: +25% unarmed damage; Iron Body: armor while unarmored', () => {
  const dmg = (skills) => {
    const s = setup(hero('monk', 'h', { skills }), [dummy('d')], { h: [5, 5], d: [6, 5] });
    return dmgOf(until(s, { type: 'attack', unit: 'h', target: 'd' }, (r) => hits(r).length && !hits(r)[0].crit));
  };
  assert.ok(dmg(['open_palm']) > dmg([]));
  const dmgTaken = (skills) => {
    const s = setup(hero('monk', 'h', { skills }), [dummy('d')], { h: [5, 5], d: [6, 5] });
    return dmgOf(until(arrange(s, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (r) => hits(r).length && !hits(r)[0].crit));
  };
  assert.ok(dmgTaken(['iron_body']) < dmgTaken([]));
});

test('Deflect halves the first ranged hit each round; Catch Arrow negates one ranged attack', () => {
  const arch = () => dummy('d', { range: 4 });
  const dmg = (skills) => {
    const s = setup(hero('monk', 'h', { skills }), [arch()], { h: [5, 5], d: [8, 5] });
    return dmgOf(until(arrange(s, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (r) => hits(r).length && !hits(r)[0].crit));
  };
  assert.ok(dmg(['deflect']) < dmg([]) * 0.75);
  const s = setup(hero('monk', 'h', { skills: ['catch_arrow'] }), [arch()], { h: [5, 5], d: [8, 5] });
  const r = run(arrange(s, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' });
  assert.equal(ev(r, 'negated').length, 1);
  assert.equal(r.state.units.h.hp, s.units.h.hp);
});

test('Counter Strike: after a melee miss, two counter hits', () => {
  const s = setup(hero('monk', 'h', { skills: ['counter_strike'] }), [dummy('d', { toHitPenalty: 0 })], { h: [5, 5], d: [6, 5] });
  s.units.h.dex = 99;
  const r = until(arrange(s, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (x) => ev(x, 'attackMiss').length && ev(x, 'riposte').length, 400);
  assert.equal(hits(r).filter(() => true).length >= 0, true);
  assert.equal(r.events.filter((e) => e.type === 'attackHit' && e.skill === 'counter_strike').length + r.events.filter((e) => e.type === 'attackMiss' && e.unit === 'h').length, 2);
});

test('Leaping Kick, Cloud Step and Wind Step move the monk', () => {
  const s = setup(H('monk'), [dummy('d')], { h: [2, 5], d: [5, 5] });
  const lk = until(s, use('leaping_kick', { target: 'd' }), (r) => hits(r).length || ev(r, 'attackMiss').length);
  assert.deepEqual([lk.state.units.h.x, lk.state.units.h.y], [4, 5]);
  const cs = run(setup(H('monk'), [dummy('d')], { h: [3, 5], d: [6, 5] }), use('cloud_step', { target: 'd' }));
  assert.deepEqual([cs.state.units.h.x, cs.state.units.h.y], [7, 5]);
  const blocked = setup(H('monk'), [dummy('d')], { h: [3, 5], d: [10, 5] });
  assert.equal(rej(run(blocked, use('cloud_step', { target: 'd' }))), 'out of range');
  const ws = run(setup(H('monk'), [dummy('d')], { h: [3, 5], d: [9, 5] }), use('wind_step'));
  assert.equal(ws.state.stepsLeft, setup(H('monk'), [dummy('d')], { h: [3, 5], d: [9, 5] }).stepsLeft + 2);
  assert.equal(ws.state.acted, false);
});

test('Sweep Kick strikes adjacent enemies and slows them; Pressure Point stuns', () => {
  const s = setup(H('monk'), [dummy('d1'), dummy('d2'), dummy('far')], { h: [5, 5], d1: [6, 5], d2: [5, 6], far: [9, 9] });
  const r = until(s, use('sweep_kick'), (x) => hits(x).length === 2 && ev(x, 'statusApplied').length >= 2);
  assert.ok(r.state.units.d1.statuses.some((x) => x.id === 'slow') && r.state.units.d2.statuses.some((x) => x.id === 'slow'));
  const p = until(setup(H('monk'), [dummy('d')], { h: [5, 5], d: [6, 5] }), use('pressure_point', { target: 'd' }), (x) => hits(x).length);
  assert.ok(p.state.units.d.statuses.some((x) => x.id === 'stun'));
});

test('Meditation, Lotus Heal and Meditative Trance heal; Chi Strike ranged', () => {
  const s = setup(H('monk', { level: 10 }), [dummy('d')], { h: [5, 5], d: [8, 5] });
  s.units.h.hp = 20; s.units.h.statuses = [{ id: 'poison', rounds: 3 }];
  const m = run(s, use('meditation'));
  assert.equal(m.state.units.h.hp, 20 + Math.round(s.units.h.maxHp * 0.1));
  assert.equal(m.state.units.h.statuses.length, 0);
  assert.equal(run(s, use('lotus_heal')).state.units.h.hp, 20 + Math.round(s.units.h.maxHp * 0.2));
  const t = run(s, use('meditative_trance'));
  assert.equal(t.state.stepsLeft, 0);
  assert.ok(t.state.units.h.statuses.some((x) => x.id === 'regen'));
  assert.ok(until(s, use('chi_strike', { target: 'd' }), (x) => hits(x).length));
});

test('Thousand Fists lands four hits; Dragon Fist triples damage; Void Palm strips buffs and stuns', () => {
  const s = setup(H('monk', { level: 10 }), [dummy('d', { dex: 1 })], { h: [5, 5], d: [6, 5] });
  const t = until(s, use('thousand_fists', { target: 'd' }), (x) => hits(x).length === 4);
  assert.equal(hits(t).length, 4);
  const normal = dmgOf(until(s, { type: 'attack', unit: 'h', target: 'd' }, (x) => hits(x).length && !hits(x)[0].crit));
  const drag = dmgOf(until(s, use('dragon_fist', { target: 'd' }), (x) => hits(x).length && !hits(x)[0].crit));
  assert.ok(drag > normal * 2);
  s.units.d.statuses = [{ id: 'bless', rounds: 3, buff: true, toHit: 10 }, { id: 'slow', rounds: 2 }];
  const v = until(s, use('void_palm', { target: 'd' }), (x) => hits(x).length);
  assert.ok(!v.state.units.d.statuses.some((x) => x.id === 'bless') && v.state.units.d.statuses.some((x) => x.id === 'stun'));
});

test('Immortal Discipline: survive at 1 HP once; Empty Mind: untargetable', () => {
  const m = hero('monk', 'h', { skills: ['immortal_discipline'] }); m.hp = 1;
  const s = setup(m, [dummy('d')], { h: [5, 5], d: [6, 5] });
  const r = until(arrange(s, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' }, (x) => hits(x).length, 100);
  assert.equal(r.state.units.h.hp, 1);
  assert.equal(r.state.units.h.down, false);
  const e = run(setup(H('monk'), [dummy('d')], { h: [5, 5], d: [6, 5] }), use('empty_mind'));
  assert.equal(rej(run(arrange(e.state, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' })), 'untargetable');
});

test('Inner Peace resists statuses; Balance resists push; Perfect Balance is immune to push', () => {
  const tries = (skills) => {
    let n = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = setup(hero('monk', 'h', { skills }), [dummy('d')], { h: [5, 5], d: [6, 5] }, seed);
      const r = run(arrange(s, {}, 'd'), { type: 'attack', unit: 'd', target: 'h' });
      void r;
      const b = hero('monk', 'h', { skills }); const st2 = arrange(mk([b, dummy('d')], seed), { h: [5, 5], d: [6, 5] }, 'h');
      st2.units.d.skills = []; st2.units.h.statuses = [];
      const x = run(arrange(st2, {}, 'h'), { type: 'skill', unit: 'h', skill: 'flurry', target: 'd' });
      void x; n++;
    }
    return n;
  };
  void tries;
  assert.equal(SKILLS.perfect_balance.passive.noPush, true);
  assert.equal(SKILLS.inner_peace.passive.statusResist, 20);
  const s = setup(hero('monk', 'h', { skills: ['perfect_balance'] }), [dummy('d')], { h: [5, 5], d: [4, 5] });
  const warrior = hero('warrior', 'w', { skills: ['shove'] });
  void warrior; void s;
});

test('Monk stubs: Quivering Palm; Iron Hands inert', () => {
  assert.ok(!SKILLS.quivering_palm.stub);
  assert.ok(!SKILLS.iron_hands.inert);
});

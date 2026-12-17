// M9 boss probe: a 6-member party (SP-budget loadouts) against each boss, auto-played. N seeds, party level offset via OFFSET.
import { readFileSync } from 'node:fs';
import { createCombat, applyCommand } from '../src/engine/combat.js';
import { buildCharacter } from '../src/engine/characters.js';
import { loadout } from '../src/engine/progression.js';
import { planTurn } from '../src/engine/ai.js';
import { spawnEnemy, BOSSES, BESTIARY } from '../src/engine/bestiary.js';

const MAP = JSON.parse(readFileSync(new URL('../src/data/maps/03_plains_with_boulders.json', import.meta.url))).tiles;
const N = Number(process.env.N ?? 60), OFFSET = Number(process.env.OFFSET ?? 0);
const CLS = (process.env.PARTY ?? 'warrior,rogue,cleric,mage,ranger,paladin').split(',');
const FIGHTS = {
  'Goblin Shaman group': (L) => [['goblin_shaman', L], ['goblin_archer', L], ['goblin_archer', L], ['goblin_shaman', L]],
  'Cultist pair + thug': (L) => [['cinderbrand_cultist', L], ['cinderbrand_cultist', L], ['bandit_thug', L], ['bandit_thug', L]],
  'Ogre + shaman': (L) => [['ogre', L], ['goblin_shaman', L], ['goblin_archer', L]],
  'Haunted moor (hag, banshee)': (L) => [['moor_hag', L], ['banshee', L], ['swamp_wisp', L], ['swamp_wisp', L]],
  'Drake + elemental': (L) => [['thunder_drake', L], ['cloud_elemental', L], ['hill_giant', L]],
  'Gravelmaw': () => [['gravelmaw']], 'Ignarax': () => [['ignarax']], 'Ogre Chieftain': () => [['ogre_chieftain']],
  'maelthra': () => [['maelthra']],
  'skathrel': () => [['skathrel']],
  'nyxiel': () => [['nyxiel']],
  'hollow_archivist': () => [['hollow_archivist']],
  'captain_redtide': () => [['captain_redtide']],
  'frostmaw': () => [['frostmaw']],
  'vael_ashmourn': () => [['vael_ashmourn']],
  'cindermaw': () => [['cindermaw']],
  'lich_queen': () => [['lich_queen']],
  'vorzhaal': () => [['vorzhaal']],
};
const levelFor = { 'Gravelmaw': 3, 'Ignarax': 9, 'Ogre Chieftain': 10, 'maelthra': 6, 'skathrel': 12, 'nyxiel': 15, 'hollow_archivist': 18, 'captain_redtide': 21, 'frostmaw': 23, 'vael_ashmourn': 25, 'cindermaw': 27, 'lich_queen': 29, 'vorzhaal': 30 };
for (const [name, mk] of Object.entries(FIGHTS)) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
  const L = (levelFor[name] ?? Number(process.env.LEVEL ?? 6)) + OFFSET;
  let win = 0, rounds = 0, downed = 0, tele = 0, lands = 0;
  for (let seed = 1; seed <= N; seed++) {
    const party = CLS.map((c, i) => buildCharacter({ id: 'p' + i, name: c, cls: c, level: L, glyph: c[0].toUpperCase(), skills: loadout(c, L).skills }));
    const foes = mk(L).map(([id, lv], i) => spawnEnemy(id, { uid: 'e' + i, level: lv ?? L }));
    let { state: s } = createCombat({ tiles: MAP, units: [...party, ...foes], seed });
    for (let g = 0; g < 6000 && !s.over && s.round < 150; g++) for (const c of planTurn(s)) {
      if (s.over) break;
      const r = applyCommand(s, c); s = r.state;
      for (const e of r.events) { if (e.type === 'castStarted' && s.units[e.unit].side === 'enemy') tele++; if (e.type === 'castResolved' && s.units[e.unit].side === 'enemy') lands++; }
    }
    if (s.over === 'victory') win++;
    rounds += s.round; downed += Object.values(s.units).filter((u) => u.side === 'party' && u.down).length;
  }
  console.log(`${name.padEnd(28)} L${L}  win ${Math.round(100 * win / N)}%  rounds ${(rounds / N).toFixed(1)}  party downed at end ${(downed / N).toFixed(2)}  telegraphs ${(tele / N).toFixed(1)} landed ${(lands / N).toFixed(1)}`);
}

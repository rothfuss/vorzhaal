// Journal (doc 44 section 6): Main tab with a one-sentence "next step" and a map marker, Side tab for town quests, Notes tab for relics and stones.
import J from '../data/journal.json' with { type: 'json' };
import SITES from '../data/overworld/sites.json' with { type: 'json' };
import { REGIONS, ensureWorld, wardensHeld, WARDEN_RELICS, STONES } from './world.js';

export const prologue = () => J.prologue;
const regionIdOf = (placeId) => Object.entries(REGIONS).find(([, r]) => r.places.some((p) => p.id === placeId))?.[0];
export function mainSteps(game) {
  const f = ensureWorld(game).flags;
  return J.main.map((s) => ({ ...s, done: !!f[s.flag], name: SITES[s.at]?.name ?? s.at, region: regionIdOf(s.at) }));
}
// The first unfinished main step, with where it is on the map.
export function nextStep(game) {
  const s = mainSteps(game).find((x) => !x.done);
  if (!s) return { done: true, text: 'The war is won. Wander as you like.' };
  const place = REGIONS[s.region]?.places.find((p) => p.id === s.at);
  return { done: false, text: s.text, place: s.name, region: s.region, regionName: REGIONS[s.region]?.name, at: place?.at };
}
export function sideQuests(game) {
  const f = ensureWorld(game).flags, out = [];
  for (const [town, s] of Object.entries(SITES)) for (const q of s.quests ?? []) out.push({ id: q.id, town: s.name, text: q.text, gold: q.gold, done: !!f[q.flag], ready: !!f[q.needs] && !f[q.flag] });
  return out;
}
export function notes(game) {
  const w = ensureWorld(game), held = wardensHeld(game);
  return {
    relics: Object.entries(WARDEN_RELICS).map(([id, r]) => ({ name: r.name, perk: r.perk, held: held.includes(id) })),
    stones: Object.entries(w.stones ?? {}).filter(([, n]) => n > 0).map(([k, n]) => `${STONES[k].name} x${n}`),
    revive: { feathers: w.relics?.feather ?? 0, candles: w.relics?.candle ?? 0, tears: w.relics?.tear ?? 0 },
  };
}
export function progress(game) { const s = mainSteps(game); return { done: s.filter((x) => x.done).length, total: s.length }; }

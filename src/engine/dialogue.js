// Tiny data-driven dialogue (M14). A conversation is {start, nodes}; a node has text, optional effects and choices.
// Choice fields: label, if {flag|not|gold}, check {stat, base, per, success, fail}, effect [{gold|flag|recruit}], goto | end.
import { createRng } from './rng.js';
import { attributesAt } from './characters.js';
import { recruit, COMPANIONS, isRecruited } from './roster.js';
import BRANNOCH from '../data/dialogue/brannoch.json' with { type: 'json' };
import SERA from '../data/dialogue/sera.json' with { type: 'json' };
import ELOWEN from '../data/dialogue/elowen.json' with { type: 'json' };
import ALDRIC from '../data/dialogue/aldric.json' with { type: 'json' };
import KESH from '../data/dialogue/kesh.json' with { type: 'json' };
import ISOLDE from '../data/dialogue/isolde.json' with { type: 'json' };

export const DIALOGUES = { brannoch: BRANNOCH, sera: SERA, elowen: ELOWEN, aldric: ALDRIC, kesh: KESH, isolde: ISOLDE };

const holds = (game, c) => {
  const w = game.world, f = (k) => !!w.flags[k];
  if (!c) return true;
  if (c.flag && !f(c.flag)) return false;
  if (c.not && f(c.not)) return false;
  if (c.gold && w.gold < c.gold) return false;
  return true;
};
function applyEffects(game, list = [], out) {
  for (const e of list) {
    if (e.gold) game.world.gold += e.gold;
    if (e.flag) game.world.flags[e.flag] = true;
    if (e.recruit) { const r = recruit(game, e.recruit); out.push({ type: 'recruit', ...r, id: e.recruit }); }
  }
}
// Best attribute among the active party (the player picks who speaks, so the best talker does).
export const partyStat = (game, stat) => Math.max(...game.party.filter((m) => !m.fallen).map((m) => attributesAt(m.cls, m.level)[stat] ?? 10));

// View of a node: its text and the choices that are currently available.
export function view(game, id, nodeId) {
  const d = DIALOGUES[id], n = d.nodes[nodeId ?? d.start];
  return { id, node: nodeId ?? d.start, text: n.text, choices: n.choices.map((c, i) => ({ index: i, label: c.label, enabled: holds(game, c.if) })).filter((c) => c.enabled) , raw: n.choices };
}
export function choose(game, id, nodeId, index) {
  const d = DIALOGUES[id], n = d.nodes[nodeId], vis = n.choices.filter((c) => holds(game, c.if)), c = vis[index];
  if (!c) return { ok: false, reason: 'no such choice' };
  const events = [];
  applyEffects(game, c.effect, events);
  let next = c.goto ?? null;
  if (c.check) {
    const w = game.world, rng = createRng(w.rng), chance = Math.min(95, c.check.base + c.check.per * partyStat(game, c.check.stat));
    const roll = rng.int(1, 100); w.rng = rng.getState();
    const success = roll <= chance; events.push({ type: 'check', stat: c.check.stat, chance, roll, success });
    next = success ? c.check.success : c.check.fail;
  }
  if (!next || c.end) return { ok: true, end: true, events };
  applyEffects(game, d.nodes[next].effect, events);
  return { ok: true, end: false, node: next, events };
}
// Companions who can be talked to in a town and have not joined yet.
export const talkTargets = (game, town) => Object.entries(COMPANIONS).filter(([cid, c]) => c.where === town && c.dialogue && !isRecruited(game, cid)).map(([cid]) => cid);

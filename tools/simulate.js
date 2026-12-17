// Headless auto-battle: both sides use the AI. Used by tests and later by the balance simulator (M7b).
import { createCombat, applyCommand } from '../src/engine/combat.js';
import { planTurn } from '../src/engine/ai.js';

export function autoBattle({ tiles, units, seed = 1, maxRounds = 60 }) {
  let { state } = createCombat({ tiles, units, seed });
  const events = [];
  let guard = 0;
  while (!state.over && state.round <= maxRounds && guard++ < 5000) {
    for (const cmd of planTurn(state)) {
      const r = applyCommand(state, cmd);
      events.push(...r.events);
      state = r.state;
      if (state.over) break;
    }
  }
  return { state, events, rounds: state.round };
}

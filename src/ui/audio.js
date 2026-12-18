// Tiny synthesized sound effects (WebAudio, no asset files). Muted state persists in localStorage.
let ctx = null, muted = false;
try { muted = localStorage.getItem('rpg.muted') === '1'; } catch { /* no storage */ }
const SOUNDS = {
  hit: [[220, 0.06, 'square', 0.08]], crit: [[330, 0.05, 'square', 0.1], [550, 0.08, 'square', 0.1]], miss: [[140, 0.07, 'triangle', 0.05]],
  step: [[90, 0.03, 'triangle', 0.03]], spell: [[440, 0.08, 'sine', 0.08], [660, 0.1, 'sine', 0.06]], heal: [[520, 0.08, 'sine', 0.07], [780, 0.1, 'sine', 0.07]],
  down: [[160, 0.1, 'sawtooth', 0.08], [90, 0.2, 'sawtooth', 0.08]], win: [[392, 0.12, 'square', 0.08], [494, 0.12, 'square', 0.08], [587, 0.12, 'square', 0.08], [784, 0.25, 'square', 0.08]],
  lose: [[262, 0.2, 'sawtooth', 0.08], [196, 0.2, 'sawtooth', 0.08], [131, 0.4, 'sawtooth', 0.08]], ui: [[600, 0.03, 'square', 0.04]],
};
export function sfx(name) {
  if (muted || !SOUNDS[name]) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    let t = ctx.currentTime;
    for (const [f, d, type, v] of SOUNDS[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + d); t += d * 0.9;
    }
  } catch { /* audio unavailable */ }
}
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('rpg.muted', m ? '1' : '0'); } catch { /* ignore */ } }
export const eventSound = (ev) => ({ attackHit: ev.crit ? 'crit' : 'hit', attackMiss: 'miss', moved: 'step', spellCast: 'spell', unitDowned: 'down', combatEnd: ev.result === 'victory' ? 'win' : 'lose' })[ev.type] ?? (ev.type === 'healed' || ev.type === 'heal' ? 'heal' : null);

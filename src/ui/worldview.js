// Overworld rendering (M11). 24px tiles, a 22 x 22 viewport centered on the party.
import { regionOf, SITE_DATA, visibleChests } from '../engine/world.js';
const T = 24, VIEW = 22;
const COL = { '.': '#4a7a35', f: '#2a5a22', h: '#8a7a45', m: '#6e6e72', w: '#2255a0', r: '#b09a62', T: '#e0c070', D: '#7a3030', G: '#a06030' };
export function drawWorld(ctx, game) {
  const w = game.world, M = regionOf(w);
  const ox = Math.max(0, Math.min(M.width - VIEW, w.x - VIEW / 2 | 0)), oy = Math.max(0, Math.min(M.height - VIEW, w.y - VIEW / 2 | 0));
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 528, 528);
  for (let y = 0; y < VIEW; y++) for (let x = 0; x < VIEW; x++) {
    const tx = ox + x, ty = oy + y, c = M.rows[ty]?.[tx];
    if (!c) continue;
    ctx.fillStyle = COL[c] ?? '#f0f'; ctx.fillRect(x * T, y * T, T, T);
    if (c === 'f') { ctx.fillStyle = '#1d4a18'; ctx.fillRect(x * T + 6, y * T + 4, 12, 14); }
    if (c === 'm') { ctx.fillStyle = '#9a9aa0'; ctx.beginPath(); ctx.moveTo(x * T + 12, y * T + 3); ctx.lineTo(x * T + 22, y * T + 21); ctx.lineTo(x * T + 2, y * T + 21); ctx.fill(); }
    if (c === 'T' || c === 'D') {
      const p = M.places.find((q) => q.at[0] === tx && q.at[1] === ty);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.fillText(c === 'T' ? '#' : '^', x * T + 7, y * T + 17);
      ctx.font = '9px monospace'; ctx.fillStyle = '#000'; ctx.fillText(SITE_DATA[p.id]?.name?.slice(0, 11) ?? '', Math.max(0, x * T - 14), y * T + 22);
    }
  }
  for (const c of visibleChests(game)) { const x = c.at[0] - ox, y = c.at[1] - oy; if (x >= 0 && y >= 0 && x < VIEW && y < VIEW) { ctx.fillStyle = '#e8c040'; ctx.fillRect(x * T + 6, y * T + 8, 12, 9); ctx.strokeStyle = '#000'; ctx.strokeRect(x * T + 6, y * T + 8, 12, 9); } }
  for (const r of w.roamers.filter((q) => q.alive)) {
    const x = r.x - ox, y = r.y - oy;
    if (x >= 0 && y >= 0 && x < VIEW && y < VIEW) { ctx.fillStyle = '#c33'; ctx.fillRect(x * T + 5, y * T + 5, 14, 14); ctx.fillStyle = '#fff'; ctx.font = '11px monospace'; ctx.fillText('!', x * T + 10, y * T + 16); }
  }
  const px = w.x - ox, py = w.y - oy;
  ctx.fillStyle = '#ffd24d'; ctx.fillRect(px * T + 4, py * T + 4, 16, 16); ctx.strokeStyle = '#000'; ctx.strokeRect(px * T + 4, py * T + 4, 16, 16);
}

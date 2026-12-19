// Overworld rendering: textured tiles, town and site landmarks, hero and roamer tokens. 24px tiles, a 22 x 22 viewport centered on the party.
import { regionOf, SITE_DATA, visibleChests } from '../engine/world.js';
import { worldTile, landmark, drawToken, heroKey, MONSTERS } from './art.js';
const T = 24, VIEW = 22;
const THEME = { greenmarch: 'grass', veyrun: 'swamp', cinderholds: 'ash', skyreach: 'stone', ashenmoor: 'moor', aelindor: 'grass', black_cays: 'sand', hrimgard: 'snow', thalassar: 'sand', hollow_deep: 'dungeon' };
export function drawWorld(ctx, game) {
  const w = game.world, M = regionOf(w), theme = THEME[w.region ?? 'greenmarch'] ?? 'grass';
  const ox = Math.max(0, Math.min(M.width - VIEW, w.x - VIEW / 2 | 0)), oy = Math.max(0, Math.min(M.height - VIEW, w.y - VIEW / 2 | 0));
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#0d0905'; ctx.fillRect(0, 0, 528, 528);
  const labels = [];
  for (let y = 0; y < VIEW; y++) for (let x = 0; x < VIEW; x++) {
    const tx = ox + x, ty = oy + y, c = M.rows[ty]?.[tx];
    if (!c) continue;
    ctx.drawImage(worldTile(c === 'T' || c === 'D' ? '.' : c, tx, ty, theme), x * T, y * T, T, T);
    if (c === 'T' || c === 'D') {
      landmark(ctx, c, x * T - 2, y * T - 3, T + 4);
      const p = M.places.find((q) => q.at[0] === tx && q.at[1] === ty);
      if (p) labels.push([SITE_DATA[p.id]?.name ?? '', x * T + T / 2, y * T + T + 7]);
    }
  }
  // Soft vignette so the edge of the view fades like the old maps.
  const vg = ctx.createRadialGradient(264, 264, 150, 264, 264, 380); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,6,2,.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, 528, 528);
  ctx.textAlign = 'center'; ctx.font = 'bold 10px Georgia'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,12,4,.9)'; ctx.fillStyle = '#f6e7c4';
  for (const [t, x, y] of labels) { ctx.strokeText(t, x, y); ctx.fillText(t, x, y); }
  for (const c of visibleChests(game)) { const x = c.at[0] - ox, y = c.at[1] - oy; if (x >= 0 && y >= 0 && x < VIEW && y < VIEW) { ctx.fillStyle = '#7a4e24'; ctx.fillRect(x * T + 4, y * T + 8, 16, 11); ctx.fillStyle = '#d9a441'; ctx.fillRect(x * T + 4, y * T + 12, 16, 2); ctx.strokeStyle = '#1b120a'; ctx.lineWidth = 1.5; ctx.strokeRect(x * T + 4, y * T + 8, 16, 11); } }
  for (const r of w.roamers.filter((q) => q.alive && (q.region ?? 'greenmarch') === (w.region ?? 'greenmarch'))) {
    const x = r.x - ox, y = r.y - oy;
    if (x < 0 || y < 0 || x >= VIEW || y >= VIEW) continue;
    const def = (M.roamers ?? []).find((q) => q.id === r.id), key = MONSTERS[def?.enemies?.[0]] ? def.enemies[0] : 'wolf';
    drawToken(ctx, key, x * T + T / 2, y * T + T / 2, T - 2, { side: 'enemy' });
  }
  const leader = game.party[0];
  drawToken(ctx, heroKey(leader?.cls ?? 'warrior', leader?.name ?? ''), (w.x - ox) * T + T / 2, (w.y - oy) * T + T / 2, T + 2, { side: 'party', active: true });
}

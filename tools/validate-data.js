// Validates all JSON data: maps (shape, tiles, connectivity, walkable share, deployment columns).
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseGrid, connected, walkableShare, TILES } from '../src/engine/grid.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export function validateMaps() {
  const dir = join(root, 'src/data/maps');
  const errors = [];
  const ids = new Set();
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json')) {
    let d;
    try { d = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch (e) { errors.push(`${f}: bad JSON`); continue; }
    if (ids.has(d.id)) errors.push(`${f}: duplicate id`);
    ids.add(d.id);
    if (d.width !== 11 || d.height !== 11) errors.push(`${f}: not 11x11`);
    try {
      const g = parseGrid(d.tiles);
      if (g.w !== d.width || g.h !== d.height) errors.push(`${f}: size mismatch`);
      if (!g.starts.P.length) errors.push(`${f}: no party start`);
      if (!g.starts.E.length && !g.starts.B.length) errors.push(`${f}: no enemy start`);
      if (!connected(g)) errors.push(`${f}: enemy start unreachable from party`);
      const share = walkableShare(g);
      if (share < 0.3) errors.push(`${f}: walkable ${share.toFixed(2)} < 0.30`);
      for (const p of g.starts.P) if (p.x > 2 && !d.id.includes('ambush')) errors.push(`${f}: party start outside columns 1-3 at ${p.x},${p.y}`);
      for (const e of g.starts.E) if (e.x < 8 && !d.id.includes('ambush')) errors.push(`${f}: enemy start left of column 9 at ${e.x},${e.y}`);
    } catch (e) { errors.push(`${f}: ${e.message}`); }
  }
  return { count: ids.size, errors };
}
export function validateDungeons() {
  const dir = join(root, 'src/data/dungeons');
  const errors = [];
  let count = 0;
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    count++;
    const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    if (!d.rooms[d.entry]) errors.push(`${f}: entry room missing`);
    const seen = new Set([d.entry]);
    const q = [d.entry];
    while (q.length) {
      const r = d.rooms[q.shift()];
      if (!r) continue;
      for (const [dir_, ex] of Object.entries(r.exits)) {
        const to = typeof ex === 'string' ? ex : ex.to;
        if (!d.rooms[to]) errors.push(`${f}: exit ${dir_} of a room points to missing room ${to}`);
        else if (!seen.has(to)) { seen.add(to); q.push(to); }
      }
    }
    for (const id of Object.keys(d.rooms)) if (!seen.has(id)) errors.push(`${f}: room ${id} unreachable`);
    for (const c of d.camps || []) if (!d.rooms[c.room]) errors.push(`${f}: camp in missing room ${c.room}`);
  }
  return { count, errors };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const m = validateMaps(), d = validateDungeons();
  console.log(`maps checked: ${m.count}, dungeons checked: ${d.count}`);
  [...m.errors, ...d.errors].forEach((e) => console.log('ERROR', e));
  process.exit(m.errors.length + d.errors.length ? 1 : 0);
}

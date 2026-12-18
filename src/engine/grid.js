// Combat grid: tile table from doc 21, parsing, A* with move costs and Step budget, line of sight.
export const TILES = {
  '.': { name: 'open', cost: 1, cover: 0, blocksLos: false },
  T: { name: 'tree', cost: 2, cover: 15, blocksLos: false },
  R: { name: 'rubble', cost: 2, cover: 25, blocksLos: false },
  '#': { name: 'wall', cost: Infinity, cover: 0, blocksLos: true },
  '~': { name: 'deep water', cost: Infinity, cover: 0, blocksLos: false },
  ',': { name: 'shallow water', cost: 2, cover: 0, blocksLos: false },
  '^': { name: 'hazard', cost: 1, cover: 0, blocksLos: false },
  '=': { name: 'bridge', cost: 1, cover: 0, blocksLos: false },
  I: { name: 'ice', cost: 1, cover: 0, blocksLos: false, slide: true },
  M: { name: 'mirror', cost: Infinity, cover: 0, blocksLos: true },
  S: { name: 'deck', cost: 1, cover: 0, blocksLos: false },
  P: { name: 'party start', cost: 1, cover: 0, blocksLos: false, marker: true },
  E: { name: 'enemy start', cost: 1, cover: 0, blocksLos: false, marker: true },
  B: { name: 'boss anchor', cost: 1, cover: 0, blocksLos: false, marker: true },
  D: { name: 'door', cost: 1, cover: 0, blocksLos: true },
};

export function parseGrid(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const starts = { P: [], E: [], B: [] };
  rows.forEach((r, y) => {
    if (r.length !== w) throw new Error(`row ${y} width ${r.length} != ${w}`);
    [...r].forEach((c, x) => {
      if (!TILES[c]) throw new Error(`unknown tile '${c}' at ${x},${y}`);
      if (starts[c]) starts[c].push({ x, y });
    });
  });
  return { w, h, rows, starts };
}

export const tileAt = (g, x, y) =>
  x < 0 || y < 0 || x >= g.w || y >= g.h ? null : TILES[g.rows[y][x]];

export function moveCost(g, x, y, occupied = new Set()) {
  const t = tileAt(g, x, y);
  if (!t || occupied.has(`${x},${y}`)) return Infinity;
  return t.cost;
}

// Dijkstra over 4-neighbours. Returns map "x,y" -> cost reachable within `steps` budget.
export function reachable(g, from, steps, occupied = new Set(), extra = null) {
  const best = new Map([[`${from.x},${from.y}`, 0]]);
  const open = [[0, from.x, from.y]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = open.shift();
    if (c > best.get(`${x},${y}`)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const nc = c + moveCost(g, nx, ny, occupied) + (extra ? extra(x, y, nx, ny) : 0);
      if (nc <= steps && nc < (best.get(`${nx},${ny}`) ?? Infinity)) {
        best.set(`${nx},${ny}`, nc);
        open.push([nc, nx, ny]);
      }
    }
  }
  return best;
}

export function findPath(g, from, to, occupied = new Set(), extra = null) {
  const key = (x, y) => `${x},${y}`;
  const dist = new Map([[key(from.x, from.y), 0]]);
  const prev = new Map();
  const open = [[0, from.x, from.y]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [c, x, y] = open.shift();
    if (x === to.x && y === to.y) break;
    if (c > dist.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const nc = c + moveCost(g, nx, ny, occupied) + (extra ? extra(x, y, nx, ny) : 0);
      if (nc < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nc);
        prev.set(key(nx, ny), [x, y]);
        open.push([nc, nx, ny]);
      }
    }
  }
  if (!dist.has(key(to.x, to.y))) return null;
  const path = [];
  let cur = [to.x, to.y];
  while (cur) { path.unshift({ x: cur[0], y: cur[1] }); cur = prev.get(key(cur[0], cur[1])); }
  return { path, cost: dist.get(key(to.x, to.y)) };
}

// Bresenham line; blocked if any intermediate tile blocks LOS.
export function hasLineOfSight(g, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - x), dy = Math.abs(b.y - y);
  const sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
  let err = dx - dy;
  while (!(x === b.x && y === b.y)) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (!(x === b.x && y === b.y) && tileAt(g, x, y)?.blocksLos) return false;
  }
  return true;
}

export function walkableShare(g) {
  let n = 0;
  g.rows.forEach((r) => [...r].forEach((c) => { if (TILES[c].cost !== Infinity) n++; }));
  return n / (g.w * g.h);
}

// Every enemy start must be reachable from the first party start (boss anchors may sit in water).
export function connected(g) {
  if (!g.starts.P.length) return false;
  const r = reachable(g, g.starts.P[0], 999);
  return g.starts.E.every((s) => r.has(`${s.x},${s.y}`));
}

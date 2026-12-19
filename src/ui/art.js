// Procedural art for Vorzhaal: avatars (heroes and monsters) and tile textures, all drawn with canvas, no image files.
// Style: "Illuminated Codex" (warm ink outlines, gold leaf, soft gradients).
const OUT = '#1b120a';
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const rgb = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return rgb(x.map((v, i) => v + (y[i] - v) * t)); };
export const lite = (c, t = 0.25) => mix(c, '#ffffff', t);
export const dark = (c, t = 0.3) => mix(c, '#000000', t);
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- drawing helpers (virtual 100 x 100 box) ----------
function poly(g, pts, fill, stroke = OUT, lw = 2, close = true) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function ell(g, x, y, rx, ry, fill, stroke = OUT, lw = 2, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
// A body colour with a soft lit top-left and shaded bottom-right.
function lit(g, x0, y0, x1, y1, base) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, lite(base, 0.3)); gr.addColorStop(0.55, base); gr.addColorStop(1, dark(base, 0.35)); return gr; }
function curve(g, pts, stroke, lw = 3) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]); g.strokeStyle = stroke; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); }
function glow(g, x, y, r, c) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
function eyes(g, y, dx, c = '#fff', pupil = '#111', r = 3.4, glowing = false, x0 = 50) {
  for (const s of [-1, 1]) {
    const x = x0 + s * dx;
    if (glowing) { glow(g, x, y, 9, c); ell(g, x, y, r * 0.8, r * 0.55, c, null); } else { ell(g, x, y, r, r * 0.85, c, OUT, 1.2); ell(g, x + s * -0.3, y + 0.3, r * 0.5, r * 0.55, pupil, null); }
  }
}
function body(g, cloth, trim, w = 38) { // shoulders / torso bust
  g.beginPath(); g.moveTo(50 - w, 102); g.quadraticCurveTo(50 - w, 70, 50 - 12, 68); g.lineTo(50 + 12, 68); g.quadraticCurveTo(50 + w, 70, 50 + w, 102); g.closePath();
  g.fillStyle = lit(g, 20, 66, 80, 104, cloth); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
  g.strokeStyle = trim; g.lineWidth = 3; g.beginPath(); g.moveTo(50 - 14, 68); g.lineTo(50, 82); g.lineTo(50 + 14, 68); g.stroke();
}

// ---------- humanoid bust ----------
function human(g, o) {
  const skin = o.skin ?? '#e0b48a', cloth = o.cloth ?? '#5a6a8a', trim = o.trim ?? '#d9a441', sc = o.big ?? 1;
  if (o.cape) poly(g, [[8, 102], [18, 62], [50, 56], [82, 62], [92, 102]], lit(g, 8, 60, 90, 100, o.cape), OUT, 2.2);
  weaponBack(g, o);
  body(g, cloth, trim, o.wide ?? 38);
  if (o.armor) { for (const s of [-1, 1]) ell(g, 50 + s * 34, 78, 13, 9, lit(g, 20, 66, 80, 90, o.armor), OUT, 2); }
  g.save(); g.translate(50, 44); g.scale(sc, sc); g.translate(-50, -44);
  rect(g, 44, 58, 12, 14, dark(skin, 0.15));
  // ears
  if (o.ears === 'pointed') for (const s of [-1, 1]) poly(g, [[50 + s * 17, 40], [50 + s * 34, 30], [50 + s * 18, 52]], skin, OUT, 2);
  else for (const s of [-1, 1]) ell(g, 50 + s * 18, 46, 4, 6, skin, OUT, 2);
  // hood back / hair back
  if (o.head === 'hood') poly(g, [[22, 70], [24, 36], [36, 16], [50, 10], [64, 16], [76, 36], [78, 70], [60, 60], [40, 60]], lit(g, 24, 10, 76, 70, o.hood ?? cloth), OUT, 2.2);
  if (o.hair && o.head !== 'hood' && o.head !== 'helm') poly(g, [[28, 60], [26, 34], [38, 18], [50, 15], [62, 18], [74, 34], [72, 60], [64, 40], [36, 40]], lit(g, 26, 16, 72, 60, o.hair), OUT, 2);
  // face
  ell(g, 50, 44, 18, 21, lit(g, 34, 26, 66, 66, skin), OUT, 2.2);
  if (o.pale) ell(g, 50, 44, 17, 20, '#ffffff22', null);
  if (o.head === 'hood') { g.save(); g.beginPath(); g.ellipse(50, 44, 18, 21, 0, 0, 7); g.clip(); poly(g, [[28, 20], [50, 26], [72, 20], [72, 34], [50, 38], [28, 34]], '#00000066', null); g.restore(); }
  if (o.hair && (o.head === 'bare' || o.head === 'cap' || o.head === 'headband' || !o.head)) poly(g, [[31, 40], [30, 26], [40, 18], [50, 17], [60, 18], [70, 26], [69, 40], [62, 30], [50, 28], [38, 30]], lit(g, 30, 17, 70, 40, o.hair), OUT, 2);
  eyes(g, 44, 7.2, o.eyeGlow ?? '#fff', '#16110c', 3.1, !!o.eyeGlow);
  if (o.brow) for (const s of [-1, 1]) curve(g, [[50 + s * 12, 37 + 1], [50 + s * 6, 37 - 1.5]], dark(skin, 0.6), 2.4);
  if (o.scar) curve(g, [[58, 34], [62, 46], [60, 54]], '#7a2a2a', 1.8);
  if (o.tusks) for (const s of [-1, 1]) poly(g, [[50 + s * 7, 56], [50 + s * 10, 48], [50 + s * 12, 58]], '#f4ecd0', OUT, 1.6);
  if (o.fangs) for (const s of [-1, 1]) poly(g, [[50 + s * 4, 55], [50 + s * 5.5, 61], [50 + s * 7, 55]], '#fff', OUT, 1.2);
  curve(g, [[43, 56], [50, o.grim ? 54 : 58], [57, 56]], o.mouth ?? dark(skin, 0.55), 2);
  if (o.beard) poly(g, [[34, 52], [50, 58], [66, 52], [64, 72], [50, 86], [36, 72]], lit(g, 34, 52, 66, 86, o.beard), OUT, 2);
  if (o.mask) poly(g, [[33, 40], [67, 40], [66, 54], [50, 58], [34, 54]], o.mask, OUT, 2);
  if (o.mask) eyes(g, 44, 7.2, '#fff', '#111', 2.6);
  headgear(g, o, skin);
  g.restore();
  weaponFront(g, o);
  if (o.necklace) { g.fillStyle = o.necklace; ell(g, 50, 74, 4, 5, o.necklace, OUT, 1.5); }
}
const rect = (g, x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); g.strokeStyle = OUT; g.lineWidth = 1.6; g.strokeRect(x, y, w, h); };
function headgear(g, o, skin) {
  const metal = o.metal ?? '#9aa3ad', gold = '#d9a441';
  switch (o.head) {
    case 'helm': {
      poly(g, [[29, 46], [28, 28], [38, 14], [50, 11], [62, 14], [72, 28], [71, 46], [62, 44], [62, 36], [38, 36], [38, 44]], lit(g, 28, 10, 72, 46, metal), OUT, 2.4);
      rect(g, 47, 30, 6, 26, lite(metal, 0.1)); // nose guard
      g.strokeStyle = dark(metal, 0.4); g.lineWidth = 1.5; g.beginPath(); g.moveTo(34, 24); g.quadraticCurveTo(50, 16, 66, 24); g.stroke();
      if (o.plume) poly(g, [[50, 12], [44, -2], [56, -6], [70, 4], [58, 14]], lit(g, 44, -6, 70, 14, o.plume), OUT, 2);
      if (o.horns) for (const s of [-1, 1]) poly(g, [[50 + s * 20, 20], [50 + s * 36, 10], [50 + s * 34, -2], [50 + s * 26, 8], [50 + s * 18, 18]], '#efe6cf', OUT, 2);
      if (o.wings) for (const s of [-1, 1]) poly(g, [[50 + s * 20, 26], [50 + s * 40, 12], [50 + s * 44, 24], [50 + s * 36, 28], [50 + s * 40, 36], [50 + s * 22, 36]], '#f4f1e6', OUT, 2);
      break;
    }
    case 'cap': poly(g, [[30, 32], [34, 18], [50, 14], [66, 18], [70, 32], [60, 26], [40, 26]], lit(g, 30, 14, 70, 32, o.capColor ?? '#3a7a4a'), OUT, 2); if (o.feather) poly(g, [[62, 18], [84, 4], [74, 22]], o.feather, OUT, 1.8); break;
    case 'hat': // pointed hat
      poly(g, [[22, 28], [78, 28], [66, 22], [58, 2], [48, -12], [44, 4], [34, 22]], lit(g, 22, -12, 78, 28, o.hatColor ?? '#3a4f9a'), OUT, 2.2);
      poly(g, [[22, 28], [50, 34], [78, 28], [50, 24]], dark(o.hatColor ?? '#3a4f9a', 0.2), OUT, 2); poly(g, [[34, 25], [66, 25], [66, 29], [34, 29]], gold, null);
      break;
    case 'crown': poly(g, [[32, 24], [34, 8], [42, 18], [50, 4], [58, 18], [66, 8], [68, 24]], lit(g, 32, 4, 68, 24, gold), OUT, 2); break;
    case 'horns': for (const s of [-1, 1]) poly(g, [[50 + s * 16, 24], [50 + s * 34, 16], [50 + s * 36, 0], [50 + s * 26, 10], [50 + s * 14, 18]], '#d8cdb0', OUT, 2); break;
    case 'headband': poly(g, [[31, 30], [69, 30], [69, 37], [31, 37]], o.bandColor ?? '#c0392b', OUT, 2); poly(g, [[69, 32], [82, 40], [74, 36]], o.bandColor ?? '#c0392b', OUT, 1.6); break;
    case 'bandana': poly(g, [[30, 34], [70, 34], [66, 22], [50, 18], [34, 22]], o.bandColor ?? '#a83232', OUT, 2); break;
    case 'antlers': for (const s of [-1, 1]) { curve(g, [[50 + s * 14, 22], [50 + s * 22, 8], [50 + s * 30, -2]], '#cdb98a', 3.4); curve(g, [[50 + s * 22, 12], [50 + s * 34, 10]], '#cdb98a', 3); curve(g, [[50 + s * 26, 4], [50 + s * 36, -6]], '#cdb98a', 2.6); } poly(g, [[34, 28], [66, 28], [60, 20], [50, 18], [40, 20]], '#4f7a3a', OUT, 2); break;
    case 'halo': ell(g, 50, 8, 20, 6, null, '#ffe27a', 3.4); glow(g, 50, 8, 26, '#ffe27a'); break;
    case 'bald': ell(g, 50, 30, 14, 4, '#ffffff22', null); break;
    default:
  }
}
function weaponBack(g, o) {
  const w = o.weapon;
  if (w === 'staff' || w === 'orbstaff') { poly(g, [[14, 100], [20, 100], [26, 16], [21, 16]], '#6b4a2a', OUT, 1.8); if (w === 'orbstaff') { glow(g, 22, 14, 18, o.orb ?? '#7fd0ff'); ell(g, 23.5, 14, 6, 6, lite(o.orb ?? '#7fd0ff', 0.4), OUT, 1.8); } }
  if (w === 'sword' || w === 'bigsword') poly(g, [[78, 100], [84, 100], [84, 60], [88, 52], [88, 12], [82, 4], [76, 12], [76, 52], [80, 60]], '#cfd6de', OUT, 1.8);
  if (w === 'bow') { curve(g, [[82, 12], [96, 50], [82, 90]], '#7a4e24', 4); g.strokeStyle = '#e8dcc0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(82, 12); g.lineTo(82, 90); g.stroke(); }
  if (w === 'axe') { poly(g, [[82, 100], [86, 100], [86, 20], [82, 20]], '#6b4a2a', OUT, 1.8); poly(g, [[84, 14], [102, 6], [102, 38], [84, 32]], '#aab3bc', OUT, 2); }
  if (w === 'spear') { poly(g, [[82, 100], [86, 100], [86, 22], [84, 8], [82, 22]], '#8a6a3a', OUT, 1.8); poly(g, [[84, 0], [90, 20], [78, 20]], '#cfd6de', OUT, 1.8); }
  if (w === 'dagger') poly(g, [[16, 78], [24, 70], [10, 44], [8, 50]], '#cfd6de', OUT, 1.6);
  if (w === 'mace') { poly(g, [[82, 100], [86, 100], [86, 30], [82, 30]], '#6b4a2a', OUT, 1.8); ell(g, 84, 24, 10, 10, '#aab3bc', OUT, 2); }
  if (w === 'lute') { ell(g, 80, 80, 14, 17, '#b07a3c', OUT, 2, 0.5); ell(g, 80, 80, 4, 4, '#2a1a0a', null); poly(g, [[84, 66], [96, 36], [100, 40], [90, 70]], '#6b4a2a', OUT, 1.6); }
}
function weaponFront(g, o) { if (o.weapon === 'shield') { poly(g, [[8, 70], [34, 70], [34, 92], [21, 104], [8, 92]], lit(g, 8, 70, 34, 104, o.shield ?? '#7a2a2a'), OUT, 2.2); ell(g, 21, 84, 5, 5, '#d9a441', OUT, 1.5); } }

// ---------- other families ----------
function canine(g, o) {
  const fur = o.fur ?? '#7a6e62', belly = o.belly ?? lite(fur, 0.35), rat = o.rat;
  for (const s of [-1, 1]) poly(g, rat ? [[50 + s * 12, 36], [50 + s * 30, 24], [50 + s * 28, 46]] : [[50 + s * 14, 38], [50 + s * 26, 6], [50 + s * 32, 40]], lit(g, 20, 6, 80, 40, fur), OUT, 2.2);
  if (rat) for (const s of [-1, 1]) ell(g, 50 + s * 26, 35, 7, 8, '#e8a8a8', null);
  ell(g, 50, 52, 30, 34, lit(g, 20, 20, 80, 86, fur), OUT, 2.4);
  poly(g, [[34, 54], [66, 54], [60, 82], [50, 90], [40, 82]], belly, OUT, 2);
  ell(g, 50, 66, 6, 4.4, '#251a16', OUT, 1.4); if (o.glow) glow(g, 50, 66, 14, o.glow);
  eyes(g, 46, 12, o.eye ?? '#f3d13e', '#111', 4.2, !!o.eyeGlow);
  for (const s of [-1, 1]) curve(g, [[50 + s * 16, 40], [50 + s * 8, 42]], dark(fur, 0.6), 2.6);
  if (!rat) { curve(g, [[40, 76], [50, 80], [60, 76]], '#251a16', 2); for (const s of [-1, 1]) poly(g, [[50 + s * 7, 77], [50 + s * 8.5, 85], [50 + s * 11, 77]], '#fff', OUT, 1.2); }
  else { for (const s of [-1, 1]) { curve(g, [[50 + s * 6, 68], [50 + s * 24, 62]], '#e8e0d0', 1.2); curve(g, [[50 + s * 6, 70], [50 + s * 24, 72]], '#e8e0d0', 1.2); } rect(g, 47, 74, 6, 8, '#f6f0da'); }
  if (o.flame) for (let i = 0; i < 5; i++) poly(g, [[28 + i * 11, 22], [32 + i * 11, 4 + (i % 2) * 6], [36 + i * 11, 22]], i % 2 ? '#ffb13a' : '#ff6a2a', null);
}
function skull(g, o) {
  const bone = o.bone ?? '#e8e0c8';
  if (o.hood) poly(g, [[18, 100], [20, 40], [34, 12], [50, 6], [66, 12], [80, 40], [82, 100]], lit(g, 18, 6, 82, 100, o.hood), OUT, 2.4);
  if (o.ribs) { for (let i = 0; i < 4; i++) curve(g, [[24, 76 + i * 8], [50, 84 + i * 8], [76, 76 + i * 8]], bone, 3.6); rect(g, 47, 66, 6, 36, bone); }
  ell(g, 50, 42, 24, 26, lit(g, 26, 16, 74, 68, bone), OUT, 2.4);
  poly(g, [[34, 60], [66, 60], [64, 78], [36, 78]], lit(g, 34, 60, 66, 78, bone), OUT, 2.2);
  for (let i = 0; i < 5; i++) { g.strokeStyle = OUT; g.lineWidth = 1.4; g.beginPath(); g.moveTo(38 + i * 6, 62); g.lineTo(38 + i * 6, 76); g.stroke(); }
  for (const s of [-1, 1]) { ell(g, 50 + s * 10.5, 44, 7.5, 8.5, '#150e0a', OUT, 1.6); if (o.eye) { glow(g, 50 + s * 10.5, 44, 12, o.eye); ell(g, 50 + s * 10.5, 44, 3.4, 3.4, o.eye, null); } }
  poly(g, [[50, 54], [46, 62], [54, 62]], '#150e0a', null);
  if (o.crown) poly(g, [[28, 24], [30, 4], [40, 16], [50, 0], [60, 16], [70, 4], [72, 24]], lit(g, 28, 0, 72, 24, '#d9a441'), OUT, 2);
  if (o.crack) curve(g, [[56, 18], [52, 28], [58, 36]], OUT, 1.6);
}
function ghost(g, o) {
  const c = o.c ?? '#bfe0f0';
  g.globalAlpha = 0.92;
  g.beginPath(); g.moveTo(22, 100); g.lineTo(22, 40); g.quadraticCurveTo(22, 8, 50, 8); g.quadraticCurveTo(78, 8, 78, 40); g.lineTo(78, 100); for (let i = 0; i < 4; i++) g.quadraticCurveTo(72 - i * 12, 88 + (i % 2 ? 4 : -2), 66 - i * 14 + 6, 100); g.closePath();
  g.fillStyle = lit(g, 22, 8, 78, 100, c); g.fill(); g.strokeStyle = o.outline ?? '#3a5a7a'; g.lineWidth = 2.2; g.stroke(); g.globalAlpha = 1;
  glow(g, 50, 40, 36, o.aura ?? c);
  for (const s of [-1, 1]) { ell(g, 50 + s * 11, 40, 6, 8, '#10202e', null); ell(g, 50 + s * 11, 41, 2.6, 3.2, o.eye ?? '#9ff', null); }
  if (o.wail) ell(g, 50, 62, 8, 12, '#10202e', null); else curve(g, [[42, 62], [50, 66], [58, 62]], '#10202e', 2.4);
  if (o.hat) poly(g, [[20, 22], [80, 22], [66, 14], [58, -2], [44, 10], [34, 14]], '#2a2a3a', OUT, 2);
  if (o.beard) for (let i = 0; i < 5; i++) curve(g, [[38 + i * 6, 68], [38 + i * 6 + (i % 2 ? 2 : -2), 90]], '#e8f2f8', 2);
}
function spider(g, o) {
  const c = o.c ?? '#3a2a40';
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) curve(g, [[50 + s * 14, 50 + i * 4], [50 + s * (34 + i * 3), 24 + i * 12 - (i === 0 ? 8 : 0)], [50 + s * (44 + i * 2), 62 + i * 10]], dark(c, 0.2), 3.6);
  ell(g, 50, 70, 22, 24, lit(g, 28, 46, 72, 94, c), OUT, 2.4); if (o.mark) { poly(g, [[50, 56], [58, 70], [50, 84], [42, 70]], o.mark, null); }
  ell(g, 50, 40, 16, 14, lit(g, 34, 26, 66, 54, c), OUT, 2.4);
  for (const [x, y, r] of [[44, 36, 3.6], [56, 36, 3.6], [38, 42, 2.4], [62, 42, 2.4]]) { ell(g, x, y, r, r, o.eye ?? '#e63a3a', OUT, 1); }
  for (const s of [-1, 1]) poly(g, [[50 + s * 5, 48], [50 + s * 9, 58], [50 + s * 3, 52]], '#e8e0d0', OUT, 1.4);
}
function scorpion(g, o) {
  const c = o.c ?? '#a8742f';
  curve(g, [[50, 70], [78, 80], [88, 50], [74, 22], [58, 20]], c, 9); curve(g, [[50, 70], [78, 80], [88, 50], [74, 22], [58, 20]], lite(c, 0.25), 3.4);
  poly(g, [[52, 14], [60, 20], [52, 28]], '#c23a2a', OUT, 1.8);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) curve(g, [[50 + s * 12, 62 + i * 8], [50 + s * 30, 72 + i * 8], [50 + s * 36, 90 + i * 4]], dark(c, 0.3), 3);
  ell(g, 50, 62, 20, 22, lit(g, 30, 40, 70, 84, c), OUT, 2.4);
  for (const s of [-1, 1]) { curve(g, [[50 + s * 14, 50], [50 + s * 30, 40], [50 + s * 30, 24]], c, 7); poly(g, [[50 + s * 24, 24], [50 + s * 34, 12], [50 + s * 36, 28]], lit(g, 0, 0, 100, 100, c), OUT, 2); }
  eyes(g, 54, 6, '#f3d13e', '#111', 2.4);
}
function crab(g, o) {
  const c = o.c ?? '#c4553a';
  for (const s of [-1, 1]) { curve(g, [[50 + s * 14, 56], [50 + s * 34, 36], [50 + s * 34, 24]], c, 7); poly(g, [[50 + s * 26, 24], [50 + s * 38, 6], [50 + s * 40, 26], [50 + s * 36, 30]], lit(g, 0, 0, 100, 100, c), OUT, 2.2); for (let i = 0; i < 3; i++) curve(g, [[50 + s * 16, 66 + i * 7], [50 + s * 34, 74 + i * 7], [50 + s * 40, 92]], dark(c, 0.2), 3); }
  ell(g, 50, 62, 26, 22, lit(g, 24, 40, 76, 84, c), OUT, 2.4);
  for (const s of [-1, 1]) { curve(g, [[50 + s * 7, 46], [50 + s * 8, 36]], c, 3); ell(g, 50 + s * 8, 34, 4, 4, '#fff', OUT, 1.4); ell(g, 50 + s * 8, 34, 1.8, 1.8, '#111', null); }
}
function serpent(g, o) {
  const c = o.c ?? '#4a8a4a', belly = o.belly ?? lite(c, 0.5);
  curve(g, [[84, 96], [86, 70], [60, 70], [40, 84], [22, 70], [30, 48], [50, 38]], dark(c, 0.4), 15); curve(g, [[84, 96], [86, 70], [60, 70], [40, 84], [22, 70], [30, 48], [50, 38]], c, 11); curve(g, [[84, 96], [86, 70], [60, 70], [40, 84], [22, 70], [30, 48], [50, 38]], belly, 3);
  ell(g, 54, 32, 19, 15, lit(g, 36, 18, 72, 48, c), OUT, 2.4);
  eyes(g, 28, 8, '#f3d13e', '#111', 3.2, false, 54); curve(g, [[40, 40], [54, 44], [68, 40]], dark(c, 0.6), 2);
  curve(g, [[54, 44], [54, 54], [48, 60]], '#d83a4a', 2); curve(g, [[54, 54], [60, 60]], '#d83a4a', 2);
  if (o.crest) poly(g, [[46, 20], [54, 6], [62, 20]], o.crest, OUT, 1.8);
}
function dragon(g, o) {
  const c = o.c ?? '#7a4a8a', belly = o.belly ?? lite(c, 0.45), horn = o.horn ?? '#efe6cf', eye = o.eye ?? '#ffcf3a';
  // wings spread wide behind the head (scalloped bat wings)
  for (const s of [-1, 1]) {
    poly(g, [[50 + s * 22, 52], [50 + s * 48, 6], [50 + s * 46, 34], [50 + s * 50, 44], [50 + s * 44, 58], [50 + s * 48, 74], [50 + s * 34, 70], [50 + s * 24, 78]], lit(g, 0, 6, 100, 80, dark(c, 0.2)), OUT, 2);
    g.strokeStyle = dark(c, 0.55); g.lineWidth = 1.4; for (const [x, y] of [[48, 34], [47, 58], [40, 72]]) { g.beginPath(); g.moveTo(50 + s * 24, 54); g.lineTo(50 + s * x, y); g.stroke(); }
  }
  // curved horns sweeping back
  for (const s of [-1, 1]) poly(g, [[50 + s * 12, 34], [50 + s * 24, 20], [50 + s * 30, 6], [50 + s * 40, -2], [50 + s * 36, 14], [50 + s * 30, 30], [50 + s * 20, 42]], horn, OUT, 2);
  // wide angular head (wedge): broad brow, cheek spikes, short blunt muzzle
  poly(g, [[50, 24], [66, 30], [78, 46], [84, 58], [74, 62], [70, 78], [60, 92], [50, 96], [40, 92], [30, 78], [26, 62], [16, 58], [22, 46], [34, 30]], lit(g, 16, 24, 84, 96, c), OUT, 2.6);
  for (let i = 0; i < 3; i++) poly(g, [[43 + i * 7, 30], [46 + i * 7, 16 - (i === 1 ? 4 : 0)], [49 + i * 7, 30]], dark(c, 0.3), OUT, 1.4);
  // muzzle plate, nostrils, mouth, fangs
  poly(g, [[38, 66], [62, 66], [64, 80], [58, 92], [42, 92], [36, 80]], lit(g, 36, 66, 64, 92, lite(c, 0.14)), OUT, 1.8);
  for (const s of [-1, 1]) { ell(g, 50 + s * 6, 76, 2.4, 3, '#1b120a', null); poly(g, [[50 + s * 9, 86], [50 + s * 11, 96], [50 + s * 6, 88]], '#f4ecd8', OUT, 1.2); }
  curve(g, [[40, 88], [50, 91], [60, 88]], '#1b120a', 1.8);
  // slanted glowing eyes under heavy brow ridges
  for (const s of [-1, 1]) {
    poly(g, [[50 + s * 6, 46], [50 + s * 14, 40], [50 + s * 27, 46], [50 + s * 24, 52], [50 + s * 10, 52]], '#0000', null);
    poly(g, [[50 + s * 7, 50], [50 + s * 17, 43], [50 + s * 26, 47], [50 + s * 17, 53]], eye, OUT, 1.6);
    ell(g, 50 + s * 18, 48, 1.5, 3.6, '#111', null);
    curve(g, [[50 + s * 4, 40], [50 + s * 16, 40], [50 + s * 29, 50]], dark(c, 0.6), 4);
    poly(g, [[50 + s * 26, 56], [50 + s * 34, 60], [50 + s * 26, 66]], dark(c, 0.25), OUT, 1.4);
  }
  if (o.breath) glow(g, 50, 94, 22, o.breath);
}
function elemental(g, o) {
  const c = o.c ?? '#ff7a2a', k = o.kind ?? 'fire';
  glow(g, 50, 52, 46, c);
  if (k === 'fire') { poly(g, [[22, 90], [18, 52], [30, 36], [32, 10], [44, 30], [50, -2], [58, 28], [70, 12], [72, 38], [84, 52], [78, 90], [50, 100]], lit(g, 18, -2, 84, 100, c), OUT, 2.2); poly(g, [[36, 88], [34, 60], [50, 40], [66, 60], [64, 88], [50, 96]], '#ffd36a', null); }
  else if (k === 'cloud') { for (const [x, y, r] of [[34, 56, 20], [56, 46, 24], [70, 62, 18], [46, 70, 20]]) ell(g, x, y, r, r * 0.8, lit(g, x - r, y - r, x + r, y + r, c), OUT, 2); g.strokeStyle = '#ffe66a'; g.lineWidth = 3; g.beginPath(); g.moveTo(54, 44); g.lineTo(46, 62); g.lineTo(58, 62); g.lineTo(48, 84); g.stroke(); }
  else if (k === 'ice') { poly(g, [[50, 0], [74, 30], [86, 70], [50, 100], [14, 70], [26, 30]], lit(g, 14, 0, 86, 100, c), OUT, 2.4); poly(g, [[50, 10], [62, 34], [50, 90], [38, 34]], '#ffffff55', null); poly(g, [[14, 70], [4, 52], [22, 56]], c, OUT, 1.6); poly(g, [[86, 70], [96, 52], [78, 56]], c, OUT, 1.6); }
  else { ell(g, 50, 60, 30, 34, lit(g, 20, 26, 80, 94, c), OUT, 2.4); }
  const e = k === 'ice' ? '#10304a' : '#fffbe0'; for (const s of [-1, 1]) { ell(g, 50 + s * 10, 54, 5.5, 7, e, OUT, 1.5); }
  curve(g, [[40, 74], [50, 80], [60, 74]], k === 'ice' ? '#10304a' : '#5a1a0a', 3);
}
function golem(g, o) {
  const c = o.c ?? '#8a8478';
  poly(g, [[8, 102], [16, 70], [84, 70], [92, 102]], lit(g, 8, 70, 92, 102, c), OUT, 2.4);
  for (const s of [-1, 1]) { rect(g, 50 + s * 38 - 10, 64, 20, 18, lite(c, 0.1)); }
  poly(g, [[28, 66], [28, 18], [38, 8], [62, 8], [72, 18], [72, 66]], lit(g, 28, 8, 72, 66, c), OUT, 2.6);
  g.strokeStyle = dark(c, 0.4); g.lineWidth = 1.6; for (const [a, b, d, e] of [[28, 40, 72, 40], [50, 8, 50, 22], [44, 54, 72, 50]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }
  for (const s of [-1, 1]) { glow(g, 50 + s * 12, 34, 14, o.eye ?? '#ffb13a'); poly(g, [[50 + s * 6, 30], [50 + s * 18, 30], [50 + s * 18, 38], [50 + s * 6, 38]], o.eye ?? '#ffb13a', OUT, 1.2); }
  rect(g, 40, 50, 20, 8, dark(c, 0.5));
  if (o.vents) for (let i = 0; i < 3; i++) { g.fillStyle = '#ff7a2a'; g.fillRect(36 + i * 10, 76, 6, 14); }
  if (o.rune) { g.strokeStyle = o.rune; g.lineWidth = 2; g.beginPath(); g.moveTo(50, 12); g.lineTo(50, 24); g.stroke(); }
}
function gargoyle(g, o) {
  const c = o.c ?? '#6e7480';
  for (const s of [-1, 1]) poly(g, [[50 + s * 14, 60], [50 + s * 48, 24], [50 + s * 52, 70], [50 + s * 38, 62], [50 + s * 34, 80], [50 + s * 22, 72]], lit(g, 0, 20, 100, 80, dark(c, 0.15)), OUT, 2.2);
  for (const s of [-1, 1]) poly(g, [[50 + s * 12, 30], [50 + s * 26, 10], [50 + s * 18, 38]], lite(c, 0.2), OUT, 2);
  ell(g, 50, 70, 22, 28, lit(g, 28, 44, 72, 98, c), OUT, 2.4); ell(g, 50, 42, 20, 20, lit(g, 30, 22, 70, 62, c), OUT, 2.4);
  eyes(g, 40, 8, '#ff5a3a', '#111', 3, true); poly(g, [[40, 52], [60, 52], [56, 60], [44, 60]], '#150e0a', OUT, 1.6); for (const s of [-1, 1]) poly(g, [[50 + s * 5, 52], [50 + s * 6, 58], [50 + s * 8, 52]], '#fff', null);
}
function plant(g, o) {
  const c = o.c ?? '#5a8a3a';
  for (let i = 0; i < 6; i++) curve(g, [[50, 70], [50 + (i - 2.5) * 16, 86], [50 + (i - 2.5) * 20, 100]], '#5a3a1e', 5 - i * 0.3);
  poly(g, [[28, 80], [26, 36], [34, 14], [50, 8], [66, 14], [74, 36], [72, 80], [60, 74], [40, 74]], lit(g, 26, 8, 74, 80, o.bark ?? '#7a5230'), OUT, 2.4);
  for (const [x, y, rot] of [[30, 20, -0.7], [72, 18, 0.7], [50, 6, 0], [24, 44, -1.2], [78, 44, 1.2]]) ell(g, x, y, 11, 5, lit(g, x - 10, y - 5, x + 10, y + 5, c), OUT, 1.8, rot);
  for (const s of [-1, 1]) { ell(g, 50 + s * 10, 42, 5.5, 7, '#ffe27a', OUT, 1.4); ell(g, 50 + s * 10, 43, 2, 3, '#111', null); }
  curve(g, [[40, 60], [50, 66], [60, 60]], '#2a1a0a', 3);
  if (o.thorns) for (let i = 0; i < 6; i++) poly(g, [[34 + i * 6, 74], [37 + i * 6, 64], [40 + i * 6, 74]], '#e8e0c0', OUT, 1.2);
}
function harpy(g, o) {
  const c = o.c ?? '#8a6a4a';
  for (const s of [-1, 1]) { poly(g, [[50 + s * 12, 60], [50 + s * 50, 20], [50 + s * 54, 56], [50 + s * 44, 52], [50 + s * 46, 74], [50 + s * 34, 66], [50 + s * 30, 84], [50 + s * 18, 74]], lit(g, 0, 20, 100, 80, c), OUT, 2.2); for (let i = 0; i < 4; i++) curve(g, [[50 + s * (20 + i * 8), 50 + i * 4], [50 + s * (28 + i * 6), 70 + i * 3]], dark(c, 0.3), 1.6); }
  human(g, { skin: '#d9b08a', cloth: dark(c, 0.1), trim: '#d9a441', hair: o.hair ?? '#3a2a1a', ears: 'pointed', wide: 22, eyeGlow: o.eyeGlow, fangs: true });
}
function bird(g, o) {
  const c = o.c ?? '#4a6a8a';
  for (const s of [-1, 1]) poly(g, [[50 + s * 8, 64], [50 + s * 48, 30], [50 + s * 54, 62], [50 + s * 40, 58], [50 + s * 42, 78], [50 + s * 28, 72]], lit(g, 0, 30, 100, 80, c), OUT, 2.2);
  ell(g, 50, 70, 16, 24, lit(g, 34, 46, 66, 94, c), OUT, 2.2); ell(g, 50, 40, 15, 16, lit(g, 34, 24, 66, 56, c), OUT, 2.2);
  poly(g, [[44, 44], [56, 44], [50, 62]], '#f0c84a', OUT, 1.8); eyes(g, 36, 8, '#ffe66a', '#111', 3.2);
  for (const s of [-1, 1]) poly(g, [[50 + s * 6, 26], [50 + s * 10, 12], [50 + s * 14, 28]], lite(c, 0.3), OUT, 1.6);
  if (o.spark) { g.strokeStyle = '#ffe66a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(80, 10); g.lineTo(72, 24); g.lineTo(82, 24); g.lineTo(74, 40); g.stroke(); }
}
function imp(g, o) {
  const c = o.c ?? '#c23a2a';
  for (const s of [-1, 1]) poly(g, [[50 + s * 14, 70], [50 + s * 44, 44], [50 + s * 40, 76], [50 + s * 24, 78]], lit(g, 0, 44, 100, 78, dark(c, 0.2)), OUT, 2);
  ell(g, 50, 74, 20, 22, lit(g, 30, 52, 70, 96, c), OUT, 2.2);
  for (const s of [-1, 1]) { poly(g, [[50 + s * 14, 30], [50 + s * 26, 8], [50 + s * 22, 36]], '#efe6cf', OUT, 1.8); poly(g, [[50 + s * 16, 40], [50 + s * 34, 38], [50 + s * 18, 48]], c, OUT, 1.8); }
  ell(g, 50, 42, 18, 18, lit(g, 32, 24, 68, 60, c), OUT, 2.2);
  eyes(g, 40, 8, '#ffe66a', '#111', 3.6, true); for (const s of [-1, 1]) poly(g, [[50 + s * 6, 52], [50 + s * 7.5, 58], [50 + s * 9, 52]], '#fff', OUT, 1); curve(g, [[40, 52], [50, 56], [60, 52]], '#3a0a0a', 2.4);
  if (o.fire) { glow(g, 80, 64, 14, '#ff8a2a'); poly(g, [[76, 70], [80, 54], [86, 70]], '#ffb13a', OUT, 1.2); }
}
function tome(g, o) { // Bookwyrm
  const c = o.c ?? '#6a4a8a';
  curve(g, [[50, 100], [20, 84], [28, 60], [50, 66]], '#5aa07a', 10); ell(g, 52, 50, 9, 8, '#5aa07a', OUT, 2); eyes(g, 48, 3, '#ffe66a', '#111', 2, false, 52);
  poly(g, [[14, 50], [50, 62], [50, 98], [14, 86]], lit(g, 14, 50, 50, 98, c), OUT, 2.4); poly(g, [[86, 50], [50, 62], [50, 98], [86, 86]], lit(g, 50, 50, 86, 98, c), OUT, 2.4);
  for (let i = 0; i < 3; i++) { curve(g, [[20, 62 + i * 8], [44, 70 + i * 8]], '#efe6cf', 1.6); curve(g, [[80, 62 + i * 8], [56, 70 + i * 8]], '#efe6cf', 1.6); }
  glow(g, 50, 40, 22, '#b48aff');
}
function jar(g, o) { // Phylactery
  poly(g, [[34, 96], [30, 60], [40, 40], [60, 40], [70, 60], [66, 96]], '#6a3a4a99', OUT, 2.4); rect(g, 40, 26, 20, 14, '#8a7a5a'); glow(g, 50, 66, 26, o.c ?? '#7aff9a');
  poly(g, [[50, 50], [60, 66], [50, 84], [40, 66]], o.c ?? '#7aff9a', OUT, 1.8);
}

// ---------- recipes: id -> [family, options] ----------
const H = (extra) => ['human', extra];
export const MONSTERS = {
  goblin_shaman: H({ skin: '#7ea64a', cloth: '#6a3a7a', trim: '#e0a030', ears: 'pointed', head: 'hood', hood: '#6a3a7a', weapon: 'orbstaff', orb: '#9aff6a', fangs: true, eyeGlow: '#ffd23a' }),
  goblin_archer: H({ skin: '#7ea64a', cloth: '#6a5a2a', trim: '#8a6a3a', ears: 'pointed', head: 'bandana', bandColor: '#8a4a2a', weapon: 'bow', fangs: true }),
  goblin_raider: H({ skin: '#7ea64a', cloth: '#7a3a2a', trim: '#cfd6de', ears: 'pointed', head: 'bandana', bandColor: '#3a3a3a', weapon: 'dagger', fangs: true, scar: true }),
  cinderbrand_cultist: H({ skin: '#c9966c', cloth: '#8a2a1a', trim: '#ff8a2a', head: 'hood', hood: '#6a1a12', eyeGlow: '#ff8a2a', weapon: 'orbstaff', orb: '#ff7a2a' }),
  tide_cultist: H({ skin: '#a8c0c0', cloth: '#1f5a6a', trim: '#6ad0d0', head: 'hood', hood: '#16424e', eyeGlow: '#6ae0e0', weapon: 'orbstaff', orb: '#4ad0e0' }),
  dark_acolyte: H({ skin: '#c8b4a0', cloth: '#2a2a3a', trim: '#8a5ac0', head: 'hood', hood: '#1e1e2c', eyeGlow: '#b88aff', weapon: 'staff' }),
  necromancer: H({ skin: '#b8b8a0', cloth: '#1a2a22', trim: '#7aff9a', head: 'hood', hood: '#111c17', eyeGlow: '#7aff9a', weapon: 'orbstaff', orb: '#7aff9a', pale: true, beard: '#cfd6c8' }),
  bandit_thug: H({ skin: '#d0a07a', cloth: '#6a4a2a', trim: '#8a6a3a', head: 'bandana', bandColor: '#a83232', weapon: 'mace', scar: true, brow: true, wide: 42 }),
  bandit_archer: H({ skin: '#d0a07a', cloth: '#4a5a3a', trim: '#8a6a3a', head: 'hood', hood: '#3a4a2a', weapon: 'bow', mask: '#2a2a2a' }),
  ogre: H({ skin: '#a8a060', cloth: '#6a4a2a', trim: '#8a6a3a', big: 1.2, wide: 46, brow: true, tusks: true, weapon: 'mace', ears: 'round' }),
  hill_giant: H({ skin: '#c8a078', cloth: '#5a4a3a', trim: '#8a6a3a', big: 1.25, wide: 48, brow: true, beard: '#6a4a2a', weapon: 'mace' }),
  orc_warrior: H({ skin: '#6a8a4a', cloth: '#5a2a2a', trim: '#aab3bc', head: 'helm', metal: '#7a7e86', tusks: true, brow: true, weapon: 'axe', wide: 42, armor: '#7a7e86' }),
  troll: H({ skin: '#6a8a7a', cloth: '#4a4a3a', trim: '#8a6a3a', big: 1.2, wide: 46, brow: true, tusks: true, ears: 'pointed', weapon: 'mace', hair: '#2a3a2a' }),
  dark_knight: H({ skin: '#c8b4a0', cloth: '#1e1e28', trim: '#8a5ac0', head: 'helm', metal: '#3a3a48', plume: '#7a1a2a', horns: true, weapon: 'bigsword', armor: '#3a3a48', wide: 42 }),
  vampire: H({ skin: '#e8e0e0', cloth: '#5a1a2a', trim: '#d9a441', hair: '#14101a', cape: '#3a0e1a', pale: true, fangs: true, eyeGlow: '#ff4a4a', ears: 'pointed' }),
  moor_hag: H({ skin: '#8aa87a', cloth: '#3a3a4a', trim: '#6a5a8a', head: 'hat', hatColor: '#2a2a3a', hair: '#9aa0a0', brow: true, grim: true, ears: 'pointed', weapon: 'staff' }),
  sea_hag: H({ skin: '#7ab0a0', cloth: '#2a4a5a', trim: '#6ad0c0', head: 'hat', hatColor: '#1e3a48', hair: '#4a7a6a', brow: true, grim: true, ears: 'pointed', weapon: 'orbstaff', orb: '#4ad0e0' }),
  naga_sorceress: ['serpent', { c: '#3a8aa8', belly: '#c8e8e8', crest: '#e0c040' }],
  lizardman_spearman: H({ skin: '#5a9a6a', cloth: '#6a5a2a', trim: '#d9a441', ears: 'pointed', weapon: 'spear', brow: true, fangs: true, eyeGlow: '#ffd23a', head: 'headband', bandColor: '#2a6a4a' }),
  thorn_dryad: ['plant', { c: '#6aaa4a', bark: '#8a5a38', thorns: true }],
  rootling: ['plant', { c: '#7aba4a', bark: '#6a4a28' }],
  skeleton: ['skull', { eye: '#8aff8a', ribs: true }], zombie: H({ skin: '#8aa07a', cloth: '#4a4a3a', trim: '#6a6a4a', hair: '#3a3a2a', brow: true, mouth: '#2a1a1a', eyeGlow: '#c8e86a', grim: true }),
  drowned_dead: H({ skin: '#7aa0a0', cloth: '#2a4a4a', trim: '#4a7a7a', hair: '#2a4a3a', brow: true, eyeGlow: '#8ae8e8', grim: true }),
  hollow_knight: H({ skin: '#2a2a30', cloth: '#3a3a48', trim: '#8a5ac0', head: 'helm', metal: '#4a4a58', eyeGlow: '#b88aff', plume: '#4a1a5a', weapon: 'sword', armor: '#4a4a58' }),
  lich: ['skull', { eye: '#b88aff', hood: '#2a1a4a', crown: true, bone: '#d8d4c0' }],
  banshee: ['ghost', { c: '#dcd0f0', outline: '#5a4a7a', aura: '#b88aff', wail: true, eye: '#ffffff' }], wraith: ['ghost', { c: '#6a7a9a', outline: '#1a2a3a', aura: '#7a8aff', eye: '#aef' }],
  ghost_pirate: ['ghost', { c: '#a8c8d8', outline: '#2a4a5a', aura: '#8ad0e0', hat: true, beard: true }], swamp_wisp: ['ghost', { c: '#b0ffb8', outline: '#2a7a4a', aura: '#7aff9a', eye: '#1a5a2a' }], spectral_copy: ['ghost', { c: '#d8e0e8', outline: '#6a7a8a', aura: '#ffffff' }],
  giant_rat: ['canine', { rat: true, fur: '#7a6a5a' }], wolf: ['canine', { fur: '#8a8a90' }], dire_wolf_alpha: ['canine', { fur: '#3a3a44', eye: '#ff5a3a', eyeGlow: true }], cinder_hound: ['canine', { fur: '#4a2a22', eye: '#ffb13a', eyeGlow: true, flame: true, glow: '#ff7a2a' }],
  giant_spider: ['spider', { c: '#3a2a40', mark: '#c23a2a' }], giant_scorpion: ['scorpion', {}], reef_crab: ['crab', {}], marsh_serpent: ['serpent', { c: '#5a8a3a' }], bog_lurker: ['serpent', { c: '#5a6a3a', belly: '#9aaa5a' }],
  harpy: ['harpy', {}], storm_hawk: ['bird', { c: '#4a6a9a', spark: true }],
  magma_imp: ['imp', { c: '#d4501a', fire: true }], imp_swarm: ['imp', { c: '#b03a4a' }],
  thunder_drake: ['dragon', { c: '#4a6aaa', belly: '#cfe0f0', eye: '#fff27a', breath: '#7fd0ff' }], frost_wyrmling: ['dragon', { c: '#7ac0e0', belly: '#e8f6ff', eye: '#fff', horn: '#dff4ff' }], dragon_scion: ['dragon', { c: '#a8442a', belly: '#e0a040' }], vorzhaal_illusion: ['dragon', { c: '#6a3a7a', eye: '#ff4a4a' }],
  fire_elemental: ['elemental', { c: '#ff7a2a', kind: 'fire' }], cloud_elemental: ['elemental', { c: '#8a96b8', kind: 'cloud' }], ice_elemental: ['elemental', { c: '#8ad0f0', kind: 'ice' }],
  stone_golem: ['golem', { c: '#8a8478', rune: '#7aff9a' }], forge_construct: ['golem', { c: '#5a4a44', eye: '#ff7a2a', vents: true }], gargoyle_sentinel: ['gargoyle', {}], bookwyrm: ['tome', {}], phylactery: ['jar', { c: '#7aff9a' }],
  // bosses
  gravelmaw: ['dragon', { c: '#6a5a3a', belly: '#c8b078', eye: '#ffb13a', horn: '#d8cdb0' }], ignarax: ['dragon', { c: '#a8321a', belly: '#ffb13a', eye: '#fff27a', breath: '#ff7a2a', horn: '#2a1a14' }],
  ogre_chieftain: H({ skin: '#a8a060', cloth: '#5a2a2a', trim: '#d9a441', big: 1.28, wide: 48, brow: true, tusks: true, head: 'crown', weapon: 'axe', scar: true }),
  maelthra: ['dragon', { c: '#2a6a8a', belly: '#9ad8e0', eye: '#e0fff0', breath: '#4ad0e0' }], skathrel: ['dragon', { c: '#4a5a8a', belly: '#c8d4f0', eye: '#fff27a', breath: '#ffe66a', horn: '#fffbe0' }],
  nyxiel: ['dragon', { c: '#3a3a5a', belly: '#6a6a9a', eye: '#b88aff', breath: '#8a5ac0', horn: '#cfd0e8' }],
  hollow_archivist: ['skull', { eye: '#ffe27a', hood: '#3a2a1a', bone: '#d8cfa8', crack: true, crown: false }],
  captain_redtide: H({ skin: '#a8c0b8', cloth: '#7a1a1a', trim: '#d9a441', head: 'cap', capColor: '#5a1a1a', feather: '#e8e0c0', beard: '#3a3a3a', scar: true, eyeGlow: '#6ae0e0', weapon: 'sword', pale: true }),
  frostmaw: H({ skin: '#c8d8e8', cloth: '#4a6a8a', trim: '#dff4ff', big: 1.28, wide: 48, brow: true, beard: '#e8f0f8', hair: '#e8f0f8', head: 'helm', metal: '#a8c0d8', horns: true, weapon: 'axe' }),
  vael_ashmourn: H({ skin: '#c8b4a0', cloth: '#5a1a1a', trim: '#d9a441', head: 'hat', hatColor: '#7a1a1a', beard: '#cfd0d0', eyeGlow: '#ff6a4a', weapon: 'orbstaff', orb: '#ff6a4a' }),
  cindermaw: H({ skin: '#2a2a30', cloth: '#4a2a1a', trim: '#ff8a2a', head: 'helm', metal: '#4a3a34', plume: '#ff7a2a', horns: true, eyeGlow: '#ff8a2a', weapon: 'bigsword', armor: '#4a3a34', wide: 46, big: 1.1 }),
  lich_queen: ['skull', { eye: '#7aeaff', hood: '#14343e', crown: true, bone: '#c8e0d8' }],
  vorzhaal: ['dragon', { c: '#3a1a4a', belly: '#d9a441', eye: '#ff3a3a', breath: '#ff4a8a', horn: '#d9a441' }],
};
const FAMILY = { human, canine, skull, ghost, spider, scorpion, crab, serpent, dragon, elemental, golem, gargoyle, plant, harpy, bird, imp, tome, jar };

// ---------- hero classes ----------
const SKINS = ['#f0c8a0', '#e0b48a', '#c99468', '#a8714a', '#7a4e32', '#f4d6b8'];
const HAIRS = ['#2a1a10', '#5a3a1e', '#a8742f', '#d8b25a', '#8a3a1e', '#c8c8c8', '#14101a'];
export const CLASS_LOOK = {
  warrior: { cloth: '#7a2a2a', trim: '#d9a441', head: 'helm', metal: '#aab3bc', plume: '#c23a2a', weapon: 'sword', armor: '#aab3bc', wide: 40 },
  rogue: { cloth: '#2f3a3a', trim: '#8a8a6a', head: 'hood', hood: '#262e2e', mask: '#1e2424', weapon: 'dagger' },
  cleric: { cloth: '#e8e4d4', trim: '#d9a441', head: 'halo', hair: 1, weapon: 'mace', necklace: '#d9a441' },
  mage: { cloth: '#3a4f9a', trim: '#d9a441', head: 'hat', hatColor: '#3a4f9a', beard: 1, weapon: 'orbstaff', orb: '#7fd0ff' },
  paladin: { cloth: '#e0e4ec', trim: '#d9a441', head: 'helm', metal: '#d8dde6', wings: true, weapon: 'shield', shield: '#2a5a9a', armor: '#d8dde6', wide: 40 },
  ranger: { cloth: '#3a5a2a', trim: '#8a6a3a', head: 'hood', hood: '#2f4a22', weapon: 'bow', ears: 'pointed' },
  bard: { cloth: '#7a2a6a', trim: '#e0c040', head: 'cap', capColor: '#a83a8a', feather: '#e8e0c0', hair: 1, weapon: 'lute' },
  monk: { cloth: '#c8742a', trim: '#f0d8a0', head: 'headband', bandColor: '#c0392b', weapon: null, wide: 36 },
  druid: { cloth: '#4a6a3a', trim: '#a8c070', head: 'antlers', hair: 1, weapon: 'staff', beard: 0 },
  spellblade: { cloth: '#3a2a5a', trim: '#8aa0ff', head: 'bare', hair: 1, mask: '#2a2040', weapon: 'bigsword', eyeGlow: '#aab8ff' },
};

// ---------- avatar rendering with caching ----------
const cache = new Map();
function drawAvatarRaw(g, key, tint) {
  g.save(); g.scale(g.canvas.width / 100, g.canvas.height / 100);
  g.beginPath(); g.arc(50, 50, 49, 0, Math.PI * 2); g.clip();
  const bg = tint ?? '#3a2c1e';
  const gr = g.createRadialGradient(40, 30, 6, 50, 50, 70); gr.addColorStop(0, lite(bg, 0.45)); gr.addColorStop(1, dark(bg, 0.5)); g.fillStyle = gr; g.fillRect(0, 0, 100, 100);
  const [fam, o] = recipeFor(key);
  FAMILY[fam](g, o);
  const v = g.createRadialGradient(50, 50, 30, 50, 50, 56); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0007'); g.fillStyle = v; g.fillRect(0, 0, 100, 100);
  g.restore();
}
function recipeFor(key) {
  if (MONSTERS[key]) return MONSTERS[key];
  const m = /^hero:(\w+):?(.*)$/.exec(key);
  if (m) {
    const look = { ...CLASS_LOOK[m[1]] }, h = hash(m[2] || m[1]);
    look.skin = SKINS[h % SKINS.length]; const hair = HAIRS[(h >> 4) % HAIRS.length];
    if (look.hair === 1) look.hair = hair; if (look.beard === 1) look.beard = ['#c8c8c8', '#8a6a4a', '#5a3a1e'][(h >> 8) % 3]; else if (look.beard === 0) delete look.beard;
    return ['human', look];
  }
  return ['human', { skin: '#9a9a9a', cloth: '#555', head: 'hood' }];
}
export const heroKey = (cls, name = '') => `hero:${cls}:${name}`;
const BG = { hero: '#3a5f8a', foe: '#6a2f28' };
// Returns a cached offscreen canvas of the avatar (square, `size` px at devicePixelRatio 1; callers draw it scaled).
export function avatar(key, size = 96, tint) {
  const ck = key + '|' + size + '|' + (tint ?? '');
  if (!cache.has(ck)) { const c = mk(size, size); drawAvatarRaw(c.getContext('2d'), key, tint ?? (key.startsWith('hero:') ? BG.hero : MONSTERS[key] ? BG.foe : '#555')); cache.set(ck, c); }
  return cache.get(ck);
}
export const avatarURL = (key, size = 64, tint) => avatar(key, size, tint).toDataURL();
// A framed token for the map: gold ring for the party, crimson for foes.
export function drawToken(ctx, key, cx, cy, d, { side = 'party', active = false, down = false, tint } = {}) {
  const r = d / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.78, r * 0.85, r * 0.32, 0, 0, 7); ctx.fill();
  if (down) ctx.globalAlpha = 0.45;
  ctx.drawImage(avatar(key, Math.max(64, Math.round(d * 2)), tint), cx - r, cy - r, d, d);
  ctx.lineWidth = Math.max(2, d * 0.07); ctx.strokeStyle = side === 'party' ? '#d9a441' : '#9a2f26'; ctx.beginPath(); ctx.arc(cx, cy, r - ctx.lineWidth / 2, 0, 7); ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = '#1b120a'; ctx.beginPath(); ctx.arc(cx, cy, r + 0.5, 0, 7); ctx.stroke();
  if (active) { ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, 7); ctx.stroke(); }
  ctx.restore();
}

// ---------- tiles ----------
export const BIOMES = {
  grass: { base: '#6f8a45', alt: '#657d3e', fleck: '#8aa656', dark: '#4e6630', path: '#b89c66', tree: '#2f5a2a', rock: '#8c8a82', water: '#2f6a8a' },
  forest: { base: '#4f6e3a', alt: '#466434', fleck: '#6a8a48', dark: '#34502a', path: '#8a7248', tree: '#244a22', rock: '#7c7a72', water: '#2f6a7a' },
  swamp: { base: '#5a6a3a', alt: '#505f34', fleck: '#7a8a4a', dark: '#3a4624', path: '#7a6a42', tree: '#2e4a2a', rock: '#6c7060', water: '#3a5a4a' },
  stone: { base: '#7a756c', alt: '#6e6960', fleck: '#8e897e', dark: '#4e4a44', path: '#9a9488', tree: '#3a4a3a', rock: '#5a5750', water: '#2f5a7a' },
  dungeon: { base: '#5c564e', alt: '#524c44', fleck: '#6c665c', dark: '#34302a', path: '#6a645a', tree: '#3a4a3a', rock: '#46423c', water: '#2a4a6a' },
  sand: { base: '#c8b27a', alt: '#bea870', fleck: '#d8c48e', dark: '#9a8656', path: '#a8946a', tree: '#4a7a3a', rock: '#9a9488', water: '#3a8aaa' },
  snow: { base: '#dce6ee', alt: '#d0dce6', fleck: '#f2f8fc', dark: '#a8b8c8', path: '#b8c8d8', tree: '#3a5a4a', rock: '#9aa8b4', water: '#5a8ab0' },
  ash: { base: '#4a4440', alt: '#403a36', fleck: '#5a534e', dark: '#2a2624', path: '#5a504a', tree: '#2a2420', rock: '#3a3633', water: '#3a4a5a' },
  moor: { base: '#4a5a4a', alt: '#425242', fleck: '#627462', dark: '#2e3a2e', path: '#6a6a5a', tree: '#2a3a2e', rock: '#5c6458', water: '#2f4f5f' },
};
const TILE_SZ = 64;
const tcache = new Map();
function noiseFill(g, sz, b, r) {
  g.fillStyle = b.base; g.fillRect(0, 0, sz, sz);
  for (let i = 0; i < 26; i++) { g.fillStyle = r() > 0.5 ? b.alt : b.fleck + '55'; const s = 4 + r() * 12; g.beginPath(); g.ellipse(r() * sz, r() * sz, s, s * 0.6, r() * 3, 0, 7); g.fill(); }
}
function tileCanvas(ch, biome, variant) {
  const b = BIOMES[biome] ?? BIOMES.grass, sz = TILE_SZ, c = mk(sz, sz), g = c.getContext('2d'), r = rng(hash(ch + biome) + variant * 7919);
  const grass = () => { noiseFill(g, sz, b, r); g.strokeStyle = b.fleck; g.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const x = r() * sz, y = r() * sz; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 4 - r() * 5); g.stroke(); } if (biome === 'grass' && r() > 0.82) { g.fillStyle = ['#f0e8a0', '#f4b8c8', '#fff'][variant % 3]; const x = 8 + r() * 48, y = 8 + r() * 48; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 2.4, y + Math.sin(k * 1.26) * 2.4, 1.6, 0, 7); g.fill(); } g.fillStyle = '#e0a030'; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); } };
  const flagstone = (base) => { g.fillStyle = base; g.fillRect(0, 0, sz, sz); g.strokeStyle = dark(base, 0.35); g.lineWidth = 1.6; const rows = 4; for (let j = 0; j < rows; j++) { const y = (j * sz) / rows, off = j % 2 ? sz / 4 : 0; g.beginPath(); g.moveTo(0, y); g.lineTo(sz, y); g.stroke(); for (let x = off; x < sz; x += sz / 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + sz / rows); g.stroke(); } } for (let i = 0; i < 30; i++) { g.fillStyle = r() > 0.5 ? '#0000001a' : '#ffffff14'; g.fillRect(r() * sz, r() * sz, 2 + r() * 6, 2 + r() * 3); } g.fillStyle = '#ffffff12'; g.fillRect(0, 0, sz, 3); };
  const floorLike = biome === 'dungeon' || biome === 'stone' || biome === 'ash';
  switch (ch) {
    case '#': { flagstone(dark(b.dark, 0.1)); const gr = g.createLinearGradient(0, 0, 0, sz); gr.addColorStop(0, '#ffffff22'); gr.addColorStop(1, '#00000066'); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.fillStyle = lite(b.dark, 0.15); g.fillRect(0, 0, sz, 10); g.strokeStyle = OUT; g.lineWidth = 2; g.strokeRect(0, 0, sz, sz); break; }
    case '~': { const gr = g.createLinearGradient(0, 0, sz, sz); gr.addColorStop(0, dark(b.water, 0.25)); gr.addColorStop(1, dark(b.water, 0.5)); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.strokeStyle = '#ffffff22'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const y = 6 + i * 13 + r() * 4, x = r() * 20; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 4, x + 24, y); g.quadraticCurveTo(x + 36, y + 4, x + 48, y); g.stroke(); } break; }
    case ',': { const gr = g.createLinearGradient(0, 0, sz, sz); gr.addColorStop(0, lite(b.water, 0.25)); gr.addColorStop(1, b.water); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.fillStyle = '#c8b27a33'; for (let i = 0; i < 8; i++) g.fillRect(r() * sz, r() * sz, 4, 3); g.strokeStyle = '#ffffff44'; g.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const y = 10 + i * 18, x = r() * 20; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 4, x + 22, y); g.stroke(); } break; }
    case '^': { g.fillStyle = '#2a1410'; g.fillRect(0, 0, sz, sz); for (let i = 0; i < 4; i++) { g.strokeStyle = '#ff7a2a'; g.lineWidth = 3; g.beginPath(); let x = r() * sz, y = r() * sz; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 24; y += (r() - 0.5) * 24; g.lineTo(x, y); } g.stroke(); } glow(g, 32, 32, 40, '#ff7a2a'); break; }
    case '=': { g.fillStyle = '#6a4a28'; g.fillRect(0, 0, sz, sz); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#7a5632' : '#86603a'; g.fillRect(0, i * 13, sz, 12); g.strokeStyle = OUT; g.lineWidth = 1.4; g.strokeRect(0, i * 13, sz, 12); } g.fillStyle = '#3a2814'; g.fillRect(0, 0, 4, sz); g.fillRect(sz - 4, 0, 4, sz); break; }
    case 'I': { const gr = g.createLinearGradient(0, 0, sz, sz); gr.addColorStop(0, '#d8f0fa'); gr.addColorStop(1, '#8ac0e0'); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.strokeStyle = '#ffffffaa'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(r() * sz, 0); g.lineTo(r() * sz, sz); g.stroke(); } break; }
    case 'M': { const gr = g.createLinearGradient(0, 0, sz, sz); gr.addColorStop(0, '#d8e4f4'); gr.addColorStop(0.5, '#8aa0c8'); gr.addColorStop(1, '#c8d8f0'); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.strokeStyle = '#ffffffbb'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, sz - 8); g.lineTo(sz - 8, 8); g.stroke(); g.strokeStyle = OUT; g.lineWidth = 3; g.strokeRect(0, 0, sz, sz); break; }
    case 'S': { g.fillStyle = '#7a5a34'; g.fillRect(0, 0, sz, sz); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#86643a' : '#6e4f2c'; g.fillRect(0, i * 16, sz, 15); g.strokeStyle = '#2a1a0a'; g.lineWidth = 1.4; g.strokeRect(0, i * 16, sz, 15); for (let k = 0; k < 2; k++) { g.fillStyle = '#2a1a0a'; g.beginPath(); g.arc(8 + r() * 48, i * 16 + 8, 1.2, 0, 7); g.fill(); } } break; }
    case 'D': { flagstone(b.path); g.fillStyle = '#5a3a1e'; g.fillRect(10, 4, 44, 58); g.strokeStyle = OUT; g.lineWidth = 2; g.strokeRect(10, 4, 44, 58); g.fillStyle = '#6e4826'; for (let i = 0; i < 3; i++) g.fillRect(12 + i * 14, 6, 12, 54); g.fillStyle = '#d9a441'; g.beginPath(); g.arc(46, 34, 3, 0, 7); g.fill(); break; }
    case 'T': { floorLike ? flagstone(b.base) : grass(); g.fillStyle = '#00000044'; g.beginPath(); g.ellipse(32, 52, 22, 7, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a1e'; g.fillRect(28, 38, 8, 16); g.strokeStyle = OUT; g.lineWidth = 1.6; g.strokeRect(28, 38, 8, 16); for (const [x, y, rr, col] of [[32, 24, 20, b.tree], [22, 30, 13, dark(b.tree, 0.15)], [43, 30, 14, lite(b.tree, 0.08)], [32, 18, 13, lite(b.tree, 0.15)]]) { g.fillStyle = col; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke(); } g.fillStyle = '#ffffff22'; g.beginPath(); g.arc(26, 14, 7, 0, 7); g.fill(); break; }
    case 'R': { floorLike ? flagstone(b.base) : grass(); g.fillStyle = '#00000044'; g.beginPath(); g.ellipse(32, 50, 24, 8, 0, 0, 7); g.fill(); for (const [x, y, rr] of [[22, 40, 13], [42, 38, 11], [32, 28, 12], [34, 46, 10]]) { g.fillStyle = lit(g, x - rr, y - rr, x + rr, y + rr, b.rock); g.beginPath(); g.moveTo(x - rr, y + rr * 0.5); g.lineTo(x - rr * 0.6, y - rr * 0.7); g.lineTo(x + rr * 0.5, y - rr); g.lineTo(x + rr, y + rr * 0.4); g.lineTo(x + rr * 0.2, y + rr * 0.8); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke(); } break; }
    default: { if (ch === '.' || 'PEB'.includes(ch)) { floorLike ? flagstone(b.base) : grass(); } else { grass(); } if ('PEB'.includes(ch) && ch !== '.') { g.strokeStyle = ch === 'P' ? '#d9a44166' : '#9a2f2666'; g.lineWidth = 2; g.strokeRect(6, 6, sz - 12, sz - 12); } }
  }
  g.strokeStyle = '#00000022'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, sz - 1, sz - 1);
  return c;
}
export function tile(ch, biome = 'grass', x = 0, y = 0) {
  const v = (x * 7 + y * 13) % 3, k = ch + biome + v;
  if (!tcache.has(k)) tcache.set(k, tileCanvas(ch, biome, v));
  return tcache.get(k);
}
export function biomeOf(mapFile = '') {
  const m = mapFile.toLowerCase();
  if (/swamp|moor/.test(m)) return 'swamp'; if (/graveyard/.test(m)) return 'moor'; if (/cave|dungeon|ruins|trial|hall|pillars|lagoon/.test(m)) return /ice/.test(m) ? 'snow' : 'dungeon';
  if (/shore/.test(m)) return 'sand'; if (/burning|lava|dragon/.test(m)) return 'ash'; if (/mountain|ridge|circular|mirror/.test(m)) return 'stone'; if (/forest|ambush/.test(m)) return 'forest'; if (/town|bridge|river|ship|boarding/.test(m)) return /ship|boarding/.test(m) ? 'dungeon' : 'grass';
  return 'grass';
}

// ---------- overworld tiles and landmarks ----------
const OW = { '.': 'grass', f: 'forest', h: 'grass', m: 'stone', w: 'grass', r: 'grass', T: 'grass', D: 'stone', G: 'stone' };
const wcache = new Map();
export function worldTile(ch, x, y, theme = 'grass') {
  const v = (x * 7 + y * 13) % 3, k = ch + theme + v;
  if (wcache.has(k)) return wcache.get(k);
  const sz = TILE_SZ, c = mk(sz, sz), g = c.getContext('2d'), b = BIOMES[theme] ?? BIOMES.grass, r = rng(hash(k));
  const base = tile('.', theme, x, y); g.drawImage(base, 0, 0);
  if (ch === 'f') { for (const [px, py, rr] of [[18, 24, 15], [44, 22, 15], [30, 40, 17], [48, 46, 12], [14, 48, 12]]) { g.fillStyle = '#00000033'; g.beginPath(); g.ellipse(px, py + rr * 0.8, rr, rr * 0.35, 0, 0, 7); g.fill(); g.fillStyle = lit(g, px - rr, py - rr, px + rr, py + rr, b.tree); g.beginPath(); g.arc(px, py, rr, 0, 7); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); } }
  else if (ch === 'h') { for (const [px, py, rr] of [[20, 44, 22], [46, 40, 24]]) { g.fillStyle = lit(g, px - rr, py - rr, px + rr, py + rr, lite(b.base, 0.12)); g.beginPath(); g.ellipse(px, py, rr, rr * 0.72, 0, Math.PI, 0); g.lineTo(px + rr, py + rr * 0.4); g.lineTo(px - rr, py + rr * 0.4); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); } }
  else if (ch === 'm') { g.fillStyle = BIOMES.stone.base; for (const [px, py, w, hh, col] of [[22, 56, 22, 40, '#7c7a78'], [44, 56, 20, 30, '#8c8a86']]) { const gr = g.createLinearGradient(px - w, py - hh, px + w, py); gr.addColorStop(0, lite(col, 0.3)); gr.addColorStop(0.5, col); gr.addColorStop(1, dark(col, 0.4)); g.fillStyle = gr; g.beginPath(); g.moveTo(px - w, py); g.lineTo(px - 2, py - hh); g.lineTo(px + w, py); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#f4f8ffcc'; g.beginPath(); g.moveTo(px - 8, py - hh + 14); g.lineTo(px - 2, py - hh); g.lineTo(px + 6, py - hh + 12); g.lineTo(px, py - hh + 9); g.closePath(); g.fill(); } }
  else if (ch === 'w') { const gr = g.createLinearGradient(0, 0, sz, sz); gr.addColorStop(0, lite(b.water, 0.2)); gr.addColorStop(1, dark(b.water, 0.25)); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.strokeStyle = '#ffffff2e'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const y = 8 + i * 15 + r() * 4, xx = r() * 18; g.beginPath(); g.moveTo(xx, y); g.quadraticCurveTo(xx + 10, y - 4, xx + 20, y); g.quadraticCurveTo(xx + 30, y + 4, xx + 40, y); g.stroke(); } }
  else if (ch === 'r') { g.fillStyle = b.path; g.fillRect(0, 0, sz, sz); for (let i = 0; i < 18; i++) { g.fillStyle = r() > 0.5 ? dark(b.path, 0.12) : lite(b.path, 0.1); g.beginPath(); g.ellipse(r() * sz, r() * sz, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill(); } g.strokeStyle = dark(b.path, 0.3); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 4); g.lineTo(sz, 4); g.moveTo(0, sz - 4); g.lineTo(sz, sz - 4); g.stroke(); }
  else if (ch === 'G') { g.drawImage(tile('.', 'stone', x, y), 0, 0); g.fillStyle = '#6a6862'; g.fillRect(6, 10, 14, 48); g.fillRect(44, 10, 14, 48); g.strokeStyle = OUT; g.lineWidth = 2; g.strokeRect(6, 10, 14, 48); g.strokeRect(44, 10, 14, 48); g.fillStyle = '#6a6862'; g.beginPath(); g.moveTo(6, 22); g.quadraticCurveTo(32, -8, 58, 22); g.lineTo(58, 12); g.quadraticCurveTo(32, -20, 6, 12); g.fill(); g.fillStyle = '#10101a'; g.beginPath(); g.moveTo(20, 58); g.lineTo(20, 28); g.quadraticCurveTo(32, 8, 44, 28); g.lineTo(44, 58); g.fill(); }
  wcache.set(k, c); return c;
}
// Landmarks drawn on top of an overworld tile: 'T' town, 'D' site, plus marker kinds.
export function landmark(g, kind, px, py, s) {
  g.save(); g.translate(px, py); g.scale(s / 64, s / 64);
  if (kind === 'T') { // little town: houses, a tower
    g.fillStyle = '#00000040'; g.beginPath(); g.ellipse(32, 56, 30, 7, 0, 0, 7); g.fill();
    const house = (x, y, w, h, wall, roof) => { g.fillStyle = wall; g.fillRect(x, y, w, h); g.strokeStyle = OUT; g.lineWidth = 1.6; g.strokeRect(x, y, w, h); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + w / 2, y - h * 0.7); g.lineTo(x + w + 3, y); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffe27a'; g.fillRect(x + w / 2 - 2, y + h / 2 - 1, 4, 5); };
    house(8, 34, 20, 18, '#e8dcc0', '#b0482e'); house(36, 30, 18, 22, '#d8c8a0', '#6a4a7a'); house(24, 38, 16, 14, '#efe4cc', '#8a3a2a');
    g.fillStyle = '#9a9488'; g.fillRect(46, 12, 10, 24); g.strokeStyle = OUT; g.strokeRect(46, 12, 10, 24); g.fillStyle = '#b0482e'; g.beginPath(); g.moveTo(44, 12); g.lineTo(51, 2); g.lineTo(58, 12); g.closePath(); g.fill(); g.stroke();
  } else if (kind === 'D') { // dungeon / site: dark cave mouth with a banner
    g.fillStyle = '#00000040'; g.beginPath(); g.ellipse(32, 56, 28, 7, 0, 0, 7); g.fill();
    g.fillStyle = '#6a665e'; g.beginPath(); g.moveTo(4, 56); g.lineTo(10, 24); g.quadraticCurveTo(32, 0, 54, 24); g.lineTo(60, 56); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#0c0a10'; g.beginPath(); g.moveTo(18, 56); g.lineTo(18, 36); g.quadraticCurveTo(32, 16, 46, 36); g.lineTo(46, 56); g.closePath(); g.fill();
    g.fillStyle = '#9a2f26'; g.fillRect(48, 8, 3, 22); g.beginPath(); g.moveTo(51, 8); g.lineTo(62, 13); g.lineTo(51, 19); g.fill();
  }
  g.restore();
}

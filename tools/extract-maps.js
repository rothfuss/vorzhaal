// Extracts the ASCII combat maps from docs/21 into src/data/maps/*.json (one file per map).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(process.argv[2], 'utf8');
mkdirSync(join(root, 'src/data/maps'), { recursive: true });
const re = /^### (\d+)\. (.+?)\n([\s\S]*?)```\n([\s\S]*?)```/gm;
let m, n = 0;
const slug = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
while ((m = re.exec(src))) {
  const [, num, title, desc, body] = m;
  const rows = body.trimEnd().split('\n');
  const id = `${String(num).padStart(2, '0')}_${slug(title)}`;
  const note = desc.trim().split('\n')[0] || '';
  writeFileSync(join(root, 'src/data/maps', id + '.json'),
    JSON.stringify({ id, name: title.trim(), width: rows[0].length, height: rows.length, tiles: rows, note }, null, 2) + '\n');
  n++;
}
import { readdirSync } from 'node:fs';
const idx = readdirSync(join(root, 'src/data/maps')).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();
writeFileSync(join(root, 'src/data/maps/index.json'), JSON.stringify(idx, null, 2) + '\n');
console.log(`extracted ${n} maps`);

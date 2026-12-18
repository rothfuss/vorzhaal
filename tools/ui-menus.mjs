import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/usr/lib/node_modules/');
const { chromium } = require('playwright');
const save = fs.readFileSync(process.argv[2], 'utf8');
const b = await chromium.launch(); const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:8080/index.html'); await p.waitForTimeout(600);
await p.evaluate((t) => localStorage.setItem('rpg.save.1', t), save);
await p.reload(); await p.waitForTimeout(600);
await p.click('#cload'); await p.waitForTimeout(300);
await p.click('#cworld'); await p.waitForTimeout(300);
const menuTexts = async () => (await p.$$eval('#wmenu button', (bs) => bs.map((x) => x.textContent)));
for (const [a, back] of [['ArrowLeft', 'ArrowRight'], ['ArrowRight', 'ArrowLeft'], ['ArrowUp', 'ArrowDown'], ['ArrowDown', 'ArrowUp']]) {
  await p.keyboard.press(a); await p.waitForTimeout(150); await p.keyboard.press(back); await p.waitForTimeout(250);
  const t = await menuTexts(); if (t.length) { console.log('MENU:', t.map((x) => x.slice(0, 70)).join(' | ')); break; }
}
if (process.argv[3]) { for (const label of process.argv.slice(3)) {
  const btn = (await p.$$('#wmenu button')); let hit = null;
  for (const x of btn) if ((await x.textContent()).includes(label)) { hit = x; break; }
  if (!hit) { console.log('NO BUTTON', label); break; }
  await hit.click(); await p.waitForTimeout(300);
  console.log('after', label, '->', (await menuTexts()).map((x) => x.slice(0, 60)).join(' | ').slice(0, 400));
}}
console.log('LOG:', (await p.textContent('#log')).trim().split('\n').slice(-6).join(' / '));
console.log('errors:', errs.length ? errs : 'none');
await b.close();

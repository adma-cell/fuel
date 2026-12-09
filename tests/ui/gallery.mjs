// Captures every main screen with realistic data, for the README and for eyeballing layout.
// Run: node tests/ui/gallery.mjs  -> docs/screens/*.png
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const out = path.join(root, 'docs', 'screens');
mkdirSync(out, { recursive: true });
const require = createRequire(import.meta.url);
let pw; for (const p of ['playwright', '/opt/npm-tools/node_modules/playwright']) { try { pw = require(p); break; } catch { /* next */ } }

const PORT = 8767;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const video = '/tmp/fuel-barcode.y4m';
const browser = await pw.chromium.launch({
  executablePath: existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined,
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(existsSync(video) ? [`--use-file-for-fake-video-capture=${video}`] : [])],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ['camera'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.route('https://world.openfoodfacts.org/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"status":0}' }));

const shot = async (name) => { await page.waitForTimeout(900); await page.screenshot({ path: path.join(out, `${name}.png`) }); console.log('  ', name); };
const base = `http://localhost:${PORT}/index.html`;

await page.goto(base);
await page.evaluate(() => localStorage.clear());
await page.reload();
await shot('01-welcome');
await page.fill('input[name=age]', '22');
await page.fill('input[name=ft]', '5');
await page.fill('input[name=inch]', '10');
await page.fill('input[name=weight]', '200');
await page.fill('input[name=goal]', '180');
await page.click('[data-activity=moderate]');
await page.locator('#onboard-result').scrollIntoViewIfNeeded();
await shot('02-your-goal');
await page.click('#onboard-save');

// Seed a realistic day and 3 weeks of history
await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('fuel.v1'));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = iso(new Date());
  s.weights = [];
  for (let i = 21; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    s.weights.push({ date: iso(d), lb: Math.round((200 - (21 - i) * 0.16 + ((i * 7) % 5) * 0.25) * 10) / 10 });
    if (i > 0) s.entries.push({ id: 'h' + i, date: iso(d), meal: 'lunch', name: 'History', ref: null, qty: 1, unit: 'serving', kcal: 2150 + ((i * 37) % 300), p: 150, c: 210, f: 70, ts: 1 });
  }
  const add = (meal, name, ref, qty, unit, kcal, p, c, f) => s.entries.push({ id: Math.random().toString(36).slice(2), date: today, meal, name, ref, qty, unit, kcal, p, c, f, ts: Date.now() });
  add('breakfast', 'Egg, whole, large', 'egg', 3, 'large egg', 215, 18.9, 1.1, 14.3);
  add('breakfast', 'Whole wheat bread', 'bread-ww', 2, 'slice', 161, 7.9, 27.3, 2.2);
  add('breakfast', 'Celsius (12 oz)', 'celsius', 1, 'can', 10, 0, 2, 0);
  add('lunch', 'Chipotle: Lean double-chicken bowl', null, 1, 'serving', 660, 77, 51, 17);
  add('lunch', 'Diet Coke (12 oz)', 'diet-coke', 1, 'can', 0, 0, 0, 0);
  s.water[today] = 5;
  localStorage.setItem('fuel.v1', JSON.stringify(s));
});
await page.reload();
await shot('03-today');
await page.evaluate(() => window.scrollTo(0, 700));
await shot('04-today-meals');
await page.evaluate(() => window.scrollTo(0, 0));

await page.click('#add-food');
await shot('05-add-search-home');
await page.locator('#food-search').fill('chicken');
await shot('06-search-results');
await page.locator('.sheet .item .main', { hasText: 'Chicken breast, skinless, cooked' }).first().click();
await page.fill('#qty', '6');
await shot('07-portion');
await page.locator('.sheet .back').click();
await page.locator('.sheet .seg button[data-tab=scan]').click();
await page.waitForTimeout(400);
await shot('08-scanner');
await page.locator('.sheet .icon-btn[aria-label=Close]').click();
await page.waitForTimeout(400);

await page.click('#fab');
await page.locator('.sheet .seg button[data-tab=out]').click();
await page.locator('[data-chain=chipotle]').click();
await shot('09-chipotle-picks');
await page.locator('.sheet .btn', { hasText: 'Build your own bowl' }).click();
await page.click('[data-opt=cp-chicken]');
await page.click('[data-opt=cp-fajita]');
await shot('10-chipotle-builder');
await page.locator('.sheet .back').click();
await page.locator('.sheet .back').click();
await page.locator('[data-chain=panda]').click();
await shot('11-panda');
await page.locator('.sheet .icon-btn[aria-label=Close]').click();
await page.waitForTimeout(400);

await page.click('a[data-tab=plan]');
await shot('12-plan-meals');
await page.locator('[data-plantab=grocery]').click();
await shot('13-grocery');
await page.locator('[data-plantab=week]').click();

await page.click('a[data-tab=progress]');
await shot('14-progress');
await page.evaluate(() => window.scrollTo(0, 900));
await shot('15-progress-burn');
await page.click('a[data-tab=me]');
await shot('16-me');

console.log(errors.length ? `console errors: ${errors.join(' | ')}` : 'no console errors');
await browser.close();
server.kill();

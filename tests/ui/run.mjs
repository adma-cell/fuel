// End-to-end UI test in real Chrome at iPhone size. Clicks through every main flow,
// fails on any console error, and saves screenshots to tests/ui/screens/.
// Run: npm run test:ui   (needs playwright + chrome; barcode video needs ffmpeg + Pillow)
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const shots = path.join(here, 'screens');
mkdirSync(shots, { recursive: true });

const require = createRequire(import.meta.url);
let playwright;
for (const p of ['playwright', '/opt/npm-tools/node_modules/playwright']) {
  try { playwright = require(p); break; } catch { /* try next */ }
}
if (!playwright) { console.error('playwright not found'); process.exit(1); }

const PORT = 8765;
const BASE = `http://localhost:${PORT}/index.html`;
const CODE = '5449000000996';
const video = '/tmp/fuel-barcode.y4m';
if (!existsSync(video)) execFileSync('python3', [path.join(here, 'make_barcode_video.py'), CODE, video]);

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));

const browser = await playwright.chromium.launch({
  executablePath: existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined,
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  permissions: ['camera', 'clipboard-read', 'clipboard-write'], acceptDownloads: true,
});
const page = await context.newPage();
// Pin the time of day so meal defaults (quick add goes to the current meal) do not depend on when tests run.
await page.clock.setFixedTime(new Date(new Date().toDateString() + ' 12:30:00'));
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

// Fake Open Food Facts so tests do not depend on the network
let offCalls = 0;
await page.route('https://world.openfoodfacts.org/**', async (route) => {
  offCalls++;
  const url = route.request().url();
  const found = url.includes(`/${CODE}.json`);
  await route.fulfill({
    status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(found ? {
      status: 1,
      product: { product_name: 'Coca-Cola Original', brands: 'Coca-Cola', serving_size: '330 ml', serving_quantity: 330, nutriments: { 'energy-kcal_100g': 42, proteins_100g: 0, carbohydrates_100g: 10.6, fat_100g: 0 } },
    } : { status: 0 }),
  });
});

let n = 0;
const results = [];
async function step(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    n++;
    const file = `${String(n).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(shots, file) });
    results.push(`  ✓ ${name} (${Date.now() - t0} ms)`);
  } catch (err) {
    await page.screenshot({ path: path.join(shots, `FAIL-${name.replace(/[^a-z0-9]+/gi, '-')}.png`) });
    results.push(`  ✗ ${name}\n      ${err.message.split('\n').slice(0, 4).join('\n      ')}`);
    throw err;
  }
}
const text = async (sel) => (await page.locator(sel).first().innerText()).trim();
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('fuel.v1')));
// Simulate a finger drag on an element (real TouchEvents, like an iPhone)
async function swipe(sel, dy, ms = 150) {
  await page.evaluate(async ({ sel, dy, ms }) => {
    const el = document.querySelector(sel);
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + 12;
    const fire = (type, yy) => {
      const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: yy });
      el.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true }));
    };
    fire('touchstart', y);
    for (let i = 1; i <= 6; i++) { await new Promise((res) => setTimeout(res, ms / 6)); fire('touchmove', y + (dy * i) / 6); }
    fire('touchend', y + dy);
  }, { sel, dy, ms });
  await page.waitForTimeout(400);
}
const hold = (loc) => loc.click({ delay: 1050 });
const sheetOpen = () => page.evaluate(() => !!document.querySelector('#sheet-root .sheet.open'));
const closeSheet = async () => { await page.locator('.sheet .icon-btn[aria-label="Close"]').click(); await page.waitForTimeout(350); };

let failed = false;
try {
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await step('onboarding shows and validates', async () => {
    await page.getByText('Tell me about you').waitFor();
    assert.equal(await page.locator('#onboard-save').isDisabled(), true);
    assert.match(await text('#onboard-result'), /Fill in/);
  });

  await step('onboarding computes a goal live', async () => {
    await page.fill('input[name=age]', '22');
    await page.fill('input[name=ft]', '5');
    await page.fill('input[name=inch]', '10');
    await page.fill('input[name=weight]', '200');
    await page.fill('input[name=goal]', '180');
    await page.click('[data-activity=moderate]');
    const r = await text('#onboard-result');
    assert.match(r, /2,470 cal/, r); // checked by hand: BMR 1911.8 x 1.55 - 500
    assert.match(r, /Protein 144 g/);
  });

  await step('aggressive pace gets capped', async () => {
    await page.locator('.seg button', { hasText: /^2$/ }).click();
    assert.match(await text('#onboard-result'), /Losing about 2 lb a week/);
    await page.fill('input[name=weight]', '150');
    await page.fill('input[name=goal]', '140');
    assert.match(await text('#onboard-result'), /capped at 1\.5 lb/);
    await page.fill('input[name=weight]', '200');
    await page.fill('input[name=goal]', '180');
    await page.locator('.seg button', { hasText: /^1$/ }).click();
  });

  await step('save profile lands on Today with the gauge', async () => {
    await page.click('#onboard-save');
    await page.locator('.gauge').waitFor();
    assert.match(await text('.gauge .center'), /2,470\s*calories left/);
    const s = await state();
    assert.equal(s.weights.length, 1, 'starting weigh-in saved');
  });

  await step('search chicken and open portion', async () => {
    await page.click('#add-food');
    await page.locator('#food-search').fill('chicken breast');
    await page.locator('.sheet .item .main', { hasText: 'Chicken breast, skinless, cooked' }).first().click();
    await page.locator('.portion-kcal').waitFor();
    assert.equal(await text('.portion-kcal b'), '187'); // 4 oz
  });

  await step('portion math updates live and survives unit switch', async () => {
    await page.fill('#qty', '6');
    assert.equal(await text('.portion-kcal b'), '281');
    await page.locator('.sheet .chip', { hasText: /^g$/ }).click();
    assert.equal(await page.inputValue('#qty'), '170');
    assert.equal(await text('.portion-kcal b'), '281');
    await page.locator('.sheet .chip', { hasText: /^oz$/ }).click();
    assert.equal(await page.inputValue('#qty'), '6');
    await page.fill('#qty', '1/2');
    assert.equal(await text('.portion-kcal b'), '23');
    await page.fill('#qty', 'abc');
    assert.equal(await page.locator('#save-portion').isDisabled(), true);
    await page.fill('#qty', '6');
  });

  await step('add to dinner updates gauge and meal card', async () => {
    await page.locator('.sheet .chips[aria-label=Meal] .chip', { hasText: 'Dinner' }).click();
    assert.match(await text('#save-portion'), /Add to dinner/);
    await page.click('#save-portion');
    await page.waitForTimeout(400);
    assert.match(await text('[data-meal=dinner]'), /Chicken breast/);
    assert.match(await text('.gauge .center'), /2,189/);
    assert.match(await text('.gauge-stats'), /281/);
  });

  await step('drinks tab quick plus adds in one tap', async () => {
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=drinks]').click();
    await page.locator('.sheet [data-food=celsius] .add-plus').click();
    await page.locator('.sheet [data-food=diet-coke] .add-plus').click();
    await page.waitForTimeout(300);
    await closeSheet();
    const s = await state();
    assert.equal(s.entries.filter((e) => e.ref === 'celsius' || e.ref === 'diet-coke').length, 2);
  });

  await step('recents and favorites show on the search home', async () => {
    await page.click('#add-food');
    await page.locator('.sheet [data-food=chk-breast] .star').first().click();
    await page.waitForTimeout(200);
    assert.match(await text('.sheet-body'), /Favorites[\s\S]*Chicken breast[\s\S]*Recent/i);
    await closeSheet();
  });

  await step('edit an entry, then delete and undo', async () => {
    await page.locator('[data-meal=dinner] .item').first().click();
    await page.fill('#qty', '8');
    await page.click('#save-portion');
    await page.waitForTimeout(300);
    assert.match(await text('[data-meal=dinner]'), /374/); // 226.8 g x 1.65
    await page.locator('[data-meal=dinner] .item').first().click();
    await page.locator('.sheet .btn.danger', { hasText: 'Delete' }).click();
    await page.waitForTimeout(300);
    assert.match(await text('[data-meal=dinner]'), /Nothing logged/);
    await page.locator('#toast button', { hasText: 'Undo' }).click();
    await page.waitForTimeout(300);
    assert.match(await text('[data-meal=dinner]'), /Chicken breast/);
  });

  await step("didn't measure: pick a normal plate of tortellini", async () => {
    await page.click('#add-food');
    await page.locator('#food-search').fill('tortellini');
    await page.locator('.sheet .item .main', { hasText: 'Cheese tortellini' }).first().click();
    await page.locator('.guide-grid').waitFor();
    await page.click('[data-guide=normal]');
    assert.equal(await text('.portion-kcal b'), '373'); // 1.5 cups x 108 g x 2.30 cal/g
    assert.match(await text('.guide-note'), /1½ cups, a normal plate at home/);
    assert.equal(await page.locator('.guide.on').count(), 1);
    await page.click('[data-guide=big]');
    assert.equal(await text('.portion-kcal b'), '621');
    await page.fill('#qty', '2');
    assert.equal(await page.locator('.guide.on').count(), 0, 'typing a custom amount unhighlights the size');
    await closeSheet();
  });

  await step('category browse and quick add', async () => {
    await page.click('#add-food');
    await page.locator('.cat-grid button', { hasText: 'Lamb' }).click();
    assert.match(await text('.sheet-body'), /Ground lamb/);
    await page.locator('.sheet .back', { hasText: 'All categories' }).click();
    await page.locator('.sheet .btn', { hasText: 'Quick add' }).click();
    await page.fill('input[name=name]', 'Birthday cake');
    await page.fill('input[name=kcal]', '350');
    await page.click('#quick-add-save');
    await page.waitForTimeout(300);
    assert.match(await text('#app'), /Birthday cake/);
  });

  await step('no result offers to create a food, which then logs', async () => {
    await page.click('#add-food');
    await page.locator('#food-search').fill('grandmas kibbeh');
    await page.locator('.sheet .btn', { hasText: 'Create "grandmas kibbeh"' }).click();
    await page.fill('input[name=serving]', 'piece');
    await page.fill('input[name=grams]', '80');
    await page.fill('input[name=kcal]', '200');
    await page.fill('input[name=p]', '12');
    await page.click('#create-food-save');
    await page.locator('.portion-kcal').waitFor();
    assert.equal(await text('.portion-kcal b'), '200');
    await page.locator('.sheet .chip', { hasText: /^oz$/ }).click(); // grams make oz possible
    await page.locator('.sheet .chip', { hasText: /^piece$/ }).click();
    assert.equal(await text('.portion-kcal b'), '200');
    await page.click('#save-portion');
    await page.waitForTimeout(300);
    const s = await state();
    assert.ok(s.customFoods.some((f) => f.name === 'grandmas kibbeh' && f.g === true));
  });

  await step('flashlight button turns the torch on and off', async () => {
    await page.evaluate(() => {
      window.__realGum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      window.__torch = [];
      navigator.mediaDevices.getUserMedia = async () => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 48;
        const cx = c.getContext('2d'); setInterval(() => { cx.fillStyle = '#' + Math.floor(Math.random() * 999); cx.fillRect(0, 0, 64, 48); }, 50);
        const stream = c.captureStream(5);
        const track = stream.getVideoTracks()[0];
        track.getCapabilities = () => ({ torch: true });
        track.applyConstraints = async (k) => { window.__torch.push(k.advanced[0].torch); };
        return stream;
      };
    });
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=scan]').click();
    await page.locator('#torch-btn:not([hidden])').waitFor({ timeout: 5000 });
    await page.click('#torch-btn');
    await page.locator('#torch-btn.on').waitFor();
    assert.equal(await page.getAttribute('#torch-btn', 'aria-pressed'), 'true');
    await page.click('#torch-btn');
    await page.locator('#torch-btn:not(.on)').waitFor();
    assert.deepEqual(await page.evaluate(() => window.__torch), [true, false]);
    // Light on, then close the scanner: the camera stays warm but the light must go off
    await page.click('#torch-btn');
    await page.locator('#torch-btn.on').waitFor();
    await closeSheet();
    assert.equal(await page.evaluate(() => window.__torch.at(-1)), false, 'closing the scanner turns the flashlight off');
    await page.evaluate(() => { window.__fuel.releaseCamera(); navigator.mediaDevices.getUserMedia = window.__realGum; });
  });

  await step('camera scanner decodes a real barcode end to end', async () => {
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=scan]').click();
    // fake camera plays a video of EAN-13 5449000000996; ZXing must read it
    await page.locator('.portion-kcal').waitFor({ timeout: 15000 });
    assert.match(await text('.sheet-head h2'), /Coca-Cola Original/);
    assert.equal(await text('.portion-kcal b'), '139'); // 330 ml serving
    assert.ok(offCalls >= 1);
    const tracksLive = await page.evaluate(() => [...document.querySelectorAll('video')].some((v) => v.srcObject));
    assert.equal(tracksLive, false, 'camera released after a scan');
    await page.click('#save-portion');
    await page.waitForTimeout(300);
  });

  await step('camera: second scan reuses the same permission; tabs never change the URL', async () => {
    await page.evaluate(() => {
      window.__gumCalls = 0;
      const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = (c) => { window.__gumCalls++; return real(c); };
    });
    assert.equal(await page.evaluate(() => window.__fuel.cameraIsWarm()), true, 'camera kept warm after the first scan');
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=scan]').click();
    await page.locator('.portion-kcal').waitFor({ timeout: 15000 });
    assert.equal(await page.evaluate(() => window.__gumCalls), 0, 'no new camera request, so no new permission prompt');
    await closeSheet();
    await page.evaluate(() => window.__fuel.releaseCamera());
    assert.equal(await page.evaluate(() => window.__fuel.cameraIsWarm()), false);
  });

  await step('home-screen app: tabs and links never change the URL (iOS drops camera permission on URL changes)', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
    const p4 = await ctx.newPage();
    p4.on('pageerror', (e) => errors.push(`pageerror (standalone): ${e.message}`));
    await p4.goto(BASE);
    await p4.evaluate(() => localStorage.setItem('fuel.v1', JSON.stringify({ profile: { sex: 'male', age: 16, heightCm: 178, weightLb: 180, goalLb: 170, activity: 'active', pace: 0.5 }, entries: [] })));
    await p4.goto(BASE + '?launch=1#progress'); // a fresh launch from a link
    await p4.getByText('Log weight').first().waitFor();
    assert.ok(!p4.url().includes('#'), 'opening link read once, then the URL is cleaned');
    const url = p4.url();
    for (const t of ['plan', 'me', 'today', 'progress']) {
      await p4.click(`a[data-tab=${t}]`);
      assert.equal(p4.url(), url, `tab ${t}`);
    }
    await p4.click('a[data-tab=today]');
    await p4.locator('.gauge').waitFor();
    await ctx.close();
  });

  await step('no camera: clear message, typed barcode not in database offers label entry', async () => {
    // From here on pretend there is no camera, so typed codes are tested on their own
    await page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('none'), { name: 'NotFoundError' })); });
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=scan]').click();
    await page.getByText('No camera found').waitFor();
    await page.fill('#barcode-input', '012345678905');
    await page.click('#barcode-lookup');
    await page.getByText('is not in the Open Food Facts database').waitFor();
    await page.locator('.sheet .btn', { hasText: 'Enter it from the label' }).click();
    assert.match(await text('.sheet-body'), /Barcode 012345678905/);
    await closeSheet();
  });

  await step('scanned food is cached and works offline', async () => {
    const before = offCalls;
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=scan]').click();
    await page.fill('#barcode-input', CODE);
    await page.click('#barcode-lookup');
    await page.locator('.portion-kcal').waitFor();
    assert.equal(offCalls, before, 'no network call for a cached product');
    await closeSheet();
  });

  await step('scans land in the food list: searchable, and old saves refresh themselves', async () => {
    await page.click('#fab');
    await page.locator('#food-search').fill('coca-cola');
    await page.locator('.sheet .item .main', { hasText: 'Coca-Cola Original' }).first().waitFor();
    await closeSheet();
    // pretend it was saved by an old version (no timestamp): the next scan refreshes it quietly
    await page.evaluate(() => { for (const f of window.__fuel.state.customFoods) delete f.scannedAt; });
    const before = offCalls;
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=scan]').click();
    await page.fill('#barcode-input', CODE);
    await page.click('#barcode-lookup');
    await page.locator('.portion-kcal').waitFor();
    await page.waitForTimeout(400);
    assert.equal(offCalls, before + 1, 'stale save refreshed from Open Food Facts');
    assert.ok(await page.evaluate(() => window.__fuel.state.customFoods.every((f) => f.src !== 'Open Food Facts' || f.scannedAt)));
    await closeSheet();
  });

  await step('Chipotle picks are ranked and log', async () => {
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=out]').click();
    await page.locator('[data-chain=chipotle]').click();
    const body = await text('.sheet-body');
    assert.match(body, /Lean double-chicken bowl/);
    assert.match(body, /Fits/);
    await page.locator('.sheet .card', { hasText: 'Steak salad, no rice' }).locator('button', { hasText: 'Log' }).click();
    await page.waitForTimeout(300);
    assert.match(await text('#app'), /Chipotle: Steak salad, no rice/);
  });

  await step('Chipotle builder: double protein, light rice, guac', async () => {
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=out]').click();
    await page.locator('[data-chain=chipotle]').click();
    await page.locator('.sheet .btn', { hasText: 'Build your own bowl' }).click();
    // default: bowl, white rice, black beans, chicken, pico, lettuce = 0+210+130+180+25+5
    assert.match(await text('.sheet-foot'), /550 cal/);
    await page.click('[data-opt=cp-chicken]'); // tap again = double
    assert.match(await text('.sheet-foot'), /730 cal/);
    await page.click('[data-opt=cp-white-rice]'); // light rice
    assert.match(await text('.sheet-foot'), /625 cal/);
    await page.click('[data-opt=cp-guac]');
    assert.match(await text('.sheet-foot'), /855 cal/);
    await page.click('[data-opt=cp-guac]'); // extra guac
    await page.click('[data-opt=cp-guac]'); // light guac
    await page.click('[data-opt=cp-guac]'); // off
    assert.match(await text('.sheet-foot'), /625 cal/);
    await page.click('#log-bowl');
    await page.waitForTimeout(300);
    assert.match(await text('#app'), /Chipotle bowl: double chicken/);
  });

  await step('McDonald\'s and Panda menus', async () => {
    await page.click('#fab');
    await page.locator('.sheet .seg button[data-tab=out]').click();
    await page.locator('[data-chain=panda]').click();
    assert.match(await text('.sheet-body'), /Super Greens \+ Grilled Teriyaki/);
    await page.locator('.sheet .back').click();
    await page.locator('[data-chain=mcdonalds]').click();
    assert.match(await text('.sheet-body'), /Big Mac/);
    assert.doesNotMatch(await text('.sheet-body'), /Sausage|McRib|Bacon Egg/);
    await closeSheet();
  });

  await step('water tracker', async () => {
    await page.locator('[aria-label="Add a glass"]').click();
    await page.locator('[aria-label="Add a glass"]').click();
    await page.locator('[aria-label="Remove a glass"]').click();
    assert.match(await text('#app'), /1 \/ 8 glasses/);
  });

  await step('day navigation', async () => {
    await page.locator('[aria-label="Previous day"]').click();
    assert.match(await text('.datenav .label'), /Yesterday/);
    assert.match(await text('[data-meal=lunch]'), /Nothing logged/);
    await page.locator('.topbar .btn', { hasText: 'Today' }).click();
    assert.match(await text('.datenav .label'), /Today/);
  });

  await step('plan: week of meals with log button', async () => {
    await page.click('a[data-tab=plan]');
    await page.locator('.plan-meal').first().waitFor();
    assert.ok((await page.locator('.plan-meal').count()) >= 3);
    assert.match(await text('#app'), /Menu A/);
    await page.locator('.day-chips button').nth(6).click();
    await page.locator('[aria-label="Next week"]').click();
    assert.match(await text('#app'), /Menu B/);
  });

  await step('plan: log a planned meal', async () => {
    await page.locator('[aria-label="Previous week"]').click();
    const today = await page.evaluate(() => { const d = new Date(); return d.getDate(); });
    await page.locator('.day-chips button', { hasText: String(today) }).first().click();
    const before = (await state()).entries.length;
    await page.locator('.plan-meal').first().locator('button', { hasText: /Log/ }).click();
    await page.waitForTimeout(300);
    assert.ok((await state()).entries.length > before);
  });

  await step('grocery list groups by aisle and checks off', async () => {
    await page.locator('[data-plantab=grocery]').click();
    const t = await text('#app');
    assert.match(t, /Meat & seafood/);
    assert.match(t, /lb raw/);
    assert.match(t, /dozen/);
    await page.locator('[data-grocery]').first().click();
    await page.waitForTimeout(200);
    assert.equal(await page.locator('.check.done').count(), 1);
  });

  await step('eating out tab', async () => {
    await page.locator('[data-plantab=out]').click();
    const t = await text('#app');
    assert.match(t, /Chipotle/i);
    assert.match(t, /Panda Express/i);
    assert.match(t, /McDonald's/i);
    assert.ok((await page.locator('#app .card .badge').count()) >= 6, 'fit badges on picks');
  });

  await step('progress: log weight lowers the goal', async () => {
    await page.click('a[data-tab=progress]');
    await page.fill('#weight-input', '196');
    await page.click('#weight-log');
    await page.waitForTimeout(300);
    assert.match(await text('#toast'), /goal now/);
    assert.match(await text('#app'), /196\.0 lb/);
  });

  await step('progress: trend chart and adaptive burn with 3 weeks of data', async () => {
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('fuel.v1'));
      const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      s.weights = [];
      for (let i = 21; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        s.weights.push({ date: iso(d), lb: Math.round((200 - (21 - i) * 0.15 + (i % 3) * 0.4) * 10) / 10 });
        if (i > 0) s.entries.push({ id: 'seed' + i, date: iso(d), meal: 'lunch', name: 'Seed', ref: null, qty: 1, unit: 'serving', kcal: 2100, p: 150, c: 200, f: 70, ts: 1 });
      }
      localStorage.setItem('fuel.v1', JSON.stringify(s));
    });
    await page.reload();
    await page.locator('.chart polyline').waitFor();
    const t = await text('#app');
    assert.match(t, /Your real burn/);
    assert.match(t, /cal\/day/);
    assert.match(t, /Based on 2\d days/);
  });

  await step('friends: share my card (link goes to clipboard)', async () => {
    await page.locator('#friends').scrollIntoViewIfNeeded();
    assert.match(await text('#friends'), /Good week/);
    await page.click('#share-progress');
    assert.match(await text('#toast'), /Add your name first/);
    await page.fill('#share-name', 'Mike');
    await page.locator('#share-name').press('Tab');
    await page.click('#share-progress');
    await page.waitForTimeout(300);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(clip, /Mike's Fuel check-in: \d\/7 days on track/);
    assert.match(clip, /index\.html#s=[A-Za-z0-9_-]+$/);
    assert.equal((await state()).me.name, 'Mike');
  });

  // A friend's card for a good week ending yesterday
  const friendLink = await page.evaluate(async () => {
    const m = await import('./js/share.js');
    const d = new Date(); d.setDate(d.getDate() - 1);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const stats = { logged: 7, onTrack: 6, good: true, days: [2, 2, 2, 1, 2, 2, 2].map((x) => ({ logged: true, onTrack: x === 2 })) };
    return `${location.origin}${location.pathname}#s=${m.encodeCard(m.buildCard({ me: { id: 'jake1234abcd', name: 'Jake' }, stats, streak: 9, stars: 2, date: iso }))}`;
  });

  await step('friends: opening a good-week card from a friend earns a star', async () => {
    await page.goto(friendLink);
    await page.locator('#card-result').waitFor();
    assert.match(await text('#card-result'), /You and Jake both had a good week/);
    assert.match(await text('.friend-card'), /Jake/);
    assert.match(await text('.friend-card'), /6\/7/);
    assert.equal(Object.keys((await state()).stars).length, 1);
    assert.ok(await page.locator('#share-back').isVisible());
  });

  await step('friends: same card again does not stack stars', async () => {
    await page.reload();
    await page.locator('#card-result').waitFor();
    assert.match(await text('#card-result'), /already earned the star with Jake/);
    assert.equal(Object.keys((await state()).stars).length, 1);
  });

  await step('friends: list on Progress and star on Today', async () => {
    await page.goto(BASE + '#progress');
    await page.locator('#friends [data-friend]').waitFor();
    assert.match(await text('#friends'), /Jake/);
    assert.match(await text('#friends'), /★ 1/);
    await page.click('a[data-tab=today]');
    await page.locator('.gauge').waitFor();
    assert.match(await text('.star-chip'), /★ 1/);
  });

  await step('friends: paste a card link (the home-screen app path)', async () => {
    await page.click('a[data-tab=progress]');
    await page.locator('#paste-card-open').click();
    await page.fill('#paste-card', 'hey check this out ' + friendLink);
    await page.click('#paste-card-go');
    await page.locator('#card-result').waitFor();
    assert.match(await text('#card-result'), /already earned/);
    await page.goto(BASE + '#progress');
    await page.locator('#paste-card-open').click();
    await page.fill('#paste-card', 'random text');
    await page.click('#paste-card-go');
    assert.match(await text('#toast'), /doesn't look like a Fuel card/);
    await closeSheet();
  });

  await step('friends: a broken link and a phone without Fuel set up', async () => {
    await page.goto(BASE + '#s=garbage');
    assert.match(await text('#app'), /This link is broken/);
    const fresh = await context.browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const p2 = await fresh.newPage();
    p2.on('pageerror', (e) => errors.push(`pageerror (fresh phone): ${e.message}`));
    await p2.goto(friendLink);
    await p2.getByText('Use Fuel already?').waitFor();
    assert.match(await p2.locator('#app').innerText(), /Jake/);
    assert.ok(await p2.locator('#copy-card').isVisible());
    await p2.getByText('Set it up here').click();
    await p2.getByText('Tell me about you').waitFor();
    await fresh.close();
    await page.goto(BASE + '#progress');
  });

  await step('settings: numbers, units toggle to metric', async () => {
    await page.click('a[data-tab=me]');
    await page.getByText('Your numbers').waitFor();
    assert.match(await text('#app'), /Daily goal/);
    await page.locator('.seg button', { hasText: 'kg, g, cm' }).click();
    await page.click('a[data-tab=progress]');
    await page.getByText('Log weight').first().waitFor();
    assert.match(await text('#app'), /kg/);
    await page.click('#fab');
    await page.locator('#food-search').fill('chicken breast');
    assert.match(await text('.sheet [data-food=chk-breast] .sub'), /115 g/);
    await closeSheet();
    await page.click('a[data-tab=me]');
    await page.locator('.seg button', { hasText: 'lb, oz, ft' }).click();
  });

  await step('settings: edit profile keeps data', async () => {
    await page.click('#edit-profile');
    await page.locator('#onboard-save').waitFor();
    assert.equal(await page.inputValue('input[name=age]'), '22');
    await page.click('[data-activity=active]');
    await page.click('#onboard-save');
    await page.waitForTimeout(300);
    assert.match(await text('#app'), /very active/i);
  });

  await step('backup export and import round-trip', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
    const file = path.join('/tmp', 'fuel-export-test.json');
    await dl.saveAs(file);
    const count = (await state()).entries.length;
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('fuel.v1')); s.entries = []; localStorage.setItem('fuel.v1', JSON.stringify(s)); });
    await page.reload();
    await page.click('a[data-tab=me]');
    await page.setInputFiles('#import-file', file);
    await hold(page.locator('.sheet .btn', { hasText: 'Replace' }));
    await page.waitForTimeout(300);
    assert.equal((await state()).entries.length, count);
    writeFileSync('/tmp/fuel-bad.json', '{"nope":true}');
    await page.setInputFiles('#import-file', '/tmp/fuel-bad.json');
    await page.waitForTimeout(200);
    assert.match(await text('#toast'), /does not look like a Fuel backup/);
  });

  await step('meals collapse, remember it, and expand all', async () => {
    await page.click('a[data-tab=today]');
    await page.locator('[data-meal=lunch] .meal-toggle').click();
    assert.equal(await page.locator('[data-meal=lunch].shut').count(), 1);
    assert.equal(await page.locator('[data-meal=lunch] .list').count(), 0);
    assert.match(await text('[data-meal=lunch] .meal-toggle'), /\d+ items? · [\d,]+ cal|Empty/);
    await page.reload();
    await page.locator('.gauge').waitFor();
    assert.equal(await page.locator('[data-meal=lunch].shut').count(), 1, 'stays collapsed after reload');
    await page.click('#toggle-all-meals');
    assert.equal(await page.locator('.meal.shut').count(), 4);
    assert.match(await text('#toggle-all-meals'), /Expand all/);
    await page.locator('[data-meal=snack] .meal-plus').click();
    assert.match(await text('.sheet-head h2'), /Add to snacks/, 'plus still works when collapsed');
    await closeSheet();
    await page.click('#toggle-all-meals');
    assert.equal(await page.locator('.meal.shut').count(), 0);
  });

  await step('swipe down closes sheets; small drags and scrolling do not', async () => {
    await page.click('#add-food');
    await page.waitForTimeout(350);
    await swipe('.sheet-head', 30);
    assert.equal(await sheetOpen(), true, 'a small drag springs back');
    await swipe('.sheet-head', 220);
    assert.equal(await sheetOpen(), false, 'a full swipe on the header closes');
    await page.click('#add-food');
    await page.waitForTimeout(350);
    await swipe('.sheet-body', 200);
    assert.equal(await sheetOpen(), false, 'swiping the body at the top closes');
    await page.click('#add-food');
    await page.waitForTimeout(350);
    await page.evaluate(() => { const b = document.querySelector('.sheet-body'); b.scrollTop = 200; });
    await swipe('.sheet-body', 200);
    assert.equal(await sheetOpen(), true, 'scrolled down: a downward drag scrolls instead of closing');
    await closeSheet();
  });

  await step('customize: every sport, light, dark and match phone', async () => {
    const attr = (k) => page.evaluate((key) => document.documentElement.dataset[key], k);
    await page.click('a[data-tab=me]');
    await page.locator('#appearance').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(shots, 'sport-picker.png') });
    for (const sport of ['hockey', 'soccer', 'basketball', 'football', 'baseball', 'tennis', 'swimming', 'classic']) {
      await page.click(`[data-sport-opt=${sport}]`);
      assert.equal(await attr('sport'), sport);
      for (const theme of ['dark', 'light']) {
        await page.click(`[data-theme-opt=${theme}]`);
        await page.click('a[data-tab=today]');
        await page.locator('.gauge').waitFor();
        assert.equal(await page.locator('.surface').count(), sport === 'classic' ? 0 : 1);
        await page.waitForTimeout(1000);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
        await page.screenshot({ path: path.join(shots, `sport-${sport}-${theme}.png`) });
        await page.click('a[data-tab=me]');
      }
    }
    await page.click('[data-sport-opt=hockey]');
    await page.reload();
    assert.equal(await attr('sport'), 'hockey', 'sport applied before first paint after reload');
    await page.click('[data-sport-opt=classic]');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.click('[data-theme-opt=system]');
    assert.equal(await attr('theme'), 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForTimeout(200);
    assert.equal(await attr('theme'), 'light', 'follows the phone setting live');
  });

  await step('motion: gliding tabs, switches and water', async () => {
    await page.click('a[data-tab=me]');
    await page.click('[data-theme-opt=dark]');
    await page.waitForTimeout(500);
    const off = await page.evaluate(() => [...document.querySelectorAll('.seg')].map((g) => {
      const a = g.querySelector('button.on').getBoundingClientRect(), b = g.querySelector('.pill-bg').getBoundingClientRect();
      return Math.abs(a.left - b.left) + Math.abs(a.right - b.right);
    }));
    assert.ok(off.length > 3 && off.every((v) => v < 2), `pill sits under the chosen tab: ${off}`);
    await page.click('[data-theme-opt=light]');
    await page.click('a[data-tab=today]');
    await page.locator('.tank path').waitFor({ state: 'attached' });
    const top = () => page.evaluate(() => Number(document.querySelector('.tank path').getAttribute('d').match(/L0 (-?[\d.]+)/)[1]));
    const before = await top();
    await page.click('[aria-label="Add a glass"]');
    await page.waitForTimeout(2600);
    assert.ok(await top() < before, 'water level went up');
    await page.click('[aria-label="Remove a glass"]');
  });

  await step('BSD school lunch: Today card, add tray, full menu', async () => {
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p3 = await ctx2.newPage();
    p3.on('pageerror', (e) => errors.push(`pageerror (school): ${e.message}`));
    await p3.clock.setFixedTime(new Date('2026-12-08T11:30:00'));
    await p3.goto(BASE);
    await p3.evaluate(() => localStorage.setItem('fuel.v1', JSON.stringify({ profile: { sex: 'male', age: 16, heightCm: 178, weightLb: 180, goalLb: 170, activity: 'active', pace: 0.5 }, entries: [] })));
    await p3.reload();
    await p3.locator('#school-today').waitFor();
    assert.match(await p3.locator('#school-today').innerText(), /Teriyaki chicken/);
    await p3.click('#school-add-tray');
    await p3.waitForTimeout(300);
    const lunch = await p3.locator('[data-meal=lunch]').innerText();
    for (const x of ['Teriyaki chicken with brown rice and broccoli', 'Milk, 1% white']) assert.ok(lunch.includes(x), x);
    assert.equal(await p3.locator('#school-today').count(), 0, 'card hides once lunch is logged');
    await p3.click('#fab');
    await p3.locator('.sheet .seg button[data-tab=out]').click();
    await p3.locator('[data-chain=school]').click();
    await p3.locator('.sheet-body .section-title', { hasText: 'Grill line' }).waitFor();
    const menu = await p3.locator('.sheet-body').innerText();
    assert.match(menu, /Grill line \(every day\)/i);
    assert.match(menu, /Cheese pizza slice/);
    assert.match(menu, /Bellevue High digital menu/);
    await p3.locator('.sheet [data-food=bsd-cheese-pizza], .sheet [data-food=bsd-pizza-cheese]').first().locator('.add-plus').click();
    await p3.waitForTimeout(300);
    assert.match(await p3.locator('#toast').innerText(), /Cheese pizza slice/);
    await p3.clock.setFixedTime(new Date('2026-12-12T11:30:00')); // Saturday
    await p3.reload();
    await p3.locator('.gauge').waitFor();
    assert.equal(await p3.locator('#school-today').count(), 0, 'no card on weekends');
    await ctx2.close();
  });

  await step('school breakfast, food badges and the sodium/caffeine card', async () => {
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p4 = await ctx3.newPage();
    p4.on('pageerror', (e) => errors.push(`pageerror (insights): ${e.message}`));
    p4.on('console', (m) => { if (m.type() === 'error') errors.push(`console (insights): ${m.text()}`); });
    await p4.clock.setFixedTime(new Date('2026-12-08T07:45:00')); // Tuesday morning
    await p4.goto(BASE);
    await p4.evaluate(() => localStorage.setItem('fuel.v1', JSON.stringify({ profile: { sex: 'male', age: 16, heightCm: 178, weightLb: 180, goalLb: 170, activity: 'active', pace: 0.5 }, entries: [] })));
    await p4.reload();
    // morning: the Today card is breakfast
    await p4.locator('#school-today[data-school-meal=breakfast]').waitFor();
    assert.match(await p4.locator('#school-today').innerText(), /Mini maple waffles/);
    assert.match(await p4.locator('#limits-card').innerText(), /Teen limit: 100 mg/);
    await p4.click('#school-add-tray');
    await p4.waitForTimeout(300);
    const bf = await p4.locator('[data-meal=breakfast]').innerText();
    for (const x of ['Mini maple waffles', 'Milk, 1% white', 'Fresh fruit']) assert.ok(bf.includes(x), x);
    assert.match(await p4.locator('#limit-sodium').innerText(), /415\s*\/ 2,300 mg/);
    // Celsius: red corner badge and the teen warnings
    await p4.click('#fab');
    await p4.locator('.sheet .seg button[data-tab=drinks]').click();
    assert.match(await p4.locator('.sheet [data-food=celsius] .sub').innerText(), /200 mg caffeine/);
    await p4.locator('.sheet [data-food=celsius] .main').click();
    await p4.locator('#food-verdict .badge').waitFor();
    assert.equal(await p4.locator('#food-verdict .badge').innerText(), 'Too much caffeine');
    assert.match(await p4.locator('#food-verdict .badge').getAttribute('class'), /risk/);
    const ins = await p4.locator('#food-insights').innerText();
    assert.match(ins, /Energy drink/);
    assert.match(ins, /skip energy drinks/);
    assert.match(await p4.locator('.sheet .macro-pills').innerText(), /Caffeine\s*200 mg/);
    await p4.click('#save-portion');
    await p4.waitForTimeout(300);
    assert.match(await p4.locator('#toast').innerText(), /Over your 100 mg caffeine limit/);
    assert.match(await p4.locator('#limit-caffeine').getAttribute('class'), /risk/);
    assert.match(await p4.locator('#limit-caffeine').innerText(), /Over the limit/);
    // chicken breast gets the good badge
    await p4.click('#add-food');
    await p4.locator('#food-search').fill('chicken breast');
    await p4.locator('.sheet .item .main', { hasText: 'Chicken breast, skinless, cooked' }).first().click();
    await p4.locator('#food-verdict .badge').waitFor();
    assert.match(await p4.locator('#food-verdict .badge').innerText(), /protein/i);
    assert.match(await p4.locator('#food-verdict .badge').getAttribute('class'), /good/);
    await p4.locator('.sheet-close, .sheet [aria-label=Close]').first().click();
    await p4.waitForTimeout(400);
    // cereal with milk in one tap, and sugar counts on Today
    await p4.click('#add-food');
    await p4.locator('#food-search').fill('raisin bran');
    await p4.locator('.sheet .item .main', { hasText: 'Raisin Bran' }).first().click();
    await p4.locator('#with-milk').waitFor();
    assert.match(await p4.locator('#food-insights').innerText(), /High sugar: 17 g/);
    await p4.click('#with-milk');
    assert.equal(await p4.locator('#with-milk').getAttribute('aria-pressed'), 'true');
    await p4.click('#save-portion');
    await p4.waitForTimeout(300);
    assert.match(await p4.locator('#toast').innerText(), /Raisin Bran.*with milk · 31\d cal/);
    const bf2 = await p4.locator('[data-meal=breakfast]').innerText();
    assert.ok(bf2.includes("Raisin Bran (Kellogg's)") && bf2.includes('Milk, 2%'));
    // tray had fruit + milk (natural, not counted) and waffles (9 g); Raisin Bran 17 g; Celsius 0
    assert.match(await p4.locator('#limit-sugar').innerText(), /26\s*\/ 50 g/);
    // school menu: breakfast in the morning, switch to lunch
    await p4.click('#fab');
    await p4.locator('.sheet .seg button[data-tab=out]').click();
    assert.match(await p4.locator('[data-chain=school]').innerText(), /breakfast and lunch/);
    await p4.locator('[data-chain=school]').click();
    await p4.locator('.sheet-body .section-title', { hasText: 'Every day' }).waitFor();
    assert.match(await p4.locator('.sheet-body').innerText(), /Egg and cheese English muffin/);
    await p4.locator('[data-school-meal=lunch]').click();
    await p4.locator('.sheet-body .section-title', { hasText: 'Grill line' }).waitFor();
    await p4.locator('[data-school-meal=breakfast]').click();
    await p4.locator('.sheet-body .section-title', { hasText: 'Featured, one per weekday' }).waitFor();
    await ctx3.close();
  });

  await step('unsafe goals are blocked, and a meal repeats in one tap', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const q = await ctx.newPage();
    q.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await q.goto(BASE);
    for (const [k, v] of [['age', '15'], ['ft', '5'], ['inch', '6'], ['weight', '140'], ['goal', '75']]) await q.fill(`input[name=${k}]`, v);
    await q.locator('#goal-too-low').waitFor();
    assert.equal(await q.locator('#onboard-save').isDisabled(), true);
    await q.locator('#goal-too-low').scrollIntoViewIfNeeded();
    await q.screenshot({ path: path.join(shots, 'goal-too-low.png') });
    await q.fill('input[name=goal]', '130');
    assert.equal(await q.locator('#onboard-save').isDisabled(), false);
    await q.click('#onboard-save');
    // an old profile with a bad goal, plus a breakfast yesterday
    await q.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('fuel.v1'));
      s.profile.goalLb = 75;
      const d = new Date(); d.setDate(d.getDate() - 1);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      s.entries.push({ id: 'y1', ts: 1, date, meal: 'breakfast', name: 'Eggs', ref: null, qty: 1, unit: 'serving', kcal: 140, p: 12, c: 1, f: 10 });
      localStorage.setItem('fuel.v1', JSON.stringify(s));
    });
    await q.reload();
    const rep = q.locator('[data-repeat=breakfast]');
    assert.match(await rep.innerText(), /Same as yesterday · 140 cal/);
    await rep.scrollIntoViewIfNeeded();
    await q.screenshot({ path: path.join(shots, 'repeat-meal.png') });
    await rep.click();
    assert.match(await q.locator('[data-meal=breakfast]').innerText(), /Eggs/);
    await q.click('a[data-tab=me]');
    await q.locator('#goal-raised').waitFor();
    assert.equal(await q.locator('#feedback').count(), 0); // off until config.js is filled in
    await ctx.close();
  });

  await step('anonymous counts and feedback send only event names', async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const q = await ctx.newPage();
    q.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    const sent = [];
    const live = 'https://fuel.test/';
    await ctx.route(`${live}**`, async (r) => {
      const f = new URL(r.request().url()).pathname;
      if (f === '/js/config.js') return r.fulfill({ contentType: 'text/javascript', body: "export const GOATCOUNTER_CODE='demo';export const FEEDBACK_FORM_URL='';" });
      return r.fulfill({ response: await ctx.request.get(`http://localhost:${PORT}${f === '/' ? '/index.html' : f}`) });
    });
    await ctx.route('https://demo.goatcounter.com/**', (r) => {
      sent.push({ url: r.request().url(), ref: r.request().headers().referer });
      return r.fulfill({ contentType: 'image/gif', body: Buffer.from('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', 'base64') });
    });
    await q.goto(live);
    for (const [k, v] of [['age', '16'], ['ft', '5'], ['inch', '10'], ['weight', '160'], ['goal', '165']]) await q.fill(`input[name=${k}]`, v);
    await q.click('#onboard-save');
    await q.click('a[data-tab=me]');
    await q.click('[data-feedback=feedback-love]');
    await q.locator('[data-feedback=feedback-love]', { hasText: '✓' }).waitFor();
    await q.locator('#privacy').scrollIntoViewIfNeeded();
    await q.waitForTimeout(400);
    await q.screenshot({ path: path.join(shots, 'feedback.png') });
    assert.deepEqual(sent.map((x) => new URL(x.url).searchParams.get('p')).sort(), ['active-day', 'feedback-love', 'new-phone', 'setup-done']);
    assert.ok(sent.every((x) => !x.ref && !/160|165/.test(new URL(x.url).searchParams.get('p'))));
    await q.click('[data-stats-off=true]');
    await q.reload();
    await q.waitForTimeout(400);
    assert.equal(sent.length, 4);
    await ctx.close();
  });

  await step('phones are asked to install before setup, once', async () => {
    const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
    const open = async (userAgent) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent, permissions: ['clipboard-read', 'clipboard-write'] });
      const q = await ctx.newPage();
      q.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      await q.goto(BASE);
      return { ctx, q };
    };
    const { ctx, q } = await open(IOS);
    await q.locator('#install').waitFor();
    assert.match(await q.locator('.install-steps').innerText(), /Add to Home Screen/);
    await q.screenshot({ path: path.join(shots, 'install.png') });
    await q.click('#install-skip'); // no box ticked: carry on now, ask again later
    for (const [k, v] of [['age', '16'], ['ft', '5'], ['inch', '10'], ['weight', '160'], ['goal', '165']]) await q.fill(`input[name=${k}]`, v);
    await q.click('#onboard-save');
    await q.click('#install-how');
    assert.match(await q.locator('.sheet').innerText(), /Save backup/);
    await q.locator('.sheet .icon-btn[aria-label="Close"]').click();
    await q.waitForTimeout(400);
    await q.click('#install-never');
    await q.reload();
    await q.locator('.gauge').waitFor();
    assert.equal(await q.locator('#install-card').count(), 0);
    // a friend with a week on file can be messaged
    await q.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('fuel.v1'));
      s.friends = [{ id: 'f1', name: 'Sam', cards: [{ v: 1, i: 'f1', n: 'Sam', d: '2026-12-30', o: 6, s: 9, k: 2, g: 1, t: '2221222' }] }];
      localStorage.setItem('fuel.v1', JSON.stringify(s));
      Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true });
    });
    await q.reload();
    await q.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
    await q.click('a[data-tab=progress]');
    await q.click('[data-cheer=f1]');
    await q.waitForTimeout(400);
    await q.screenshot({ path: path.join(shots, 'cheer.png') });
    await q.locator('.cheer', { hasText: '9 day streak' }).click();
    await q.click('#cheer-send');
    assert.match(await q.evaluate(() => navigator.clipboard.readText()), /9 day streak/);
    await ctx.close();
    const b = await open(`${IOS} Instagram 400.0`);
    assert.match(await b.q.locator('.install-steps').innerText(), /inside another app/);
    await b.q.screenshot({ path: path.join(shots, 'install-instagram.png') });
    await b.q.check('#install-skip-forever');
    await b.q.click('#install-skip');
    await b.q.reload();
    await b.q.getByText('Tell me about you').waitFor();
    await b.ctx.close();
  });

  await step('data survives a reload', async () => {
    await page.click('a[data-tab=today]');
    const before = await text('.gauge .center');
    await page.reload();
    await page.locator('.gauge').waitFor();
    assert.equal(await text('.gauge .center'), before);
  });

  await step('works offline after first visit', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // let the worker control the page
    await page.waitForTimeout(500);
    await context.setOffline(true);
    await page.reload();
    await page.locator('.gauge').waitFor({ timeout: 8000 });
    await context.setOffline(false);
  });

  await step('external text is never injected as HTML', async () => {
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('fuel.v1'));
      s.entries.push({ id: 'xss', date: s.entries[0] ? s.entries.find((e) => e.id !== 'xss').date : '2026-01-01', meal: 'snack', name: '<img src=x onerror="window.__pwned=1">', ref: null, qty: 1, unit: 'serving', kcal: 1, p: 0, c: 0, f: 0, ts: Date.now() });
      const today = new Date();
      s.entries[s.entries.length - 1].date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      localStorage.setItem('fuel.v1', JSON.stringify(s));
    });
    await page.reload();
    await page.locator('.gauge').waitFor();
    assert.equal(await page.evaluate(() => window.__pwned), undefined);
    assert.match(await text('[data-meal=snack]'), /<img src=x/);
  });

  await step('erase all data returns to onboarding', async () => {
    await page.click('a[data-tab=me]');
    await page.locator('.btn.danger', { hasText: 'Erase all data' }).click();
    await page.locator('.sheet .btn.danger', { hasText: 'Erase everything' }).click({ delay: 200 });
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.gauge, #appearance').count() > 0, true, 'a quick tap does not erase');
    assert.match(await page.locator('.sheet .btn.hold').innerText(), /Keep holding/);
    await hold(page.locator('.sheet .btn.danger.hold'));
    await page.getByText('Tell me about you').waitFor();
  });

  assert.deepEqual(errors, [], 'no console errors');
  results.push('  ✓ no console errors during the whole run');
} catch (err) {
  failed = true;
  if (errors.length) results.push(`  console errors:\n    ${errors.join('\n    ')}`);
  results.push(`\nFAILED: ${err.message}`);
} finally {
  console.log(results.join('\n'));
  console.log(`\n${failed ? 'UI tests failed' : `All ${n} UI steps passed`}. Screenshots: tests/ui/screens/`);
  await browser.close();
  server.kill();
  process.exit(failed ? 1 : 0);
}

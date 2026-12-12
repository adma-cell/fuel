import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foodBadges, caffeineLimit, limitStatus, SODIUM_LIMIT } from '../../js/insights.js';
import { FOODS, getFood } from '../../js/foods.js';
import { portion } from '../../js/units.js';
import { mapOffProduct } from '../../js/barcode.js';
import { BREAKFAST_ITEMS, breakfastDay, breakfastTray, getBreakfastItem } from '../../js/school.js';
import { allRestaurantItems, chipotleTotals, CHIPOTLE } from '../../js/restaurants.js';

const keys = (b) => b.map((x) => `${x.level}:${x.key}`);
const one = (id, q) => { const f = getFood(id); return [f, portion(f, q ?? f.dq, f.du, 'imperial')]; };

test('caffeine limit is 100 mg for teens and 400 mg for adults', () => {
  assert.equal(caffeineLimit(16), 100);
  assert.equal(caffeineLimit(17), 100);
  assert.equal(caffeineLimit(18), 400);
  assert.equal(caffeineLimit(undefined), 400);
});

test('every energy drink and soda has caffeine and sodium; coffee too', () => {
  for (const f of FOODS.filter((x) => x.cat === 'Drinks')) {
    assert.ok(f.x && f.x.caf != null, `${f.id} caffeine`);
    assert.ok(f.x.na != null, `${f.id} sodium`);
  }
  assert.equal(getFood('celsius').x.caf, 200);
  assert.equal(getFood('bang').x.caf, 300);
  assert.equal(getFood('redbull').x.caf, 80);
  assert.equal(getFood('sprite').x.caf, 0);
});

test('almost every built-in food has a sodium value', () => {
  const missing = FOODS.filter((f) => !f.x || f.x.na == null).map((f) => f.id);
  assert.ok(missing.length <= 3, `missing sodium: ${missing.join(', ')}`);
  // spot checks against USDA ballparks (per 100 g)
  assert.ok(getFood('chk-breast').x.na < 100);
  assert.ok(getFood('beef-jerky').x.na > 1000);
  assert.ok(getFood('soy-sauce').x.na > 5000);
  assert.ok(getFood('rice-white').x.na < 10);
});

test('restaurant items all carry sodium, and the Chipotle builder adds it up', () => {
  const { PER_SERVING } = { PER_SERVING: null };
  const items = allRestaurantItems();
  // allRestaurantItems copies; the app attaches extras, here we check the table covers every id
  return import('../../js/extras.js').then(({ PER_SERVING: P }) => {
    const missing = items.filter((i) => !P[i.id] || P[i.id].na == null).map((i) => i.id);
    assert.deepEqual(missing, []);
    const pick = CHIPOTLE.picks[0];
    assert.ok(chipotleTotals(pick.sel, pick.portions).na > 800, 'a Chipotle bowl is salty');
  });
});

test('portion scales sodium and caffeine with the amount', () => {
  const [f, n1] = one('celsius', 1);
  const n2 = portion(f, 2, f.du, 'imperial');
  assert.equal(n1.caf, 200);
  assert.equal(n2.caf, 400);
  const chicken = getFood('chk-breast');
  const n = portion(chicken, 8, 'oz', 'imperial');
  assert.equal(n.na, Math.round(74 * 8 * 28.3495 / 100));
});

test('a Celsius for a 16 year old is flagged red: over the caffeine limit and an energy drink', () => {
  const [f, n] = one('celsius', 1);
  const b = foodBadges(f, n, { target: 2200, age: 16 });
  assert.equal(b[0].level, 'risk');
  assert.equal(b[0].short, 'Too much caffeine');
  assert.ok(keys(b).includes('risk:energy'));
  assert.match(b[0].detail, /100 mg a day/);
});

test('the same Celsius for an adult is a warning, not a red flag', () => {
  const [f, n] = one('celsius', 1);
  const b = foodBadges(f, n, { target: 2200, age: 30 });
  assert.ok(!b.some((x) => x.level === 'risk'));
  assert.ok(keys(b).includes('warn:caffeine'));
});

test('a Diet Coke is fine alone but flags when it pushes a teen past 100 mg', () => {
  const [f, n] = one('diet-coke', 1);
  assert.ok(!foodBadges(f, n, { target: 2200, age: 16 }).some((x) => x.level === 'risk'));
  const b = foodBadges(f, n, { target: 2200, age: 16, day: { kcal: 0, na: 0, caf: 80 } });
  assert.equal(b[0].key, 'caffeine');
  assert.equal(b[0].level, 'risk');
});

test('chicken breast is great protein and not salty', () => {
  const f = getFood('chk-breast');
  const n = portion(f, 6, 'oz', 'imperial');
  const b = foodBadges(f, n, { target: 2200, age: 16 });
  assert.equal(b[0].short, 'Great protein');
  assert.ok(!b.some((x) => x.key === 'sodium' && x.level !== 'good'));
});

test('sodium thresholds follow the FDA 20% DV rule', () => {
  const f = { cat: 'Test', name: 'x' };
  const base = { kcal: 300, p: 5, c: 40, f: 10 };
  assert.ok(keys(foodBadges(f, { ...base, na: 459 })).every((k) => !k.startsWith('warn:sodium')));
  assert.ok(keys(foodBadges(f, { ...base, na: 460 })).includes('warn:sodium'));
  assert.ok(keys(foodBadges(f, { ...base, na: 920 })).includes('risk:sodium'));
  assert.ok(keys(foodBadges(f, { ...base, na: 100 })).includes('good:sodium'));
  assert.ok(keys(foodBadges(f, { ...base })).includes('info:sodium'), 'unknown sodium is said out loud');
  const over = foodBadges(f, { ...base, na: 500 }, { day: { kcal: 0, na: 2000, caf: 0 } });
  assert.ok(keys(over).includes('risk:sodium-day'));
});

test('calorie and sugar flags', () => {
  const f = { cat: 'Test', name: 'x' };
  const big = foodBadges(f, { kcal: 900, p: 30, c: 90, f: 40, na: 300 }, { target: 1800 });
  assert.ok(keys(big).includes('warn:kcal'));
  const soda = getFood('coke');
  const b = foodBadges(soda, portion(soda, 1, soda.du, 'imperial'), { target: 2000, age: 16 });
  assert.ok(keys(b).includes('warn:sugar'));
  const banana = getFood('banana');
  assert.ok(!keys(foodBadges(banana, portion(banana, 1, banana.du, 'imperial'))).includes('warn:sugar'), 'fruit sugar is not flagged');
  const water = foodBadges({ cat: 'Drinks', name: 'Sprite Zero' }, { kcal: 0, p: 0, c: 0, f: 0, na: 65, caf: 0 });
  assert.ok(keys(water).includes('good:kcal'));
});

test('risk badges sort first', () => {
  const f = { cat: 'Test', name: 'x', tags: ['energy'] };
  const b = foodBadges(f, { kcal: 230, p: 30, c: 54, f: 0, na: 1000, caf: 160, sug: 54 }, { age: 16 });
  const order = { risk: 0, warn: 1, good: 2, info: 3 };
  for (let i = 1; i < b.length; i++) assert.ok(order[b[i - 1].level] <= order[b[i].level]);
});

test('limit status turns orange at 80% and red over 100%', () => {
  assert.equal(limitStatus(1000, SODIUM_LIMIT).level, 'ok');
  assert.equal(limitStatus(1900, SODIUM_LIMIT).level, 'warn');
  assert.equal(limitStatus(2400, SODIUM_LIMIT).level, 'risk');
});

test('scanned foods pick up sodium, caffeine and sugar from Open Food Facts', () => {
  const f = mapOffProduct('0889392000010', {
    product_name: 'Celsius Sparkling Orange', brands: 'Celsius', serving_quantity: 355,
    categories_tags: ['en:beverages', 'en:energy-drinks'],
    nutriments: { 'energy-kcal_100g': 2.8, proteins_100g: 0, carbohydrates_100g: 0.6, fat_100g: 0, sodium_100g: 0, caffeine_100g: 0.0563, sugars_100g: 0 },
  });
  assert.equal(f.x.caf, 56.3);
  assert.equal(f.x.na, 0);
  assert.ok(f.tags.includes('energy'));
  const n = portion(f, 1, f.du, 'imperial');
  assert.equal(n.caf, 200);
  const chips = mapOffProduct('1', { product_name: 'Chips', nutriments: { 'energy-kcal_100g': 536, proteins_100g: 7, carbohydrates_100g: 53, fat_100g: 34, salt_100g: 1.5 } });
  assert.equal(chips.x.na, 600, 'salt converts to sodium');
  assert.equal(chips.tags, undefined);
});

test('school breakfast: weekday rotation, trays and sane numbers', () => {
  assert.equal(BREAKFAST_ITEMS.length, 12);
  assert.equal(breakfastDay('2026-12-07').featured, 'bsd-b-pancake-bites'); // Monday
  assert.equal(breakfastDay('2026-12-10').featured, 'bsd-b-pancake-sausage'); // Thursday
  assert.equal(breakfastDay('2026-12-11').featured, 'bsd-b-french-toast'); // Friday
  assert.equal(breakfastDay('2026-12-12').status, 'weekend');
  assert.equal(breakfastDay('2026-12-23').status, 'break');
  assert.equal(breakfastDay('2027-01-05').guess, true);
  const tray = breakfastTray('bsd-b-turkey-melt');
  assert.deepEqual(tray.map((x) => x.id), ['bsd-b-turkey-melt', 'bsd-milk-1', 'bsd-fruit']);
  for (const x of BREAKFAST_ITEMS) {
    const est = x.n[1] * 4 + x.n[2] * 4 + x.n[3] * 9;
    assert.ok(Math.abs(est - x.n[0]) / x.n[0] < 0.1, `${x.id}: ${x.n[0]} vs ${est}`);
    assert.ok(x.x.na > 0 && x.xApprox, x.id);
    assert.match(x.note, /Estimate/);
    assert.ok(getBreakfastItem(x.id));
  }
});

test('cereal and ice cream are in, with label numbers', async () => {
  const { searchFoods, CATEGORIES } = await import('../../js/foods.js');
  assert.ok(CATEGORIES.includes('Cereal') && CATEGORIES.includes('Ice cream & desserts'));
  const rb = getFood('raisin-bran');
  const n = portion(rb, 1, 'cup', 'imperial');
  assert.ok(Math.abs(n.kcal - 190) <= 2, `Raisin Bran cup ${n.kcal}`); // box: 190 cal, 17 g sugar, 200 mg sodium
  assert.ok(Math.abs(n.sug - 17) <= 0.5);
  assert.ok(Math.abs(n.na - 200) <= 2);
  const halo = getFood('halo-top-vanilla');
  assert.ok(Math.abs(portion(halo, 1, 'pint', 'imperial').kcal - 290) <= 5, 'Halo Top pint is about 290');
  assert.equal(searchFoods('raisin bran')[0].id, 'raisin-bran');
  assert.ok(searchFoods('ice cream').slice(0, 5).every((f) => f.cat === 'Ice cream & desserts'));
  for (const f of FOODS.filter((x) => ['Cereal', 'Ice cream & desserts'].includes(x.cat))) {
    assert.ok(f.x && f.x.na != null && (f.x.sug != null), `${f.id} needs sodium and sugar`);
  }
  const b = foodBadges(rb, n, { target: 2200, age: 16 });
  assert.ok(keys(b).includes('warn:sugar'), 'Raisin Bran is honest about sugar');
});

test('daily sugar counts drinks and cereal but not fruit or plain milk', async () => {
  const { sumEntries } = await import('../../js/calc.js');
  const e = (id, q, u) => { const f = getFood(id); return portion(f, q ?? f.dq, u ?? f.du, 'imperial'); };
  const banana = e('banana'); const milk = e('milk-2', 1, 'cup'); const coke = e('coke'); const fl = e('frosted-flakes', 1, 'cup');
  assert.equal(banana.sug, undefined);
  assert.ok(banana.nsug > 10);
  assert.ok(milk.nsug > 10 && milk.sug === undefined);
  const t = sumEntries([banana, milk, coke, fl]);
  assert.equal(t.sug, Math.round(coke.sug + fl.sug));
});

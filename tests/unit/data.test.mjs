// Guards the food database against typos: wrong macros, missing units, duplicate ids, pork.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, CATEGORIES, searchFoods, getFood } from '../../js/foods.js';
import { CHIPOTLE, MCDONALDS, PANDA, allRestaurantItems } from '../../js/restaurants.js';
import { unitsFor, defaultUnit, portion } from '../../js/units.js';

const atwater = ([kcal, p, c, f]) => p * 4 + c * 4 + f * 9;

test('every food id is unique', () => {
  const ids = [...FOODS.map((f) => f.id), ...allRestaurantItems().map((f) => f.id)];
  assert.equal(new Set(ids).size, ids.length);
});

test('every food has a valid category, numbers and a usable default unit', () => {
  for (const f of FOODS) {
    assert.ok(CATEGORIES.includes(f.cat), `${f.id} category ${f.cat}`);
    assert.equal(f.n.length, 4, f.id);
    assert.ok(f.n.every((x) => Number.isFinite(x) && x >= 0), f.id);
    const du = defaultUnit(f);
    assert.ok(unitsFor(f).some((u) => u.key === du), `${f.id} default unit ${du}`);
    const n = portion(f, f.dq, du);
    assert.ok(n && n.kcal >= 0, `${f.id} default portion`);
  }
});

test('calories roughly match protein/carbs/fat (catches data typos)', () => {
  const all = [...FOODS, ...allRestaurantItems()];
  for (const f of all) {
    const [kcal] = f.n;
    if (kcal < 60) continue; // drinks, lettuce, veg: fiber makes the 4/4/9 math unreliable
    const est = atwater(f.n);
    const diff = Math.abs(est - kcal) / kcal;
    // fiber, sugar alcohols and label rounding explain up to ~22%
    assert.ok(diff < 0.22, `${f.id} "${f.name}": listed ${kcal}, macros say ${Math.round(est)}`);
  }
});

test('no pork anywhere in the built-in lists', () => {
  const words = /\b(pork|bacon|ham|pepperoni|carnitas|sausage|chorizo|prosciutto)\b/i;
  const all = [...FOODS, ...allRestaurantItems()];
  // turkey bacon and chicken sausage are fine; plain bacon or pork sausage is not
  const ok = (n) => n.replace(/no canadian bacon/i, '').replace(/\b(turkey|chicken) (bacon|sausage)\b/gi, '').replace(/turkey bacon/gi, '');
  for (const f of all) assert.ok(!words.test(ok(f.name)), f.name);
});

test('every category has foods, and the meats he eats most are covered', () => {
  for (const c of CATEGORIES) assert.ok(FOODS.some((f) => f.cat === c), c);
  for (const c of ['Chicken', 'Beef', 'Lamb', 'Pizza']) assert.ok(FOODS.filter((f) => f.cat === c).length >= 5, c);
});

test('search finds the obvious things first', () => {
  assert.equal(searchFoods('chicken breast')[0].id, 'chk-breast');
  assert.equal(searchFoods('chicken')[0].id, 'chk-breast');
  assert.equal(searchFoods('egg')[0].id, 'egg');
  assert.ok(searchFoods('rice').slice(0, 3).some((f) => f.id === 'rice-white'), 'cooked rice near the top');
  assert.ok(searchFoods('celsius').some((f) => f.id === 'celsius'));
  assert.ok(searchFoods('diet coke').some((f) => f.id === 'diet-coke'));
  assert.deepEqual(searchFoods('   '), []);
  const pool = [...FOODS, ...allRestaurantItems()];
  assert.ok(searchFoods('big mac', pool).some((f) => f.id === 'mc-bigmac'));
  assert.ok(searchFoods('orange chicken', pool).some((f) => f.id === 'pd-orange'));
  assert.ok(searchFoods('chipotle chicken', pool).some((f) => f.id === 'cp-chicken'));
});

test('pasta types and sauces are in and searchable', () => {
  for (const id of ['tortellini', 'ravioli', 'mac-cheese', 'lasagna', 'marinara', 'alfredo', 'vodka-sauce', 'pesto', 'cfa-sauce', 'canes-sauce']) assert.ok(getFood(id), id);
  assert.equal(getFood('cfa-sauce').n[0], 140);
  assert.ok(searchFoods('chick fil a sauce').some((f) => f.id === 'cfa-sauce'));
  assert.ok(searchFoods('tortellini')[0].id === 'tortellini');
  assert.ok(searchFoods('alfredo').some((f) => f.id === 'alfredo'));
  assert.ok(FOODS.filter((f) => f.cat === 'Pasta').length >= 8);
});

test('restaurant menus have picks and the Chipotle builder is complete', () => {
  assert.ok(MCDONALDS.picks.length >= 3 && PANDA.picks.length >= 3 && CHIPOTLE.picks.length >= 3);
  const stepKeys = CHIPOTLE.steps.map((s) => s.key);
  assert.deepEqual(stepKeys, ['base', 'rice', 'beans', 'protein', 'toppings', 'sides']);
  const lookup = (id) => MCDONALDS.items.find((i) => i.id === id) || PANDA.items.find((i) => i.id === id) || getFood(id);
  for (const p of [...MCDONALDS.picks, ...PANDA.picks]) for (const [id] of p.items) assert.ok(lookup(id), `${p.name}: ${id}`);
});

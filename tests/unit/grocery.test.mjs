import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, searchFoods, getFood } from '../../js/foods.js';
import { GROCERY } from '../../js/foods-grocery.js';
import { STARBUCKS, allRestaurantItems } from '../../js/restaurants.js';
import { PER_SERVING } from '../../js/extras.js';
import { portion } from '../../js/units.js';
import { foodBadges } from '../../js/insights.js';
import { sumEntries } from '../../js/calc.js';

const pool = [...FOODS, ...allRestaurantItems()];

test('over 100 new everyday items plus a Starbucks menu', () => {
  assert.ok(GROCERY.length >= 100, `${GROCERY.length} grocery items`);
  assert.ok(STARBUCKS.items.length >= 30);
  for (const f of GROCERY) {
    assert.ok(f.x && f.x.na != null, `${f.id} needs sodium`);
    assert.ok(getFood(f.id), f.id);
  }
});

test("Dave's Killer Bread matches the bag", () => {
  const d = getFood('dkb-21');
  assert.deepEqual(d.n, [110, 5, 22, 1.5]);
  assert.equal(d.x.na, 170);
  assert.equal(portion(getFood('dkb-21-thin'), 1, 'slice', 'imperial').kcal, 70);
});

test('milks: a cup of each lands where the carton says', () => {
  const cupOf = (id) => portion(getFood(id), 1, 'cup', 'imperial');
  assert.equal(cupOf('oatly-original').kcal, 120);
  assert.equal(cupOf('almond-milk-unsweet').kcal, 30);
  assert.ok(Math.abs(cupOf('soy-milk').kcal - 110) <= 1);
  assert.ok(cupOf('soy-milk').p >= 7.5, 'soy milk has real protein');
  assert.ok(cupOf('milk-skim').nsug > 10 && cupOf('milk-skim').sug === undefined, 'plain milk sugar is natural');
});

test('Starbucks caffeine is tracked and a grande Pike Place flags a teen', () => {
  for (const it of STARBUCKS.items) assert.ok(PER_SERVING[it.id] && PER_SERVING[it.id].na != null, it.id);
  const pike = pool.find((f) => f.id === 'sb-pike');
  const withX = { ...pike, x: PER_SERVING['sb-pike'] };
  const b = foodBadges(withX, portion(withX, 1, 'serving', 'imperial'), { age: 16 });
  assert.equal(b[0].short, 'Too much caffeine');
});

test('frozen fruit sugar is natural, a Naked smoothie is not', () => {
  const fruit = portion(getFood('frozen-mango'), 1, 'cup', 'imperial');
  const naked = portion(getFood('naked-mango'), 1, 'bottle', 'imperial');
  assert.equal(sumEntries([fruit]).sug, 0);
  assert.equal(sumEntries([naked]).sug, 57);
});

test('search finds brand names, with or without the apostrophe', () => {
  assert.ok(searchFoods('daves killer', pool)[0].id.startsWith('dkb-'));
  assert.ok(searchFoods("dave's", pool)[0].id.startsWith('dkb-'));
  assert.equal(searchFoods('chia', pool)[0].id, 'chia');
  assert.equal(searchFoods('pink drink', pool)[0].id, 'sb-pink-drink');
  assert.ok(searchFoods('soy milk', pool).slice(0, 2).some((f) => f.id === 'soy-milk'));
  assert.ok(searchFoods('bread', pool).slice(0, 4).some((f) => f.id === 'bread-white'));
  assert.ok(searchFoods('oat milk', pool).slice(0, 2).some((f) => f.id === 'oatly-original'));
});

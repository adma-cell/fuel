import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEALS, ROTATION, dayPlan, weekPlan, groceryList, menuIndexFor, mealAt, unitLabel } from '../../js/plan.js';
import { getFood } from '../../js/foods.js';
import { unitsFor } from '../../js/units.js';
import { addDays } from '../../js/calc.js';
import { chipotleTotals, CHIPOTLE, rankPicks } from '../../js/restaurants.js';

const START = '2026-12-07'; // a Monday

test('every meal template points at real foods and units', () => {
  for (const [key, m] of Object.entries(MEALS)) {
    for (const it of m.items) {
      const f = getFood(it.id);
      assert.ok(f, `${key}: ${it.id}`);
      assert.ok(unitsFor(f).some((u) => u.key === it.unit), `${key}: ${it.id} unit ${it.unit}`);
    }
  }
  for (const menu of ROTATION) for (const slot of ['breakfast', 'lunch', 'dinner', 'snack']) for (const k of menu[slot]) assert.ok(MEALS[k], k);
});

test('menus alternate weekly or every 2 weeks', () => {
  assert.equal(menuIndexFor(START, START, 1), 0);
  assert.equal(menuIndexFor(addDays(START, 7), START, 1), 1);
  assert.equal(menuIndexFor(addDays(START, 14), START, 1), 0);
  assert.equal(menuIndexFor(addDays(START, 7), START, 2), 0);
  assert.equal(menuIndexFor(addDays(START, 14), START, 2), 1);
  assert.equal(menuIndexFor(addDays(START, -3), START, 1), 0, 'dates before start clamp');
});

test('day plans land near the calorie target across a range of goals', () => {
  for (const target of [1500, 1800, 2100, 2500, 3000]) {
    for (let i = 0; i < 14; i++) {
      const protein = Math.round(Math.min(180 * 0.8, (target * 0.4) / 4));
      const d = dayPlan(addDays(START, i), { target, protein, startDate: START, rotationWeeks: 1 });
      const off = Math.abs(d.total.kcal - target) / target;
      assert.ok(off < 0.12, `target ${target} day ${i}: got ${d.total.kcal} (${d.menu}, scale ${d.scale})`);
    }
  }
});

test('plans hit the protein goal without going way over', () => {
  for (let i = 0; i < 14; i++) {
    const d = dayPlan(addDays(START, i), { target: 2470, protein: 144, startDate: START, rotationWeeks: 1 });
    assert.ok(d.total.p >= 120 && d.total.p <= 210, `day ${i}: protein ${d.total.p}`);
  }
});

test('grocery units read like English', () => {
  assert.equal(unitLabel('cup', 3.5), 'cups');
  assert.equal(unitLabel('cup', 1), 'cup');
  assert.equal(unitLabel('medium potato', 4), 'medium potatoes');
  assert.equal(unitLabel('medium tomato', 2), 'medium tomatoes');
  assert.equal(unitLabel('10 in tortilla', 2), 'tortillas (10 in)');
  assert.equal(unitLabel('container (5.3 oz)', 4), 'containers (5.3 oz)');
  assert.equal(unitLabel('slice (14 in)', 2), 'slices (14 in)');
  assert.equal(unitLabel('oz', 3), 'oz');
  assert.equal(unitLabel('tbsp', 5), 'tbsp');
});

test('week plan covers 7 consecutive days and both menus appear over 2 weeks', () => {
  const w1 = weekPlan(addDays(START, 3), { target: 2000, startDate: START, rotationWeeks: 1 });
  assert.equal(w1.length, 7);
  assert.equal(w1[0].date, START);
  assert.equal(w1[6].date, addDays(START, 6));
  const w2 = weekPlan(addDays(START, 9), { target: 2000, startDate: START, rotationWeeks: 1 });
  assert.notEqual(w1[0].menu, w2[0].menu);
});

test('Chipotle day appears in Menu B and counts as a fixed restaurant meal', () => {
  const week = weekPlan(addDays(START, 7), { target: 2000, startDate: START, rotationWeeks: 1 });
  const chip = week.flatMap((d) => d.meals).filter((m) => m.restaurant);
  assert.ok(chip.length >= 1);
  const t = chipotleTotals(CHIPOTLE.picks[0].sel, CHIPOTLE.picks[0].portions);
  assert.equal(chip[0].kcal, t.kcal, 'double chicken bowl fits a 2000 cal day');
  const low = weekPlan(addDays(START, 7), { target: 1500, startDate: START, rotationWeeks: 1 }).flatMap((d) => d.meals).find((m) => m.restaurant);
  assert.ok(low.kcal <= 510, `low target gets a lighter bowl (${low.kcal})`);
});

test('scaling rounds portions to sensible steps', () => {
  const m = mealAt('l_chicken_rice', 1.37);
  const chicken = m.rows.find((r) => r.id === 'chk-breast');
  assert.equal(chicken.qty % 0.5, 0);
  const rice = m.rows.find((r) => r.id === 'rice-white');
  assert.equal((rice.qty * 4) % 1, 0);
  const eggs = mealAt('b_eggs_toast', 1.3).rows.find((r) => r.id === 'egg');
  assert.equal(eggs.qty % 1, 0, 'whole eggs only');
});

test('grocery list: raw meat weights, dozens of eggs, dry rice, sorted by aisle', () => {
  const week = weekPlan(START, { target: 2200, startDate: START, rotationWeeks: 1 });
  const list = groceryList(week);
  assert.ok(list.length > 10);
  const chicken = list.find((i) => i.id === 'chk-breast');
  assert.match(chicken.amount, /lb raw$/);
  const eggs = list.find((i) => i.id === 'egg');
  assert.match(eggs.amount, /^\d+ eggs \(\d dozen\)$/);
  const rice = list.find((i) => i.id === 'rice-white');
  assert.match(rice.amount, /dry \([\d.]+ cups cooked\)$/);
  const aisles = list.map((i) => i.aisle);
  assert.equal(aisles[0], 'Meat & seafood');
  // aisles are grouped (no aisle reappears after another started)
  const seen = [];
  for (const a of aisles) { if (seen[seen.length - 1] !== a) { assert.ok(!seen.includes(a), `aisle ${a} split`); seen.push(a); } }
  for (const i of list) assert.ok(!/NaN|undefined/.test(i.amount), `${i.id}: ${i.amount}`);
});

test('rankPicks puts fitting, protein-dense picks first', () => {
  const picks = [
    { name: 'big', totals: { kcal: 1200, p: 40 } },
    { name: 'lean', totals: { kcal: 400, p: 45 } },
    { name: 'meh', totals: { kcal: 500, p: 15 } },
  ];
  const r = rankPicks(picks, 600);
  assert.deepEqual(r.map((x) => x.name), ['lean', 'meh', 'big']);
  assert.equal(r[2].fits, false);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bmr, tdee, computeTargets, calorieFloor, maxPace, macroTargets, sumEntries,
  weightTrend, adaptiveTdee, streak, addDays, daysBetween, todayISO,
} from '../../js/calc.js';
import { ftInToCm } from '../../js/units.js';

const male = { sex: 'male', age: 30, heightCm: ftInToCm(5, 10), weightLb: 200, goalLb: 180, activity: 'moderate', pace: 1 };

test('Mifflin-St Jeor matches a hand calculation', () => {
  // 200 lb = 90.718 kg, 5'10" = 177.8 cm
  const expected = 10 * 90.718474 + 6.25 * 177.8 - 5 * 30 + 5;
  assert.ok(Math.abs(bmr(male) - expected) < 0.01);
  const fem = { ...male, sex: 'female' };
  assert.ok(Math.abs(bmr(fem) - (expected - 166)) < 0.01);
});

test('TDEE applies the activity factor', () => {
  assert.ok(Math.abs(tdee(male) - bmr(male) * 1.55) < 0.01);
  assert.ok(Math.abs(tdee({ ...male, activity: 'nope' }) - bmr(male) * 1.2) < 0.01, 'unknown falls back to sedentary');
});

test('1 lb/week deficit is 500 cal/day', () => {
  const t = computeTargets(male, { today: '2026-12-09' });
  const expected = Math.round((tdee(male) - 500) / 10) * 10;
  assert.equal(t.target, expected);
  assert.equal(t.goalMode, 'lose');
  assert.equal(t.pace, 1);
  // 20 lb at 1 lb/wk = 20 weeks = 140 days
  assert.equal(t.weeksToGoal, 20);
  assert.equal(t.goalDate, addDays('2026-12-09', 140));
});

test('pace is capped at 1% of body weight', () => {
  const t = computeTargets({ ...male, weightLb: 150, goalLb: 130, pace: 2 }, { today: '2026-12-09' });
  assert.equal(t.paceCapped, true);
  assert.equal(t.allowedPace, 1.5);
  assert.ok(t.pace <= 1.5);
});

test('calorie floor holds for small, inactive people', () => {
  const small = { sex: 'female', age: 40, heightCm: 152, weightLb: 120, goalLb: 105, activity: 'sedentary', pace: 2 };
  const t = computeTargets(small, { today: '2026-12-09' });
  assert.equal(t.floor, 1200);
  assert.ok(t.target >= 1200);
  assert.equal(t.floored, true);
  assert.ok(t.pace < 1, 'real pace reported after the floor');
});

test('under 18 gets higher floors and a 1 lb/week cap', () => {
  assert.equal(calorieFloor('male', 17), 1800);
  assert.equal(calorieFloor('female', 16), 1500);
  assert.equal(maxPace(250, 17), 1);
  assert.equal(maxPace(250, 30), 2);
  const t = computeTargets({ ...male, age: 17, weightLb: 220, pace: 2 }, { today: '2026-12-09' });
  assert.ok(t.pace <= 1);
  assert.ok(t.target >= 1800);
});

test('at goal weight the app maintains', () => {
  const t = computeTargets({ ...male, goalLb: 200 }, { today: '2026-12-09' });
  assert.equal(t.goalMode, 'maintain');
  assert.equal(t.target, Math.round(tdee(male) / 10) * 10);
  assert.equal(t.goalDate, null);
});

test('gaining is capped at a slow lean pace', () => {
  const t = computeTargets({ ...male, weightLb: 150, goalLb: 170, pace: 2 }, { today: '2026-12-09' });
  assert.equal(t.goalMode, 'gain');
  assert.ok(t.target > tdee({ ...male, weightLb: 150 }));
  assert.ok(t.pace <= 0.5 + 1e-9);
});

test('target drops as current weight drops', () => {
  const a = computeTargets(male, { currentLb: 200 });
  const b = computeTargets(male, { currentLb: 190 });
  assert.ok(b.target < a.target);
});

test('macros add up to the calorie target', () => {
  for (const kcal of [1500, 2000, 2800]) {
    const m = macroTargets(kcal, 180, 200);
    const total = m.protein * 4 + m.carbs * 4 + m.fat * 9;
    assert.ok(Math.abs(total - kcal) < 12, `${kcal}: got ${total}`);
    assert.ok(m.protein * 4 <= kcal * 0.4 + 4);
  }
  assert.equal(macroTargets(2000, 180, 200).protein, 144);
});

test('sumEntries totals and rounds', () => {
  const t = sumEntries([{ kcal: 100, p: 10.4, c: 5.2, f: 1.1 }, { kcal: 250, p: 20.3, c: 0, f: 9.9 }]);
  assert.deepEqual(t, { kcal: 350, p: 31, c: 5, f: 11, na: 0, caf: 0, sug: 0, naMissing: 2 });
});

test('sumEntries adds sodium, caffeine and sugar, and counts items with no sodium', () => {
  const t = sumEntries([{ kcal: 10, p: 0, c: 0, f: 0, na: 0, caf: 200 }, { kcal: 590, p: 25, c: 46, f: 34, na: 1010 }, { kcal: 400, p: 20, c: 40, f: 15 }]);
  assert.equal(t.na, 1010);
  assert.equal(t.caf, 200);
  assert.equal(t.naMissing, 1);
});

test('weight trend fills gaps and smooths', () => {
  const tr = weightTrend([{ date: '2026-01-01', lb: 200 }, { date: '2026-01-04', lb: 196 }]);
  assert.equal(tr.length, 4);
  assert.equal(tr[1].lb, null);
  assert.equal(tr[0].trend, 200);
  assert.ok(tr[3].trend < 200 && tr[3].trend > 196);
});

test('adaptive burn recovers a known true TDEE from clean data', () => {
  // Simulate: true burn 2600, eating 2100 => -500/day => -1 lb/week
  const start = '2026-01-01';
  const weights = [];
  const intake = {};
  for (let i = 0; i <= 28; i++) {
    const d = addDays(start, i);
    intake[d] = 2100;
    weights.push({ date: d, lb: 200 - (i * 500) / 3500 });
  }
  // Trend lags real weight, so recovered value is close but not exact
  const a = adaptiveTdee({ weights, dailyIntake: intake, formulaTdee: 2400, today: addDays(start, 28) });
  assert.ok(a, 'estimate produced');
  assert.ok(a.tdee > 2400 && a.tdee < 2700, `got ${a.tdee}`);
  assert.ok(a.weight > 0.3 && a.weight <= 0.8);
});

test('adaptive needs 14 days and consistent logging', () => {
  const weights = [0, 3, 6, 9].map((i) => ({ date: addDays('2026-01-01', i), lb: 200 }));
  assert.equal(adaptiveTdee({ weights, dailyIntake: {}, formulaTdee: 2400, today: '2026-01-10' }), null);
  const w2 = [0, 5, 10, 15, 20].map((i) => ({ date: addDays('2026-01-01', i), lb: 200 }));
  const sparse = { '2026-01-02': 2000 };
  assert.equal(adaptiveTdee({ weights: w2, dailyIntake: sparse, formulaTdee: 2400, today: '2026-01-21' }), null);
});

test('adaptive estimate is clamped to 25% of the formula', () => {
  const weights = [];
  const intake = {};
  for (let i = 0; i <= 20; i++) {
    const d = addDays('2026-01-01', i);
    intake[d] = 900; // under-logging
    weights.push({ date: d, lb: 200 });
  }
  const a = adaptiveTdee({ weights, dailyIntake: intake, formulaTdee: 2400, today: addDays('2026-01-01', 20) });
  assert.equal(a.tdee, 1800);
});

test('streak counts back from today or yesterday', () => {
  const t = '2026-03-10';
  assert.equal(streak(['2026-03-10', '2026-03-09', '2026-03-08'], t), 3);
  assert.equal(streak(['2026-03-09', '2026-03-08'], t), 2, 'today not logged yet still counts');
  assert.equal(streak(['2026-03-07'], t), 0);
});

test('date helpers survive month, year and DST boundaries', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-08', 1), '2026-03-09'); // US DST start
  assert.equal(addDays('2026-11-01', 1), '2026-11-02'); // US DST end
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
  assert.match(todayISO(), /^\d{4}-\d{2}-\d{2}$/);
});

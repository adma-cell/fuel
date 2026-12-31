import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTargets, goalTooLow, minGoalLb, safeGoalLb } from '../../js/calc.js';
import { ftInToCm } from '../../js/units.js';
import { emptyState, addEntry, lastMeal, repeatMeal, entriesOn } from '../../js/store.js';
import { createStats, eventUrl, openEvents, EVENTS } from '../../js/stats.js';

const h = ftInToCm(5, 6);
const teen = { sex: 'female', age: 15, heightCm: h, weightLb: 140, goalLb: 70, activity: 'light', pace: 1 };

test('5 ft 6 minimum goal is about 114.6 lb', () => assert.ok(Math.abs(minGoalLb(h) - 114.6) < 0.2));
test('unhealthy loss goals are refused, healthy ones are not', () => {
  assert.equal(goalTooLow(teen), true);
  assert.equal(goalTooLow({ ...teen, goalLb: 114 }), true);
  assert.equal(goalTooLow({ ...teen, goalLb: 125 }), false);
});
test('someone light can hold or gain but not lose', () => {
  const light = { ...teen, weightLb: 105 };
  assert.equal(goalTooLow({ ...light, goalLb: 100 }), true);
  assert.equal(goalTooLow({ ...light, goalLb: 105 }), false);
  assert.equal(goalTooLow({ ...light, goalLb: 110 }), false);
  assert.equal(computeTargets({ ...light, goalLb: 100 }).goalMode, 'maintain');
  assert.equal(computeTargets({ ...light, goalLb: 110 }).goalMode, 'gain');
});
test('an old saved goal is raised in the math', () => {
  const t = computeTargets(teen);
  assert.equal(t.goalRaised, true);
  assert.ok(t.goalLb >= 114 && t.goalLb < 115);
  assert.equal(computeTargets(teen, { currentLb: 114.6 }).goalMode, 'maintain');
  assert.equal(safeGoalLb({ ...teen, goalLb: 125 }), 125);
});
test('repeat finds the latest matching meal in the past week and copies it', () => {
  const s = emptyState();
  const base = { name: 'Eggs', ref: null, qty: 2, unit: 'egg', kcal: 140, p: 12, c: 1, f: 10, na: 130 };
  addEntry(s, { ...base, date: '2026-12-01', meal: 'breakfast' });
  assert.equal(lastMeal(s, 'breakfast', '2026-12-10'), null);
  addEntry(s, { ...base, date: '2026-12-08', meal: 'breakfast' });
  addEntry(s, { ...base, date: '2026-12-09', meal: 'lunch' });
  addEntry(s, { ...base, date: '2026-12-11', meal: 'breakfast' });
  const last = lastMeal(s, 'breakfast', '2026-12-10');
  assert.equal(last.date, '2026-12-08');
  repeatMeal(s, last.entries, '2026-12-10');
  const [copy] = entriesOn(s, '2026-12-10');
  assert.equal(copy.na, 130);
  assert.notEqual(copy.id, last.entries[0].id);
});

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const name = (u) => new URL(u).searchParams.get('p');
test('only listed events can be sent, and nothing without a code', async () => {
  assert.equal(eventUrl('', 'active-day'), null);
  assert.equal(eventUrl('abc', 'weight=150'), null);
  for (const e of EVENTS) assert.deepEqual([...new URL(eventUrl('abc', e)).searchParams.keys()], ['p', 'e', 'rnd']);
  const sent = [];
  const s = createStats({ code: '', storage: mem(), send: async (u) => sent.push(u) });
  await s.opened('2026-12-31'); await s.once('first-food'); await s.feedback('feedback-love');
  assert.equal(sent.length, 0);
});
test('counts once a day, then a return after a week, and respects opting out', async () => {
  const sent = [];
  const s = createStats({ code: 'abc', storage: mem(), send: async (u) => sent.push(name(u)) });
  await s.opened('2026-12-01'); await s.opened('2026-12-01');
  assert.deepEqual(sent.splice(0), ['new-phone', 'active-day']);
  await s.opened('2026-12-08');
  assert.deepEqual(sent.splice(0), ['active-day', 'back-after-week']);
  await s.once('first-food'); await s.once('first-food');
  assert.deepEqual(sent.splice(0), ['first-food']);
  s.setOff(true); await s.opened('2026-12-20'); await s.once('setup-done');
  s.forget(); await s.opened('2026-12-21');
  assert.equal(sent.length, 0);
  assert.equal(s.isOff(), true);
});
test('offline opens are retried and privacy signals block counting', async () => {
  let up = false; const sent = []; const storage = mem();
  const send = async (u) => { if (!up) throw new Error('offline'); sent.push(name(u)); };
  const s = createStats({ code: 'abc', storage, send });
  await s.opened('2026-12-01'); up = true; await s.opened('2026-12-01');
  assert.deepEqual(sent, ['new-phone', 'active-day']);
  const b = createStats({ code: 'abc', storage: mem(), send, blocked: () => true });
  await b.opened('2026-12-01');
  assert.equal(sent.length, 2);
  assert.deepEqual(openEvents({ sent: ['new-phone'], day: '2026-12-01', first: '2026-12-01' }, '2026-12-01'), []);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../../js/store.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

test('empty load gives a fresh state', () => {
  const s = store.load(fakeStorage());
  assert.equal(s.profile, null);
  assert.deepEqual(s.entries, []);
  assert.equal(s.settings.units, 'imperial');
});

test('save then load round-trips', () => {
  const st = fakeStorage();
  const s = store.emptyState();
  store.addEntry(s, { date: '2026-12-09', meal: 'lunch', name: 'Rice', ref: 'rice-white', qty: 1, unit: 'cup', kcal: 205.4, p: 4, c: 45, f: 0.4 });
  store.save(s, st);
  const back = store.load(st);
  assert.equal(back.entries.length, 1);
  assert.equal(back.entries[0].kcal, 205);
  assert.equal(back.recents[0].ref, 'rice-white');
});

test('corrupt storage does not crash the app', () => {
  const st = fakeStorage();
  st.setItem(store.KEY, '{not json');
  assert.equal(store.load(st).profile, null);
  st.setItem(store.KEY, JSON.stringify({ entries: 'oops', settings: { units: 'metric' } }));
  const s = store.load(st);
  assert.deepEqual(s.entries, []);
  assert.equal(s.settings.units, 'metric');
  assert.equal(s.settings.waterGoal, 8);
});

test('entries: add, update, remove, by date', () => {
  const s = store.emptyState();
  const a = store.addEntry(s, { date: '2026-12-09', meal: 'lunch', name: 'A', kcal: 100 });
  store.addEntry(s, { date: '2026-12-10', meal: 'lunch', name: 'B', kcal: 200 });
  assert.equal(store.entriesOn(s, '2026-12-09').length, 1);
  store.updateEntry(s, a.id, { kcal: 150.6 });
  assert.equal(store.entriesOn(s, '2026-12-09')[0].kcal, 151);
  assert.deepEqual(store.dailyIntake(s), { '2026-12-09': 151, '2026-12-10': 200 });
  assert.ok(store.removeEntry(s, a.id));
  assert.equal(store.removeEntry(s, 'missing'), null);
  assert.equal(s.entries.length, 1);
});

test('recents dedupe and cap at 30', () => {
  const s = store.emptyState();
  for (let i = 0; i < 40; i++) store.addEntry(s, { date: 'd', meal: 'lunch', name: `F${i}`, ref: `f${i}`, kcal: 1 });
  store.addEntry(s, { date: 'd', meal: 'lunch', name: 'F39', ref: 'f39', kcal: 1 });
  assert.equal(s.recents.length, 30);
  assert.equal(s.recents.filter((r) => r.ref === 'f39').length, 1);
});

test('favorites toggle', () => {
  const s = store.emptyState();
  assert.equal(store.toggleFavorite(s, 'egg'), true);
  assert.equal(store.toggleFavorite(s, 'egg'), false);
  assert.deepEqual(s.favorites, []);
});

test('weights: one per day, sorted, current weight falls back to profile', () => {
  const s = store.emptyState();
  s.profile = { weightLb: 210 };
  assert.equal(store.currentWeight(s), 210);
  store.logWeight(s, '2026-12-09', 205.04);
  store.logWeight(s, '2026-12-01', 207);
  store.logWeight(s, '2026-12-09', 204.5);
  assert.deepEqual(s.weights.map((w) => w.date), ['2026-12-01', '2026-12-09']);
  assert.equal(store.currentWeight(s), 204.5);
  store.removeWeight(s, '2026-12-09');
  assert.equal(store.currentWeight(s), 207);
});

test('custom foods save, replace and delete (and leave no dangling refs)', () => {
  const s = store.emptyState();
  store.saveCustomFood(s, { id: 'c:1', name: 'A' });
  store.saveCustomFood(s, { id: 'c:1', name: 'A2' });
  assert.equal(s.customFoods.length, 1);
  assert.equal(s.customFoods[0].name, 'A2');
  store.toggleFavorite(s, 'c:1');
  store.addEntry(s, { date: 'd', meal: 'lunch', name: 'A2', ref: 'c:1', kcal: 1 });
  store.deleteCustomFood(s, 'c:1');
  assert.equal(s.customFoods.length, 0);
  assert.equal(s.favorites.length, 0);
  assert.equal(s.recents.length, 0);
  assert.equal(s.entries.length, 1, 'logged history is kept');
});

test('water never goes negative', () => {
  const s = store.emptyState();
  assert.equal(store.addWater(s, 'd', 1), 1);
  assert.equal(store.addWater(s, 'd', -5), 0);
});

test('backup export/import round-trip and rejects junk', () => {
  const s = store.emptyState();
  s.profile = { sex: 'male' };
  store.addEntry(s, { date: '2026-12-09', meal: 'lunch', name: 'A', kcal: 100 });
  const res = store.importJSON(store.exportJSON(s));
  assert.equal(res.ok, true);
  assert.equal(res.state.entries.length, 1);
  assert.equal(res.state.profile.sex, 'male');
  assert.equal(store.importJSON('nope').ok, false);
  assert.equal(store.importJSON('{"hello":1}').ok, false);
  assert.equal(store.importJSON(JSON.stringify({ entries: [{ date: 1 }] })).ok, false);
  assert.equal(store.importJSON(JSON.stringify({ entries: [] })).ok, true, 'bare state accepted');
});

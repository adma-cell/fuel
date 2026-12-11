import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCHOOL_ITEMS, SCHOOL_DAYS, schoolDay, trayFor, getSchoolItem, DAILY_SECTIONS, dailyItems } from '../../js/school.js';
import { searchFoods } from '../../js/foods.js';

test('every menu day points at real items and lands on a weekday', () => {
  for (const [date, day] of Object.entries(SCHOOL_DAYS)) {
    for (const id of [...day.main, ...day.sides]) assert.ok(getSchoolItem(id), `${date}: ${id}`);
    assert.equal(schoolDay(date).status, 'menu', date);
  }
  assert.equal(Object.keys(SCHOOL_DAYS).length, 14, 'Dec 1-4, 7-11, 14-18');
});

test('the December menu matches the BSD digital high school menu', () => {
  const name = (d) => SCHOOL_DAYS[d].main.map((id) => getSchoolItem(id).name).join(' | ');
  assert.match(name('2026-12-03'), /Butter chicken with rice \| Butter chickpeas/);
  assert.match(name('2026-12-10'), /Toasted cheese sandwich/);
  assert.match(name('2026-12-17'), /Hot honey crispy chicken croissant/);
  assert.equal(SCHOOL_DAYS['2026-12-18'].main.length, 0, "kitchen's choice");
});

test('weekends, winter break and missing months', () => {
  assert.equal(schoolDay('2026-12-05').status, 'weekend'); // Saturday
  assert.equal(schoolDay('2026-12-22').status, 'break');
  assert.equal(schoolDay('2026-12-22').breakName, 'Winter break');
  assert.equal(schoolDay('2027-01-05').status, 'unknown');
});

test('a tray is entrée + its sides + milk', () => {
  const tray = trayFor(SCHOOL_DAYS['2026-12-08']);
  assert.deepEqual(tray.map((x) => x.id), ['bsd-teriyaki-chicken', 'bsd-milk-1']);
  assert.deepEqual(trayFor(SCHOOL_DAYS['2026-12-14']).map((x) => x.id), ['bsd-pollock', 'bsd-tartar', 'bsd-milk-1']);
  const veg = trayFor(SCHOOL_DAYS['2026-12-07'], 'bsd-veg-alfredo');
  assert.equal(veg[0].id, 'bsd-veg-alfredo');
  const kcal = tray.reduce((a, x) => a + x.n[0], 0);
  assert.ok(kcal >= 450 && kcal <= 900, `school tray ${kcal} cal`);
  assert.deepEqual(trayFor(SCHOOL_DAYS['2026-12-18']), []);
});

test('items cite the official digital menu and their macros roughly add up', () => {
  for (const x of SCHOOL_ITEMS) {
    assert.match(x.note, /Official numbers from the BSD digital menu/, x.id);
    if (x.n[0] < 60) continue;
    const est = x.n[1] * 4 + x.n[2] * 4 + x.n[3] * 9;
    // district numbers include fiber and rounding, so allow a looser band than for our own data
    assert.ok(Math.abs(est - x.n[0]) / x.n[0] < 0.2, `${x.id}: ${x.n[0]} vs ${Math.round(est)}`);
  }
  for (const sec of DAILY_SECTIONS) assert.ok(dailyItems(sec).length >= 2, sec);
});

test('school items show up in search', () => {
  const r = searchFoods('school', SCHOOL_ITEMS);
  assert.ok(r.length > 10);
  assert.ok(searchFoods('butter chicken', SCHOOL_ITEMS).some((x) => x.id === 'bsd-butter-chicken'));
});

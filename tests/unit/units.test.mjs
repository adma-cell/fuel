import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  unitsFor, portion, portionGrams, defaultUnit, defaultQty, parseQty, fmtQty,
  ftInToCm, cmToFtIn, lbToKg, kgToLb, parseWeight, fmtWeight,
} from '../../js/units.js';
import { getFood, FOODS } from '../../js/foods.js';
import { guideHint } from '../../js/units.js';

const chicken = getFood('chk-breast');
const rice = getFood('rice-white');
const egg = getFood('egg');
const celsius = getFood('celsius');

test('4 oz chicken breast = 113.4 g = 187 cal', () => {
  const n = portion(chicken, 4, 'oz');
  assert.equal(n.kcal, 187);
  assert.equal(n.p, 35.2);
  assert.ok(Math.abs(portionGrams(chicken, 4, 'oz') - 113.4) < 0.1);
});

test('grams, ounces and pounds agree', () => {
  const a = portion(chicken, 453.59237, 'g');
  const b = portion(chicken, 1, 'lb');
  const c = portion(chicken, 16, 'oz');
  assert.equal(a.kcal, b.kcal);
  assert.equal(b.kcal, c.kcal);
});

test('1 cup cooked white rice = 205 cal (USDA)', () => {
  assert.equal(portion(rice, 1, 'cup').kcal, 205);
  // tbsp derived from cup
  assert.ok(unitsFor(rice).some((u) => u.key === 'tbsp'));
  assert.equal(portion(rice, 16, 'tbsp').kcal, 205);
});

test('eggs by the piece', () => {
  assert.equal(portion(egg, 2, 'large egg').kcal, 143);
  assert.equal(defaultUnit(egg), 'large egg');
});

test('serving foods: can and fl oz', () => {
  assert.equal(portion(celsius, 2, 'can').kcal, 20);
  assert.equal(portion(celsius, 12, 'fl oz').kcal, 10);
  assert.deepEqual(unitsFor(celsius).map((u) => u.key), ['can', 'fl oz']);
});

test('bad input returns null instead of NaN', () => {
  assert.equal(portion(chicken, NaN, 'oz'), null);
  assert.equal(portion(chicken, -1, 'oz'), null);
  assert.equal(portion(chicken, 1, 'bushel'), null);
  assert.equal(portion(celsius, 1, 'oz'), null, 'cannot weigh a serving-only food');
});

test('metric users default to grams with the same amount', () => {
  assert.equal(defaultUnit(chicken, 'metric'), 'g');
  assert.equal(defaultQty(chicken, 'g', 'metric'), 115); // 4 oz -> 113 g -> nearest 5
  assert.equal(unitsFor(chicken, 'metric').find((u) => u.key === 'g') != null, true);
});

test('parseQty understands fractions and commas', () => {
  assert.equal(parseQty('1/2'), 0.5);
  assert.equal(parseQty('1 1/2'), 1.5);
  assert.equal(parseQty('2,5'), 2.5);
  assert.equal(parseQty('.75'), 0.75);
  assert.ok(Number.isNaN(parseQty('abc')));
  assert.ok(Number.isNaN(parseQty('')));
});

test('fmtQty prints friendly fractions', () => {
  assert.equal(fmtQty(0.5), '½');
  assert.equal(fmtQty(1.25), '1¼');
  assert.equal(fmtQty(2), '2');
  assert.equal(fmtQty(1.4), '1.4');
});

test('height and weight conversions round-trip', () => {
  const cm = ftInToCm(5, 10);
  assert.ok(Math.abs(cm - 177.8) < 0.01);
  assert.deepEqual(cmToFtIn(cm), { ft: 5, inch: 10 });
  assert.ok(Math.abs(kgToLb(lbToKg(185)) - 185) < 1e-9);
  assert.ok(Math.abs(parseWeight('80', 'metric') - 176.37) < 0.01);
  assert.equal(parseWeight('185', 'imperial'), 185);
  assert.equal(parseWeight('', 'imperial'), null);
  assert.equal(fmtWeight(185, 'imperial'), '185.0 lb');
  assert.equal(fmtWeight(176.37, 'metric'), '80.0 kg');
});

test("didn't-measure portions: small < normal < big, with a plain description", () => {
  const pasta = getFood('pasta');
  assert.equal(portion(pasta, 1, 'normal portion').kcal, portion(pasta, 1.5, 'cup').kcal);
  assert.match(guideHint(pasta, 'normal portion'), /1½ cups, a normal plate/);
  assert.equal(portion(getFood('chk-breast'), 1, 'normal portion').kcal, portion(getFood('chk-breast'), 5, 'oz').kcal);
  assert.equal(portion(getFood('rice-white'), 1, 'normal portion').kcal, 205);
  for (const f of FOODS.filter((x) => x.pg)) {
    const [s, n, b] = ['small portion', 'normal portion', 'big portion'].map((k) => portion(f, 1, k).kcal);
    assert.ok(s <= n && n <= b, `${f.id}: ${s} ${n} ${b}`);
    assert.ok(guideHint(f, 'small portion'), f.id);
  }
  assert.ok(FOODS.filter((x) => x.pg).length > 60, 'most weighed foods have sizes');
  assert.equal(getFood('celsius').pg, undefined, 'drinks keep can sizes');
  assert.equal(guideHint(pasta, 'cup'), null);
});

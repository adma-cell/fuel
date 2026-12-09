// Meal plan + grocery list. Pure functions; tested in tests/plan.test.mjs.
import { getFood } from './foods.js';
import { portion, portionGrams } from './units.js';
import { CHIPOTLE, chipotleTotals } from './restaurants.js';
import { addDays, daysBetween } from './calc.js';

// it(foodId, qty, unit, fixed?) -> fixed items never scale (sauces, single servings)
const it = (id, qty, unit, fixed = false) => ({ id, qty, unit, fixed });

export const MEALS = {
  // ---- breakfasts ----
  b_eggs_toast: { name: 'Eggs and toast', slot: 'breakfast', items: [it('egg', 3, 'large egg'), it('bread-ww', 2, 'slice'), it('banana', 1, 'medium banana', true)] },
  b_yogurt: { name: 'Greek yogurt bowl', slot: 'breakfast', items: [it('greek-yogurt', 1, 'container (5.3 oz)'), it('blueberries', 1, 'cup'), it('almonds', 0.5, 'oz'), it('honey', 1, 'tbsp', true)] },
  b_oats: { name: 'Protein oats', slot: 'breakfast', items: [it('oats', 0.5, 'cup'), it('whey', 1, 'scoop'), it('banana', 1, 'medium banana', true), it('pb', 1, 'tbsp', true)] },
  b_wrap: { name: 'Egg white breakfast wrap', slot: 'breakfast', items: [it('egg', 2, 'large egg'), it('egg-white', 3, 'large egg white'), it('tortilla-flour', 1, '8 in tortilla', true), it('cheddar', 1, 'slice', true), it('salsa', 2, 'tbsp', true)] },
  b_shake: { name: 'Shake and banana (on the go)', slot: 'breakfast', items: [it('premier', 1, 'bottle', true), it('banana', 1, 'medium banana', true), it('almonds', 0.5, 'oz')] },
  b_bagel: { name: 'Bagel with eggs', slot: 'breakfast', items: [it('bagel', 1, 'medium bagel', true), it('egg', 2, 'large egg'), it('egg-white', 2, 'large egg white')] },

  // ---- lunches ----
  l_chicken_rice: { name: 'Chicken rice bowl', slot: 'lunch', items: [it('chk-breast', 5, 'oz'), it('rice-white', 1, 'cup'), it('broccoli', 1, 'cup'), it('teriyaki', 1, 'tbsp', true)] },
  l_turkey_wrap: { name: 'Turkey wrap', slot: 'lunch', items: [it('tortilla-flour', 1, '10 in tortilla', true), it('turkey-deli', 5, 'oz'), it('cheddar', 1, 'slice', true), it('romaine', 1, 'cup', true), it('tomato', 0.5, 'medium tomato', true), it('carrots', 1, 'medium carrot', true)] },
  l_beef_tacos: { name: 'Lean beef tacos', slot: 'lunch', items: [it('beef-93', 5, 'oz'), it('tortilla-corn', 3, 'tortilla'), it('salsa', 3, 'tbsp', true), it('romaine', 1, 'cup', true), it('cheddar', 1, 'slice', true)] },
  l_tuna_bowl: { name: 'Tuna rice bowl', slot: 'lunch', items: [it('tuna-can', 1, 'can'), it('rice-white', 1, 'cup'), it('cucumber', 1, 'cup', true), it('avocado', 0.25, 'avocado', true)] },
  l_chicken_salad: { name: 'Big chicken salad', slot: 'lunch', items: [it('chk-grilled-strips', 5, 'oz'), it('salad-mix', 3, 'cup', true), it('tomato', 1, 'medium tomato', true), it('cucumber', 1, 'cup', true), it('ranch', 1, 'tbsp', true), it('pita', 1, 'pita (6.5 in)')] },
  l_lamb_bowl: { name: 'Lamb and rice plate', slot: 'lunch', items: [it('lamb-leg-lean', 5, 'oz'), it('rice-basmati', 1, 'cup'), it('cucumber', 1, 'cup', true), it('tomato', 1, 'medium tomato', true), it('hummus', 2, 'tbsp', true)] },
  l_chipotle: { name: 'Chipotle lunch', slot: 'lunch', chipotle: 'auto', items: [] },

  // ---- dinners ----
  d_steak: { name: 'Sirloin, potato and asparagus', slot: 'dinner', items: [it('beef-sirloin', 6, 'oz'), it('potato', 1, 'medium potato'), it('asparagus', 8, 'spear', true), it('butter', 0.5, 'tbsp', true)] },
  d_salmon: { name: 'Salmon, rice and green beans', slot: 'dinner', items: [it('salmon', 5, 'oz'), it('rice-white', 1, 'cup'), it('green-beans', 1, 'cup', true)] },
  d_thighs: { name: 'Chicken thighs, sweet potato, broccoli', slot: 'dinner', items: [it('chk-thigh', 6, 'oz'), it('sweet-potato', 1, 'medium potato'), it('broccoli', 1, 'cup', true)] },
  d_beef_bowl: { name: 'Beef and peppers rice bowl', slot: 'dinner', items: [it('beef-90', 5, 'oz'), it('rice-jasmine', 1, 'cup'), it('bell-pepper', 1, 'medium pepper', true), it('onion', 0.5, 'medium onion', true)] },
  d_lamb_chops: { name: 'Lamb chops, quinoa, zucchini', slot: 'dinner', items: [it('lamb-chop', 2, 'chop'), it('quinoa', 1, 'cup'), it('zucchini', 1, 'cup', true)] },
  d_chicken_pasta: { name: 'Chicken pasta with spinach', slot: 'dinner', items: [it('chk-breast', 5, 'oz'), it('pasta', 1.5, 'cup'), it('spinach', 2, 'cup', true), it('olive-oil', 1, 'tbsp', true), it('mozz', 1, 'string cheese', true)] },
  d_shrimp: { name: 'Shrimp stir fry', slot: 'dinner', items: [it('shrimp', 6, 'oz'), it('stir-fry-veg', 2, 'cup', true), it('rice-white', 1, 'cup'), it('teriyaki', 1, 'tbsp', true)] },
  d_pizza: { name: 'Pizza night (2 slices + salad)', slot: 'dinner', items: [it('pizza-chicken', 2, 'slice (14 in)'), it('salad-mix', 2, 'cup', true), it('ranch', 1, 'tbsp', true)] },

  // ---- snacks ----
  s_apple_pb: { name: 'Apple and peanut butter', slot: 'snack', items: [it('apple', 1, 'medium apple', true), it('pb', 1, 'tbsp')] },
  s_core: { name: 'Core Power shake', slot: 'snack', items: [it('core-power', 1, 'bottle', true)] },
  s_jerky: { name: 'Jerky and string cheese', slot: 'snack', items: [it('beef-jerky', 1, 'oz'), it('mozz', 1, 'string cheese', true)] },
  s_cottage: { name: 'Cottage cheese and pineapple', slot: 'snack', items: [it('cottage', 0.5, 'cup'), it('pineapple', 0.5, 'cup', true)] },
  s_bar: { name: 'Protein bar', slot: 'snack', items: [it('protein-bar', 1, 'bar', true)] },
  s_eggs_carrots: { name: 'Hard boiled eggs and carrots', slot: 'snack', items: [it('egg', 2, 'large egg'), it('carrots', 2, 'medium carrot', true)] },
};

/** Two rotating menus. Set A and set B alternate every 1 or 2 weeks. */
export const ROTATION = [
  {
    name: 'Menu A',
    breakfast: ['b_eggs_toast', 'b_yogurt', 'b_oats'],
    lunch: ['l_chicken_rice', 'l_turkey_wrap', 'l_beef_tacos', 'l_tuna_bowl'],
    dinner: ['d_steak', 'd_salmon', 'd_thighs', 'd_beef_bowl'],
    snack: ['s_apple_pb', 's_core', 's_jerky'],
  },
  {
    name: 'Menu B',
    breakfast: ['b_wrap', 'b_shake', 'b_bagel'],
    lunch: ['l_chicken_salad', 'l_lamb_bowl', 'l_chipotle', 'l_chicken_rice'],
    dinner: ['d_lamb_chops', 'd_chicken_pasta', 'd_shrimp', 'd_pizza'],
    snack: ['s_cottage', 's_bar', 's_eggs_carrots'],
  },
];

const STEP = { oz: 0.5, g: 5, cup: 0.25, tbsp: 0.5, scoop: 0.5 };
function roundQty(qty, unit) {
  const step = STEP[unit] || 1; // pieces (eggs, slices, chops) round to whole
  return Math.max(step, Math.round(qty / step) * step);
}

/** Healthy Chipotle bowl that fits about a third of the day, most protein first. */
export function chipotlePickFor(target) {
  const scored = CHIPOTLE.picks.map((p, i) => ({ i, t: chipotleTotals(p.sel, p.portions) }));
  const fits = scored.filter((x) => x.t.kcal <= target * 0.34).sort((a, b) => b.t.p - a.t.p);
  if (fits.length) return fits[0].i;
  return scored.sort((a, b) => a.t.kcal - b.t.kcal)[0].i;
}

const PROTEIN_CATS = new Set(['Chicken', 'Beef', 'Lamb', 'Seafood & other protein']);
const PROTEIN_IDS = new Set(['egg', 'egg-white', 'whey', 'greek-yogurt', 'cottage']);
export const isProteinItem = (food) => PROTEIN_CATS.has(food.cat) || PROTEIN_IDS.has(food.id);

/**
 * Totals + item rows for one meal.
 * scale = multiplier for carbs/sides, pScale = multiplier for protein foods (defaults to scale).
 * Also reports the split so the day planner can solve for both scales.
 */
export function mealAt(key, scale = 1, pScale = scale, target = 2200) {
  const meal = MEALS[key];
  if (meal.chipotle != null) {
    const pick = CHIPOTLE.picks[meal.chipotle === 'auto' ? chipotlePickFor(target) : meal.chipotle];
    const t = chipotleTotals(pick.sel, pick.portions);
    return { key, name: `Chipotle: ${pick.name.charAt(0).toLowerCase()}${pick.name.slice(1)}`, slot: meal.slot, restaurant: true, fixedKcal: t.kcal, fixedP: t.p, protKcal: 0, protP: 0, otherKcal: 0, rows: [{ name: pick.name, qtyText: '1 bowl', kcal: t.kcal }], ...t };
  }
  const rows = [];
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  let fixedKcal = 0, fixedP = 0, protKcal = 0, protP = 0, otherKcal = 0;
  for (const item of meal.items) {
    const food = getFood(item.id);
    const isP = isProteinItem(food);
    const qty = item.fixed ? item.qty : roundQty(item.qty * (isP ? pScale : scale), item.unit);
    const n = portion(food, qty, item.unit, 'imperial');
    rows.push({ id: item.id, name: food.name, qty, unit: item.unit, ...n });
    t.kcal += n.kcal; t.p += n.p; t.c += n.c; t.f += n.f;
    if (item.fixed) { fixedKcal += n.kcal; fixedP += n.p; } else if (isP) { protKcal += n.kcal; protP += n.p; } else { otherKcal += n.kcal; fixedP += n.p; }
  }
  return { key, name: meal.name, slot: meal.slot, fixedKcal, fixedP, protKcal, protP, otherKcal, rows, kcal: Math.round(t.kcal), p: Math.round(t.p), c: Math.round(t.c), f: Math.round(t.f) };
}

/** Which menu (0 = A, 1 = B) is active on a date. */
export function menuIndexFor(date, startDate, rotationWeeks = 1) {
  const days = Math.max(0, daysBetween(startDate, date));
  const week = Math.floor(days / 7);
  return Math.floor(week / rotationWeeks) % ROTATION.length;
}

/**
 * Plan for one day, scaled to the calorie target.
 * Restaurant meals are fixed; home meals scale to make up the difference.
 */
export function dayPlan(date, { target, protein = null, startDate, rotationWeeks = 1 }) {
  const menuIdx = menuIndexFor(date, startDate, rotationWeeks);
  const menu = ROTATION[menuIdx];
  const d = Math.max(0, daysBetween(startDate, date)) % 7;
  const keys = {
    breakfast: menu.breakfast[d % menu.breakfast.length],
    lunch: menu.lunch[(d + 1) % menu.lunch.length],
    dinner: menu.dinner[d % menu.dinner.length],
    snack: menu.snack[d % menu.snack.length],
  };
  // Snacks fill the gap: none on low targets, one normally, two on big days
  const sumOf = (ms, k) => ms.reduce((a, m) => a + m[k], 0);
  const base = ['breakfast', 'lunch', 'dinner'].map((s) => mealAt(keys[s], 1, 1, target));
  const baseTotal = sumOf(base, 'kcal');
  const baseFixed = sumOf(base, 'fixedKcal');
  const scalable = baseTotal - baseFixed;
  const MAX = 2.2;
  const snackPool = [keys.snack, menu.snack[(d + 1) % menu.snack.length]];
  const snacks = [];
  if (target - baseTotal > 120 || target > 2000) snacks.push(mealAt(snackPool[0]));
  if (scalable > 0 && (target - baseFixed - sumOf(snacks, 'kcal')) / scalable > 1.8) snacks.push(mealAt(snackPool[1]));

  const fixed = baseFixed + sumOf(snacks, 'kcal');
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  // Overall scale if everything grew together
  let scale = scalable > 0 ? clamp((target - fixed) / scalable, 0.5, MAX) : 1;
  // Protein foods aim for the protein goal (+15%), the rest makes up the calories
  let pScale = scale;
  const protKcal = sumOf(base, 'protKcal');
  const protP = sumOf(base, 'protP');
  const otherKcal = sumOf(base, 'otherKcal');
  if (protein && protP > 0 && otherKcal > 0) {
    const otherP = sumOf(base, 'fixedP') + sumOf(snacks, 'p');
    pScale = clamp((protein * 1.15 - otherP) / protP, 0.6, Math.max(1, scale));
    const wantOther = (target - fixed - protKcal * pScale) / otherKcal;
    scale = clamp(wantOther, 0.5, 2.5);
    // Carbs maxed out (big appetite days): let protein portions take the rest
    if (wantOther > 2.5 && protKcal > 0) pScale = clamp((target - fixed - otherKcal * scale) / protKcal, pScale, MAX);
  }
  const build = (sc) => ['breakfast', 'lunch', 'dinner'].map((s) => mealAt(keys[s], sc, pScale, target));
  const dayTotal = (ms) => sumOf(ms, 'kcal') + sumOf(snacks, 'kcal');
  let meals = build(scale);
  // Portions round to real-world steps, so correct once for the rounding drift
  const otherNow = sumOf(meals, 'otherKcal');
  if (otherNow > 0) {
    const need = target - dayTotal(meals);
    const better = clamp(scale * (1 + need / otherNow), 0.5, 2.75);
    const alt = build(better);
    if (Math.abs(dayTotal(alt) - target) < Math.abs(dayTotal(meals) - target)) { meals = alt; scale = better; }
  }
  meals.push(...snacks);
  const total = meals.reduce((a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }), { kcal: 0, p: 0, c: 0, f: 0 });
  return { date, menu: menu.name, menuIdx, scale: Math.round(scale * 100) / 100, pScale: Math.round(pScale * 100) / 100, meals, total };
}

/** Seven days starting at the start of the plan week containing `date`. */
export function weekPlan(date, opts) {
  const offset = Math.max(0, daysBetween(opts.startDate, date)) % 7;
  const weekStart = addDays(date, -offset);
  return Array.from({ length: 7 }, (_, i) => dayPlan(addDays(weekStart, i), opts));
}

// ---------------- grocery list ----------------
const AISLE = {
  Chicken: 'Meat & seafood', Beef: 'Meat & seafood', Lamb: 'Meat & seafood', 'Seafood & other protein': 'Meat & seafood',
  'Eggs & dairy': 'Dairy & eggs', 'Rice, grains & bread': 'Grains & bread', Pizza: 'Frozen & ready', Vegetables: 'Produce', Fruit: 'Produce',
  Pasta: 'Grains & bread', 'Snacks & nuts': 'Pantry & snacks', 'Sauces & dressings': 'Pantry & snacks', Drinks: 'Drinks',
};
// Cooked weight -> what to buy. Meats lose about 25% of weight when cooked.
const RAW_FACTOR = { Chicken: 1.33, Beef: 1.33, Lamb: 1.33, 'Seafood & other protein': 1.25 };
const NO_RAW = new Set(['beef-roast', 'beef-jerky', 'turkey-deli', 'tuna-can', 'chk-grilled-strips', 'chk-rotis']);
const DRY = { 'rice-white': 2.9, 'rice-brown': 2.6, 'rice-jasmine': 2.9, 'rice-basmati': 2.9, quinoa: 2.7, pasta: 2.25 };

export function groceryList(days) {
  const acc = new Map();
  for (const day of days) {
    for (const meal of day.meals) {
      if (meal.restaurant) continue;
      for (const row of meal.rows) {
        const food = getFood(row.id);
        const cur = acc.get(row.id) || { food, grams: 0, byUnit: {} };
        const grams = portionGrams(food, row.qty, row.unit, 'imperial');
        if (grams != null) cur.grams += grams;
        cur.byUnit[row.unit] = (cur.byUnit[row.unit] || 0) + row.qty;
        acc.set(row.id, cur);
      }
    }
  }
  const items = [];
  for (const [id, { food, grams, byUnit }] of acc) {
    items.push({ id, name: food.name, aisle: AISLE[food.cat] || 'Other', amount: shoppingAmount(id, food, grams, byUnit) });
  }
  const order = ['Meat & seafood', 'Produce', 'Dairy & eggs', 'Grains & bread', 'Frozen & ready', 'Pantry & snacks', 'Drinks', 'Other'];
  items.sort((a, b) => order.indexOf(a.aisle) - order.indexOf(b.aisle) || a.name.localeCompare(b.name));
  return items;
}

function shoppingAmount(id, food, grams, byUnit) {
  const lb = (g) => {
    const v = g / 453.59;
    return v < 0.25 ? `${Math.max(1, Math.round(g / 28.35))} oz` : `${(Math.ceil(v * 4) / 4).toFixed(2).replace(/\.?0+$/, '')} lb`;
  };
  if (id === 'egg') {
    const n = Math.ceil(byUnit['large egg'] || 0);
    return `${n} eggs (${Math.ceil(n / 12)} dozen)`;
  }
  if (id === 'egg-white') {
    const n = Math.ceil(byUnit['large egg white'] || 0);
    const cups = (n * 33) / 243;
    return `${n} egg whites (about ${Math.ceil(cups * 4) / 4} cup carton)`;
  }
  if (DRY[id]) {
    const cookedCups = Object.values(byUnit).reduce((a, b) => a + b, 0);
    return `${lb(grams / DRY[id])} dry (${Math.round(cookedCups * 4) / 4} cups cooked)`;
  }
  if (RAW_FACTOR[food.cat] && !NO_RAW.has(id) && food.g) {
    return `${lb(grams * RAW_FACTOR[food.cat])} raw`;
  }
  if (id === 'tuna-can') return `${Math.ceil(byUnit.can || 0)} cans`;
  // Count-based units: "3 medium apples", "1½ cups", "2 tortillas (10 in)"
  const parts = Object.entries(byUnit).map(([unit, qty]) => {
    const q = Math.round(qty * 4) / 4;
    return `${fmtAmount(q)} ${unitLabel(unit, q)}`;
  });
  return parts.join(' + ');
}

const NO_PLURAL = new Set(['oz', 'lb', 'g', 'kg', 'tbsp', 'tsp', 'fl oz']);
function pluralWord(w) {
  if (/(ch|sh|s|x)$/.test(w)) return w + 'es';
  if (/[^aeiou]o$/.test(w)) return w + 'es'; // potato -> potatoes, tomato -> tomatoes
  return w + 's';
}
/** "10 in tortilla" -> "tortillas (10 in)", "container (5.3 oz)" -> "containers (5.3 oz)". */
export function unitLabel(unit, q) {
  let head = unit;
  let tail = '';
  const paren = unit.match(/^(.*?)\s*(\(.*\))$/);
  if (paren) { head = paren[1]; tail = ` ${paren[2]}`; }
  const sizeFirst = head.match(/^(\d+(?:\.\d+)? ?in) (.+)$/);
  if (sizeFirst) { head = sizeFirst[2]; tail = ` (${sizeFirst[1]})${tail}`; }
  if (q > 1 && !NO_PLURAL.has(head)) {
    const words = head.split(' ');
    words[words.length - 1] = pluralWord(words[words.length - 1]);
    head = words.join(' ');
  }
  return head + tail;
}
function fmtAmount(q) {
  const whole = Math.floor(q);
  const frac = q - whole;
  const sym = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[frac] || '';
  return sym ? `${whole || ''}${sym}` : String(q);
}

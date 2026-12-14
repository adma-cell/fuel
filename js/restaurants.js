import { PER_SERVING } from './extras.js';
// Restaurant menus. Values from each chain's published US nutrition info (checked Dec 2026).
// Restaurant portions vary, so treat these as close estimates. No pork items.
// n = [kcal, protein, carbs, fat] per item.

const I = (id, name, section, n, note = '') => ({ id, name, section, n, note, u: { serving: 1 }, du: 'serving', dq: 1, g: false });

// ---------------- Chipotle (bowl builder) ----------------
export const CHIPOTLE = {
  id: 'chipotle',
  name: 'Chipotle',
  steps: [
    {
      key: 'base', title: 'Base', pick: 'one',
      options: [
        I('cp-bowl', 'Bowl', 'Base', [0, 0, 0, 0]),
        I('cp-salad', 'Salad (supergreens)', 'Base', [15, 1, 3, 0]),
        I('cp-burrito', 'Burrito (flour tortilla)', 'Base', [320, 8, 50, 9]),
        I('cp-tacos', '3 soft flour tacos', 'Base', [255, 6, 39, 7.5]),
      ],
    },
    {
      key: 'rice', title: 'Rice', pick: 'one', portions: true,
      options: [
        I('cp-none-rice', 'No rice', 'Rice', [0, 0, 0, 0]),
        I('cp-white-rice', 'Cilantro-lime white rice', 'Rice', [210, 4, 40, 4]),
        I('cp-brown-rice', 'Cilantro-lime brown rice', 'Rice', [210, 4, 36, 6]),
      ],
    },
    {
      key: 'beans', title: 'Beans', pick: 'one', portions: true,
      options: [
        I('cp-none-beans', 'No beans', 'Beans', [0, 0, 0, 0]),
        I('cp-black-beans', 'Black beans', 'Beans', [130, 8, 22, 1.5]),
        I('cp-pinto-beans', 'Pinto beans', 'Beans', [130, 8, 21, 1.5]),
      ],
    },
    {
      key: 'protein', title: 'Protein', pick: 'one', portions: true, double: true,
      options: [
        I('cp-chicken', 'Chicken', 'Protein', [180, 32, 0, 7], 'Best protein per calorie'),
        I('cp-steak', 'Steak', 'Protein', [150, 21, 1, 6]),
        I('cp-barbacoa', 'Barbacoa (beef)', 'Protein', [170, 24, 2, 7]),
        I('cp-al-pastor', 'Chicken al pastor', 'Protein', [200, 23, 4, 11]),
        I('cp-sofritas', 'Sofritas (tofu)', 'Protein', [150, 8, 9, 10]),
        I('cp-veggie', 'Veggie (no meat)', 'Protein', [0, 0, 0, 0]),
      ],
    },
    {
      key: 'toppings', title: 'Toppings', pick: 'many', portions: true,
      options: [
        I('cp-fajita', 'Fajita veggies', 'Toppings', [20, 1, 5, 0]),
        I('cp-pico', 'Fresh tomato salsa', 'Toppings', [25, 0, 4, 0]),
        I('cp-corn', 'Roasted chili-corn salsa', 'Toppings', [80, 3, 16, 1.5]),
        I('cp-green', 'Tomatillo green-chili salsa', 'Toppings', [15, 0, 4, 0]),
        I('cp-red', 'Tomatillo red-chili salsa', 'Toppings', [30, 0, 4, 1]),
        I('cp-lettuce', 'Romaine lettuce', 'Toppings', [5, 0, 1, 0]),
        I('cp-cheese', 'Cheese', 'Toppings', [110, 6, 1, 8]),
        I('cp-sour', 'Sour cream', 'Toppings', [110, 2, 2, 9]),
        I('cp-guac', 'Guacamole', 'Toppings', [230, 2, 8, 22]),
        I('cp-queso', 'Queso blanco', 'Toppings', [120, 5, 4, 9]),
      ],
    },
    {
      key: 'sides', title: 'Sides', pick: 'many',
      options: [
        I('cp-chips', 'Chips', 'Sides', [540, 7, 73, 25]),
        I('cp-chips-guac', 'Chips and guacamole', 'Sides', [770, 9, 81, 47]),
        I('cp-vinaigrette', 'Chipotle-honey vinaigrette', 'Sides', [220, 1, 18, 16]),
      ],
    },
  ],
  // Pre-built healthy bowls. sel: stepKey -> optionId or [ids]; portions: id -> 0.5 | 1 | 2
  picks: [
    {
      name: 'Lean double-chicken bowl', why: 'About 70 g protein, rice kept to half',
      sel: { base: 'cp-bowl', rice: 'cp-white-rice', beans: 'cp-black-beans', protein: 'cp-chicken', toppings: ['cp-fajita', 'cp-pico', 'cp-lettuce', 'cp-green'] },
      portions: { 'cp-white-rice': 0.5, 'cp-chicken': 2 },
    },
    {
      name: 'Classic chicken bowl', why: 'The normal order, still fits most days',
      sel: { base: 'cp-bowl', rice: 'cp-white-rice', beans: 'cp-black-beans', protein: 'cp-chicken', toppings: ['cp-pico', 'cp-cheese', 'cp-lettuce'] },
      portions: {},
    },
    {
      name: 'Steak salad, no rice', why: 'Lowest calories, still filling',
      sel: { base: 'cp-salad', rice: 'cp-none-rice', beans: 'cp-black-beans', protein: 'cp-steak', toppings: ['cp-fajita', 'cp-pico', 'cp-green'] },
      portions: {},
    },
    {
      name: 'Barbacoa bowl, light', why: 'Beef with half rice and fajita veggies',
      sel: { base: 'cp-bowl', rice: 'cp-brown-rice', beans: 'cp-pinto-beans', protein: 'cp-barbacoa', toppings: ['cp-fajita', 'cp-red', 'cp-lettuce'] },
      portions: { 'cp-brown-rice': 0.5 },
    },
    {
      name: 'Chicken + guac bowl, no rice', why: 'If you want guac, drop the rice to pay for it',
      sel: { base: 'cp-bowl', rice: 'cp-none-rice', beans: 'cp-black-beans', protein: 'cp-chicken', toppings: ['cp-fajita', 'cp-pico', 'cp-guac', 'cp-lettuce'] },
      portions: {},
    },
  ],
};

/** Totals for a Chipotle selection. */
export function chipotleTotals(sel, portions = {}) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, na: 0 };
  const parts = [];
  for (const step of CHIPOTLE.steps) {
    const chosen = sel[step.key];
    const ids = Array.isArray(chosen) ? chosen : chosen ? [chosen] : [];
    for (const id of ids) {
      const opt = step.options.find((o) => o.id === id);
      if (!opt) continue;
      const m = portions[id] ?? 1;
      t.kcal += opt.n[0] * m;
      t.p += opt.n[1] * m;
      t.c += opt.n[2] * m;
      t.f += opt.n[3] * m;
      t.na += (PER_SERVING[id]?.na || 0) * m;
      if (opt.n[0] > 0 || step.key === 'base') {
        const label = m === 2 ? `double ${opt.name.toLowerCase()}` : m === 0.5 ? `light ${opt.name.toLowerCase()}` : opt.name.toLowerCase();
        parts.push({ step: step.key, label });
      }
    }
  }
  const round = (x) => Math.round(x);
  return { kcal: round(t.kcal), p: round(t.p), c: round(t.c), f: round(t.f), na: Math.round(t.na), parts };
}

export function chipotleName(sel, portions) {
  const { parts } = chipotleTotals(sel, portions);
  const base = parts.find((p) => p.step === 'base');
  const protein = parts.find((p) => p.step === 'protein');
  const head = `Chipotle ${base ? base.label : 'bowl'}`;
  return protein ? `${head}: ${protein.label}` : head;
}

// ---------------- McDonald's ----------------
export const MCDONALDS = {
  id: 'mcdonalds',
  name: "McDonald's",
  items: [
    I('mc-mcdouble', 'McDouble', 'Burgers', [390, 22, 32, 20]),
    I('mc-hamburger', 'Hamburger', 'Burgers', [250, 12, 31, 9]),
    I('mc-cheeseburger', 'Cheeseburger', 'Burgers', [300, 15, 32, 13]),
    I('mc-double-cheese', 'Double Cheeseburger', 'Burgers', [440, 25, 34, 23]),
    I('mc-bigmac', 'Big Mac', 'Burgers', [580, 25, 45, 34]),
    I('mc-qpc', 'Quarter Pounder with Cheese', 'Burgers', [520, 30, 42, 26]),
    I('mc-dqpc', 'Double Quarter Pounder with Cheese', 'Burgers', [740, 48, 43, 42]),
    I('mc-nug-6', '6 pc Chicken McNuggets', 'Chicken & fish', [250, 14, 15, 15]),
    I('mc-nug-10', '10 pc Chicken McNuggets', 'Chicken & fish', [410, 23, 26, 24]),
    I('mc-mcchicken', 'McChicken', 'Chicken & fish', [390, 14, 38, 21]),
    I('mc-crispy', 'McCrispy', 'Chicken & fish', [470, 26, 45, 20]),
    I('mc-fof', 'Filet-O-Fish', 'Chicken & fish', [390, 16, 38, 19]),
    I('mc-egg-mcmuffin', 'Egg McMuffin, no Canadian bacon', 'Breakfast', [270, 12, 29, 12], 'Ask for no Canadian bacon. Regular is 310 cal'),
    I('mc-hashbrown', 'Hash Browns', 'Breakfast', [140, 1, 16, 8]),
    I('mc-hotcakes', 'Hotcakes (no syrup or butter)', 'Breakfast', [320, 8, 55, 8]),
    I('mc-fries-s', 'Small Fries', 'Sides', [230, 3, 29, 11]),
    I('mc-fries-m', 'Medium Fries', 'Sides', [320, 4, 43, 15]),
    I('mc-fries-l', 'Large Fries', 'Sides', [480, 6, 65, 23]),
    I('mc-apple', 'Apple Slices', 'Sides', [15, 0, 4, 0]),
    I('mc-coke-m', 'Medium Coca-Cola', 'Drinks', [210, 0, 58, 0]),
    I('mc-dietcoke-m', 'Medium Diet Coke', 'Drinks', [0, 0, 0, 0]),
    I('mc-mcflurry', 'McFlurry with Oreo (regular)', 'Desserts', [510, 12, 80, 16]),
    I('mc-cone', 'Vanilla Cone', 'Desserts', [200, 5, 33, 5]),
  ],
  picks: [
    { name: 'Two McDoubles, no fries', why: '44 g protein, cheapest protein on the menu', items: [['mc-mcdouble', 2], ['mc-dietcoke-m', 1]] },
    { name: 'Quarter Pounder + apple slices', why: '30 g protein, skip the fries', items: [['mc-qpc', 1], ['mc-apple', 1], ['mc-dietcoke-m', 1]] },
    { name: '10 pc McNuggets + small fries', why: 'If you want fries, go small', items: [['mc-nug-10', 1], ['mc-fries-s', 1], ['mc-dietcoke-m', 1]] },
    { name: 'Two Egg McMuffins (no bacon)', why: 'Best breakfast on the menu for protein', items: [['mc-egg-mcmuffin', 2]] },
  ],
};

// ---------------- Panda Express ----------------
export const PANDA = {
  id: 'panda',
  name: 'Panda Express',
  items: [
    I('pd-super-greens', 'Super Greens (side)', 'Sides', [130, 9, 14, 4], 'Best side by far'),
    I('pd-white-rice', 'White Steamed Rice (side)', 'Sides', [520, 10, 118, 0]),
    I('pd-chow-mein', 'Chow Mein (side)', 'Sides', [600, 15, 94, 23]),
    I('pd-fried-rice', 'Fried Rice (side)', 'Sides', [620, 13, 101, 19]),
    I('pd-half-greens-rice', 'Half Super Greens + half White Rice', 'Sides', [325, 10, 66, 2]),
    I('pd-grilled-teri', 'Grilled Teriyaki Chicken', 'Entrees', [275, 33, 14, 10], 'Leanest chicken'),
    I('pd-broc-beef', 'Broccoli Beef', 'Entrees', [150, 9, 13, 7]),
    I('pd-black-pepper-steak', 'Black Pepper Sirloin Steak', 'Entrees', [180, 19, 10, 7]),
    I('pd-string-bean', 'String Bean Chicken Breast', 'Entrees', [210, 12, 13, 12]),
    I('pd-mushroom-chk', 'Mushroom Chicken', 'Entrees', [220, 13, 10, 14]),
    I('pd-kungpao', 'Kung Pao Chicken', 'Entrees', [290, 16, 14, 19]),
    I('pd-teri', 'Teriyaki Chicken', 'Entrees', [340, 41, 14, 13]),
    I('pd-orange', 'Orange Chicken', 'Entrees', [510, 16, 53, 24]),
    I('pd-beijing', 'Beijing Beef', 'Entrees', [480, 14, 46, 27]),
    I('pd-honey-shrimp', 'Honey Walnut Shrimp', 'Entrees', [430, 13, 35, 26]),
    I('pd-eggroll', 'Chicken Egg Roll', 'Appetizers', [200, 6, 20, 10]),
    I('pd-rangoon', 'Cream Cheese Rangoon (3)', 'Appetizers', [190, 5, 24, 8]),
  ],
  picks: [
    { name: 'Super Greens + Grilled Teriyaki', why: 'About 400 cal with 42 g protein', items: [['pd-super-greens', 1], ['pd-grilled-teri', 1]] },
    { name: 'Plate: greens, teriyaki, broccoli beef', why: 'Two entrees, still under 600', items: [['pd-super-greens', 1], ['pd-grilled-teri', 1], ['pd-broc-beef', 1]] },
    { name: 'Half rice bowl with black pepper steak', why: 'If you want rice, go half and half', items: [['pd-half-greens-rice', 1], ['pd-black-pepper-steak', 1]] },
    { name: 'Orange chicken, the smart way', why: 'Pair it with greens, not chow mein', items: [['pd-super-greens', 1], ['pd-orange', 1]] },
  ],
};

// ---------------- Starbucks (grande = 16 oz, 2% milk unless noted) ----------------
export const STARBUCKS = {
  id: 'starbucks',
  name: 'Starbucks',
  items: [
    I('sb-pike', 'Pike Place Roast (grande)', 'Hot coffee', [5, 1, 0, 0], 'Black. 310 mg caffeine, one of the strongest drinks on the menu'),
    I('sb-americano', 'Caffè Americano (grande)', 'Hot coffee', [15, 1, 2, 0]),
    I('sb-latte', 'Caffè Latte (grande)', 'Espresso', [190, 13, 19, 7]),
    I('sb-latte-oat', 'Caffè Latte with oat milk (grande)', 'Espresso', [190, 3, 27, 7]),
    I('sb-cappuccino', 'Cappuccino (grande)', 'Espresso', [140, 9, 14, 5]),
    I('sb-caramel-macchiato', 'Caramel Macchiato (grande)', 'Espresso', [250, 10, 35, 7]),
    I('sb-mocha', 'Caffè Mocha (grande)', 'Espresso', [370, 13, 43, 15]),
    I('sb-flat-white', 'Flat White (grande)', 'Espresso', [170, 9, 17, 7]),
    I('sb-iced-coffee', 'Iced Coffee, sweetened (grande)', 'Cold coffee', [80, 0, 20, 0]),
    I('sb-cold-brew', 'Cold Brew, black (grande)', 'Cold coffee', [5, 0, 0, 0]),
    I('sb-vscb', 'Vanilla Sweet Cream Cold Brew (grande)', 'Cold coffee', [110, 1, 14, 5]),
    I('sb-nitro', 'Nitro Cold Brew (grande)', 'Cold coffee', [5, 0, 0, 0]),
    I('sb-iced-caramel-macchiato', 'Iced Caramel Macchiato (grande)', 'Cold coffee', [250, 10, 34, 7]),
    I('sb-brown-sugar-shaken', 'Iced Brown Sugar Oatmilk Shaken Espresso (grande)', 'Cold coffee', [120, 2, 20, 3]),
    I('sb-coffee-frapp', 'Coffee Frappuccino (grande)', 'Frappuccino', [230, 3, 46, 3]),
    I('sb-caramel-frapp', 'Caramel Frappuccino (grande)', 'Frappuccino', [380, 4, 55, 16]),
    I('sb-mocha-frapp', 'Mocha Frappuccino (grande)', 'Frappuccino', [370, 5, 55, 15]),
    I('sb-java-chip', 'Java Chip Frappuccino (grande)', 'Frappuccino', [440, 6, 63, 18]),
    I('sb-strawberry-refresher', 'Strawberry Açaí Refresher (grande)', 'Tea and refreshers', [100, 0, 24, 0]),
    I('sb-pink-drink', 'Pink Drink (grande)', 'Tea and refreshers', [140, 1, 27, 2.5]),
    I('sb-chai', 'Chai Tea Latte (grande)', 'Tea and refreshers', [240, 8, 45, 4.5]),
    I('sb-matcha', 'Iced Matcha Latte (grande)', 'Tea and refreshers', [200, 9, 29, 5]),
    I('sb-hot-choc', 'Hot Chocolate (grande)', 'Tea and refreshers', [370, 14, 43, 16]),
    I('sb-egg-white-bites', 'Egg White & Roasted Red Pepper Egg Bites', 'Food', [170, 12, 11, 8]),
    I('sb-kale-bites', 'Kale & Mushroom Egg Bites', 'Food', [230, 15, 11, 14]),
    I('sb-spinach-wrap', 'Spinach, Feta & Egg White Wrap', 'Food', [290, 20, 34, 8]),
    I('sb-turkey-sandwich', 'Turkey Bacon, Cheddar & Egg White Sandwich', 'Food', [230, 17, 28, 5]),
    I('sb-protein-box', 'Eggs & Cheddar Protein Box', 'Food', [460, 23, 40, 23]),
    I('sb-oatmeal', 'Rolled & Steel-Cut Oatmeal (plain)', 'Food', [160, 5, 28, 2.5]),
    I('sb-croissant', 'Butter Croissant', 'Bakery', [260, 5, 28, 15]),
    I('sb-blueberry-muffin', 'Blueberry Muffin', 'Bakery', [360, 5, 52, 15]),
    I('sb-banana-bread', 'Banana Walnut & Pecan Loaf', 'Bakery', [420, 6, 59, 18]),
    I('sb-cake-pop', 'Birthday Cake Pop', 'Bakery', [160, 1, 20, 8]),
  ],
  picks: [
    { name: 'Spinach feta wrap + black cold brew', why: '20 g protein for under 300 cal', items: [['sb-spinach-wrap', 1], ['sb-cold-brew', 1]] },
    { name: 'Egg white bites + Americano', why: 'Light and still 12 g protein', items: [['sb-egg-white-bites', 1], ['sb-americano', 1]] },
    { name: 'Turkey bacon sandwich + latte', why: '30 g protein, a real breakfast', items: [['sb-turkey-sandwich', 1], ['sb-latte', 1]] },
    { name: 'Protein box + iced coffee', why: 'Lunch that holds you over', items: [['sb-protein-box', 1], ['sb-iced-coffee', 1]] },
  ],
};

export const CHAINS = [CHIPOTLE, MCDONALDS, PANDA, STARBUCKS];

/** Totals for a list of [itemId, qty] using a lookup. */
export function comboTotals(items, lookup) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, na: 0, caf: 0 };
  for (const [id, qty] of items) {
    const it = lookup(id);
    if (!it) continue;
    const x = PER_SERVING[id] || it.x || {};
    t.na += (x.na || 0) * qty;
    t.caf += (x.caf || 0) * qty;
    t.kcal += it.n[0] * qty;
    t.p += it.n[1] * qty;
    t.c += it.n[2] * qty;
    t.f += it.n[3] * qty;
  }
  return { kcal: Math.round(t.kcal), p: Math.round(t.p), c: Math.round(t.c), f: Math.round(t.f), na: Math.round(t.na), caf: Math.round(t.caf) };
}

/**
 * Rank picks for the calories you have left. Fitting picks first (best protein per calorie),
 * then the rest by how far over they go.
 */
export function rankPicks(picks, remaining) {
  return picks
    .map((pk) => ({ ...pk, fits: pk.totals.kcal <= remaining, ratio: pk.totals.p / Math.max(1, pk.totals.kcal) }))
    .sort((a, b) => (a.fits === b.fits ? (a.fits ? b.ratio - a.ratio : a.totals.kcal - b.totals.kcal) : a.fits ? -1 : 1));
}

export function allRestaurantItems() {
  const out = [];
  for (const step of CHIPOTLE.steps) for (const o of step.options) if (o.n[0] > 0) out.push({ ...o, chain: 'Chipotle' });
  for (const it of MCDONALDS.items) out.push({ ...it, chain: "McDonald's" });
  for (const it of PANDA.items) out.push({ ...it, chain: 'Panda Express' });
  for (const it of STARBUCKS.items) out.push({ ...it, chain: 'Starbucks' });
  return out.map((it) => ({ ...it, cat: it.chain, name: `${it.name}`, brand: it.chain }));
}

// Everyday grocery items: milks, breads, yogurt, seeds, frozen fruit, smoothies, bars.
// The stuff a health-minded grown-up actually puts in the cart.
//
// Weighed foods (g: true): n and x are per 100 g, units are grams per unit.
// Serving foods (g: false): n and x are per serving as printed on the label.
// x: na = sodium mg, sug = sugar g (counted), nsug = natural sugar g (fruit and plain dairy,
//    shown but left out of the daily total), caf = caffeine mg.
// Sources: USDA FoodData Central for whole foods; brand labels for packaged items.

const W = (id, name, cat, n, x, u = {}, du = 'oz', dq = 4, tags = []) =>
  ({ id, name, cat, n, x, u, du, dq, g: true, src: 'USDA', xApprox: true, tags });
const L = (id, name, cat, n, x, u, du, dq, tags = []) =>
  ({ id, name, cat, n, x, u, du, dq, g: true, src: 'Label', tags });
const S = (id, name, cat, n, x, u = { serving: 1 }, tags = []) =>
  ({ id, name, cat, n, x, u, du: Object.keys(u)[0], dq: 1, g: false, src: 'Label', tags });

const MILK = 'Milk & alternatives';
const BREAD = 'Rice, grains & bread';
const DAIRY = 'Eggs & dairy';
const FRUIT = 'Fruit';
const SNACK = 'Snacks & nuts';
const DRINK = 'Drinks';
const PROT = 'Seafood & other protein';
const VEG = 'Vegetables';
const SAUCE = 'Sauces & dressings';
const cup = (g) => ({ cup: g, tbsp: g / 16 });

export const GROCERY = [
  // ---- Milk and milk alternatives (per 100 g; 1 cup is about 240 g) ----
  W('milk-skim', 'Milk, skim (fat free)', MILK, [34, 3.4, 5, 0.1], { na: 42, nsug: 5 }, cup(245), 'cup', 1),
  W('milk-1', 'Milk, 1% low fat', MILK, [42, 3.4, 5, 1], { na: 44, nsug: 5 }, cup(244), 'cup', 1),
  L('lactaid-2', 'Lactaid 2% (lactose free)', MILK, [54, 3.3, 5, 2.1], { na: 50, nsug: 5 }, cup(240), 'cup', 1),
  L('milk-choc-1', 'Chocolate milk, low fat', MILK, [66, 3.3, 10.8, 1], { na: 62, sug: 10 }, cup(240), 'cup', 1),
  L('oatly-original', 'Oatly Original oat milk', MILK, [50, 1.25, 6.7, 2.1], { na: 42, sug: 2.9 }, cup(240), 'cup', 1),
  L('oat-milk-unsweet', 'Oat milk, unsweetened', MILK, [33, 1.7, 5.8, 0.6], { na: 50, sug: 0.4 }, cup(240), 'cup', 1),
  L('almond-milk-unsweet', 'Almond milk, unsweetened (Almond Breeze, Silk)', MILK, [12.5, 0.4, 0.4, 1], { na: 71, sug: 0 }, cup(240), 'cup', 1),
  L('almond-milk-original', 'Almond milk, original (sweetened)', MILK, [25, 0.4, 3.3, 1], { na: 63, sug: 2.9 }, cup(240), 'cup', 1),
  L('soy-milk', 'Soy milk, original (Silk)', MILK, [46, 3.3, 3.75, 1.9], { na: 44, sug: 2.5 }, cup(240), 'cup', 1),
  L('soy-milk-unsweet', 'Soy milk, unsweetened', MILK, [33, 2.9, 1.25, 1.7], { na: 31, sug: 0.4 }, cup(240), 'cup', 1),
  L('pea-milk', 'Pea milk, original (Ripple)', MILK, [42, 3.3, 2.5, 1.9], { na: 67, sug: 2.5 }, cup(240), 'cup', 1),
  L('coconut-milk-bev', 'Coconut milk beverage, unsweetened', MILK, [19, 0, 0.4, 1.9], { na: 19, sug: 0 }, cup(240), 'cup', 1),
  L('cashew-milk', 'Cashew milk, unsweetened', MILK, [10.4, 0.4, 0.4, 0.8], { na: 67, sug: 0 }, cup(240), 'cup', 1),
  W('half-half', 'Half and half', MILK, [131, 3.1, 4.3, 11.5], { na: 61, nsug: 4.1 }, { tbsp: 15, cup: 242 }, 'tbsp', 2),
  W('heavy-cream', 'Heavy cream', MILK, [340, 2.8, 2.7, 36], { na: 27, nsug: 2.9 }, { tbsp: 15, cup: 238 }, 'tbsp', 1),
  S('creamer-vanilla', 'Coffee creamer, French vanilla (Coffee mate)', MILK, [35, 0, 5, 1.5], { na: 5, sug: 5 }, { tbsp: 1 }),
  S('creamer-oat', 'Oat milk creamer (Califia, Chobani)', MILK, [25, 0, 3, 1.5], { na: 10, sug: 3 }, { tbsp: 1 }),

  // ---- Bread, wraps, crackers (per slice / piece, from the label) ----
  S('dkb-21', "Dave's Killer Bread 21 Whole Grains", BREAD, [110, 5, 22, 1.5], { na: 170, sug: 5 }, { slice: 1 }),
  S('dkb-21-thin', "Dave's Killer Bread 21 Whole Grains, thin sliced", BREAD, [70, 3, 13, 1], { na: 105, sug: 3 }, { slice: 1 }),
  S('dkb-good-seed', "Dave's Killer Bread Good Seed", BREAD, [120, 5, 22, 3], { na: 170, sug: 6 }, { slice: 1 }),
  S('dkb-powerseed', "Dave's Killer Bread Powerseed", BREAD, [100, 5, 18, 2], { na: 140, sug: 1 }, { slice: 1 }),
  S('dkb-white', "Dave's Killer Bread White Bread Done Right", BREAD, [110, 4, 22, 1], { na: 190, sug: 4 }, { slice: 1 }),
  S('ezekiel', 'Ezekiel 4:9 sprouted bread', BREAD, [80, 5, 15, 0.5], { na: 75, sug: 0 }, { slice: 1 }),
  S('honey-wheat', "Honey wheat bread (Nature's Own)", BREAD, [70, 3, 13, 1], { na: 120, sug: 2 }, { slice: 1 }),
  W('sourdough', 'Sourdough bread', BREAD, [272, 10.8, 51.9, 2.4], { na: 600, sug: 2 }, { slice: 45 }, 'slice', 2),
  W('rye-bread', 'Rye bread', BREAD, [259, 8.5, 48.3, 3.3], { na: 603, sug: 3.9 }, { slice: 32 }, 'slice', 2),
  S('english-muffin', "English muffin (Thomas')", BREAD, [120, 4, 25, 1], { na: 200, sug: 1 }, { muffin: 1 }),
  S('sandwich-thin', 'Sandwich thin, whole wheat', BREAD, [100, 5, 21, 1], { na: 170, sug: 3 }, { thin: 1 }),
  S('burger-bun', 'Hamburger bun', BREAD, [120, 4, 22, 2], { na: 210, sug: 3 }, { bun: 1 }),
  S('naan', 'Naan (Stonefire original)', BREAD, [260, 9, 44, 5], { na: 470, sug: 4 }, { naan: 1 }),
  S('carb-balance', 'Low carb tortilla (Mission Carb Balance)', BREAD, [70, 5, 5, 3], { na: 330, sug: 0 }, { tortilla: 1 }),
  S('triscuit', 'Triscuit crackers (6)', BREAD, [120, 3, 20, 3.5], { na: 160, sug: 0 }, { serving: 1 }),
  S('eggo', 'Eggo Homestyle waffles (2)', BREAD, [180, 4, 28, 6], { na: 330, sug: 3 }, { serving: 1 }),
  S('banza', 'Banza chickpea pasta, dry (2 oz)', 'Pasta', [190, 11, 35, 3.5], { na: 45, sug: 4 }, { serving: 1 }),

  // ---- Yogurt and cheese ----
  S('chobani-vanilla', 'Chobani Greek yogurt, vanilla (5.3 oz)', DAIRY, [110, 12, 13, 0], { na: 50, sug: 10 }, { cup: 1 }),
  S('oikos-pro', 'Oikos Pro yogurt (5.3 oz)', DAIRY, [140, 20, 9, 2.5], { na: 70, sug: 3 }, { cup: 1 }),
  S('siggis-vanilla', "Siggi's skyr, vanilla (5.3 oz)", DAIRY, [110, 15, 11, 0], { na: 60, sug: 9 }, { cup: 1 }),
  S('yoplait', 'Yoplait Original, strawberry (6 oz)', DAIRY, [140, 5, 26, 1.5], { na: 85, sug: 18 }, { cup: 1 }),
  W('yogurt-plain', 'Plain whole milk yogurt', DAIRY, [61, 3.5, 4.7, 3.3], { na: 46, nsug: 4.7 }, { cup: 245 }, 'cup', 0.75),
  S('string-cheese', 'String cheese (1 stick)', DAIRY, [80, 7, 1, 6], { na: 200 }, { stick: 1 }),
  S('babybel', 'Babybel cheese (1)', DAIRY, [70, 5, 0, 6], { na: 170 }, { piece: 1 }),
  W('feta', 'Feta cheese', DAIRY, [264, 14.2, 4.1, 21.3], { na: 917 }, { 'cup crumbled': 150, tbsp: 9 }, 'oz', 1),
  W('cream-cheese', 'Cream cheese', DAIRY, [350, 6.2, 5.5, 34], { na: 314, nsug: 3.8 }, { tbsp: 14.5 }, 'tbsp', 2),

  // ---- Seeds, nuts and spreads ----
  W('chia', 'Chia seeds', SNACK, [486, 16.5, 42.1, 30.7], { na: 16, sug: 0 }, { tbsp: 12 }, 'tbsp', 1),
  W('flax-ground', 'Flaxseed, ground', SNACK, [534, 18.3, 28.9, 42.2], { na: 30, sug: 1.6 }, { tbsp: 7 }, 'tbsp', 2),
  W('hemp-hearts', 'Hemp hearts', SNACK, [553, 31.6, 8.7, 48.8], { na: 5, sug: 1.5 }, { tbsp: 10 }, 'tbsp', 3),
  W('walnuts', 'Walnuts', SNACK, [654, 15.2, 13.7, 65.2], { na: 2, sug: 2.6 }, { cup: 117 }, 'oz', 1),
  W('cashews', 'Cashews', SNACK, [553, 18.2, 30.2, 43.9], { na: 12, sug: 5.9 }, { cup: 137 }, 'oz', 1),
  W('pistachios', 'Pistachios, shelled', SNACK, [560, 20.2, 27.2, 45.3], { na: 1, sug: 7.7 }, { cup: 123 }, 'oz', 1),
  W('mixed-nuts', 'Mixed nuts, salted', SNACK, [607, 17.3, 21.7, 54.1], { na: 300, sug: 4 }, { cup: 137 }, 'oz', 1),
  W('trail-mix', 'Trail mix', SNACK, [462, 13.8, 44.9, 29.4], { na: 229, sug: 30 }, { cup: 150 }, 'oz', 1),
  W('almond-butter', 'Almond butter', SNACK, [614, 21, 18.8, 55.5], { na: 7, sug: 4.4 }, { tbsp: 16 }, 'tbsp', 2),
  W('nutella', 'Nutella', SAUCE, [539, 6.3, 57.5, 31], { na: 41, sug: 56 }, { tbsp: 18.5 }, 'tbsp', 2),
  W('maple-syrup', 'Maple syrup', SAUCE, [260, 0, 67, 0.1], { na: 12, sug: 60 }, { tbsp: 20 }, 'tbsp', 2),
  W('jam', 'Jam or preserves', SAUCE, [278, 0.4, 68.9, 0.1], { na: 32, sug: 48.5 }, { tbsp: 20 }, 'tbsp', 1),
  W('guacamole', 'Guacamole (store bought)', SAUCE, [157, 2, 8.6, 14.7], { na: 300, sug: 1 }, { tbsp: 15 }, 'tbsp', 2),

  // ---- Bars and snacks ----
  S('nature-valley', 'Nature Valley Crunchy bars (2)', SNACK, [190, 4, 29, 7], { na: 180, sug: 11 }, { serving: 1 }),
  S('kind-bar', 'KIND bar, dark chocolate nuts and sea salt', SNACK, [200, 6, 16, 15], { na: 140, sug: 5 }, { bar: 1 }),
  S('rxbar', 'RXBAR, chocolate sea salt', SNACK, [210, 12, 23, 9], { na: 260, sug: 13 }, { bar: 1 }),
  S('clif-bar', 'Clif Bar, chocolate chip', SNACK, [250, 10, 44, 5], { na: 150, sug: 17 }, { bar: 1 }),
  S('larabar', 'Larabar, cashew cookie', SNACK, [230, 6, 23, 13], { na: 0, sug: 18 }, { bar: 1 }),
  W('skinny-pop', 'SkinnyPop popcorn', SNACK, [536, 7.1, 53.6, 35.7], { na: 268, sug: 0 }, { cup: 7.5 }, 'oz', 1),
  W('pretzels', 'Pretzels', SNACK, [380, 10.3, 79.8, 2.6], { na: 1240, sug: 2.8 }, {}, 'oz', 1),
  W('tortilla-chips', 'Tortilla chips', SNACK, [497, 7, 63, 24], { na: 420, sug: 1 }, { chip: 2 }, 'oz', 1),
  S('veggie-straws', 'Veggie straws (1 oz bag)', SNACK, [130, 1, 17, 7], { na: 250, sug: 0 }, { bag: 1 }),
  S('goldfish', 'Goldfish crackers (55 pieces)', SNACK, [140, 3, 20, 5], { na: 230, sug: 0 }, { serving: 1 }),

  // ---- Fruit: fresh, frozen, dried (all natural sugar) ----
  W('frozen-berries', 'Frozen mixed berries', FRUIT, [50, 0.7, 12, 0.3], { na: 1, nsug: 7 }, { cup: 150 }, 'cup', 1),
  W('frozen-strawberries', 'Frozen strawberries, unsweetened', FRUIT, [35, 0.4, 9.1, 0.1], { na: 2, nsug: 4.6 }, { cup: 149 }, 'cup', 1),
  W('frozen-blueberries', 'Frozen blueberries', FRUIT, [51, 0.4, 12.2, 0.6], { na: 1, nsug: 8.8 }, { cup: 155 }, 'cup', 1),
  W('frozen-mango', 'Frozen mango chunks', FRUIT, [60, 0.8, 15, 0.4], { na: 1, nsug: 13.7 }, { cup: 165 }, 'cup', 1),
  W('frozen-cherries', 'Frozen dark sweet cherries', FRUIT, [63, 1.1, 16, 0.2], { na: 0, nsug: 13 }, { cup: 155 }, 'cup', 1),
  S('acai-pack', 'Acai smoothie pack, unsweetened (Sambazon)', FRUIT, [70, 1, 4, 5], { na: 10, nsug: 0 }, { pack: 1 }),
  W('raspberries', 'Raspberries', FRUIT, [52, 1.2, 11.9, 0.7], { na: 1, nsug: 4.4 }, { cup: 123 }, 'cup', 1),
  W('blackberries', 'Blackberries', FRUIT, [43, 1.4, 9.6, 0.5], { na: 1, nsug: 4.9 }, { cup: 144 }, 'cup', 1),
  W('peach', 'Peach', FRUIT, [39, 0.9, 9.5, 0.3], { na: 0, nsug: 8.4 }, { 'medium peach': 150 }, 'medium peach', 1),
  W('pear', 'Pear', FRUIT, [57, 0.4, 15.2, 0.1], { na: 1, nsug: 9.8 }, { 'medium pear': 178 }, 'medium pear', 1),
  W('kiwi', 'Kiwi', FRUIT, [61, 1.1, 14.7, 0.5], { na: 3, nsug: 9 }, { kiwi: 69 }, 'kiwi', 2),
  W('clementine', 'Clementine (Cuties)', FRUIT, [47, 0.9, 12, 0.2], { na: 1, nsug: 9.2 }, { clementine: 74 }, 'clementine', 2),
  W('mango', 'Mango, fresh', FRUIT, [60, 0.8, 15, 0.4], { na: 1, nsug: 13.7 }, { cup: 165, mango: 336 }, 'cup', 1),
  W('cantaloupe', 'Cantaloupe', FRUIT, [34, 0.8, 8.2, 0.2], { na: 16, nsug: 7.9 }, { cup: 160 }, 'cup', 1),
  W('cherries', 'Cherries, fresh', FRUIT, [63, 1.1, 16, 0.2], { na: 0, nsug: 12.8 }, { cup: 138 }, 'cup', 1),
  W('grapefruit', 'Grapefruit', FRUIT, [42, 0.8, 10.7, 0.1], { na: 0, nsug: 6.9 }, { half: 123 }, 'half', 1),
  W('pomegranate', 'Pomegranate seeds', FRUIT, [83, 1.7, 18.7, 1.2], { na: 3, nsug: 13.7 }, { cup: 174 }, 'cup', 0.5),
  W('dates', 'Medjool dates', FRUIT, [277, 1.8, 75, 0.2], { na: 1, nsug: 66.5 }, { date: 24 }, 'date', 2),
  W('raisins', 'Raisins', FRUIT, [299, 3.1, 79.2, 0.5], { na: 11, nsug: 59.2 }, { 'small box': 43, tbsp: 9 }, 'small box', 1),
  W('applesauce', 'Applesauce, unsweetened', FRUIT, [42, 0.2, 11.3, 0.1], { na: 2, nsug: 9.4 }, { cup: 244, pouch: 90 }, 'pouch', 1),

  // ---- Vegetables and plant protein ----
  W('kale', 'Kale, raw', VEG, [35, 2.9, 4.4, 1.5], { na: 53 }, { cup: 21 }, 'cup', 2),
  W('brussels', 'Brussels sprouts, cooked', VEG, [36, 2.6, 7.1, 0.5], { na: 21 }, { cup: 156 }, 'cup', 1),
  W('cauli-rice', 'Cauliflower rice, frozen', VEG, [25, 2, 4, 0.3], { na: 30 }, { cup: 107 }, 'cup', 1),
  W('edamame', 'Edamame, shelled', PROT, [121, 11.9, 8.9, 5.2], { na: 6, sug: 2.2 }, { cup: 155 }, 'cup', 0.5),
  W('tofu', 'Tofu, firm', PROT, [144, 17.3, 2.8, 8.7], { na: 14 }, { cup: 252 }, 'oz', 4),
  W('lentils', 'Lentils, cooked', PROT, [116, 9, 20.1, 0.4], { na: 2, sug: 1.8 }, { cup: 198 }, 'cup', 0.5),
  W('smoked-salmon', 'Smoked salmon (lox)', PROT, [117, 18.3, 0, 4.3], { na: 784 }, {}, 'oz', 2),
  S('chicken-sausage', 'Chicken sausage, chicken apple (Aidells, 1 link)', PROT, [170, 13, 5, 11], { na: 550, sug: 4 }, { link: 1 }),
  S('turkey-bacon', 'Turkey bacon (1 slice)', PROT, [35, 2.5, 0.5, 2.5], { na: 190 }, { slice: 1 }),
  S('beyond-burger', 'Beyond Burger patty (4 oz)', PROT, [230, 21, 7, 14], { na: 310 }, { patty: 1 }),
  S('bone-broth', 'Bone broth (1 cup)', PROT, [40, 9, 0, 0.5], { na: 450 }, { cup: 1 }),

  // ---- Drinks: smoothies, shakes, tea, water ----
  S('naked-green', 'Naked Green Machine smoothie (15.2 oz)', DRINK, [270, 4, 63, 0.5], { na: 25, sug: 53, caf: 0 }, { bottle: 1 }),
  S('naked-mango', 'Naked Mighty Mango smoothie (15.2 oz)', DRINK, [290, 2, 68, 0], { na: 35, sug: 57, caf: 0 }, { bottle: 1 }),
  S('bolthouse-green', 'Bolthouse Farms Green Goodness (15.2 oz)', DRINK, [270, 3, 62, 1], { na: 40, sug: 52, caf: 0 }, { bottle: 1 }),
  S('smoothie-home', 'Smoothie, homemade (banana, berries, yogurt, milk, 12 oz)', DRINK, [230, 9, 45, 2.5], { na: 80, nsug: 30, caf: 0 }, { serving: 1 }),
  S('fairlife-shake', 'Fairlife Nutrition Plan shake', DRINK, [150, 30, 4, 2.5], { na: 230, sug: 2, caf: 0 }, { bottle: 1 }),
  S('orgain-shake', 'Orgain plant protein shake', DRINK, [150, 16, 15, 4], { na: 260, sug: 2, caf: 0 }, { bottle: 1 }),
  S('ensure', 'Ensure Original (8 oz)', DRINK, [220, 9, 33, 6], { na: 200, sug: 15, caf: 0 }, { bottle: 1 }),
  S('kombucha', "Kombucha (GT's, 16 oz)", DRINK, [60, 0, 14, 0], { na: 10, sug: 12, caf: 10 }, { bottle: 1 }),
  S('sparkling-water', 'Sparkling water (LaCroix, Bubly)', DRINK, [0, 0, 0, 0], { na: 0, sug: 0, caf: 0 }, { can: 1 }),
  S('coconut-water', 'Coconut water (Vita Coco, 11 oz)', DRINK, [60, 0, 15, 0], { na: 45, sug: 13, caf: 0 }, { carton: 1 }),
  S('green-tea', 'Green tea, brewed (8 oz)', DRINK, [2, 0, 0, 0], { na: 2, sug: 0, caf: 28 }, { cup: 1 }),
  S('black-tea', 'Black tea, brewed (8 oz)', DRINK, [2, 0, 0.7, 0], { na: 7, sug: 0, caf: 47 }, { cup: 1 }),
  S('espresso', 'Espresso (1 shot)', DRINK, [3, 0.1, 0.5, 0.2], { na: 4, sug: 0, caf: 63 }, { shot: 1 }),
  S('decaf', 'Decaf coffee (8 oz)', DRINK, [2, 0.3, 0, 0], { na: 5, sug: 0, caf: 2 }, { cup: 1 }),
  S('sb-bottled-frapp', 'Starbucks bottled Frappuccino, mocha (13.7 oz)', DRINK, [290, 9, 46, 4.5], { na: 125, sug: 45, caf: 110 }, { bottle: 1 }),
];

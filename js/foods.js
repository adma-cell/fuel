import { attachExtras } from './extras.js';
import { GROCERY } from './foods-grocery.js';
// Built-in food database.
// Staples: USDA FoodData Central (SR Legacy / Foundation), cooked values unless named raw.
// n = [kcal, protein g, carbs g, fat g] per 100 g. u = extra units in grams.
// du / dq = default unit and quantity shown when you pick the food.
// Drinks: per can / bottle from the brand's label. Values are typical; flavors vary a little.

const W = (id, name, cat, n, u = {}, du = 'oz', dq = 4, tags = []) =>
  ({ id, name, cat, n, u, du, dq, g: true, src: 'USDA', tags });
const S = (id, name, cat, n, u = { serving: 1 }, tags = [], src = 'Label') =>
  ({ id, name, cat, n, u, du: Object.keys(u)[0], dq: 1, g: false, src, tags });
// Weighed foods whose numbers come off the box (brand label) instead of USDA
const L = (...a) => ({ ...W(...a), src: 'Label' });

export const CATEGORIES = [
  'Chicken', 'Beef', 'Lamb', 'Seafood & other protein', 'Eggs & dairy', 'Milk & alternatives',
  'Rice, grains & bread', 'Cereal', 'Pasta', 'Pizza', 'Vegetables', 'Fruit', 'Snacks & nuts', 'Ice cream & desserts', 'Sauces & dressings', 'Drinks',
];

export const FOODS = [
  // ---- Cereal (box labels, per 100 g; cup = the label's grams per cup) ----
  L('raisin-bran', "Raisin Bran (Kellogg's)", 'Cereal', [322, 8.5, 79.7, 1.7], { cup: 59 }, 'cup', 1),
  L('cheerios', 'Cheerios', 'Cereal', [359, 12.8, 74.4, 6.4], { cup: 26 }, 'cup', 1.5),
  L('honey-nut-cheerios', 'Honey Nut Cheerios', 'Cereal', [376, 8.7, 79.1, 4.5], { cup: 37 }, 'cup', 1),
  L('frosted-flakes', 'Frosted Flakes', 'Cereal', [375, 4.5, 90, 0.4], { cup: 39 }, 'cup', 1),
  L('cinnamon-toast-crunch', 'Cinnamon Toast Crunch', 'Cereal', [419, 4.8, 80.6, 9.7], { cup: 41 }, 'cup', 1),
  L('froot-loops', 'Froot Loops', 'Cereal', [385, 5.1, 87.2, 3.8], { cup: 29 }, 'cup', 1.5),
  L('lucky-charms', 'Lucky Charms', 'Cereal', [389, 8.3, 83.3, 4.2], { cup: 36 }, 'cup', 1),
  L('special-k', 'Special K Original', 'Cereal', [385, 15.4, 79.5, 2.6], { cup: 31 }, 'cup', 1),
  L('corn-flakes', 'Corn Flakes', 'Cereal', [357, 7.5, 84, 0.4], { cup: 28 }, 'cup', 1),
  L('mini-wheats', 'Frosted Mini-Wheats', 'Cereal', [356, 8.9, 83.9, 1.8], { biscuit: 2.4, cup: 59 }, 'biscuit', 25),
  L('granola', 'Granola (oats and honey)', 'Cereal', [471, 10, 64, 20], { cup: 110 }, 'cup', 0.5),
  S('oatmeal-packet', 'Instant oatmeal packet, maple brown sugar', 'Cereal', [160, 4, 32, 2.5], { packet: 1 }),

  // ---- Ice cream & desserts (USDA per 100 g; brand pints from the label) ----
  W('icecream-vanilla', 'Vanilla ice cream', 'Ice cream & desserts', [207, 3.5, 23.6, 11], { scoop: 66, cup: 132 }, 'scoop', 1),
  W('icecream-choc', 'Chocolate ice cream', 'Ice cream & desserts', [216, 3.8, 28.2, 11], { scoop: 66, cup: 132 }, 'scoop', 1),
  W('icecream-cookies', 'Cookies and cream ice cream', 'Ice cream & desserts', [240, 4, 28, 13], { scoop: 66, cup: 132 }, 'scoop', 1),
  W('icecream-mint', 'Mint chocolate chip ice cream', 'Ice cream & desserts', [230, 3.7, 26, 12.5], { scoop: 66, cup: 132 }, 'scoop', 1),
  L('bj-cookie-dough', "Ben & Jerry's Chocolate Chip Cookie Dough", 'Ice cream & desserts', [290, 4.5, 33, 15.5], { pint: 393, cup: 196 }, 'cup', 0.5),
  L('haagen-vanilla', 'Häagen-Dazs Vanilla', 'Ice cream & desserts', [255, 4.5, 21, 17], { pint: 400, cup: 200 }, 'cup', 0.5),
  L('halo-top-vanilla', 'Halo Top Vanilla Bean', 'Ice cream & desserts', [114, 6.7, 17.6, 2.4], { pint: 255, cup: 128 }, 'cup', 0.67),
  W('icecream-sandwich', 'Ice cream sandwich', 'Ice cream & desserts', [242, 4.4, 36.8, 9.5], { sandwich: 59 }, 'sandwich', 1),

  // ---- Chicken ----
  W('chk-breast', 'Chicken breast, skinless, cooked', 'Chicken', [165, 31, 0, 3.6], { 'breast (6 oz)': 170, cup: 140 }, 'oz', 4, ['lean']),
  W('chk-thigh', 'Chicken thigh, skinless, cooked', 'Chicken', [209, 26, 0, 10.9], { thigh: 52 }, 'oz', 4),
  W('chk-thigh-skin', 'Chicken thigh with skin, cooked', 'Chicken', [229, 23.3, 0, 14.7], { thigh: 62 }, 'oz', 4),
  W('chk-drum', 'Chicken drumstick, skinless, cooked', 'Chicken', [172, 28.3, 0, 5.7], { drumstick: 44 }, 'drumstick', 2),
  W('chk-wing', 'Chicken wings with skin, cooked', 'Chicken', [290, 26.9, 0, 19.5], { wing: 34 }, 'wing', 6),
  W('chk-rotis', 'Rotisserie chicken, meat and skin', 'Chicken', [239, 27.3, 0, 13.6], { cup: 140 }, 'oz', 4),
  W('chk-ground', 'Ground chicken, cooked', 'Chicken', [189, 23.3, 0, 10.9], { cup: 140 }, 'oz', 4),
  W('chk-tenders', 'Chicken tenders, breaded, cooked', 'Chicken', [271, 17.6, 17.6, 14.8], { tender: 30 }, 'tender', 3),
  W('chk-grilled-strips', 'Grilled chicken strips (precooked)', 'Chicken', [134, 24, 2, 3], { cup: 140 }, 'oz', 3, ['lean']),

  // ---- Beef ----
  W('beef-80', 'Ground beef 80/20, cooked', 'Beef', [272, 25.6, 0, 17.9], { 'patty (4 oz raw)': 85 }, 'oz', 4),
  W('beef-90', 'Ground beef 90/10, cooked', 'Beef', [217, 26.1, 0, 11.7], { 'patty (4 oz raw)': 85 }, 'oz', 4),
  W('beef-93', 'Ground beef 93/7, cooked', 'Beef', [182, 27, 0, 8], { 'patty (4 oz raw)': 85 }, 'oz', 4, ['lean']),
  W('beef-sirloin', 'Top sirloin steak, cooked', 'Beef', [206, 29.4, 0, 8.9], {}, 'oz', 6, ['lean']),
  W('beef-ribeye', 'Ribeye steak, cooked', 'Beef', [291, 24, 0, 21], {}, 'oz', 8),
  W('beef-flank', 'Flank steak, cooked', 'Beef', [192, 28, 0, 8], {}, 'oz', 6, ['lean']),
  W('beef-ny', 'New York strip, cooked', 'Beef', [250, 26.5, 0, 15.6], {}, 'oz', 8),
  W('beef-roast', 'Roast beef deli slices', 'Beef', [115, 19.6, 1.3, 3.4], { slice: 21 }, 'oz', 2),
  W('beef-jerky', 'Beef jerky', 'Beef', [410, 33.2, 11, 25.6], {}, 'oz', 1),
  W('beef-brisket', 'Brisket, cooked', 'Beef', [291, 26, 0, 20], {}, 'oz', 4),

  // ---- Lamb ----
  W('lamb-ground', 'Ground lamb, cooked', 'Lamb', [283, 24.8, 0, 19.7], {}, 'oz', 4),
  W('lamb-leg', 'Lamb leg roast, cooked', 'Lamb', [258, 25.6, 0, 16.5], {}, 'oz', 4),
  W('lamb-leg-lean', 'Lamb leg, lean only, cooked', 'Lamb', [191, 28.3, 0, 7.7], {}, 'oz', 4, ['lean']),
  W('lamb-chop', 'Lamb loin chop, cooked', 'Lamb', [309, 25.2, 0, 22.4], { chop: 64 }, 'chop', 2),
  W('lamb-shoulder', 'Lamb shoulder, cooked', 'Lamb', [276, 22.5, 0, 19.9], {}, 'oz', 4),
  W('lamb-gyro', 'Lamb/beef gyro meat', 'Lamb', [270, 17, 6, 20], {}, 'oz', 4),

  // ---- Seafood & other ----
  W('salmon', 'Salmon, cooked', 'Seafood & other protein', [206, 22.1, 0, 12.4], { fillet: 170 }, 'oz', 5),
  W('tilapia', 'Tilapia, cooked', 'Seafood & other protein', [128, 26.2, 0, 2.7], { fillet: 87 }, 'oz', 5, ['lean']),
  W('shrimp', 'Shrimp, cooked', 'Seafood & other protein', [99, 24, 0.2, 0.3], { 'large shrimp': 6 }, 'oz', 4, ['lean']),
  W('tuna-can', 'Tuna, canned in water, drained', 'Seafood & other protein', [116, 25.5, 0, 0.8], { can: 142 }, 'can', 1, ['lean']),
  W('turkey-ground', 'Ground turkey 93/7, cooked', 'Seafood & other protein', [213, 27.1, 0, 11.6], {}, 'oz', 4),
  W('turkey-deli', 'Turkey breast deli slices', 'Seafood & other protein', [104, 17.1, 4.2, 1.7], { slice: 21 }, 'oz', 2, ['lean']),
  W('cod', 'Cod, cooked', 'Seafood & other protein', [105, 22.8, 0, 0.9], {}, 'oz', 5, ['lean']),

  // ---- Eggs & dairy ----
  W('egg', 'Egg, whole, large', 'Eggs & dairy', [143, 12.6, 0.7, 9.5], { 'large egg': 50 }, 'large egg', 2),
  W('egg-white', 'Egg whites', 'Eggs & dairy', [52, 10.9, 0.7, 0.2], { 'large egg white': 33, cup: 243 }, 'large egg white', 4, ['lean']),
  W('egg-scrambled', 'Scrambled eggs (with milk and butter)', 'Eggs & dairy', [149, 10, 1.6, 11], { cup: 220 }, 'cup', 0.5),
  W('milk-2', 'Milk, 2%', 'Milk & alternatives', [50, 3.3, 4.8, 2], { cup: 244 }, 'cup', 1),
  W('milk-whole', 'Milk, whole', 'Milk & alternatives', [61, 3.2, 4.8, 3.3], { cup: 244 }, 'cup', 1),
  W('milk-fairlife', 'Fairlife 2% ultra-filtered milk', 'Milk & alternatives', [50, 5.4, 2.5, 1.9], { cup: 244 }, 'cup', 1),
  W('greek-yogurt', 'Greek yogurt, plain, nonfat', 'Eggs & dairy', [59, 10.2, 3.6, 0.4], { 'container (5.3 oz)': 150, cup: 245 }, 'container (5.3 oz)', 1, ['lean']),
  W('cottage', 'Cottage cheese, 2%', 'Eggs & dairy', [84, 11, 4.3, 2.3], { cup: 226 }, 'cup', 0.5),
  W('cheddar', 'Cheddar cheese', 'Eggs & dairy', [403, 24.9, 1.3, 33.1], { slice: 21, cup: 113 }, 'slice', 1),
  W('mozz', 'Mozzarella, part-skim', 'Eggs & dairy', [254, 24.3, 2.8, 15.9], { 'string cheese': 28, cup: 113 }, 'string cheese', 1),
  W('butter', 'Butter', 'Eggs & dairy', [717, 0.9, 0.1, 81], { tbsp: 14, pat: 5 }, 'tbsp', 1),
  W('whey', 'Whey protein powder', 'Eggs & dairy', [400, 80, 10, 5], { scoop: 30 }, 'scoop', 1),

  // ---- Rice, grains & bread ----
  W('rice-white', 'White rice, cooked', 'Rice, grains & bread', [130, 2.7, 28.2, 0.3], { cup: 158 }, 'cup', 1),
  W('rice-brown', 'Brown rice, cooked', 'Rice, grains & bread', [123, 2.7, 25.6, 1], { cup: 195 }, 'cup', 1),
  W('rice-jasmine', 'Jasmine rice, cooked', 'Rice, grains & bread', [129, 2.9, 28, 0.2], { cup: 160 }, 'cup', 1),
  W('rice-basmati', 'Basmati rice, cooked', 'Rice, grains & bread', [121, 3.5, 25.2, 0.4], { cup: 163 }, 'cup', 1),
  W('quinoa', 'Quinoa, cooked', 'Rice, grains & bread', [120, 4.4, 21.3, 1.9], { cup: 185 }, 'cup', 1),
  W('oats', 'Oats, dry (rolled)', 'Rice, grains & bread', [379, 13.2, 67.7, 6.5], { cup: 81 }, 'cup', 0.5),
  W('bread-ww', 'Whole wheat bread', 'Rice, grains & bread', [252, 12.4, 42.7, 3.5], { slice: 32 }, 'slice', 2),
  W('bread-white', 'White bread', 'Rice, grains & bread', [266, 8.9, 49.4, 3.3], { slice: 28 }, 'slice', 2),
  W('bagel', 'Bagel, plain', 'Rice, grains & bread', [257, 10, 50.5, 1.6], { 'medium bagel': 105 }, 'medium bagel', 1),
  W('tortilla-flour', 'Flour tortilla', 'Rice, grains & bread', [304, 8.2, 50, 8], { '8 in tortilla': 49, '10 in tortilla': 72 }, '8 in tortilla', 1),
  W('tortilla-corn', 'Corn tortilla', 'Rice, grains & bread', [218, 5.7, 44.6, 2.9], { tortilla: 26 }, 'tortilla', 2),
  W('pita', 'Pita bread', 'Rice, grains & bread', [275, 9.1, 55.7, 1.2], { 'pita (6.5 in)': 60 }, 'pita (6.5 in)', 1),
  W('potato', 'Potato, baked with skin', 'Rice, grains & bread', [93, 2.5, 21.2, 0.1], { 'medium potato': 173, cup: 122 }, 'medium potato', 1),
  W('sweet-potato', 'Sweet potato, baked', 'Rice, grains & bread', [90, 2, 20.7, 0.2], { 'medium potato': 114, cup: 200 }, 'medium potato', 1),
  W('fries-home', 'French fries (oven or air fried)', 'Rice, grains & bread', [172, 2.7, 27, 6.2], { cup: 70 }, 'oz', 3),

  // ---- Pasta (cooked) ----
  W('pasta', 'Pasta (spaghetti, penne, rotini), cooked', 'Pasta', [158, 5.8, 30.9, 0.9], { cup: 140 }, 'cup', 1.5),
  W('pasta-ww', 'Whole wheat pasta, cooked', 'Pasta', [149, 6, 30, 1.7], { cup: 140 }, 'cup', 1.5),
  W('egg-noodles', 'Egg noodles, cooked', 'Pasta', [138, 4.5, 25.2, 2.1], { cup: 160 }, 'cup', 1),
  W('tortellini', 'Cheese tortellini, cooked', 'Pasta', [230, 10.1, 35.3, 5.4], { cup: 108, piece: 4.5 }, 'cup', 1.5),
  W('ravioli', 'Cheese ravioli, cooked', 'Pasta', [210, 9, 31, 5.5], { cup: 120, ravioli: 14 }, 'cup', 1),
  W('mac-cheese', 'Mac and cheese (boxed, made with milk and butter)', 'Pasta', [175, 5, 24, 6.5], { cup: 200 }, 'cup', 1),
  W('spaghetti-meat', 'Spaghetti with beef meat sauce', 'Pasta', [132, 6.6, 17, 4.1], { cup: 248 }, 'cup', 1.5),
  W('lasagna', 'Beef lasagna', 'Pasta', [150, 8.5, 14, 6.6], { 'piece (3x4 in)': 250, cup: 240 }, 'piece (3x4 in)', 1),
  W('garlic-bread', 'Garlic bread', 'Pasta', [350, 8, 42, 16], { slice: 50 }, 'slice', 1),
  W('parmesan', 'Parmesan, grated', 'Pasta', [420, 28.4, 13.9, 27.8], { tbsp: 5, cup: 80 }, 'tbsp', 2),
  S('ramen', 'Instant ramen (1 package, with seasoning)', 'Pasta', [380, 9, 52, 14], { package: 1 }),

  // ---- Sauces & dressings ----
  W('marinara', 'Marinara / pasta sauce (jarred, typical)', 'Sauces & dressings', [56, 1.6, 8, 2], { cup: 250 }, 'cup', 0.5),
  W('marinara-oil', 'Marinara, olive oil style (Rao\'s type)', 'Sauces & dressings', [80, 1.6, 4.8, 5.6], { cup: 250 }, 'cup', 0.5),
  W('alfredo', 'Alfredo sauce (jarred, typical)', 'Sauces & dressings', [148, 3.3, 4.9, 13.1], { cup: 244 }, 'cup', 0.25),
  W('vodka-sauce', 'Vodka sauce (jarred, typical)', 'Sauces & dressings', [80, 2, 6.4, 4.8], { cup: 250 }, 'cup', 0.5),
  W('pesto', 'Basil pesto', 'Sauces & dressings', [330, 5, 5, 32], { tbsp: 15, cup: 240 }, 'tbsp', 2),
  S('cfa-sauce', 'Chick-fil-A Sauce', 'Sauces & dressings', [140, 0, 6, 13], { container: 1 }, ['chick fil a', 'cfa']),
  S('cfa-polynesian', 'Chick-fil-A Polynesian Sauce', 'Sauces & dressings', [110, 0, 13, 6], { container: 1 }, ['chick fil a', 'cfa']),
  S('cfa-honey-mustard', 'Chick-fil-A Honey Mustard Sauce', 'Sauces & dressings', [50, 0, 10, 1], { container: 1 }, ['chick fil a', 'cfa']),
  S('cfa-ranch', 'Chick-fil-A Garden Herb Ranch Sauce', 'Sauces & dressings', [100, 1, 1, 10], { container: 1 }, ['chick fil a', 'cfa']),
  S('cfa-buffalo', 'Chick-fil-A Zesty Buffalo Sauce', 'Sauces & dressings', [25, 0, 1, 2.5], { container: 1 }, ['chick fil a', 'cfa']),
  S('cfa-bbq', 'Chick-fil-A Barbeque Sauce', 'Sauces & dressings', [45, 0, 11, 0], { container: 1 }, ['chick fil a', 'cfa']),
  S('cfa-sriracha', 'Chick-fil-A Sweet & Spicy Sriracha Sauce', 'Sauces & dressings', [45, 0, 11, 0], { container: 1 }, ['chick fil a', 'cfa']),
  S('canes-sauce', 'Raising Cane\'s Sauce', 'Sauces & dressings', [190, 0, 6, 19], { cup: 1 }, ['canes']),
  W('buffalo-sauce', 'Buffalo hot sauce', 'Sauces & dressings', [40, 0.5, 2, 3.5], { tbsp: 16 }, 'tbsp', 2),
  W('honey-mustard', 'Honey mustard (bottled)', 'Sauces & dressings', [310, 1, 23, 24], { tbsp: 15 }, 'tbsp', 2),
  W('soy-sauce', 'Soy sauce', 'Sauces & dressings', [53, 8, 4.9, 0.6], { tbsp: 16 }, 'tbsp', 1),
  W('italian-dressing', 'Italian dressing', 'Sauces & dressings', [240, 0.4, 11, 21], { tbsp: 15 }, 'tbsp', 2),

  // ---- Pizza (no pork toppings) ----
  W('pizza-cheese', 'Cheese pizza, regular crust', 'Pizza', [266, 11.4, 33.3, 9.7], { 'slice (14 in)': 107 }, 'slice (14 in)', 2),
  W('pizza-thin', 'Cheese pizza, thin crust', 'Pizza', [283, 12.4, 28.5, 13], { 'slice (14 in)': 80 }, 'slice (14 in)', 2),
  W('pizza-chicken', 'Chicken pizza (BBQ or grilled)', 'Pizza', [245, 12.6, 28.4, 8.8], { 'slice (14 in)': 115 }, 'slice (14 in)', 2),
  W('pizza-veggie', 'Veggie pizza', 'Pizza', [235, 10, 29.4, 8.6], { 'slice (14 in)': 115 }, 'slice (14 in)', 2),
  W('pizza-beef', 'Beef topping pizza', 'Pizza', [272, 12, 27.6, 12.4], { 'slice (14 in)': 115 }, 'slice (14 in)', 2),
  W('pizza-frozen', 'Frozen cheese pizza', 'Pizza', [268, 11.3, 30.7, 11.3], { 'serving (1/4 pizza)': 132 }, 'serving (1/4 pizza)', 1),

  // ---- Vegetables ----
  W('broccoli', 'Broccoli, cooked', 'Vegetables', [35, 2.4, 7.2, 0.4], { cup: 156 }, 'cup', 1),
  W('cauliflower', 'Cauliflower, cooked', 'Vegetables', [23, 1.8, 4.1, 0.5], { cup: 124 }, 'cup', 1),
  W('asparagus', 'Asparagus, cooked', 'Vegetables', [22, 2.4, 4.1, 0.2], { spear: 15, cup: 180 }, 'spear', 6),
  W('green-beans', 'Green beans, cooked', 'Vegetables', [35, 1.9, 7.9, 0.3], { cup: 125 }, 'cup', 1),
  W('spinach', 'Spinach, raw', 'Vegetables', [23, 2.9, 3.6, 0.4], { cup: 30 }, 'cup', 2),
  W('romaine', 'Romaine lettuce', 'Vegetables', [17, 1.2, 3.3, 0.3], { cup: 47 }, 'cup', 2),
  W('iceberg', 'Iceberg lettuce', 'Vegetables', [14, 0.9, 3, 0.1], { cup: 72 }, 'cup', 2),
  W('salad-mix', 'Mixed greens', 'Vegetables', [20, 1.5, 3.7, 0.2], { cup: 36 }, 'cup', 2),
  W('carrots', 'Carrots, raw', 'Vegetables', [41, 0.9, 9.6, 0.2], { 'medium carrot': 61, cup: 128 }, 'medium carrot', 1),
  W('bell-pepper', 'Bell pepper', 'Vegetables', [31, 1, 6, 0.3], { 'medium pepper': 119, cup: 149 }, 'medium pepper', 1),
  W('tomato', 'Tomato', 'Vegetables', [18, 0.9, 3.9, 0.2], { 'medium tomato': 123, cup: 180 }, 'medium tomato', 1),
  W('cucumber', 'Cucumber', 'Vegetables', [15, 0.7, 3.6, 0.1], { cup: 104 }, 'cup', 1),
  W('onion', 'Onion', 'Vegetables', [40, 1.1, 9.3, 0.1], { 'medium onion': 110, cup: 160 }, 'medium onion', 0.5),
  W('corn', 'Sweet corn, cooked', 'Vegetables', [96, 3.4, 21, 1.5], { cup: 145, ear: 90 }, 'cup', 0.5),
  W('zucchini', 'Zucchini, cooked', 'Vegetables', [17, 1.2, 3.1, 0.3], { cup: 180 }, 'cup', 1),
  W('mushrooms', 'Mushrooms, cooked', 'Vegetables', [28, 2.2, 5.3, 0.5], { cup: 156 }, 'cup', 0.5),
  W('black-beans', 'Black beans, cooked', 'Vegetables', [132, 8.9, 23.7, 0.5], { cup: 172 }, 'cup', 0.5),
  W('chickpeas', 'Chickpeas, cooked', 'Vegetables', [164, 8.9, 27.4, 2.6], { cup: 164 }, 'cup', 0.5),
  W('avocado', 'Avocado', 'Vegetables', [160, 2, 8.5, 14.7], { avocado: 136, cup: 150 }, 'avocado', 0.5),
  W('stir-fry-veg', 'Frozen stir fry vegetables, cooked', 'Vegetables', [35, 2, 7, 0.2], { cup: 135 }, 'cup', 1),

  // ---- Fruit ----
  W('banana', 'Banana', 'Fruit', [89, 1.1, 22.8, 0.3], { 'medium banana': 118 }, 'medium banana', 1),
  W('apple', 'Apple', 'Fruit', [52, 0.3, 13.8, 0.2], { 'medium apple': 182 }, 'medium apple', 1),
  W('orange', 'Orange', 'Fruit', [47, 0.9, 11.8, 0.1], { 'medium orange': 131 }, 'medium orange', 1),
  W('strawberries', 'Strawberries', 'Fruit', [32, 0.7, 7.7, 0.3], { cup: 152 }, 'cup', 1),
  W('blueberries', 'Blueberries', 'Fruit', [57, 0.7, 14.5, 0.3], { cup: 148 }, 'cup', 1),
  W('grapes', 'Grapes', 'Fruit', [69, 0.7, 18.1, 0.2], { cup: 151 }, 'cup', 1),
  W('watermelon', 'Watermelon', 'Fruit', [30, 0.6, 7.6, 0.2], { cup: 152 }, 'cup', 2),
  W('pineapple', 'Pineapple', 'Fruit', [50, 0.5, 13.1, 0.1], { cup: 165 }, 'cup', 1),

  // ---- Snacks & nuts (sauces have their own section) ----
  W('pb', 'Peanut butter', 'Snacks & nuts', [588, 25, 20, 50], { tbsp: 16 }, 'tbsp', 2),
  W('almonds', 'Almonds', 'Snacks & nuts', [579, 21.2, 21.6, 49.9], { 'almond': 1.2 }, 'oz', 1),
  W('olive-oil', 'Olive oil', 'Sauces & dressings', [884, 0, 0, 100], { tbsp: 13.5, tsp: 4.5 }, 'tbsp', 1),
  W('honey', 'Honey', 'Sauces & dressings', [304, 0.3, 82.4, 0], { tbsp: 21 }, 'tbsp', 1),
  W('ketchup', 'Ketchup', 'Sauces & dressings', [101, 1, 27.4, 0.1], { tbsp: 17 }, 'tbsp', 1),
  W('ranch', 'Ranch dressing', 'Sauces & dressings', [430, 1.3, 6, 44.5], { tbsp: 15 }, 'tbsp', 2),
  W('mayo', 'Mayonnaise', 'Sauces & dressings', [680, 1, 0.6, 75], { tbsp: 13.8 }, 'tbsp', 1),
  W('salsa', 'Salsa', 'Sauces & dressings', [36, 1.5, 7, 0.2], { tbsp: 16 }, 'tbsp', 2),
  W('hummus', 'Hummus', 'Sauces & dressings', [166, 7.9, 14.3, 9.6], { tbsp: 15 }, 'tbsp', 2),
  W('sour-cream', 'Sour cream', 'Sauces & dressings', [198, 2.4, 4.6, 19.4], { tbsp: 12 }, 'tbsp', 2),
  W('bbq-sauce', 'BBQ sauce', 'Sauces & dressings', [172, 0.8, 40.8, 0.6], { tbsp: 17 }, 'tbsp', 2),
  W('teriyaki', 'Teriyaki sauce', 'Sauces & dressings', [89, 5.9, 15.6, 0], { tbsp: 18 }, 'tbsp', 1),
  W('chips', 'Potato chips', 'Snacks & nuts', [536, 7, 53, 34.6], { 'small bag (1 oz)': 28 }, 'small bag (1 oz)', 1),
  W('popcorn', 'Popcorn, air popped', 'Snacks & nuts', [387, 12.9, 77.8, 4.5], { cup: 8 }, 'cup', 3),
  W('dark-choc', 'Dark chocolate (70%)', 'Snacks & nuts', [598, 7.8, 45.9, 42.6], { square: 10 }, 'square', 2),
  S('protein-bar', 'Protein bar (typical, 20 g protein)', 'Snacks & nuts', [200, 20, 22, 7], { bar: 1 }),
  S('rice-cake', 'Rice cake, plain', 'Snacks & nuts', [35, 0.7, 7.3, 0.3], { cake: 1 }),

  // ---- Drinks: energy, soda, protein ----
  S('celsius', 'Celsius (12 oz)', 'Drinks', [10, 0, 2, 0], { can: 1, 'fl oz': 1 / 12 }, ['energy', 'zero']),
  S('alani', 'Alani Nu (12 oz)', 'Drinks', [10, 0, 3, 0], { can: 1, 'fl oz': 1 / 12 }, ['energy', 'zero']),
  S('ghost', 'Ghost Energy (16 oz)', 'Drinks', [5, 0, 1, 0], { can: 1, 'fl oz': 1 / 16 }, ['energy', 'zero']),
  S('monster-ultra', 'Monster Zero Ultra (16 oz)', 'Drinks', [10, 0, 2, 0], { can: 1, 'fl oz': 1 / 16 }, ['energy', 'zero']),
  S('c4', 'C4 Energy (16 oz)', 'Drinks', [0, 0, 0, 0], { can: 1, 'fl oz': 1 / 16 }, ['energy', 'zero']),
  S('bang', 'Bang (16 oz)', 'Drinks', [0, 0, 0, 0], { can: 1, 'fl oz': 1 / 16 }, ['energy', 'zero']),
  S('redbull-sf', 'Red Bull Sugarfree (8.4 oz)', 'Drinks', [5, 0, 1, 0], { can: 1, 'fl oz': 1 / 8.4 }, ['energy', 'zero']),
  S('redbull', 'Red Bull (8.4 oz)', 'Drinks', [110, 1, 28, 0], { can: 1, 'fl oz': 1 / 8.4 }, ['energy']),
  S('monster', 'Monster Energy original (16 oz)', 'Drinks', [230, 0, 57, 0], { can: 1, 'fl oz': 1 / 16 }, ['energy']),
  S('diet-coke', 'Diet Coke (12 oz)', 'Drinks', [0, 0, 0, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda', 'zero']),
  S('coke-zero', 'Coke Zero Sugar (12 oz)', 'Drinks', [0, 0, 0, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda', 'zero']),
  S('pepsi-zero', 'Pepsi Zero Sugar (12 oz)', 'Drinks', [0, 0, 0, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda', 'zero']),
  S('diet-dp', 'Diet Dr Pepper (12 oz)', 'Drinks', [0, 0, 0, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda', 'zero']),
  S('sprite-zero', 'Sprite Zero (12 oz)', 'Drinks', [0, 0, 0, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda', 'zero']),
  S('diet-dew', 'Diet Mountain Dew (12 oz)', 'Drinks', [10, 0, 0, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda', 'zero']),
  S('coke', 'Coca-Cola (12 oz)', 'Drinks', [140, 0, 39, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda']),
  S('pepsi', 'Pepsi (12 oz)', 'Drinks', [150, 0, 41, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda']),
  S('sprite', 'Sprite (12 oz)', 'Drinks', [140, 0, 38, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda']),
  S('dr-pepper', 'Dr Pepper (12 oz)', 'Drinks', [150, 0, 40, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda']),
  S('mtn-dew', 'Mountain Dew (12 oz)', 'Drinks', [170, 0, 46, 0], { can: 1, 'fl oz': 1 / 12 }, ['soda']),
  S('gatorade', 'Gatorade (20 oz)', 'Drinks', [140, 0, 36, 0], { bottle: 1, 'fl oz': 1 / 20 }, ['sports']),
  S('gatorade-zero', 'Gatorade Zero (20 oz)', 'Drinks', [10, 0, 1, 0], { bottle: 1, 'fl oz': 1 / 20 }, ['sports', 'zero']),
  S('oj', 'Orange juice', 'Drinks', [110, 2, 26, 0], { cup: 1, 'fl oz': 1 / 8 }, ['juice']),
  S('coffee-black', 'Coffee, black', 'Drinks', [2, 0.3, 0, 0], { cup: 1 }, ['coffee', 'zero']),
  S('core-power', 'Fairlife Core Power 26 g (14 oz)', 'Drinks', [170, 26, 8, 4.5], { bottle: 1 }, ['protein']),
  S('premier', 'Premier Protein shake (11 oz)', 'Drinks', [160, 30, 4, 3], { bottle: 1 }, ['protein']),
];
FOODS.push(...GROCERY); // everyday grocery items live in foods-grocery.js

// ---------------- "I didn't measure" portions ----------------
// Small / Normal / Big for when you ate it without measuring. Sizes are amounts a dietitian
// would call a small, typical and large helping, with a hand or plate picture to compare.
// Each entry: [size, hint], where size is cups (c), oz of weight (oz) or tbsp/tsp.
export const PORTION_GUIDES = {
  meat: { small: [{ oz: 3 }, 'palm of your hand'], normal: [{ oz: 5 }, 'a full chicken breast'], big: [{ oz: 8 }, 'a big steak, two palms'] },
  rice: { small: [{ c: 0.5 }, 'half a fist'], normal: [{ c: 1 }, 'about the size of your fist'], big: [{ c: 2 }, 'a big bowl'] },
  pasta: { small: [{ c: 1 }, 'a side portion'], normal: [{ c: 1.5 }, 'a normal plate at home'], big: [{ c: 2.5 }, 'a restaurant plate or seconds'] },
  veg: { small: [{ c: 0.5 }, 'half a fist'], normal: [{ c: 1 }, 'about the size of your fist'], big: [{ c: 2 }, 'half your plate'] },
  leafy: { small: [{ c: 1 }, 'a handful'], normal: [{ c: 2 }, 'a side salad'], big: [{ c: 4 }, 'a big salad bowl'] },
  pastaSauce: { small: [{ c: 0.25 }, 'a light coating'], normal: [{ c: 0.5 }, 'one ladle'], big: [{ c: 1 }, 'extra saucy'] },
  condiment: { small: [{ tbsp: 1 }, 'about your thumb tip'], normal: [{ tbsp: 2 }, 'a ping pong ball'], big: [{ tbsp: 4 }, 'two ping pong balls'] },
  fat: { small: [{ tsp: 1 }, 'a fingertip'], normal: [{ tbsp: 1 }, 'about your thumb'], big: [{ tbsp: 2 }, 'two thumbs'] },
  nuts: { small: [{ oz: 0.5 }, 'a few pieces'], normal: [{ oz: 1 }, 'a small handful'], big: [{ oz: 2 }, 'a big handful'] },
};

const KIND_BY_ID = {
  'rice-white': 'rice', 'rice-brown': 'rice', 'rice-jasmine': 'rice', 'rice-basmati': 'rice', quinoa: 'rice', oats: null,
  pasta: 'pasta', 'pasta-ww': 'pasta', 'egg-noodles': 'pasta', tortellini: 'pasta', ravioli: 'pasta', 'mac-cheese': 'pasta', 'spaghetti-meat': 'pasta',
  spinach: 'leafy', romaine: 'leafy', iceberg: 'leafy', 'salad-mix': 'leafy',
  marinara: 'pastaSauce', 'marinara-oil': 'pastaSauce', alfredo: 'pastaSauce', 'vodka-sauce': 'pastaSauce',
  'olive-oil': 'fat', butter: 'fat', almonds: 'nuts', pb: 'condiment',
  'beef-jerky': null, avocado: null, 'stir-fry-veg': 'veg', 'fries-home': null,
};

function kindFor(food) {
  if (!food.g) return null;
  if (food.id in KIND_BY_ID) return KIND_BY_ID[food.id];
  if (['Chicken', 'Beef', 'Lamb', 'Seafood & other protein'].includes(food.cat)) return 'meat';
  if (food.cat === 'Vegetables') return food.u && food.u.cup ? 'veg' : null;
  if (food.cat === 'Sauces & dressings') return 'condiment';
  return null;
}

/** Grams for one guide size, or null if this food can't express it (e.g. no cup weight). */
function guideGrams(food, size) {
  if (size.oz) return size.oz * 28.349523125;
  const cup = food.u && food.u.cup;
  const tbsp = (food.u && food.u.tbsp) || (cup ? cup / 16 : null);
  if (size.c) return cup ? size.c * cup : null;
  if (size.tbsp) return tbsp ? size.tbsp * tbsp : null;
  if (size.tsp) return (food.u && food.u.tsp) || (tbsp ? tbsp / 3 : null);
  return null;
}

const sizeText = (size) => {
  const q = (n) => ({ 0.25: '¼', 0.5: '½', 1.5: '1½', 2.5: '2½' }[n] || String(n));
  if (size.oz) return `${q(size.oz)} oz`;
  if (size.c) return `${q(size.c)} cup${size.c > 1 ? 's' : ''}`;
  if (size.tbsp) return `${q(size.tbsp)} tbsp`;
  return `${q(size.tsp)} tsp`;
};

/** Attach food.pg = { 'small portion': { g, hint }, ... } to every food that has a guide. */
export function attachGuide(food) {
  const kind = kindFor(food);
  if (!kind) return food;
  const guide = PORTION_GUIDES[kind];
  const pg = {};
  for (const [label, [size, hint]] of Object.entries(guide)) {
    const g = guideGrams(food, size);
    if (!g) return food; // all three sizes or none
    pg[`${label} portion`] = { g: Math.round(g * 10) / 10, hint: `${sizeText(size)}, ${hint}` };
  }
  food.pg = pg;
  food.pgKind = kind;
  return food;
}
FOODS.forEach(attachGuide);

const byId = new Map(FOODS.map((f) => [f.id, f]));
export const getFood = (id) => byId.get(id) || null;

attachExtras(FOODS);

// Everyday staples float to the top of search results
const POPULAR = { 'chk-breast': 12, 'rice-white': 12, egg: 12, 'beef-90': 8, 'beef-sirloin': 6, 'lamb-ground': 6, 'pizza-cheese': 8, 'greek-yogurt': 6, banana: 6, 'diet-coke': 6, celsius: 6, broccoli: 6, salmon: 6, 'potato': 4, oats: 6 };

/** Simple ranked search: all words must match; earlier/whole-word matches rank higher. */
export function searchFoods(query, pool = FOODS, limit = 40) {
  const words = normalize(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const scored = [];
  for (const food of pool) {
    const hay = normalize(`${food.name} ${food.cat} ${(food.tags || []).join(' ')} ${food.brand || ''}`);
    let score = 0;
    let ok = true;
    for (const w of words) {
      const idx = hay.indexOf(w);
      if (idx === -1) { ok = false; break; }
      score += idx === 0 ? 30 : hay.includes(' ' + w) ? 15 : 5;
      if (normalize(food.name).startsWith(w)) score += 20;
      if (normalize(food.name).includes(w)) score += 25;
      else if (normalize(food.cat).includes(w)) score += 6; // category match counts, but less than the name
    }
    if (ok) scored.push({ food, score: score + (POPULAR[food.id] || 0) - food.name.length * 0.1 });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.food);
}

export function normalize(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

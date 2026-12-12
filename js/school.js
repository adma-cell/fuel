// Bellevue School District 405 high school lunch.
// Numbers: the district's digital menu (My School Menus by Health-e Pro, Bellevue High School
// "High School Lunch Menu SY26-27"), which lists calories and macros for every item. Daily
// entrées are served as combos, so each one already includes its listed sides.
// n = [kcal, protein g, carbs g, fat g] per serving.

const OFFICIAL = 'Official numbers from the BSD digital menu (My School Menus).';
const I = (id, name, section, n, note = '') => ({
  id: `bsd-${id}`, name, section, n, u: { serving: 1 }, du: 'serving', dq: 1, g: false,
  cat: 'School lunch', brand: 'BSD school lunch', src: 'BSD 405 digital menu', note: note ? `${OFFICIAL} ${note}` : OFFICIAL,
  tags: ['school', 'bsd', 'lunch'],
});

export const SCHOOL = {
  id: 'bsd405-hs',
  name: 'BSD 405 school lunch',
  level: 'High school',
  menuMonth: '2026-12',
  source: 'BSD digital menu, High School Lunch SY26-27 (Bellevue High School)',
  official: true,
};

export const SCHOOL_ITEMS = [
  // ---- daily entrées (December), each a combo with its sides ----
  I('ramen', 'Shoyu chicken ramen', 'Entrée', [390, 22, 37, 17]),
  I('salmon-burger', 'Muckleshoot salmon burger with baked fries and Bellevue sauce', 'Entrée', [531, 25, 56, 23]),
  I('bellevue-sauce', 'Bellevue sauce (extra)', 'Side', [110, 0, 4, 10]),
  I('butter-chicken', 'Butter chicken with rice', 'Entrée', [465, 25, 59, 13]),
  I('butter-chickpeas', 'Butter chickpeas with rice (vegetarian)', 'Entrée', [428, 10, 72, 10]),
  I('turkey-bacon-burger', 'Turkey bacon cheeseburger with baked tots', 'Entrée', [520, 25, 44, 27]),
  I('chicken-alfredo', 'Chicken Alfredo with penne and garlic knot', 'Entrée', [520, 27, 64, 19]),
  I('veg-alfredo', 'Vegetarian Alfredo with penne and garlic knot', 'Entrée', [569, 28, 64, 25]),
  I('teriyaki-chicken', 'Teriyaki chicken with brown rice and broccoli (gluten free)', 'Entrée', [424, 28, 63, 7]),
  I('mini-bites', 'Jalapeño cheezy bites with marinara and garlic knot (vegetarian)', 'Entrée', [445, 23, 53, 15]),
  I('toasted-cheese', 'Toasted cheese sandwich with tomato soup (vegetarian)', 'Entrée', [451, 20, 46, 20]),
  I('buffalo-chicken-sandwich', 'Grilled chicken sandwich with buffalo sauce and baked fries', 'Entrée', [420, 29, 47, 14]),
  I('pollock', 'Fish basket: Alaska pollock wedge with baked fries and wheat roll', 'Entrée', [390, 19, 47, 14]),
  I('tartar', 'Tartar sauce', 'Side', [140, 0, 1, 15]),
  I('orange-chicken', 'Mandarin orange chicken with brown rice and green beans', 'Entrée', [323, 16, 58, 5]),
  I('corndog', 'Ballpark chicken corndog with baked fries', 'Entrée', [360, 10, 50, 13]),
  I('hot-honey-croissant', 'Hot honey crispy chicken croissant sandwich with tots', 'Entrée', [680, 30, 78, 27]),
  // ---- grill line (every day, with baked fries) ----
  I('spicy-chicken-burger', 'Spicy chicken burger and fries', 'Grill line', [560, 22, 72, 22]),
  I('cheeseburger', 'Cheeseburger with baked fries', 'Grill line', [470, 23, 48, 21]),
  I('hamburger', 'Hamburger with baked fries', 'Grill line', [430, 20, 48, 18]),
  I('kickin-burger', 'Veggie burger and fries (vegetarian)', 'Grill line', [490, 21, 61, 20]),
  I('green-chili-burrito', 'Bean and cheese burrito with baked fries (vegetarian)', 'Grill line', [578, 18, 72, 23]),
  // ---- pizza by the slice (every day) ----
  I('pizza-cheese', 'Cheese pizza slice', 'Pizza', [400, 19, 43, 16]),
  I('pizza-meat', 'Meat lover\'s pizza slice', 'Pizza', [455, 22, 43, 22], 'Toppings usually include pork.'),
  I('pizza-cbr', 'Chicken bacon ranch pizza slice (seasonal)', 'Pizza', [480, 25, 44, 21], 'Ask whether the bacon is turkey or pork.'),
  I('pizza-veggie', 'Veggie supreme pizza slice (seasonal)', 'Pizza', [407, 19, 44, 16]),
  // ---- deli (every day) ----
  I('turkey-hoagie', 'Italian turkey combo sub', 'Deli and salad', [405, 31, 33, 16]),
  I('sunbutter-jelly', 'Sunbutter and jelly sandwich with sunflower seeds (vegetarian)', 'Deli and salad', [595, 21, 59, 33]),
  I('chicken-caesar', 'Chicken Caesar salad', 'Deli and salad', [335, 30, 34, 10]),
  I('caesar-dressing', 'Caesar dressing', 'Deli and salad', [140, 1, 2, 14]),
  I('ranch', 'Ranch dressing', 'Deli and salad', [100, 0, 1, 11]),
  // ---- every day ----
  I('salad-bar', 'Salad bar plate (fruits and veggies)', 'Salad bar and milk', [80, 2, 17, 1], 'About 1 cup of vegetables and one fruit, added up from the menu\'s listed items. Add a second if you load up.'),
  I('fruit', 'Fresh fruit (apple, orange or banana)', 'Salad bar and milk', [80, 1, 20, 0]),
  I('milk-1', 'Milk, 1% white (8 oz)', 'Salad bar and milk', [110, 8, 13, 2.5]),
  I('milk-choc', 'Chocolate milk, fat free (8 oz)', 'Salad bar and milk', [120, 8, 22, 0]),
];

const byId = new Map(SCHOOL_ITEMS.map((x) => [x.id, x]));
export const getSchoolItem = (id) => byId.get(id) || null;

// The day's entrée(s) and what comes with them. "main" items are the tray.
const D = (main, sides = []) => ({ main: main.map((x) => `bsd-${x}`), sides: sides.map((x) => `bsd-${x}`) });
export const SCHOOL_DAYS = {
  '2026-12-01': D(['ramen']),
  '2026-12-02': D(['salmon-burger']),
  '2026-12-03': D(['butter-chicken', 'butter-chickpeas']),
  '2026-12-04': D(['turkey-bacon-burger']),
  '2026-12-07': D(['chicken-alfredo', 'veg-alfredo']),
  '2026-12-08': D(['teriyaki-chicken']),
  '2026-12-09': D(['mini-bites']),
  '2026-12-10': D(['toasted-cheese']),
  '2026-12-11': D(['buffalo-chicken-sandwich']),
  '2026-12-14': D(['pollock'], ['tartar']),
  '2026-12-15': D(['orange-chicken']),
  '2026-12-16': D(['corndog']),
  '2026-12-17': D(['hot-honey-croissant']),
  '2026-12-18': { main: [], sides: [], note: 'Kitchen\'s choice today. Pick from the grill line, pizza or deli, or check the digital menu.' },
};
export const BREAKS = [{ from: '2026-12-21', to: '2027-01-01', name: 'Winter break' }];

/** Always-available sections, in cafeteria order. */
export const DAILY_SECTIONS = ['Grill line', 'Pizza', 'Deli and salad', 'Salad bar and milk'];
export const dailyItems = (section) => SCHOOL_ITEMS.filter((x) => x.section === section);

/**
 * What's at school on a date.
 * @returns { status: 'menu'|'weekend'|'break'|'unknown', day?, breakName? }
 */
export function schoolDay(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dow = new Date(y, m - 1, d, 12).getDay();
  if (dow === 0 || dow === 6) return { status: 'weekend' };
  const br = BREAKS.find((b) => iso >= b.from && iso <= b.to);
  if (br) return { status: 'break', breakName: br.name };
  if (SCHOOL_DAYS[iso]) return { status: 'menu', day: SCHOOL_DAYS[iso] };
  return { status: 'unknown' };
}

/** The usual tray: the entrée combo + any extra sides + 1% milk. */
export function trayFor(day, mainId = day.main[0]) {
  if (!mainId) return [];
  return [mainId, ...day.sides, 'bsd-milk-1'].map(getSchoolItem).filter(Boolean);
}

// ------------------------------------------------------------------ BREAKFAST
// BSD high school breakfast (December 2026 printed menu: Bellevue, Interlake, Newport, Sammamish).
// The printed menu has no nutrition, so these are estimates for a standard school breakfast
// portion of each item. Every breakfast comes with milk and the fruit bar.
const EST = 'Estimate for a standard school portion. The BSD digital menu (My School Menus) has the exact numbers.';
const B = (id, name, section, n, na, sug, note = '') => ({
  id: `bsd-b-${id}`, name, section, n, u: { serving: 1 }, du: 'serving', dq: 1, g: false,
  cat: 'School breakfast', brand: 'BSD school breakfast', src: 'BSD 405 breakfast menu (estimate)',
  note: note ? `${EST} ${note}` : EST, tags: ['school', 'bsd', 'breakfast'], x: { na, sug }, xApprox: true,
});

export const BREAKFAST_ITEMS = [
  // ---- featured entrée, one per weekday ----
  B('pancake-bites', 'Whole grain pancake bites', 'Featured', [220, 4, 38, 6], 300, 8),
  B('waffles', 'Mini maple waffles', 'Featured', [200, 4, 34, 6], 290, 9),
  B('stuffed-bagels', 'Strawberry and cheese stuffed mini bagels', 'Featured', [260, 9, 38, 8], 300, 9),
  B('pancake-sausage', 'Pancake-wrapped chicken sausage', 'Featured', [230, 8, 28, 10], 450, 7),
  B('french-toast', 'French toast', 'Featured', [240, 5, 36, 9], 250, 9),
  // ---- every day ----
  B('cereal', 'Whole grain cereal (1 bowl)', 'Every day', [110, 2, 24, 1.5], 180, 6),
  B('banana-bread', 'Banana bread', 'Every day', [210, 3, 32, 8], 190, 14),
  B('cinnamon-roll', 'Cinnamon roll (whole grain)', 'Every day', [260, 5, 42, 8], 240, 14),
  B('oat-bar', 'Oatmeal chocolate chip breakfast bar', 'Every day', [200, 3, 30, 8], 150, 12),
  B('turkey-melt', 'Turkey sausage, egg and cheese English muffin', 'Every day', [290, 17, 27, 12], 700, 2),
  B('egg-melt', 'Egg and cheese English muffin', 'Every day', [240, 12, 26, 10], 520, 2),
  B('parfait', 'Fruit-topped yogurt parfait with bunny crackers', 'Every day', [230, 8, 40, 4], 160, 17),
];
const bById = new Map(BREAKFAST_ITEMS.map((x) => [x.id, x]));
export const getBreakfastItem = (id) => bById.get(id) || getSchoolItem(id);

// Monday..Friday featured entrée
export const BREAKFAST_WEEK = { 1: 'bsd-b-pancake-bites', 2: 'bsd-b-waffles', 3: 'bsd-b-stuffed-bagels', 4: 'bsd-b-pancake-sausage', 5: 'bsd-b-french-toast' };
export const breakfastDaily = () => BREAKFAST_ITEMS.filter((x) => x.section === 'Every day');

/**
 * Breakfast on a date. The featured entrée follows the weekday, so it still works for
 * school days the lunch menu doesn't cover yet (marked guess: true).
 * @returns { status: 'menu'|'weekend'|'break', featured?, guess? }
 */
export function breakfastDay(iso) {
  const sd = schoolDay(iso);
  if (sd.status === 'weekend' || sd.status === 'break') return sd;
  const [y, m, d] = iso.split('-').map(Number);
  const dow = new Date(y, m - 1, d, 12).getDay();
  return { status: 'menu', featured: BREAKFAST_WEEK[dow], guess: sd.status !== 'menu' };
}

/** Breakfast tray: the pick + 1% milk + a fruit. */
export function breakfastTray(mainId) {
  return [mainId, 'bsd-milk-1', 'bsd-fruit'].map(getBreakfastItem).filter(Boolean);
}

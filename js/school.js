// Bellevue School District 405 high school lunch.
// Menu: BSD "2026 December High School Menu" (printed PDF), which covers all BSD high schools
// including Big Picture and International. The printed menu has no nutrition facts, so calories
// here are ESTIMATES for standard high school portions until official numbers from the
// district's digital menu (My School Menus) replace them. Each item says which it is.
// n = [kcal, protein g, carbs g, fat g] per serving.

const EST = 'Estimate for a standard school portion. Exact numbers: BSD digital menu (My School Menus).';
const I = (id, name, section, n, note = '') => ({
  id: `bsd-${id}`, name, section, n, u: { serving: 1 }, du: 'serving', dq: 1, g: false,
  cat: 'School lunch', brand: 'BSD school lunch', src: 'BSD 405 menu (calories estimated)', note: note || EST,
  tags: ['school', 'bsd', 'lunch'],
});

export const SCHOOL = {
  id: 'bsd405-hs',
  name: 'BSD 405 school lunch',
  level: 'High school',
  menuMonth: '2026-12',
  source: 'BSD December 2026 High School Menu',
  official: false, // flips to true when numbers come from the digital menu
};

export const SCHOOL_ITEMS = [
  // ---- daily entrées (December) ----
  I('dumpling-soup', 'Chicken and vegetable dumpling soup', 'Entrée', [330, 18, 42, 10]),
  I('salmon-burger', 'Muckleshoot salmon burger', 'Entrée', [420, 24, 38, 18]),
  I('bellevue-sauce', 'Bellevue sauce', 'Side', [60, 0, 3, 5]),
  I('butter-chicken', 'Butter chicken', 'Entrée', [300, 22, 10, 19]),
  I('butter-chickpeas', 'Butter chickpeas (vegetarian)', 'Entrée', [260, 10, 30, 12]),
  I('steamed-rice', 'Steamed rice', 'Side', [205, 4, 45, 0.5]),
  I('turkey-bacon-burger', 'Turkey bacon cheeseburger', 'Entrée', [480, 28, 34, 25]),
  I('chicken-alfredo', 'Chicken Alfredo with penne', 'Entrée', [450, 28, 50, 14]),
  I('veg-alfredo', 'Vegetarian Alfredo with penne', 'Entrée', [380, 14, 52, 13]),
  I('garlic-knot', 'Garlic knot', 'Side', [140, 4, 22, 4]),
  I('teriyaki-chicken', 'Teriyaki chicken (gluten free)', 'Entrée', [230, 24, 14, 8]),
  I('broccoli', 'Steamed broccoli', 'Side', [25, 2, 5, 0]),
  I('brown-sticky-rice', 'Sticky brown rice', 'Side', [220, 5, 45, 2]),
  I('mini-bites', 'Jalapeño and mozzarella stuffed mini bites (vegetarian)', 'Entrée', [300, 12, 30, 14]),
  I('marinara', 'Marinara cup', 'Side', [30, 1, 6, 0.5]),
  I('toasted-cheese', 'Toasted cheese sandwich (vegetarian)', 'Entrée', [360, 15, 34, 18]),
  I('tomato-soup', 'Tomato soup', 'Side', [130, 3, 22, 3]),
  I('buffalo-chicken-sandwich', 'Grilled chicken sandwich with spicy buffalo sauce', 'Entrée', [380, 30, 36, 12]),
  I('pollock', 'Alaskan pollock wedge', 'Entrée', [240, 14, 20, 11]),
  I('wheat-roll', 'Wheat roll', 'Side', [110, 4, 20, 2]),
  I('tartar', 'Tartar sauce', 'Side', [70, 0, 2, 7]),
  I('orange-chicken', 'Mandarin orange chicken', 'Entrée', [320, 20, 34, 11]),
  I('green-beans', 'Steamed green beans', 'Side', [20, 1, 4, 0]),
  I('corndog', 'Whole grain chicken corndog', 'Entrée', [250, 11, 25, 12]),
  I('hot-honey-croissant', 'Hot honey crispy chicken croissant sandwich', 'Entrée', [480, 22, 42, 25]),
  // ---- sides used every day ----
  I('baked-fries', 'Baked fries', 'Side', [180, 2, 26, 7]),
  I('baked-tots', 'Baked tots', 'Side', [170, 2, 21, 9]),
  // ---- grill line (every day) ----
  I('spicy-chicken-burger', 'Spicy chicken burger', 'Grill line', [420, 22, 40, 19]),
  I('cheeseburger', 'Cheeseburger', 'Grill line', [380, 22, 32, 18]),
  I('hamburger', 'Hamburger', 'Grill line', [330, 19, 31, 14]),
  I('kickin-burger', 'Kickin\' burger (vegetarian)', 'Grill line', [340, 16, 38, 13]),
  I('green-chili-burrito', 'Green chili and cheese burrito (vegetarian)', 'Grill line', [380, 15, 48, 14]),
  // ---- pizza by the slice (every day) ----
  I('pizza-cheese', 'Cheese pizza slice', 'Pizza', [300, 16, 36, 10]),
  I('pizza-meat', 'Meat lover\'s pizza slice', 'Pizza', [350, 18, 34, 16], `${EST} Toppings usually include pork.`),
  I('pizza-cbr', 'Chicken bacon ranch pizza slice (seasonal)', 'Pizza', [340, 20, 34, 14], `${EST} Ask whether the bacon is turkey or pork.`),
  // ---- deli (every day) ----
  I('turkey-hoagie', 'Italian turkey combo hoagie', 'Deli and salad', [420, 24, 44, 16]),
  I('sunbutter-jelly', 'Sunbutter and jelly sandwich (vegetarian)', 'Deli and salad', [380, 11, 46, 17]),
  I('chicken-caesar', 'Chicken Caesar salad', 'Deli and salad', [330, 25, 14, 20]),
  // ---- every day ----
  I('salad-bar', 'Salad bar plate (fruits and veggies)', 'Salad bar and milk', [80, 2, 17, 1], 'About 1 cup of vegetables and ½ cup of fruit. Add a second if you load up.'),
  I('milk-1', 'Milk, 1% white (8 oz)', 'Salad bar and milk', [100, 8, 12, 2.5], 'Standard school milk carton.'),
  I('milk-choc', 'Chocolate milk, fat free (8 oz)', 'Salad bar and milk', [120, 8, 22, 0], 'Standard school milk carton.'),
];

const byId = new Map(SCHOOL_ITEMS.map((x) => [x.id, x]));
export const getSchoolItem = (id) => byId.get(id) || null;

// The day's entrée(s) and what comes with them. "main" items are the tray.
const D = (main, sides = []) => ({ main: main.map((x) => `bsd-${x}`), sides: sides.map((x) => `bsd-${x}`) });
export const SCHOOL_DAYS = {
  '2026-12-01': D(['dumpling-soup']),
  '2026-12-02': D(['salmon-burger'], ['baked-fries', 'bellevue-sauce']),
  '2026-12-03': D(['butter-chicken', 'butter-chickpeas'], ['steamed-rice']),
  '2026-12-04': D(['turkey-bacon-burger'], ['baked-tots']),
  '2026-12-07': D(['chicken-alfredo', 'veg-alfredo'], ['garlic-knot']),
  '2026-12-08': D(['teriyaki-chicken'], ['broccoli', 'brown-sticky-rice']),
  '2026-12-09': D(['mini-bites'], ['marinara', 'garlic-knot']),
  '2026-12-10': D(['toasted-cheese'], ['tomato-soup']),
  '2026-12-11': D(['buffalo-chicken-sandwich'], ['baked-fries']),
  '2026-12-14': D(['pollock'], ['baked-fries', 'wheat-roll', 'tartar']),
  '2026-12-15': D(['orange-chicken'], ['green-beans', 'brown-sticky-rice']),
  '2026-12-16': D(['corndog'], ['baked-fries']),
  '2026-12-17': D(['hot-honey-croissant'], ['baked-tots']),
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

/** The usual tray: each entrée's first option + its sides + 1% milk. */
export function trayFor(day, mainId = day.main[0]) {
  if (!mainId) return [];
  return [mainId, ...day.sides, 'bsd-milk-1'].map(getSchoolItem).filter(Boolean);
}

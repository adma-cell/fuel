// Sodium, caffeine and sugar for built-in foods.
// Same base as each food's n: per 100 g for weighed foods, per serving/can for the rest.
//   na  = sodium mg, caf = caffeine mg, sug = sugar g
// Sources: USDA FoodData Central averages for whole foods (plain, no salt added unless the
// food is normally salted, like deli meat or bread); brand labels for drinks; chain nutrition
// guides for restaurants. Sodium varies a lot by brand and cook, so it is shown as approximate.
// Foods missing here simply have no sodium/caffeine data (never treated as zero).

// ---------- weighed foods: per 100 g ----------
export const NA_100G = {
  'chk-breast': 74, 'chk-thigh': 106, 'chk-thigh-skin': 95, 'chk-drum': 95, 'chk-wing': 82, 'chk-rotis': 340,
  'chk-ground': 75, 'chk-tenders': 520, 'chk-grilled-strips': 530,
  'beef-80': 88, 'beef-90': 82, 'beef-93': 76, 'beef-sirloin': 56, 'beef-ribeye': 54, 'beef-flank': 56, 'beef-ny': 55,
  'beef-roast': 830, 'beef-jerky': 1785, 'beef-brisket': 65,
  'lamb-ground': 81, 'lamb-leg': 66, 'lamb-leg-lean': 68, 'lamb-chop': 75, 'lamb-shoulder': 68, 'lamb-gyro': 800,
  salmon: 61, tilapia: 56, shrimp: 111, 'tuna-can': 247, 'turkey-ground': 90, 'turkey-deli': 1000, cod: 78,
  egg: 142, 'egg-white': 166, 'egg-scrambled': 145, 'milk-2': 44, 'milk-whole': 43, 'milk-fairlife': 49,
  'greek-yogurt': 36, cottage: 308, cheddar: 653, mozz: 619, butter: 643, whey: 400,
  'rice-white': 1, 'rice-brown': 4, 'rice-jasmine': 2, 'rice-basmati': 2, quinoa: 7, oats: 6,
  'bread-ww': 450, 'bread-white': 490, bagel: 440, 'tortilla-flour': 730, 'tortilla-corn': 45, pita: 536,
  potato: 10, 'sweet-potato': 36, 'fries-home': 280,
  pasta: 1, 'pasta-ww': 4, 'egg-noodles': 5, tortellini: 330, ravioli: 400, 'mac-cheese': 350, 'spaghetti-meat': 330,
  lasagna: 330, 'garlic-bread': 500, parmesan: 1600,
  marinara: 360, 'marinara-oil': 330, alfredo: 650, 'vodka-sauce': 380, pesto: 680,
  'buffalo-sauce': 2500, 'honey-mustard': 670, 'soy-sauce': 5500, 'italian-dressing': 1600,
  'pizza-cheese': 600, 'pizza-thin': 650, 'pizza-chicken': 600, 'pizza-veggie': 560, 'pizza-beef': 640, 'pizza-frozen': 560,
  broccoli: 41, cauliflower: 15, asparagus: 14, 'green-beans': 1, spinach: 79, romaine: 8, iceberg: 10, 'salad-mix': 30,
  carrots: 69, 'bell-pepper': 4, tomato: 5, cucumber: 2, onion: 4, corn: 1, zucchini: 3, mushrooms: 2,
  'black-beans': 200, chickpeas: 240, avocado: 7, 'stir-fry-veg': 30,
  banana: 1, apple: 1, orange: 0, strawberries: 1, blueberries: 1, grapes: 2, watermelon: 1, pineapple: 1,
  pb: 430, almonds: 1, 'olive-oil': 2, honey: 4, ketchup: 900, ranch: 870, mayo: 635, salsa: 700, hummus: 380,
  'sour-cream': 31,
  'raisin-bran': 339, cheerios: 487, 'honey-nut-cheerios': 540, 'frosted-flakes': 460, 'cinnamon-toast-crunch': 516,
  'froot-loops': 480, 'lucky-charms': 530, 'special-k': 470, 'corn-flakes': 714, 'mini-wheats': 8, granola: 200,
  'icecream-vanilla': 80, 'icecream-choc': 76, 'icecream-cookies': 120, 'icecream-mint': 70, 'bj-cookie-dough': 75,
  'haagen-vanilla': 65, 'halo-top-vanilla': 118, 'icecream-sandwich': 150, 'bbq-sauce': 1000, teriyaki: 3800, chips: 525, popcorn: 8, 'dark-choc': 20,
};

// Sugar for weighed foods where it matters (per 100 g)
export const SUG_100G = {
  honey: 82, ketchup: 22, 'bbq-sauce': 33, teriyaki: 14, 'honey-mustard': 22, 'dark-choc': 24,
  banana: 12, apple: 10, orange: 9, strawberries: 5, blueberries: 10, grapes: 16, watermelon: 6, pineapple: 10,
  'greek-yogurt': 3.2, 'milk-2': 5, 'milk-whole': 5, 'milk-fairlife': 2.5, marinara: 5,
  'raisin-bran': 28.8, cheerios: 5.1, 'honey-nut-cheerios': 32, 'frosted-flakes': 36, 'cinnamon-toast-crunch': 32,
  'froot-loops': 33, 'lucky-charms': 33, 'special-k': 10, 'corn-flakes': 9.5, 'mini-wheats': 20, granola: 24, oats: 1,
  'icecream-vanilla': 21.2, 'icecream-choc': 25, 'icecream-cookies': 22, 'icecream-mint': 22, 'bj-cookie-dough': 26,
  'haagen-vanilla': 20, 'halo-top-vanilla': 9.4, 'icecream-sandwich': 18.6,
  // sauces and sweets
  pb: 9, 'sour-cream': 3, salsa: 4, hummus: 0.3, chips: 0.3, popcorn: 0.9, 'protein-bar': 4, ranch: 4, mayo: 0.6,
  'italian-dressing': 9, 'buffalo-sauce': 1, 'soy-sauce': 0.4, pesto: 0.8, alfredo: 2, 'vodka-sauce': 7, 'marinara-oil': 6,
};

// Natural sugar (fruit, plain milk and yogurt): shown on the food, left out of the daily sugar total
export const NATURAL_SUGAR = new Set(['milk-2', 'milk-whole', 'milk-fairlife', 'greek-yogurt', 'cottage', 'bsd-milk-1', 'bsd-fruit', 'bsd-salad-bar']);

// ---------- serving foods: per serving / can ----------
export const PER_SERVING = {
  ramen: { na: 1600, sug: 2 }, 'oatmeal-packet': { na: 260, sug: 12 }, 'protein-bar': { na: 200, sug: 4 }, 'rice-cake': { na: 30, sug: 0 },
  'cfa-sauce': { na: 220, sug: 6 }, 'cfa-polynesian': { na: 210, sug: 13 }, 'cfa-honey-mustard': { na: 200, sug: 9 },
  'cfa-ranch': { na: 230, sug: 1 }, 'cfa-buffalo': { na: 400, sug: 0 }, 'cfa-bbq': { na: 210, sug: 10 },
  'cfa-sriracha': { na: 300, sug: 11 }, 'canes-sauce': { na: 300, sug: 3 },
  // energy drinks (caffeine from the can)
  celsius: { caf: 200, na: 0, sug: 0 }, alani: { caf: 200, na: 10, sug: 0 }, ghost: { caf: 200, na: 10, sug: 0 },
  'monster-ultra': { caf: 150, na: 190, sug: 0 }, c4: { caf: 200, na: 0, sug: 0 }, bang: { caf: 300, na: 40, sug: 0 },
  'redbull-sf': { caf: 80, na: 100, sug: 0 }, redbull: { caf: 80, na: 105, sug: 27 }, monster: { caf: 160, na: 370, sug: 54 },
  // sodas (12 oz)
  'diet-coke': { caf: 46, na: 40, sug: 0 }, 'coke-zero': { caf: 34, na: 40, sug: 0 }, 'pepsi-zero': { caf: 69, na: 40, sug: 0 },
  'diet-dp': { caf: 41, na: 55, sug: 0 }, 'sprite-zero': { caf: 0, na: 65, sug: 0 }, 'diet-dew': { caf: 54, na: 50, sug: 0 },
  coke: { caf: 34, na: 45, sug: 39 }, pepsi: { caf: 38, na: 30, sug: 41 }, sprite: { caf: 0, na: 65, sug: 38 },
  'dr-pepper': { caf: 41, na: 55, sug: 39 }, 'mtn-dew': { caf: 54, na: 60, sug: 46 },
  // other drinks
  gatorade: { caf: 0, na: 270, sug: 34 }, 'gatorade-zero': { caf: 0, na: 230, sug: 0 }, oj: { caf: 0, na: 2, sug: 21 },
  'coffee-black': { caf: 95, na: 5, sug: 0 }, 'core-power': { caf: 0, na: 240, sug: 7 }, premier: { caf: 0, na: 370, sug: 1 },
  // ---- restaurants ----
  'cp-salad': { na: 10 }, 'cp-burrito': { na: 600 }, 'cp-tacos': { na: 480 }, 'cp-white-rice': { na: 350 }, 'cp-brown-rice': { na: 190 },
  'cp-black-beans': { na: 210 }, 'cp-pinto-beans': { na: 210 }, 'cp-chicken': { na: 310 }, 'cp-steak': { na: 330 },
  'cp-barbacoa': { na: 530 }, 'cp-al-pastor': { na: 590 }, 'cp-sofritas': { na: 560 }, 'cp-fajita': { na: 150 },
  'cp-pico': { na: 550 }, 'cp-corn': { na: 330 }, 'cp-green': { na: 260 }, 'cp-red': { na: 500 }, 'cp-lettuce': { na: 5 },
  'cp-cheese': { na: 190 }, 'cp-sour': { na: 30 }, 'cp-guac': { na: 370 }, 'cp-queso': { na: 410 }, 'cp-chips': { na: 390 },
  'cp-chips-guac': { na: 760 }, 'cp-vinaigrette': { na: 860 },
  'mc-mcdouble': { na: 920 }, 'mc-hamburger': { na: 510 }, 'mc-cheeseburger': { na: 720 }, 'mc-double-cheese': { na: 1050 },
  'mc-bigmac': { na: 1010 }, 'mc-qpc': { na: 1100 }, 'mc-dqpc': { na: 1360 }, 'mc-nug-6': { na: 500 }, 'mc-nug-10': { na: 840 },
  'mc-mcchicken': { na: 560 }, 'mc-crispy': { na: 1140 }, 'mc-fof': { na: 560 }, 'mc-egg-mcmuffin': { na: 590 },
  'mc-hashbrown': { na: 310 }, 'mc-hotcakes': { na: 550 }, 'mc-fries-s': { na: 190 }, 'mc-fries-m': { na: 260 },
  'mc-fries-l': { na: 400 }, 'mc-apple': { na: 0 }, 'mc-coke-m': { na: 25, caf: 58, sug: 56 },
  'mc-dietcoke-m': { na: 50, caf: 79, sug: 0 }, 'mc-mcflurry': { na: 330, sug: 64 }, 'mc-cone': { na: 75, sug: 25 },
  'pd-super-greens': { na: 260 }, 'pd-white-rice': { na: 0 }, 'pd-chow-mein': { na: 980 }, 'pd-fried-rice': { na: 850 },
  'pd-half-greens-rice': { na: 130 }, 'pd-grilled-teri': { na: 530 }, 'pd-broc-beef': { na: 520 },
  'pd-black-pepper-steak': { na: 630 }, 'pd-string-bean': { na: 590 }, 'pd-mushroom-chk': { na: 840 }, 'pd-kungpao': { na: 970 },
  'pd-teri': { na: 820 }, 'pd-orange': { na: 820 }, 'pd-beijing': { na: 660 }, 'pd-honey-shrimp': { na: 440 },
  'pd-eggroll': { na: 390 }, 'pd-rangoon': { na: 180 },
  // ---- Starbucks (grande; caffeine from Starbucks' published numbers) ----
  'sb-pike': { na: 10, caf: 310, sug: 0 }, 'sb-americano': { na: 15, caf: 225, sug: 0 },
  'sb-latte': { na: 170, caf: 150, sug: 18 }, 'sb-latte-oat': { na: 160, caf: 150, sug: 12 },
  'sb-cappuccino': { na: 120, caf: 150, sug: 12 }, 'sb-caramel-macchiato': { na: 150, caf: 150, sug: 33 },
  'sb-mocha': { na: 150, caf: 175, sug: 35 }, 'sb-flat-white': { na: 160, caf: 195, sug: 16 },
  'sb-iced-coffee': { na: 10, caf: 185, sug: 20 }, 'sb-cold-brew': { na: 15, caf: 205, sug: 0 },
  'sb-vscb': { na: 25, caf: 185, sug: 14 }, 'sb-nitro': { na: 10, caf: 280, sug: 0 },
  'sb-iced-caramel-macchiato': { na: 150, caf: 150, sug: 33 }, 'sb-brown-sugar-shaken': { na: 105, caf: 255, sug: 13 },
  'sb-coffee-frapp': { na: 220, caf: 95, sug: 45 }, 'sb-caramel-frapp': { na: 230, caf: 90, sug: 54 },
  'sb-mocha-frapp': { na: 220, caf: 100, sug: 51 }, 'sb-java-chip': { na: 250, caf: 110, sug: 59 },
  'sb-strawberry-refresher': { na: 10, caf: 45, sug: 20 }, 'sb-pink-drink': { na: 65, caf: 45, sug: 24 },
  'sb-chai': { na: 115, caf: 95, sug: 42 }, 'sb-matcha': { na: 115, caf: 80, sug: 28 },
  'sb-hot-choc': { na: 160, caf: 25, sug: 43 },
  'sb-egg-white-bites': { na: 470, sug: 2 }, 'sb-kale-bites': { na: 380, sug: 2 }, 'sb-spinach-wrap': { na: 840, sug: 5 },
  'sb-turkey-sandwich': { na: 560, sug: 2 }, 'sb-protein-box': { na: 610, sug: 18 }, 'sb-oatmeal': { na: 125, sug: 0 },
  'sb-croissant': { na: 320, sug: 5 }, 'sb-blueberry-muffin': { na: 270, sug: 33 }, 'sb-banana-bread': { na: 320, sug: 33 },
  'sb-cake-pop': { na: 80, sug: 18 },
  // ---- school (only items with known values; school entrées have no published sodium) ----
  'bsd-milk-1': { na: 125, sug: 12 }, 'bsd-milk-choc': { na: 150, sug: 19 }, 'bsd-fruit': { na: 0, sug: 15 },
  'bsd-salad-bar': { na: 30, sug: 9 },
};

/** Attach x = { na, caf, sug } to foods in a list (mutates). Returns the list. */
export function attachExtras(list) {
  for (const f of list) {
    const x = {};
    if (f.g) {
      if (NA_100G[f.id] != null) x.na = NA_100G[f.id];
      if (SUG_100G[f.id] != null) x.sug = SUG_100G[f.id];
    } else if (PER_SERVING[f.id]) {
      Object.assign(x, PER_SERVING[f.id]);
    }
    if (x.sug != null && (f.cat === 'Fruit' || NATURAL_SUGAR.has(f.id))) { x.nsug = x.sug; delete x.sug; }
    if (Object.keys(x).length) {
      f.x = x;
      if (f.g && f.src === 'USDA') f.xApprox = true; // USDA averages, not a label
    }
  }
  return list;
}

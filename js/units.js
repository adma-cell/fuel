// Unit conversion and portion math.
// A food stores nutrients `n = [kcal, protein, carbs, fat]` for one "base" amount.
//  - Weighed foods (USDA staples, scanned foods): base is 100 g, food.g = true.
//    Extra units come from food.u, e.g. { cup: 158, 'large egg': 50 } (grams per unit).
//  - Serving foods (restaurant items, drinks, custom): base is 1 serving.
//    food.u maps unit -> how many servings it equals, e.g. { can: 1, 'fl oz': 1/12 }.

export const G_PER_OZ = 28.349523125;
export const G_PER_LB = 453.59237;
export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

const WEIGHT_UNITS = {
  g: 1,
  oz: G_PER_OZ,
  lb: G_PER_LB,
  kg: 1000,
};

/** Units the user can pick for a food, in display order. */
export function unitsFor(food, system = 'imperial') {
  const list = [];
  if (food.g) {
    const extra = Object.entries(food.u || {});
    for (const [key, grams] of extra) list.push({ key, factor: grams / 100 });
    // "I didn't measure" sizes: small / normal / big portion
    for (const [key, { g }] of Object.entries(food.pg || {})) list.push({ key, factor: g / 100, guide: true });
    const weights = system === 'metric' ? ['g', 'kg', 'oz', 'lb'] : ['oz', 'g', 'lb', 'kg'];
    for (const key of weights) list.push({ key, factor: WEIGHT_UNITS[key] / 100 });
    // tbsp / tsp derived from cup when not given explicitly
    const cup = food.u && food.u.cup;
    if (cup && !food.u.tbsp) list.push({ key: 'tbsp', factor: cup / 16 / 100 });
    if (cup && !food.u.tsp) list.push({ key: 'tsp', factor: cup / 48 / 100 });
  } else {
    const units = food.u && Object.keys(food.u).length ? food.u : { serving: 1 };
    for (const [key, servings] of Object.entries(units)) list.push({ key, factor: servings });
  }
  return list;
}

/** Description for a guide portion ("1½ cups, a normal plate at home"), or null. */
export function guideHint(food, unitKey) {
  return (food.pg && food.pg[unitKey] && food.pg[unitKey].hint) || null;
}

export function factorFor(food, unitKey, system) {
  const u = unitsFor(food, system).find((x) => x.key === unitKey);
  return u ? u.factor : null;
}

/** Nutrients for `qty` of `unitKey`. Returns { kcal, p, c, f } rounded sensibly. */
export function portion(food, qty, unitKey, system) {
  const factor = factorFor(food, unitKey, system);
  if (factor == null || !Number.isFinite(qty) || qty < 0) return null;
  const m = qty * factor;
  const [kcal, p, c, f] = food.n;
  const out = {
    kcal: Math.round(kcal * m),
    p: round1(p * m),
    c: round1(c * m),
    f: round1(f * m),
  };
  // Sodium (mg), caffeine (mg) and sugar (g) ride along when the food has them
  const x = food.x;
  if (x) {
    if (x.na != null) out.na = Math.round(x.na * m);
    if (x.caf != null) out.caf = Math.round(x.caf * m);
    if (x.sug != null) out.sug = round1(x.sug * m);
    if (x.nsug != null) out.nsug = round1(x.nsug * m); // natural sugar: not counted in the day's total
  }
  return out;
}

/** Grams in a portion, when knowable (weighed foods only). */
export function portionGrams(food, qty, unitKey, system) {
  if (!food.g) return null;
  const factor = factorFor(food, unitKey, system);
  return factor == null ? null : qty * factor * 100;
}

export function defaultUnit(food, system) {
  if (food.du) {
    if (system === 'metric' && (food.du === 'oz' || food.du === 'lb')) return 'g';
    return food.du;
  }
  return unitsFor(food, system)[0].key;
}

export function defaultQty(food, unit, system) {
  if (food.dq != null && unit === food.du) return food.dq;
  if (unit === 'g') {
    // Convert the default portion into grams so metric users see the same amount
    if (food.du && food.dq != null) {
      const grams = portionGrams(food, food.dq, food.du, 'imperial');
      if (grams) return Math.round(grams / 5) * 5;
    }
    return 100;
  }
  return 1;
}

export const round1 = (x) => Math.round(x * 10) / 10;

// ---- body measurements ----
export const lbToKg = (lb) => lb * KG_PER_LB;
export const kgToLb = (kg) => kg / KG_PER_LB;
export const ftInToCm = (ft, inch) => (ft * 12 + inch) * CM_PER_IN;
export function cmToFtIn(cm) {
  const totalIn = Math.round(cm / CM_PER_IN);
  return { ft: Math.floor(totalIn / 12), inch: totalIn % 12 };
}

/** Display weight in the user's unit system. Weights are stored in lb internally. */
export function fmtWeight(lb, system, digits = 1) {
  if (lb == null || !Number.isFinite(lb)) return '--';
  return system === 'metric'
    ? `${lbToKg(lb).toFixed(digits)} kg`
    : `${lb.toFixed(digits)} lb`;
}

/** Parse a user typed weight in their unit system back to lb. */
export function parseWeight(value, system) {
  const v = parseFloat(value);
  if (!Number.isFinite(v) || v <= 0) return null;
  return system === 'metric' ? kgToLb(v) : v;
}

/** Make "0.5", "1/2", "1 1/2" or "1,5" into a number. */
export function parseQty(text) {
  if (typeof text === 'number') return text;
  const s = String(text).trim().replace(',', '.');
  if (!s) return NaN;
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return +mixed[1] + +mixed[2] / +mixed[3];
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) return +frac[1] / +frac[2];
  return /^\d*\.?\d+$/.test(s) ? parseFloat(s) : NaN;
}

/** Pretty quantity: 0.5 -> "½", 1.25 -> "1¼", 2 -> "2". */
export function fmtQty(q) {
  const whole = Math.floor(q + 1e-9);
  const frac = q - whole;
  const map = [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']];
  for (const [v, sym] of map) {
    if (Math.abs(frac - v) < 0.02) return (whole ? whole : '') + sym;
  }
  if (frac < 0.02) return String(whole);
  return String(round1(q));
}

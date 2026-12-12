// Quick read on a food: "great protein", "high sodium", "lots of caffeine", plus risk warnings.
// Pure functions so they can be unit tested.
//
// Limits used:
//   Sodium: FDA Daily Value is under 2,300 mg a day (Dietary Guidelines, ages 14 and up).
//           FDA label rule of thumb: 5% DV (115 mg) or less per serving is low, 20% DV (460 mg) or more is high.
//   Sugar: 50 g a day Daily Value for added sugar; same 20% DV rule, so 10 g or more per serving is high.
//   Caffeine: AAP / AACAP advise teens 12-18 to stay at or under 100 mg a day and to skip energy drinks.
//             FDA says about 400 mg a day is fine for most healthy adults.

export const SODIUM_LIMIT = 2300;
export const SODIUM_HIGH = 460; // 20% DV
export const SODIUM_LOW = 115; // 5% DV
export const SUGAR_DV = 50; // added sugars Daily Value, g

/** Daily caffeine limit for this person: 100 mg for under 18, 400 mg for adults. */
export function caffeineLimit(age) {
  return age != null && age < 18 ? 100 : 400;
}

const isTeen = (age) => age != null && age < 18;

/**
 * Badges for one portion of a food.
 * @param food  food object (cat, tags, g)
 * @param n     portion() result: { kcal, p, c, f, na?, caf?, sug? }
 * @param ctx   { target, age, day: { kcal, na, caf } eaten so far (without this item) }
 * @returns list of { level: 'risk'|'warn'|'good'|'info', key, text, detail? }, most important first
 */
export function foodBadges(food, n, ctx = {}) {
  if (!n) return [];
  const out = [];
  const target = ctx.target || 2000;
  const day = ctx.day || { kcal: 0, na: 0, caf: 0 };
  const age = ctx.age;
  const cafLimit = caffeineLimit(age);
  const isDrink = food.cat === 'Drinks' || (food.tags || []).includes('energy');
  const isEnergy = (food.tags || []).includes('energy');

  // ---- caffeine
  const caf = n.caf || 0;
  if (caf > 0) {
    const after = (day.caf || 0) + caf;
    if (caf > cafLimit) {
      out.push({ level: 'risk', key: 'caffeine', text: `Way too much caffeine: ${caf} mg`,
        detail: isTeen(age)
          ? 'More than a teen\'s whole-day limit in one go. Pediatricians say 12 to 18 year olds should keep it to 100 mg a day, about one cup of coffee.'
          : `More than the ${cafLimit} mg most adults should have in a whole day.` });
    } else if (after > cafLimit) {
      out.push({ level: 'risk', key: 'caffeine', text: `Puts you over on caffeine: ${after} mg today`,
        detail: `Your limit is ${cafLimit} mg a day. You've had ${day.caf || 0} mg already.` });
    } else if (caf >= cafLimit * 0.5) {
      out.push({ level: 'warn', key: 'caffeine', text: `Lots of caffeine: ${caf} mg`,
        detail: `${Math.round((caf / cafLimit) * 100)}% of your ${cafLimit} mg daily limit.` });
    } else {
      out.push({ level: 'info', key: 'caffeine', text: `${caf} mg caffeine` });
    }
  }

  if (isEnergy && isTeen(age)) {
    out.push({ level: 'risk', key: 'energy', text: 'Energy drink',
      detail: 'Pediatricians advise teens to skip energy drinks completely, not just cut back.' });
  }

  // ---- sodium
  if (n.na != null) {
    const na = n.na;
    const pct = Math.round((na / SODIUM_LIMIT) * 100);
    const after = (day.na || 0) + na;
    if (na >= SODIUM_HIGH * 2) {
      out.push({ level: 'risk', key: 'sodium', text: `Very high sodium: ${fmt(na)} mg`,
        detail: `${pct}% of the 2,300 mg daily limit in one portion.` });
    } else if (na >= SODIUM_HIGH) {
      out.push({ level: 'warn', key: 'sodium', text: `High sodium: ${fmt(na)} mg`,
        detail: `${pct}% of the 2,300 mg daily limit. The FDA counts 20% or more per serving as high.` });
    } else if (na <= SODIUM_LOW && n.kcal >= 20) {
      out.push({ level: 'good', key: 'sodium', text: 'Low sodium' });
    }
    if (after > SODIUM_LIMIT && (day.na || 0) <= SODIUM_LIMIT && na >= 150) {
      out.push({ level: 'risk', key: 'sodium-day', text: `Takes you past 2,300 mg sodium today`,
        detail: `You'd be at ${fmt(after)} mg.` });
    }
  } else if (n.kcal >= 60 && !isDrink) {
    out.push({ level: 'info', key: 'sodium', text: 'Sodium not listed' });
  }

  // ---- sugar (fruit and plain milk get a pass, that's natural sugar)
  const sweetOk = food.cat === 'Fruit' || /milk/i.test(food.name || '') && !/choc/i.test(food.name || '');
  if (n.sug != null && !sweetOk) {
    if (n.sug >= SUGAR_DV * 0.8) {
      out.push({ level: 'warn', key: 'sugar', text: `Tons of sugar: ${Math.round(n.sug)} g`,
        detail: `Close to or over the 50 g daily value for added sugar.` });
    } else if (n.sug >= SUGAR_DV * 0.2) {
      out.push({ level: 'warn', key: 'sugar', text: `High sugar: ${Math.round(n.sug)} g`,
        detail: `${Math.round((n.sug / SUGAR_DV) * 100)}% of the 50 g daily value. The FDA counts 20% or more per serving as high.` });
    }
  }

  // ---- calories
  const share = n.kcal / target;
  if (n.kcal >= 800 || share >= 0.4) {
    out.push({ level: 'warn', key: 'kcal', text: `Really high calorie: ${fmt(n.kcal)}`,
      detail: `${Math.round(share * 100)}% of your ${fmt(target)} cal day.` });
  } else if (share >= 0.25) {
    out.push({ level: 'info', key: 'kcal', text: `Big portion: ${Math.round(share * 100)}% of your day` });
  } else if (n.kcal <= 10) {
    out.push({ level: 'good', key: 'kcal', text: n.kcal === 0 ? 'Zero calories' : 'Almost no calories' });
  }
  if ((day.kcal || 0) < target && (day.kcal || 0) + n.kcal > target * 1.1 && n.kcal >= 150) {
    out.push({ level: 'warn', key: 'kcal-day', text: 'Puts you over your calories today' });
  }

  // ---- protein
  const protKcal = n.kcal > 0 ? (n.p * 4) / n.kcal : 0;
  if (n.p >= 25) out.push({ level: 'good', key: 'protein', text: `Great protein: ${Math.round(n.p)} g` });
  else if (n.p >= 15) out.push({ level: 'good', key: 'protein', text: `Good protein: ${Math.round(n.p)} g` });
  else if (n.p >= 8 && protKcal >= 0.3) out.push({ level: 'good', key: 'protein', text: 'Protein-packed for the calories' });

  const rank = { risk: 0, warn: 1, good: 2, info: 3 };
  for (const b of out) b.short = shortLabel(b);
  // within a level, protein leads the good news and caffeine leads the bad
  const prio = { protein: 0, caffeine: 1, energy: 2, sodium: 3, 'sodium-day': 4, sugar: 5, kcal: 6, 'kcal-day': 7 };
  return out.sort((a, b) => rank[a.level] - rank[b.level] || prio[a.key] - prio[b.key]);
}

const SHORT = {
  energy: { risk: 'Energy drink' },
  caffeine: { risk: 'Too much caffeine', warn: 'Lots of caffeine', info: 'Has caffeine' },
  sodium: { risk: 'Very high sodium', warn: 'High sodium', good: 'Low sodium', info: 'Sodium unknown' },
  'sodium-day': { risk: 'Sodium over limit' },
  sugar: { warn: 'High sugar' },
  kcal: { warn: 'High calorie', info: 'Big portion', good: 'Low calorie' },
  'kcal-day': { warn: 'Over your calories' },
  protein: { good: 'Great protein' },
};
function shortLabel(b) {
  if (b.key === 'protein' && !/Great/.test(b.text)) return 'Good protein';
  return (SHORT[b.key] && SHORT[b.key][b.level]) || b.text;
}

/** One line for the top-right corner: the most important badge, or a neutral verdict. */
export function headline(badges) {
  if (!badges.length) return null;
  return badges[0];
}

/** Today-screen status for a running total against a limit. */
export function limitStatus(value, limit) {
  const pct = limit ? value / limit : 0;
  return { pct, level: pct > 1 ? 'risk' : pct >= 0.8 ? 'warn' : 'ok' };
}

function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}

// All the calorie math. Pure functions, no DOM. Covered by tests/calc.test.mjs.
import { lbToKg } from './units.js';

export const KCAL_PER_LB = 3500;

export const ACTIVITY = [
  { key: 'sedentary', factor: 1.2, label: 'Mostly sitting', hint: 'Desk or school, little exercise' },
  { key: 'light', factor: 1.375, label: 'Light', hint: 'Workouts 1 to 3 days a week' },
  { key: 'moderate', factor: 1.55, label: 'Moderate', hint: 'Workouts 3 to 5 days a week' },
  { key: 'active', factor: 1.725, label: 'Very active', hint: 'Hard training 6 to 7 days a week' },
  { key: 'athlete', factor: 1.9, label: 'Athlete', hint: 'Twice a day or physical job plus training' },
];

export const PACES = [0, 0.5, 1, 1.5, 2]; // lb per week

/** Calorie floors. Below these, people struggle to get enough nutrition. */
export function calorieFloor(sex, age) {
  if (age != null && age < 18) return sex === 'female' ? 1500 : 1800;
  return sex === 'female' ? 1200 : 1500;
}

/** Fastest pace we allow: 1% of body weight per week (1 lb/wk cap for under 18). */
export function maxPace(weightLb, age) {
  const pct = weightLb * 0.01;
  const cap = age != null && age < 18 ? 1 : 2;
  return Math.min(cap, Math.floor(pct * 4) / 4); // round down to 0.25
}

/** BMI 18.5: the bottom of the healthy adult range. For ages 13 to 17 it sits above the CDC
 *  5th percentile underweight line, so using it for everyone is the cautious choice. */
export const MIN_GOAL_BMI = 18.5;

/** Lowest weight (lb) we will help someone lose down to. */
export function minGoalLb(heightCm) {
  return (MIN_GOAL_BMI * (heightCm / 100) ** 2) / lbToKg(1);
}

/** True when a goal means losing weight to below a healthy range. Holding or gaining is always fine. */
export function goalTooLow({ heightCm, weightLb, goalLb }) {
  return goalLb < weightLb - 0.05 && goalLb < minGoalLb(heightCm) - 0.25;
}

/** The goal the math really uses, so old profiles and restored backups are covered too. */
export function safeGoalLb({ heightCm, weightLb, goalLb }) {
  if (!goalTooLow({ heightCm, weightLb, goalLb })) return goalLb;
  return Math.round(Math.min(weightLb, minGoalLb(heightCm)) * 10) / 10;
}

/** Mifflin-St Jeor resting burn, kcal/day. */
export function bmr({ sex, age, heightCm, weightLb }) {
  const kg = lbToKg(weightLb);
  const base = 10 * kg + 6.25 * heightCm - 5 * age;
  return sex === 'female' ? base - 161 : base + 5;
}

export function activityFactor(key) {
  return (ACTIVITY.find((a) => a.key === key) || ACTIVITY[0]).factor;
}

/** Formula estimate of total daily burn. */
export function tdee(profile, weightLb = profile.weightLb) {
  return bmr({ ...profile, weightLb }) * activityFactor(profile.activity);
}

/**
 * The full daily plan.
 * @param profile { sex, age, heightCm, weightLb, goalLb, activity, pace }
 * @param opts { currentLb, adaptive: { tdee, weight } }
 */
export function computeTargets(profile, opts = {}) {
  const current = opts.currentLb ?? profile.weightLb;
  const formula = tdee(profile, current);
  let burn = formula;
  let adaptiveUsed = false;
  if (opts.adaptive && opts.adaptive.weight > 0) {
    burn = formula * (1 - opts.adaptive.weight) + opts.adaptive.tdee * opts.adaptive.weight;
    adaptiveUsed = true;
  }

  const goalLb = safeGoalLb({ heightCm: profile.heightCm, weightLb: current, goalLb: profile.goalLb });
  const toLose = current - goalLb;
  const goalMode = toLose > 0.5 ? 'lose' : toLose < -0.5 ? 'gain' : 'maintain';
  const allowed = maxPace(current, profile.age);
  let pace = goalMode === 'maintain' ? 0 : Math.min(profile.pace ?? 1, allowed);
  if (goalMode === 'gain') pace = Math.min(profile.pace ?? 0.5, 0.5); // slow lean gain

  const dailyDelta = (pace * KCAL_PER_LB) / 7;
  let target = goalMode === 'gain' ? burn + dailyDelta : burn - dailyDelta;
  const floor = calorieFloor(profile.sex, profile.age);
  const floored = target < floor;
  if (floored) target = floor;
  const exactTarget = target;
  target = Math.round(target / 10) * 10;

  // Real pace after the floor is applied (before display rounding)
  const realDaily = goalMode === 'gain' ? exactTarget - burn : burn - exactTarget;
  const realPace = Math.max(0, (realDaily * 7) / KCAL_PER_LB);

  const macros = macroTargets(target, goalLb, current);

  let weeksToGoal = null;
  let goalDate = null;
  if (goalMode !== 'maintain' && realPace > 0.05) {
    weeksToGoal = Math.abs(toLose) / realPace;
    goalDate = addDays(opts.today || todayISO(), Math.round(weeksToGoal * 7));
  }

  return {
    bmr: Math.round(bmr({ ...profile, weightLb: current })),
    formulaTdee: Math.round(formula),
    tdee: Math.round(burn),
    adaptiveUsed,
    target,
    floor,
    floored,
    pace: Math.round(realPace * 100) / 100,
    requestedPace: profile.pace,
    paceCapped: goalMode === 'lose' && (profile.pace ?? 1) > allowed,
    allowedPace: allowed,
    goalMode,
    goalLb,
    goalRaised: goalLb !== profile.goalLb,
    weeksToGoal: weeksToGoal == null ? null : Math.round(weeksToGoal * 10) / 10,
    goalDate,
    ...macros,
  };
}

/** Protein 0.8 g per lb of goal weight (capped sensibly), fat 27%, carbs the rest. */
export function macroTargets(kcal, goalLb, currentLb) {
  const refLb = Math.min(goalLb, currentLb || goalLb);
  let protein = Math.round(refLb * 0.8);
  protein = Math.min(protein, Math.round((kcal * 0.4) / 4)); // never more than 40% of calories
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { protein, fat, carbs };
}

// ---------- totals ----------
export function sumEntries(entries) {
  const t = { kcal: 0, p: 0, c: 0, f: 0, na: 0, caf: 0, sug: 0, naMissing: 0 };
  for (const e of entries) {
    t.na += e.na || 0;
    t.caf += e.caf || 0;
    t.sug += e.sug || 0;
    if (e.na == null && (e.kcal || 0) > 15) t.naMissing += 1;
    t.kcal += e.kcal || 0;
    t.p += e.p || 0;
    t.c += e.c || 0;
    t.f += e.f || 0;
  }
  t.p = Math.round(t.p);
  t.c = Math.round(t.c);
  t.f = Math.round(t.f);
  t.sug = Math.round(t.sug);
  return t;
}

// ---------- weight trend + adaptive burn ----------

/**
 * Smoothed weight trend (exponential moving average, like the Hacker's Diet).
 * Fills gaps day by day so missing weigh-ins do not jerk the line.
 * @param weights [{ date:'YYYY-MM-DD', lb }]
 * @returns [{ date, lb, trend }] one row per calendar day from first to last weigh-in
 */
export function weightTrend(weights, alpha = 0.1) {
  if (!weights.length) return [];
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const byDate = new Map(sorted.map((w) => [w.date, w.lb]));
  const out = [];
  let trend = sorted[0].lb;
  for (let d = sorted[0].date; d <= sorted[sorted.length - 1].date; d = addDays(d, 1)) {
    const lb = byDate.has(d) ? byDate.get(d) : null;
    if (lb != null) trend = trend + alpha * (lb - trend);
    out.push({ date: d, lb, trend: Math.round(trend * 100) / 100 });
  }
  return out;
}

/**
 * Estimate real daily burn from what you ate and how your trend weight moved.
 * Needs at least 14 days of weigh-ins span and logging on 70%+ of those days.
 * @returns null or { tdee, weight, days, avgIntake, change, loggedPct }
 */
export function adaptiveTdee({ weights, dailyIntake, formulaTdee, today, windowDays = 28 }) {
  if (!weights || weights.length < 4) return null;
  const end = today || todayISO();
  const start = addDays(end, -windowDays);
  const inWindow = weights.filter((w) => w.date >= start && w.date <= end);
  if (inWindow.length < 4) return null;
  const trend = weightTrend(inWindow);
  const span = daysBetween(trend[0].date, trend[trend.length - 1].date);
  if (span < 14) return null;

  let logged = 0;
  let total = 0;
  for (let d = trend[0].date; d < trend[trend.length - 1].date; d = addDays(d, 1)) {
    const kcal = dailyIntake[d];
    if (kcal && kcal > 400) { // ignore days with only a snack logged
      logged++;
      total += kcal;
    }
  }
  const loggedPct = logged / span;
  if (loggedPct < 0.7) return null;

  const avgIntake = total / logged;
  const change = trend[trend.length - 1].trend - trend[0].trend; // lb
  let est = avgIntake - (change * KCAL_PER_LB) / span;
  // Keep within 25% of the formula; anything wider is almost always logging error.
  est = Math.max(formulaTdee * 0.75, Math.min(formulaTdee * 1.25, est));
  const weight = Math.min(0.8, 0.3 + (span - 14) * 0.025) * Math.min(1, loggedPct / 0.9);

  return {
    tdee: Math.round(est),
    weight: Math.round(weight * 100) / 100,
    days: span,
    avgIntake: Math.round(avgIntake),
    change: Math.round(change * 10) / 10,
    loggedPct: Math.round(loggedPct * 100),
  };
}

/** Consecutive days with something logged, counting back from today (today may be empty). */
export function streak(datesWithEntries, today = todayISO()) {
  const set = new Set(datesWithEntries);
  let d = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

// ---------- dates (local, YYYY-MM-DD) ----------
export function todayISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids DST edge cases
}

export function addDays(iso, n) {
  const dt = parseISO(iso);
  dt.setDate(dt.getDate() + n);
  return todayISO(dt);
}

export function daysBetween(a, b) {
  return Math.round((parseISO(b) - parseISO(a)) / 86400000);
}

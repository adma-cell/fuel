// Saving and loading. Everything lives in one JSON blob in localStorage.
// Works with any Storage-like object so tests can pass a fake one.
import { getSport } from './sports.js';
import { todayISO } from './calc.js';

export const KEY = 'fuel.v1';
export const VERSION = 1;

export function emptyState() {
  return {
    v: VERSION,
    profile: null,
    settings: { units: 'imperial', rotationWeeks: 1, waterGoal: 8, theme: 'light', sport: 'classic', collapsed: {} },
    entries: [],
    weights: [],
    water: {},
    customFoods: [],
    recents: [],
    favorites: [],
    planStart: null,
    grocery: {},
    friends: [],
    stars: {},
    me: { id: uid(), name: '' },
    createdAt: todayISO(),
  };
}

let memoryFallback = null;

export function load(storage = safeStorage()) {
  try {
    const raw = storage ? storage.getItem(KEY) : memoryFallback;
    if (!raw) return emptyState();
    return migrate(JSON.parse(raw));
  } catch {
    return emptyState();
  }
}

export function save(state, storage = safeStorage()) {
  const raw = JSON.stringify(state);
  try {
    if (storage) storage.setItem(KEY, raw);
    else memoryFallback = raw;
    return true;
  } catch {
    memoryFallback = raw;
    return false;
  }
}

function safeStorage() {
  try {
    const s = globalThis.localStorage;
    const probe = '__fuel_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

/** Fill in anything missing so older saves keep working. */
export function migrate(data) {
  const base = emptyState();
  if (!data || typeof data !== 'object') return base;
  const out = { ...base, ...data, settings: { ...base.settings, ...(data.settings || {}) } };
  for (const k of ['entries', 'weights', 'customFoods', 'recents', 'favorites', 'friends']) {
    if (!Array.isArray(out[k])) out[k] = [];
  }
  for (const k of ['water', 'grocery', 'stars']) {
    if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
  }
  if (!out.settings.collapsed || typeof out.settings.collapsed !== 'object') out.settings.collapsed = {};
  if (!['dark', 'light', 'system'].includes(out.settings.theme)) out.settings.theme = 'light';
  delete out.settings.accent; // replaced by sport looks in v2
  out.settings.sport = getSport(out.settings.sport).key;
  if (!out.me || typeof out.me !== 'object' || typeof out.me.id !== 'string') out.me = { id: uid(), name: '' };
  out.v = VERSION;
  return out;
}

// ---------- backup ----------
export function exportJSON(state) {
  return JSON.stringify({ app: 'fuel', exportedAt: new Date().toISOString(), state }, null, 2);
}

/** Returns { ok, state, error }. Accepts our export format or a bare state. */
export function importJSON(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  const state = data && data.app === 'fuel' ? data.state : data;
  if (!state || typeof state !== 'object' || !('entries' in state) || !Array.isArray(state.entries)) {
    return { ok: false, error: 'That file does not look like a Fuel backup.' };
  }
  const bad = state.entries.find((e) => !e || typeof e.date !== 'string' || !Number.isFinite(e.kcal));
  if (bad) return { ok: false, error: 'The backup has a damaged food entry.' };
  return { ok: true, state: migrate(state) };
}

// ---------- entries ----------
export function uid() {
  return Math.random().toString(36).slice(2, 10).padEnd(8, '0') + Date.now().toString(36).slice(-4);
}

export function addEntry(state, entry) {
  const e = { id: uid(), ts: Date.now(), ...entry };
  e.kcal = Math.round(e.kcal || 0);
  state.entries.push(e);
  if (e.ref) touchRecent(state, e);
  return e;
}

export function updateEntry(state, id, patch) {
  const e = state.entries.find((x) => x.id === id);
  if (!e) return null;
  Object.assign(e, patch);
  e.kcal = Math.round(e.kcal || 0);
  return e;
}

export function removeEntry(state, id) {
  const i = state.entries.findIndex((x) => x.id === id);
  if (i === -1) return null;
  return state.entries.splice(i, 1)[0];
}

export function entriesOn(state, date) {
  return state.entries.filter((e) => e.date === date).sort((a, b) => a.ts - b.ts);
}

/** The latest day in the past week with something logged for this meal, or null. */
export function lastMeal(state, meal, date) {
  const day = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86400000);
  let found = null;
  for (const e of state.entries) {
    const ago = day(date) - day(e.date);
    if (e.meal === meal && ago >= 1 && ago <= 7 && (!found || e.date > found)) found = e.date;
  }
  return found ? { date: found, entries: entriesOn(state, found).filter((e) => e.meal === meal) } : null;
}

/** Log those foods again on another day. Returns the new entries. */
export function repeatMeal(state, entries, date) {
  return entries.map(({ id, ts, ...rest }) => addEntry(state, { ...rest, date }));
}

export function dailyIntake(state) {
  const out = {};
  for (const e of state.entries) out[e.date] = (out[e.date] || 0) + e.kcal;
  return out;
}

function touchRecent(state, e) {
  state.recents = state.recents.filter((r) => r.ref !== e.ref);
  state.recents.unshift({ ref: e.ref, qty: e.qty, unit: e.unit, name: e.name, ts: e.ts });
  state.recents = state.recents.slice(0, 30);
}

export function toggleFavorite(state, ref) {
  const i = state.favorites.indexOf(ref);
  if (i === -1) state.favorites.unshift(ref);
  else state.favorites.splice(i, 1);
  return i === -1;
}

// ---------- weights ----------
/** One weigh-in per day; a new one the same day replaces it. Stored in lb. */
export function logWeight(state, date, lb) {
  state.weights = state.weights.filter((w) => w.date !== date);
  state.weights.push({ date, lb: Math.round(lb * 10) / 10 });
  state.weights.sort((a, b) => a.date.localeCompare(b.date));
}

export function removeWeight(state, date) {
  state.weights = state.weights.filter((w) => w.date !== date);
}

export function currentWeight(state) {
  const w = state.weights[state.weights.length - 1];
  return w ? w.lb : state.profile ? state.profile.weightLb : null;
}

// ---------- custom + scanned foods ----------
export function saveCustomFood(state, food) {
  const i = state.customFoods.findIndex((f) => f.id === food.id);
  if (i === -1) state.customFoods.push(food);
  else state.customFoods[i] = food;
  return food;
}

export function deleteCustomFood(state, id) {
  state.customFoods = state.customFoods.filter((f) => f.id !== id);
  state.favorites = state.favorites.filter((r) => r !== id);
  state.recents = state.recents.filter((r) => r.ref !== id);
}

// ---------- water ----------
export function addWater(state, date, delta) {
  const v = Math.max(0, (state.water[date] || 0) + delta);
  state.water[date] = v;
  return v;
}

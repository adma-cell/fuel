// Fuel: UI layer. Everything rendered with plain DOM (textContent only, so scanned product
// names can never inject HTML). State lives in store.js; math in calc.js.
import {
  ACTIVITY, PACES, computeTargets, tdee, adaptiveTdee, sumEntries, weightTrend, streak,
  todayISO, addDays, parseISO, daysBetween, maxPace, goalTooLow,
} from './calc.js';
import {
  unitsFor, portion, defaultUnit, defaultQty, parseQty, fmtQty, fmtWeight, parseWeight, guideHint,
  ftInToCm, cmToFtIn, lbToKg, kgToLb,
} from './units.js';
import { FOODS, CATEGORIES, getFood, searchFoods } from './foods.js';
import {
  CHAINS, CHIPOTLE, chipotleTotals, chipotleName, comboTotals, rankPicks, allRestaurantItems,
} from './restaurants.js';
import { dayPlan, weekPlan, groceryList, unitLabel } from './plan.js';
import {
  SCHOOL, SCHOOL_ITEMS, DAILY_SECTIONS, dailyItems, schoolDay, trayFor, getSchoolItem,
  BREAKFAST_ITEMS, breakfastDay, breakfastTray, breakfastDaily, getBreakfastItem,
} from './school.js';
import { attachExtras } from './extras.js';
import { foodBadges, caffeineLimit, limitStatus, SODIUM_LIMIT, SUGAR_DV } from './insights.js';
import { lookupBarcode, startScanner, cameraSupported, validCheckDigit, torchFor, releaseCamera, cameraIsWarm } from './barcode.js';
import { SPORTS, getSport, along, W as FIELD_W, H as FIELD_H } from './sports.js';
import { growFromTap, watchPills, holdToConfirm, fillWater } from './motion.js';
import * as store from './store.js';
import { GOATCOUNTER_CODE, FEEDBACK_FORM_URL } from './config.js';
import { createStats, sendPixel } from './stats.js';
import { phoneType, inAppBrowser, installSteps, cheersFor } from './install.js';
import {
  weekStats, buildCard, encodeCard, decodeCard, receiveCard, starCount, starsWith, shareText,
} from './share.js';

// ------------------------------------------------------------------ state
let state = store.load();
const persist = () => { const ok = store.save(state); countFood(); return ok; };
// Running inside a preview frame (e.g. a claude.ai artifact): no camera, downloads or network lookups
const inFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
const stats = createStats({
  code: GOATCOUNTER_CODE,
  storage: window.localStorage,
  send: sendPixel,
  // Never count previews, local testing, or browsers that ask not to be tracked
  blocked: () => inFrame || location.protocol !== 'https:' || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1',
});
const countFood = () => { if (state.entries.length) stats.once('first-food'); };
const sys = () => state.settings.units;
let viewDate = todayISO();
let planDay = null;
let planTab = 'week';

const restItems = attachExtras([...SCHOOL_ITEMS, ...BREAKFAST_ITEMS, ...allRestaurantItems()]);
const restMap = new Map(restItems.map((i) => [i.id, i]));
const chainItems = restItems.filter((i) => i.chain);
const CAT_POOLS = { Restaurants: () => chainItems, 'School lunch': () => SCHOOL_ITEMS, 'School breakfast': () => BREAKFAST_ITEMS, 'My foods': () => state.customFoods };
const MEALS = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snacks' },
];

export function resolveFood(ref) {
  if (!ref) return null;
  return getFood(ref) || state.customFoods.find((f) => f.id === ref) || restMap.get(ref) || null;
}

function targetsFor() {
  const p = state.profile;
  const current = store.currentWeight(state);
  const adaptive = adaptiveTdee({
    weights: state.weights,
    dailyIntake: store.dailyIntake(state),
    formulaTdee: tdee(p, current),
    today: todayISO(),
  });
  const t = computeTargets(p, { currentLb: current, adaptive, today: todayISO() });
  return { ...t, adaptive, current };
}

// What's been eaten on a date (minus one entry being edited), for food badges
function dayCtx(date = viewDate, skipId = null) {
  const t = targetsFor();
  const day = sumEntries(store.entriesOn(state, date).filter((e) => e.id !== skipId));
  return { target: t.target, age: state.profile && state.profile.age, day };
}

/** Badge row for a food portion: a corner verdict plus the full list. */
function badgeChip(b) {
  return h('span', { class: `badge ${b.level}`, 'data-badge': b.key, text: b.short });
}
function insightList(badges) {
  if (!badges.length) return null;
  return h('ul', { class: 'insights', 'aria-label': 'What to know about this food' }, badges.map((b) => h('li', { class: b.level },
    h('i', { 'aria-hidden': 'true', text: b.level === 'risk' ? '!' : b.level === 'warn' ? '!' : b.level === 'good' ? '✓' : 'i' }),
    h('div', {}, h('b', { text: b.text }), b.detail ? h('span', { text: b.detail }) : null))));
}

/** Extra line for the add toast when something crosses a limit. */
function limitWarning(before, n) {
  const cafLim = caffeineLimit(state.profile && state.profile.age);
  if (n.caf && (before.caf || 0) + n.caf > cafLim) return ` Over your ${cafLim} mg caffeine limit today.`;
  if (n.na && (before.na || 0) <= SODIUM_LIMIT && (before.na || 0) + n.na > SODIUM_LIMIT) return ' Over 2,300 mg sodium today.';
  return '';
}

// ------------------------------------------------------------------ DOM helpers
function h(tag, props = {}, ...kids) {
  const el = document.createElementNS(
    ['svg', 'path', 'line', 'circle', 'ellipse', 'g', 'text', 'polyline', 'rect'].includes(tag) ? 'http://www.w3.org/2000/svg' : 'http://www.w3.org/1999/xhtml',
    tag,
  );
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
/** replaceChildren that flattens arrays and skips null/false, like h() does. */
function put(el, ...kids) {
  el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false && k !== '')
    .map((k) => (k instanceof Node ? k : document.createTextNode(String(k)))));
  return el;
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function niceDate(iso) {
  const t = todayISO();
  if (iso === t) return 'Today';
  if (iso === addDays(t, -1)) return 'Yesterday';
  if (iso === addDays(t, 1)) return 'Tomorrow';
  return parseISO(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
const shortDate = (iso) => parseISO(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function defaultMeal() {
  const hr = new Date().getHours() + new Date().getMinutes() / 60;
  if (hr < 10.5) return 'breakfast';
  if (hr < 14.5) return 'lunch';
  if (hr < 17) return 'snack';
  if (hr < 21.5) return 'dinner';
  return 'snack';
}

// ------------------------------------------------------------------ toast
let toastTimer = 0;
function toast(msg, action) {
  const el = document.getElementById('toast');
  put(el, h('span', { text: msg }));
  if (action) {
    el.append(h('button', {
      text: action.label,
      onclick: () => { el.classList.remove('show'); action.run(); },
    }));
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), action ? 5000 : 2200);
}

// ------------------------------------------------------------------ routing
const routes = { today: renderToday, progress: renderProgress, plan: renderPlan, me: renderSettings };
const ALIASES = { settings: 'me' }; // old #/settings links still work

// Routing lives in memory, not in the address bar. iOS home-screen apps throw away camera
// permission every time the URL hash changes, so switching tabs must never touch the URL.
// A hash is only read once, when a link (like a friend's card) opens the app, then cleared.
// In a normal browser tab the hash is kept, so refresh and the back button still work.
let current = 'today';
const inHomeScreenApp = (() => {
  try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch { return false; }
})();
function takeHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  if (!raw) return false;
  current = raw.startsWith('s=') ? raw : ALIASES[raw.split('/')[0]] || raw.split('/')[0];
  if (inHomeScreenApp) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* fine */ }
  }
  return true;
}
export function navigate(to) {
  editingProfile = false;
  current = String(to).replace(/^#\/?/, '') || 'today';
  if (!inHomeScreenApp && location.hash !== `#${current}`) {
    location.hash = `#${current}`; // hashchange will render
    return;
  }
  route();
  window.scrollTo(0, 0);
}

function route() {
  const name = current.startsWith('s=') ? 's' : current;
  const tabbar = document.getElementById('tabbar');
  const app = document.getElementById('app');
  if (name === 's') {
    tabbar.hidden = !state.profile;
    for (const a of tabbar.querySelectorAll('a[data-tab]')) a.classList.toggle('on', a.dataset.tab === 'progress');
    app.replaceChildren(renderFriendCard(current.slice(2)));
    return;
  }
  if (!state.profile) {
    tabbar.hidden = true;
    put(app, shouldAskInstall() ? renderInstall() : renderOnboarding());
    return;
  }
  tabbar.hidden = false;
  const fn = routes[name] || renderToday;
  for (const a of tabbar.querySelectorAll('a[data-tab]')) a.classList.toggle('on', a.dataset.tab === (routes[name] ? name : 'today'));
  put(app, fn());
}
function rerender() {
  const y = window.scrollY;
  route();
  window.scrollTo(0, y);
}

// ------------------------------------------------------------------ home screen
const phone = phoneType(navigator.userAgent, navigator.maxTouchPoints);
const INSTALL_KEY = 'fuel.install';
let installEvent = null; // Android gives us a real install button
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (shouldAskInstall() && !sheetStack.length) rerender(); });
window.addEventListener('appinstalled', () => { installEvent = null; installAnswered(); rerender(); });
function installAnswered() { try { localStorage.setItem(INSTALL_KEY, 'done'); } catch { /* asks again next time */ } }
function shouldAskInstall() {
  if (!phone || inHomeScreenApp || inFrame) return false;
  try { return localStorage.getItem(INSTALL_KEY) !== 'done'; } catch { return true; }
}
function installGuide() {
  const inApp = inAppBrowser(navigator.userAgent);
  return [
    installEvent && !inApp ? h('button', { class: 'btn primary block', id: 'install-now', text: 'Install Fuel', onclick: async () => {
      const ev = installEvent;
      installEvent = null;
      ev.prompt();
      const { outcome } = await ev.userChoice;
      if (outcome === 'accepted') installAnswered();
      rerender();
    } }) : h('ol', { class: 'install-steps' }, installSteps(phone, inApp).map((t) => h('li', { text: t }))),
    inApp ? h('button', { class: 'btn block', id: 'copy-site', text: 'Copy the link', onclick: async () => {
      try { await navigator.clipboard.writeText(location.origin + location.pathname); toast('Copied. Paste it into your browser.'); } catch { toast('Copying is blocked here. Use the menu instead.'); }
    } }) : null,
  ];
}
// Asked before setup on purpose: an iPhone Home Screen app has its own storage, so anything
// typed into Safari first would have to be typed again.
function renderInstall() {
  const box = h('input', { type: 'checkbox', id: 'install-skip-forever' });
  let pending = false;
  try { pending = !!localStorage.getItem(PENDING_KEY); } catch { /* fine */ }
  return h('div', { id: 'install' },
    h('div', { class: 'hero' }, h('div', { class: 'logo' }, logoMark()), h('h1', { text: 'First, make Fuel an app' }),
      h('p', { class: 'muted', text: 'It takes about 20 seconds. No app store and no account.' })),
    h('section', { class: 'card stack' }, installGuide(),
      phone === 'ios' ? h('div', { class: 'note', text: 'Do this before you set up. On iPhone the app keeps its own data, so anything you enter here won\'t carry over.' }) : null,
      pending && phone === 'ios' ? h('div', { class: 'small muted', text: 'Your friend\'s card: after setup, open their link again and tap "Copy card".' }) : null),
    h('label', { class: 'toggle-row' }, box, h('span', { text: 'Don\'t ask me again' })),
    h('button', { class: 'btn block', id: 'install-skip', text: 'Keep using the browser', onclick: () => {
      if (box.checked) installAnswered();
      put(document.getElementById('app'), renderOnboarding());
      window.scrollTo(0, 0);
    } }),
  );
}
function installCard() {
  if (!shouldAskInstall()) return null;
  return h('section', { class: 'card stack', id: 'install-card' },
    h('h2', { style: { margin: 0 }, text: 'Put Fuel on your Home Screen' }),
    h('p', { class: 'small muted', style: { margin: 0 }, text: 'It opens like an app, so you won\'t have to find this page again.' }),
    h('div', { class: 'grid2' },
      h('button', { class: 'btn primary', text: 'Show me how', id: 'install-how', onclick: () => openSheet(() => ({
        title: 'Add Fuel to your Home Screen',
        body: h('div', { class: 'stack' },
          phone === 'ios' ? h('div', { class: 'note', text: 'Keep your history: go to Me and tap "Save backup" first. After you open the new app, set it up, then use Restore under Me.' }) : null,
          installGuide()),
      })) }),
      h('button', { class: 'btn', text: 'Don\'t ask again', id: 'install-never', onclick: () => { installAnswered(); rerender(); } })),
  );
}

// ------------------------------------------------------------------ gauge
// Fuel's mark: a gauge needle sweeping up. Same drawing as the app icon.
const logoMark = () => h('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true' },
  h('path', { d: 'M12.5 46 A24 24 0 1 1 51.5 46', fill: 'none', stroke: 'currentColor', 'stroke-width': 8 }),
  h('path', { d: 'M28 42 L46 18 L36 46 Z', fill: 'currentColor' }));
const classicPic = () => h('svg', { viewBox: '0 0 320 150', 'aria-hidden': 'true' },
  h('path', { d: 'M87 130 A84 84 0 1 1 233 130', fill: 'none', stroke: '#0f2a43', opacity: 0.22, 'stroke-width': 18 }),
  h('path', { d: 'M87 130 A84 84 0 0 1 146 5.2', fill: 'none', stroke: '#0f2a43', 'stroke-width': 18 }));
// Draw one of the shapes listed in sports.js
const shapes = (list) => list.map(([tag, attrs]) => h(tag, attrs));
const shapeSvg = (sport, kids = []) => h('svg', { class: 'surface', viewBox: `0 0 ${FIELD_W} ${FIELD_H}`, 'aria-hidden': 'true' }, shapes(sport.surface), kids);
let lastPct = { key: '', pct: 0 }; // so the ball moves from where it was, not from the start every time

function fieldGauge(sport, eaten, target) {
  const left = target - eaten;
  const pct = target > 0 ? Math.max(0, Math.min(1, eaten / target)) : 0;
  const trail = h('polyline', { fill: 'none', stroke: sport.trail, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '0.1 7' });
  const marker = h('g', { class: 'ball' }, shapes(sport.marker));
  const place = (v) => {
    const { at, passed } = along(sport.path, v);
    trail.setAttribute('points', passed.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' '));
    marker.setAttribute('transform', `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`);
  };
  const key = `${sport.key}|${viewDate}`;
  const from = lastPct.key === key ? lastPct.pct : 0;
  lastPct = { key, pct };
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  place(still ? pct : from);
  if (!still && from !== pct) {
    let t0 = 0;
    const tick = (now) => {
      t0 = t0 || now;
      const k = Math.min(1, (now - t0) / 700);
      place(from + (pct - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => place(pct), 900); // in case frames are paused
  }
  const svg = shapeSvg(sport, [trail, marker]);
  svg.removeAttribute('aria-hidden');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${Math.round(pct * 100)} percent of today's calories eaten`);
  return h('div', { class: 'gauge field' },
    h('div', { class: 'center' },
      h('div', { class: 'left-num num', text: fmt(Math.abs(left)) }),
      h('div', { class: 'left-label', text: left >= 0 ? 'calories left' : 'calories over' })),
    svg);
}

function gauge(eaten, target) {
  const sport = getSport(state.settings.sport);
  if (sport.surface) return fieldGauge(sport, eaten, target);
  const pct = target > 0 ? eaten / target : 0;
  const left = target - eaten;
  const color = pct > 1 ? 'var(--ring-over)' : 'var(--ring)';
  const cx = 160, cy = 160, r = 130;
  const pt = (deg, rad = r) => {
    const a = (deg * Math.PI) / 180;
    return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)];
  };
  const [sx, sy] = pt(210);
  const [ex, ey] = pt(-30);
  const arc = `M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey}`;
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const deg = 210 - i * 24;
    const [x1, y1] = pt(deg, r - 24);
    const [x2, y2] = pt(deg, r - (i % 5 === 0 ? 36 : 30));
    ticks.push(h('line', { x1, y1, x2, y2, stroke: 'var(--hero-ink)', opacity: 0.6, 'stroke-width': i % 5 === 0 ? 2.5 : 1.5, 'stroke-linecap': 'round' }));
  }
  const fillPct = Math.max(0, Math.min(1, pct)) * 100;
  const needleDeg = Math.max(0, Math.min(1.04, pct)) * 240;
  // Speedometer pointer: a bar riding just inside the ring, so the center stays clear for the number
  const [ax, ay] = pt(210, r - 22);
  const [bx, by] = pt(210, r - 50);
  const svg = h('svg', { viewBox: '0 0 320 232', role: 'img', 'aria-label': `${fmt(Math.abs(left))} calories ${left >= 0 ? 'left' : 'over'}` },
    h('path', { d: arc, fill: 'none', stroke: 'color-mix(in srgb, var(--hero-ink) 20%, transparent)', 'stroke-width': 18 }),
    h('path', {
      class: 'arc-fill', d: arc, fill: 'none', stroke: color, 'stroke-width': 18,
      pathLength: 100, 'stroke-dasharray': '100 100', 'stroke-dashoffset': 100,
    }),
    ...ticks,
    h('g', { class: 'needle', style: { transform: 'rotate(0deg)' } },
      h('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: 'var(--hero-ink)', 'stroke-width': 6, 'stroke-linecap': 'round' }),
    ),
  );
  // animate in on next frame
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const fill = svg.querySelector('.arc-fill');
    if (fill) fill.setAttribute('stroke-dashoffset', String(100 - fillPct));
    const nd = svg.querySelector('.needle');
    if (nd) nd.style.transform = `rotate(${needleDeg}deg)`;
  }));
  return h('div', { class: 'gauge' },
    svg,
    h('div', { class: 'center' },
      h('div', { class: 'left-num num', text: fmt(Math.abs(left)) }),
      h('div', { class: 'left-label', text: left >= 0 ? 'calories left' : 'calories over' }),
    ),
  );
}

function macroBar(label, val, goal, color) {
  const pct = goal ? Math.min(100, (val / goal) * 100) : 0;
  return h('div', { class: 'macro' },
    h('div', { class: 'lbl', text: label }),
    h('div', { class: 'bar', style: `--macro: ${color}` }, h('i', { style: { width: `${pct}%`, background: color } })),
    h('div', { class: 'val num' }, `${fmt(val)}`, h('span', { class: 'muted', text: ` / ${goal} g` })),
  );
}

// ------------------------------------------------------------------ TODAY
function renderToday() {
  const t = targetsFor();
  const entries = store.entriesOn(state, viewDate);
  const tot = sumEntries(entries);
  const isToday = viewDate === todayISO();

  const top = h('div', { class: 'topbar' },
    h('div', { class: 'datenav' },
      h('button', { 'aria-label': 'Previous day', text: '‹', onclick: () => { viewDate = addDays(viewDate, -1); rerender(); } }),
      h('div', { class: 'label' }, niceDate(viewDate), h('small', { text: isToday ? shortDate(viewDate) : 'Tap Today to jump back' })),
      h('button', { 'aria-label': 'Next day', text: '›', onclick: () => { viewDate = addDays(viewDate, 1); rerender(); } }),
    ),
    isToday ? h('div', { class: 'row', style: { gap: '8px' } },
      starCount(state) ? h('a', { class: 'star-chip num', href: '#progress', 'aria-label': `${starCount(state)} stars`, text: `★ ${starCount(state)}` }) : null,
      h('div', { class: 'small muted', text: streakText() }))
      : h('button', { class: 'btn sm', text: 'Today', onclick: () => { viewDate = todayISO(); rerender(); } }),
  );

  const gaugeCard = h('section', { class: 'gauge-card', 'aria-label': 'Calories' },
    gauge(tot.kcal, t.target),
    h('div', { class: 'gauge-stats num' },
      `You've eaten ${fmt(tot.kcal)} of ${fmt(t.target)}`,
    ),
    h('div', { class: 'macros' },
      macroBar('Protein', tot.p, t.protein, 'var(--protein)'),
      macroBar('Carbs', tot.c, t.carbs, 'var(--carbs)'),
      macroBar('Fat', tot.f, t.fat, 'var(--fat)'),
    ),
  );

  const limitsCard = limitsSection(tot);

  const addBtn = h('button', { class: 'btn primary add-main', id: 'add-food', onclick: () => openAdd({}) }, 'Add food');
  const quick = h('div', { class: 'quick-row' },
    h('button', { class: 'btn', onclick: () => openAdd({ tab: 'scan' }) }, scanIcon(), 'Scan'),
    h('button', { class: 'btn', onclick: () => openAdd({ tab: 'out' }) }, 'Eat out'),
    h('button', { class: 'btn', onclick: () => openAdd({ tab: 'drinks' }) }, 'Drinks'),
  );

  const collapsed = state.settings.collapsed || {};
  const toggleMeal = (key) => {
    state.settings.collapsed = { ...collapsed, [key]: !collapsed[key] };
    persist();
    rerender();
  };
  const mealCards = MEALS.map((m) => {
    const list = entries.filter((e) => e.meal === m.key);
    const sub = sumEntries(list);
    const shut = !!collapsed[m.key];
    const summary = list.length ? `${list.length} item${list.length > 1 ? 's' : ''} · ${fmt(sub.kcal)} cal` : 'Empty';
    return h('section', { class: `card meal${shut ? ' shut' : ''}`, 'data-meal': m.key },
      h('div', { class: 'meal-head' },
        h('button', {
          class: 'meal-toggle', 'aria-expanded': String(!shut), 'aria-label': `${shut ? 'Show' : 'Hide'} ${m.label}`,
          onclick: () => toggleMeal(m.key),
        },
        h('span', { class: 'chev', 'aria-hidden': 'true', text: '›' }),
        h('h3', { text: m.label }),
        h('span', { class: 'kcal num', text: summary })),
        h('button', { class: 'meal-plus', 'aria-label': `Add to ${m.label.toLowerCase()}`, text: '+', onclick: () => openAdd({ meal: m.key }) }),
      ),
      shut ? null : [
        list.length
          ? h('ul', { class: 'list' }, list.map((e) => h('li', {},
            h('button', { class: 'item', style: { width: '100%' }, onclick: () => openEdit(e) },
              h('div', { class: 'main' },
                h('div', { class: 'name', text: e.name }),
                h('div', { class: 'sub', text: `${fmtQty(e.qty)} ${e.unit} · P ${Math.round(e.p)} C ${Math.round(e.c)} F ${Math.round(e.f)}` }),
              ),
              h('div', { class: 'cal', text: fmt(e.kcal) }),
            ))))
          : [h('div', { class: 'empty', text: 'Nothing logged yet' }), repeatButton(m)],
        h('button', { class: 'meal-add', text: `+ Add to ${m.label.toLowerCase()}`, onclick: () => openAdd({ meal: m.key }) }),
      ],
    );
  });
  const anyOpen = MEALS.some((m) => !collapsed[m.key]);
  const mealsBar = h('div', { class: 'row between meals-bar' },
    h('span', { class: 'section-title', style: { margin: 0 }, text: 'Meals' }),
    h('button', { class: 'link', id: 'toggle-all-meals', text: anyOpen ? 'Collapse all' : 'Expand all', onclick: () => {
      state.settings.collapsed = Object.fromEntries(MEALS.map((m) => [m.key, anyOpen]));
      persist();
      rerender();
    } }),
  );

  const schoolCard = schoolTodayCard(viewDate, entries);

  // Next planned meal suggestion
  let planCard = null;
  if (isToday) {
    const plan = dayPlan(viewDate, planOpts(t));
    const loggedMeals = new Set(entries.map((e) => e.meal));
    const next = plan.meals.find((m) => !loggedMeals.has(m.slot));
    if (next) {
      planCard = h('section', { class: 'card' },
        h('div', { class: 'row between' },
          h('h2', { style: { margin: 0 }, text: `Up next from your plan · ${cap(next.slot)}` }),
          h('a', { class: 'link', href: '#plan', text: 'Plan' }),
        ),
        h('div', { class: 'row between', style: { marginTop: '8px' } },
          h('div', {}, h('div', { style: { fontWeight: 650 }, text: next.name }), h('div', { class: 'small muted', text: `${fmt(next.kcal)} cal · ${next.p} g protein` })),
          h('button', { class: 'btn sm primary', text: 'Log it', onclick: () => logPlannedMeal(next, viewDate) }),
        ),
      );
    }
  }

  const waterCount = state.water[viewDate] || 0;
  const goal = state.settings.waterGoal;
  const water = h('path', {});
  fillWater(water, Math.min(1, waterCount / goal) * 0.94, viewDate);
  const waterCard = h('section', { class: 'card' },
    h('div', { class: 'row between' }, h('h2', { style: { margin: 0 }, text: 'Water' }), h('span', { class: 'small muted num', text: `${waterCount} / ${goal} glasses (8 oz)` })),
    h('div', { class: 'water', style: { marginTop: '10px' } },
      h('div', { class: 'tank' }, h('svg', { viewBox: '0 0 300 72', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, water)),
      h('div', { class: 'stepper' },
        h('button', { 'aria-label': 'Remove a glass', text: '−', onclick: () => { store.addWater(state, viewDate, -1); persist(); rerender(); } }),
        h('button', { 'aria-label': 'Add a glass', text: '+', onclick: () => { store.addWater(state, viewDate, 1); persist(); rerender(); } }),
      ),
    ),
  );

  return h('div', {}, h('div', { class: 'hero-band' }, top, gaugeCard), addBtn, quick, installCard(), schoolCard, planCard, mealsBar, ...mealCards, limitsCard, waterCard);
}

// One tap to log the same meal as last time
function repeatButton(m) {
  const last = store.lastMeal(state, m.key, viewDate);
  if (!last) return null;
  const when = last.date === addDays(viewDate, -1) ? (viewDate === todayISO() ? 'yesterday' : 'the day before') : parseISO(last.date).toLocaleDateString('en-US', { weekday: 'long' });
  const kcal = sumEntries(last.entries).kcal;
  return h('button', {
    class: 'meal-add', 'data-repeat': m.key, text: `↻ Same as ${when} · ${fmt(kcal)} cal`,
    onclick: () => {
      const added = store.repeatMeal(state, last.entries, viewDate);
      persist();
      rerender();
      toast(`Added ${m.label.toLowerCase()} from ${when}`, { label: 'Undo', run: () => { added.forEach((e) => store.removeEntry(state, e.id)); persist(); rerender(); } });
    },
  });
}

// Sodium and caffeine for the day, against the limits
function limitsSection(tot) {
  const age = state.profile && state.profile.age;
  const cafLim = caffeineLimit(age);
  const row = (label, val, limit, unit, id, sub) => {
    const st = limitStatus(val, limit);
    return h('div', { class: `limit ${st.level}`, id },
      h('div', { class: 'row between' },
        h('span', { class: 'limit-label', text: label }),
        h('span', { class: 'num small' }, h('b', { text: fmt(val) }), ` / ${fmt(limit)} ${unit}`)),
      h('div', { class: 'bar' }, h('i', { style: { width: `${Math.min(100, st.pct * 100)}%` } })),
      sub ? h('div', { class: 'small muted', text: sub }) : null);
  };
  const cafSub = tot.caf > cafLim
    ? `Over the limit. ${age != null && age < 18 ? 'Pediatricians say 100 mg a day max for teens, and no energy drinks.' : 'The FDA puts the safe amount for most adults around 400 mg.'}`
    : age != null && age < 18 ? 'Teen limit: 100 mg a day (about one cup of coffee)' : 'Adult limit: about 400 mg a day';
  const naSub = tot.na > SODIUM_LIMIT
    ? 'Over the 2,300 mg daily limit. Go easy on salty stuff for the rest of the day and drink water.'
    : tot.naMissing ? `${tot.naMissing} item${tot.naMissing > 1 ? 's' : ''} today ${tot.naMissing > 1 ? 'have' : 'has'} no sodium info, so the real total is higher.` : 'Daily limit for ages 14 and up';
  const sugSub = tot.sug > SUGAR_DV
    ? 'Over 50 g. Soda, energy drinks, sweet cereal and ice cream add up fast.'
    : 'Fruit and plain milk don\'t count. Juice and sweet drinks do.';
  return h('section', { class: 'card limits', id: 'limits-card', 'aria-label': 'Sodium, caffeine and sugar' },
    h('h2', { style: { margin: '0 0 6px' }, text: 'Sodium, caffeine and sugar' }),
    row('Sodium', tot.na, SODIUM_LIMIT, 'mg', 'limit-sodium', naSub),
    row('Caffeine', tot.caf, cafLim, 'mg', 'limit-caffeine', cafSub),
    row('Sugar', tot.sug, SUGAR_DV, 'g', 'limit-sugar', sugSub),
  );
}

function streakText() {
  const days = [...new Set(state.entries.map((e) => e.date))];
  const n = streak(days);
  return n ? `${n} day streak` : '';
}

function torchIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M7 2h10v4l-3 4v11a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V10L7 6z M11 13v3 M7 6h10');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

function scanIcon() {
  return h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' },
    h('path', { d: 'M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2' }),
    h('path', { d: 'M8 8v8M11 8v8M14 8v8M17 8v8' }),
  );
}

// ------------------------------------------------------------------ SHEET
let sheetStack = [];
let sheetCleanup = null;

function openSheet(view, { short = false } = {}) {
  closeSheet(true);
  sheetStack = [view];
  const root = document.getElementById('sheet-root');
  const scrim = h('div', { class: 'scrim', onclick: () => closeSheet() });
  const sheet = h('div', { class: `sheet${short ? ' short' : ''}`, role: 'dialog', 'aria-modal': 'true' });
  put(root, scrim, sheet);
  attachSwipeToClose(sheet, scrim);
  drawSheet();
  growFromTap(sheet);
  requestAnimationFrame(() => { scrim.classList.add('open'); sheet.classList.add('open'); });
  document.body.style.overflow = 'hidden';
}

/**
 * Swipe down to close, like native iPhone sheets. Dragging the header always works; dragging
 * the body works only when it is scrolled to the top, so normal scrolling never closes it.
 */
function attachSwipeToClose(sheet, scrim) {
  let startY = 0, startT = 0, dy = 0, tracking = false, dragging = false;
  const body = () => sheet.querySelector('.sheet-body');
  sheet.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select, .chips, .scanner, .opt-grid')) { tracking = false; return; }
    const inHead = !!(t.closest && t.closest('.sheet-head'));
    const b = body();
    tracking = inHead || !b || b.scrollTop <= 0;
    dragging = false;
    dy = 0;
    startY = e.touches[0].clientY;
    startT = Date.now();
  }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (!tracking) return;
    dy = e.touches[0].clientY - startY;
    if (!dragging) {
      if (dy > 6) {
        dragging = true;
        sheet.style.transition = 'none';
      } else if (dy < -6) { tracking = false; return; }
      else return;
    }
    if (e.cancelable) e.preventDefault(); // we own this gesture now: no scroll, no bounce
    const pull = Math.max(0, dy);
    sheet.style.transform = `translateY(${pull}px)`;
    scrim.style.opacity = String(Math.max(0, 1 - pull / 400));
  }, { passive: false });
  const end = () => {
    if (!tracking) return;
    tracking = false;
    if (!dragging) return;
    dragging = false;
    const speed = dy / Math.max(1, Date.now() - startT); // px per ms
    sheet.style.transition = '';
    scrim.style.opacity = '';
    if (dy > 110 || (dy > 40 && speed > 0.6)) {
      sheet.style.transform = '';
      closeSheet();
    } else {
      sheet.style.transform = ''; // springs back via the CSS transition
    }
  };
  sheet.addEventListener('touchend', end);
  sheet.addEventListener('touchcancel', end);
}

function sheetGo(view) {
  if (!sheetStack.length) return; // sheet already closed (late async result)
  runCleanup();
  sheetStack.push(view);
  drawSheet();
}
function sheetReplace(view) {
  if (!sheetStack.length) return;
  runCleanup();
  sheetStack[sheetStack.length - 1] = view;
  drawSheet();
}
function sheetBack() {
  runCleanup();
  sheetStack.pop();
  if (!sheetStack.length) return closeSheet();
  drawSheet();
}
function runCleanup() {
  if (sheetCleanup) { try { sheetCleanup(); } catch { /* ignore */ } sheetCleanup = null; }
}

function drawSheet() {
  const sheet = document.querySelector('#sheet-root .sheet');
  if (!sheet) return;
  const view = sheetStack[sheetStack.length - 1];
  const v = view();
  sheetCleanup = v.cleanup || null;
  const head = h('div', { class: 'sheet-head' },
    h('div', { class: 'grab' }),
    h('div', { class: 'row' },
      sheetStack.length > 1 ? h('button', { class: 'back', text: '‹ Back', onclick: sheetBack }) : null,
      h('h2', { text: v.title, style: { textAlign: sheetStack.length > 1 ? 'center' : 'left' } }),
      h('button', { class: 'icon-btn', 'aria-label': 'Close', text: '✕', onclick: () => closeSheet() }),
    ),
    v.head || null,
  );
  const body = h('div', { class: 'sheet-body' }, v.body);
  put(sheet, head, body, v.foot ? h('div', { class: 'sheet-foot' }, v.foot) : '');
  if (v.focus) setTimeout(() => { const f = sheet.querySelector(v.focus); if (f) f.focus(); }, 300);
}

function redrawSheetKeepScroll() {
  const body = document.querySelector('#sheet-root .sheet-body');
  const y = body ? body.scrollTop : 0;
  runCleanup();
  drawSheet();
  const b2 = document.querySelector('#sheet-root .sheet-body');
  if (b2) b2.scrollTop = y;
}

function closeSheet(instant = false) {
  runCleanup();
  sheetStack = [];
  const root = document.getElementById('sheet-root');
  const sheet = root.querySelector('.sheet');
  const scrim = root.querySelector('.scrim');
  document.body.style.overflow = '';
  if (!sheet) return;
  if (instant) { put(root); return; }
  sheet.classList.remove('open');
  scrim.classList.remove('open');
  setTimeout(() => { if (!sheetStack.length) put(root); }, 280);
}

function confirmSheet(message, okLabel, onOk, danger = true) {
  openSheet(() => ({
    title: 'Are you sure?',
    body: h('div', {}, h('p', { text: message, class: 'muted' }), danger ? h('p', { class: 'small', text: `Press and hold ${okLabel} to confirm.` }) : null),
    foot: h('div', { class: 'grid2' },
      h('button', { class: 'btn', text: 'Cancel', onclick: () => closeSheet() }),
      danger ? holdToConfirm(h('button', { class: 'btn danger', text: okLabel }), () => { closeSheet(); onOk(); })
        : h('button', { class: 'btn primary', text: okLabel, onclick: () => { closeSheet(); onOk(); } }),
    ),
  }), { short: true });
}

// ------------------------------------------------------------------ ADD FLOW
const addCtx = { meal: 'lunch', tab: 'search', query: '', cat: null, chain: null };

function openAdd({ meal, tab } = {}) {
  addCtx.meal = meal || defaultMeal();
  addCtx.tab = tab || 'search';
  addCtx.query = '';
  addCtx.cat = null;
  openSheet(addView);
}

function mealChips(current, onPick) {
  return h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Meal' },
    MEALS.map((m) => h('button', {
      class: `chip${m.key === current ? ' on' : ''}`, role: 'radio', 'aria-checked': String(m.key === current),
      text: m.label, onclick: () => onPick(m.key),
    })));
}

function addView() {
  const tabs = [['search', 'Search'], ['scan', 'Scan'], ['out', 'Eat out'], ['drinks', 'Drinks'], ['mine', 'My foods']];
  const head = h('div', { class: 'stack', style: { marginTop: '10px' } },
    mealChips(addCtx.meal, (k) => { addCtx.meal = k; redrawSheetKeepScroll(); }),
    h('div', { class: 'seg' }, tabs.map(([k, l]) => h('button', {
      class: addCtx.tab === k ? 'on' : '', text: l, 'data-tab': k,
      onclick: () => { addCtx.tab = k; addCtx.cat = null; redrawSheetKeepScroll(); },
    }))),
  );
  const title = `Add to ${MEALS.find((m) => m.key === addCtx.meal).label.toLowerCase()}${viewDate !== todayISO() ? ` · ${niceDate(viewDate)}` : ''}`;
  if (addCtx.tab === 'scan') return { title, head, ...scanTab() };
  if (addCtx.tab === 'out') return { title, head, body: chainsList() };
  if (addCtx.tab === 'drinks') return { title, head, body: foodList(FOODS.filter((f) => f.cat === 'Drinks'), { quickPlus: true }) };
  if (addCtx.tab === 'mine') return { title, head, body: myFoodsTab() };
  return { title, head, body: searchTab(), focus: addCtx.query ? null : null };
}

// Saved scans refresh themselves from Open Food Facts when they're a month old or
// were saved before sodium/caffeine tracking existed. Quiet: no message if offline.
const SCAN_REFRESH_MS = 30 * 24 * 3600 * 1000;
async function refreshScanned(food) {
  if (food.src !== 'Open Food Facts') return; // typed in by hand: leave it alone
  const stale = !food.scannedAt || Date.now() - food.scannedAt > SCAN_REFRESH_MS;
  if (!stale || !navigator.onLine) return;
  try {
    const fresh = await lookupBarcode(food.barcode);
    if (!fresh) return;
    store.saveCustomFood(state, { ...fresh, id: food.id, barcode: food.barcode, scannedAt: Date.now() });
    persist();
  } catch { /* offline or blocked: try again next scan */ }
}

function searchPool() {
  return [...FOODS, ...state.customFoods, ...restItems];
}

function searchTab() {
  const results = h('div');
  const input = h('input', {
    type: 'search', placeholder: 'Search chicken, rice, Big Mac…', value: addCtx.query, 'aria-label': 'Search foods',
    autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', id: 'food-search',
    oninput: (e) => { addCtx.query = e.target.value; addCtx.cat = null; draw(); },
  });
  const draw = () => {
    const q = addCtx.query.trim();
    if (addCtx.cat) {
      const pool = CAT_POOLS[addCtx.cat] ? CAT_POOLS[addCtx.cat]() : FOODS.filter((f) => f.cat === addCtx.cat);
      put(results, 
        h('button', { class: 'back', text: '‹ All categories', onclick: () => { addCtx.cat = null; draw(); } }),
        h('div', { class: 'section-title', text: addCtx.cat }),
        foodList(pool, { quickPlus: addCtx.cat === 'Drinks' }),
      );
      return;
    }
    if (q) {
      const found = searchFoods(q, searchPool());
      put(results, 
        found.length ? foodList(found) : h('div', { class: 'stack' },
          h('p', { class: 'muted', text: `No match for "${q}".` }),
          h('button', { class: 'btn block', text: `Create "${q}" as a new food`, onclick: () => sheetGo(() => createFoodView({ name: q })) }),
          h('button', { class: 'btn block', text: 'Quick add calories instead', onclick: () => sheetGo(() => quickAddView(q)) }),
        ),
      );
      return;
    }
    const favs = state.favorites.map(resolveFood).filter(Boolean);
    const recents = state.recents.map((r) => ({ r, f: resolveFood(r.ref) })).filter((x) => x.f).slice(0, 8);
    const counts = (c) => (CAT_POOLS[c] ? CAT_POOLS[c]().length : FOODS.filter((f) => f.cat === c).length);
    put(results, 
      h('div', { class: 'grid2', style: { marginBottom: '6px' } },
        h('button', { class: 'btn', text: '⚡ Quick add', onclick: () => sheetGo(() => quickAddView('')) }),
        h('button', { class: 'btn', text: '＋ Create food', onclick: () => sheetGo(() => createFoodView({})) }),
      ),
      favs.length ? [h('div', { class: 'section-title', text: 'Favorites' }), foodList(favs)] : null,
      recents.length ? [h('div', { class: 'section-title', text: 'Recent' }), foodList(recents.map((x) => x.f), { recent: recents.map((x) => x.r) })] : null,
      h('div', { class: 'section-title', text: 'Browse' }),
      h('div', { class: 'cat-grid' }, ['School breakfast', 'School lunch', ...CATEGORIES, 'Restaurants', 'My foods'].map((c) => h('button', {
        onclick: () => { addCtx.cat = c; draw(); },
      }, c, h('span', { text: `${counts(c)} items` })))),
    );
  };
  draw();
  return h('div', {}, h('div', { class: 'search' }, searchSvg(), input), h('div', { style: { marginTop: '8px' } }, results));
}

function searchSvg() {
  return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' },
    h('circle', { cx: 11, cy: 11, r: 7 }), h('path', { d: 'M20 20l-3.5-3.5' }));
}

function foodSub(food, qty, unit) {
  const n = portion(food, qty, unit, sys());
  return n ? `${fmtQty(qty)} ${unit} · ${fmt(n.kcal)} cal${n.caf ? ` · ${n.caf} mg caffeine` : ''}${food.chain ? ` · ${food.chain}` : ''}` : '';
}

function foodList(foods, { quickPlus = false, recent = null } = {}) {
  if (!foods.length) return h('div', { class: 'empty', text: 'Nothing here yet.' });
  return h('ul', { class: 'list' }, foods.map((food, i) => {
    const r = recent && recent[i];
    const unit = r && unitsFor(food, sys()).some((u) => u.key === r.unit) ? r.unit : defaultUnit(food, sys());
    const qty = r && unit === r.unit ? r.qty : defaultQty(food, unit, sys());
    const fav = state.favorites.includes(food.id);
    return h('li', { class: 'item', 'data-food': food.id },
      h('button', { class: `star${fav ? ' on' : ''}`, 'aria-label': fav ? 'Remove favorite' : 'Add favorite', text: fav ? '★' : '☆',
        onclick: (e) => { e.stopPropagation(); store.toggleFavorite(state, food.id); persist(); redrawSheetKeepScroll(); } }),
      h('button', { class: 'main', onclick: () => sheetGo(() => portionView(food, { qty, unit })) },
        h('div', { class: 'name', text: food.name }),
        h('div', { class: 'sub', text: foodSub(food, qty, unit) }),
      ),
      h('button', { class: 'add-plus', 'aria-label': `Add ${food.name}`, text: '+', onclick: () => {
        const n = portion(food, qty, unit, sys());
        const before = sumEntries(store.entriesOn(state, viewDate));
        const e = store.addEntry(state, { date: viewDate, meal: addCtx.meal, name: food.name, ref: food.id, qty, unit, ...n });
        persist();
        rerender();
        toast(`Added ${food.name} · ${fmt(n.kcal)} cal.${limitWarning(before, n)}`, { label: 'Undo', run: () => { store.removeEntry(state, e.id); persist(); rerender(); } });
        if (!quickPlus) closeSheet();
      } }),
    );
  }));
}

// ---- portion view: pick amount + unit, see calories update live
function portionView(food, { qty, unit, entry = null } = {}) {
  const units = unitsFor(food, sys());
  const draft = {
    unit: unit && units.some((u) => u.key === unit) ? unit : defaultUnit(food, sys()),
    qtyText: '',
    meal: entry ? entry.meal : addCtx.meal,
  };
  draft.qtyText = String(qty ?? defaultQty(food, draft.unit, sys()));

  const kcalEl = h('b', { class: 'num' });
  const pills = h('div', { class: 'macro-pills' });
  const corner = h('div', { class: 'corner-badge', id: 'food-verdict' });
  const insightsEl = h('div', { id: 'food-insights' });
  const ctx = dayCtx(viewDate, entry ? entry.id : null);
  const input = h('input', { type: 'text', inputmode: 'decimal', value: draft.qtyText, 'aria-label': 'Amount', id: 'qty',
    oninput: (e) => { draft.qtyText = e.target.value; update(); if (guideUnits.length) drawUnits(); } });
  const unitSel = h('div', { class: 'chips', 'aria-label': 'Unit' });
  const guideUnits = units.filter((u) => u.guide);
  const guideSel = h('div', { class: 'guide-grid', 'aria-label': 'Portion size' });
  const guideNote = h('div', { class: 'small muted guide-note' });
  const quickQty = h('div', { class: 'quick-qty' });
  const saveBtn = h('button', { class: 'btn primary block', id: 'save-portion' });
  // Cereal: one tap to log a cup of milk with it
  const milkFood = food.cat === 'Cereal' && !entry ? getFood('milk-2') : null;
  let withMilk = false;
  const milkBtn = milkFood ? h('button', {
    class: 'btn sm milk-toggle', id: 'with-milk', 'aria-pressed': 'false',
    text: `+ 1 cup of 2% milk (${fmt(portion(milkFood, 1, 'cup', sys()).kcal)} cal)`,
    onclick: () => { withMilk = !withMilk; milkBtn.setAttribute('aria-pressed', String(withMilk)); milkBtn.classList.toggle('on', withMilk); milkBtn.textContent = `${withMilk ? '✓ With' : '+'} 1 cup of 2% milk (${fmt(portion(milkFood, 1, 'cup', sys()).kcal)} cal)`; },
  }) : null;

  const current = () => portion(food, parseQty(draft.qtyText), draft.unit, sys());
  function update() {
    const n = current();
    kcalEl.textContent = n ? fmt(n.kcal) : '–';
    put(pills, 
      h('span', { class: 'pill' }, 'Protein ', h('b', { text: n ? `${n.p} g` : '–' })),
      h('span', { class: 'pill' }, 'Carbs ', h('b', { text: n ? `${n.c} g` : '–' })),
      h('span', { class: 'pill' }, 'Fat ', h('b', { text: n ? `${n.f} g` : '–' })),
      n && n.na != null ? h('span', { class: 'pill' }, 'Sodium ', h('b', { text: `${fmt(n.na)} mg` })) : null,
      n && n.caf ? h('span', { class: 'pill' }, 'Caffeine ', h('b', { text: `${n.caf} mg` })) : null,
      n && n.sug != null && n.sug >= 1 ? h('span', { class: 'pill' }, 'Sugar ', h('b', { text: `${Math.round(n.sug)} g` })) : null,
      n && n.nsug != null && n.nsug >= 1 ? h('span', { class: 'pill', title: 'Natural sugar, not counted in your daily total' }, 'Natural sugar ', h('b', { text: `${Math.round(n.nsug)} g` })) : null,
    );
    const badges = foodBadges(food, n, ctx);
    put(corner, badges[0] ? badgeChip(badges[0]) : null);
    put(insightsEl, insightList(badges),
      food.xApprox && n && n.na != null ? h('p', { class: 'small faint', style: { margin: '6px 2px 0' }, text: 'Sodium is an average for this kind of food. Brands and restaurants vary, so check the label when you have it.' }) : null);
    saveBtn.disabled = !n || parseQty(draft.qtyText) <= 0;
    saveBtn.textContent = entry ? 'Save changes' : `Add to ${MEALS.find((m) => m.key === draft.meal).label.toLowerCase()}`;
  }
  function drawUnits() {
    // "Didn't measure?" sizes: one tap sets 1 small / normal / big portion
    put(guideSel, ...guideUnits.map((u) => {
      const n = portion(food, 1, u.key, sys());
      const on = draft.unit === u.key && parseQty(draft.qtyText) === 1;
      return h('button', {
        class: `guide${on ? ' on' : ''}`, 'data-guide': u.key.split(' ')[0],
        onclick: () => { draft.unit = u.key; draft.qtyText = '1'; input.value = '1'; drawUnits(); update(); },
      }, h('b', { text: cap(u.key.split(' ')[0]) }), h('span', { class: 'num', text: `${fmt(n.kcal)} cal` }));
    }));
    const hint = guideHint(food, draft.unit);
    put(guideNote, hint ? `${cap(draft.unit)}: ${hint}` : guideUnits.length ? 'Tap a size if you didn\'t measure.' : '');
    put(unitSel, ...units.filter((u) => !u.guide || u.key === draft.unit).map((u) => h('button', {
      class: `chip${u.key === draft.unit ? ' on' : ''}`, text: u.key,
      onclick: () => {
        // keep the same amount of food when switching units
        const oldF = units.find((x) => x.key === draft.unit).factor;
        const q = parseQty(draft.qtyText);
        draft.unit = u.key;
        if (Number.isFinite(q) && q > 0) {
          const raw = (q * oldF) / u.factor;
          draft.qtyText = String(raw >= 10 ? Math.round(raw) : Math.round(raw * 4) / 4 || Math.round(raw * 100) / 100);
          input.value = draft.qtyText;
        }
        drawUnits();
        update();
      },
    })));
    const presets = ['g', 'kg'].includes(draft.unit) ? [50, 100, 150, 200] : ['oz', 'lb'].includes(draft.unit) && draft.unit === 'oz' ? [2, 4, 6, 8] : [0.5, 1, 1.5, 2];
    put(quickQty, ...presets.map((p) => h('button', { text: `${fmtQty(p)}`, onclick: () => { draft.qtyText = String(p); input.value = draft.qtyText; update(); } })));
  }
  const step = (dir) => {
    const q = parseQty(draft.qtyText) || 0;
    const inc = ['g'].includes(draft.unit) ? 10 : draft.unit === 'oz' ? 1 : q < 1 || (q < 2 && dir < 0) ? 0.25 : 0.5;
    draft.qtyText = String(Math.max(0, Math.round((q + dir * inc) * 100) / 100));
    input.value = draft.qtyText;
    update();
  };
  saveBtn.addEventListener('click', () => {
    const n = current();
    const q = parseQty(draft.qtyText);
    if (!n || !(q > 0)) return;
    if (entry) {
      store.updateEntry(state, entry.id, { qty: q, unit: draft.unit, meal: draft.meal, ...n });
      persist();
      closeSheet();
      rerender();
      toast('Saved');
      return;
    }
    const isRef = !food._combo;
    const before = sumEntries(store.entriesOn(state, viewDate));
    const e = store.addEntry(state, {
      date: viewDate, meal: draft.meal, name: food.name, ref: isRef ? food.id : null, qty: q, unit: draft.unit,
      base: food._combo ? food.n : undefined, ...n,
    });
    let milkE = null;
    let total = n.kcal;
    if (milkFood && withMilk) {
      const mn = portion(milkFood, 1, 'cup', sys());
      milkE = store.addEntry(state, { date: viewDate, meal: draft.meal, name: milkFood.name, ref: milkFood.id, qty: 1, unit: 'cup', ...mn });
      total += mn.kcal;
    }
    if (food.cat === 'Scanned' && !state.customFoods.some((f) => f.id === food.id)) store.saveCustomFood(state, food);
    persist();
    closeSheet();
    rerender();
    toast(`Added ${food.name}${milkE ? ' with milk' : ''} · ${fmt(total)} cal.${limitWarning(before, n)}`, { label: 'Undo', run: () => { store.removeEntry(state, e.id); if (milkE) store.removeEntry(state, milkE.id); persist(); rerender(); } });
  });

  drawUnits();
  update();
  const fav = state.favorites.includes(food.id);
  const body = h('div', { class: 'portion' },
    corner,
    h('div', { class: 'portion-kcal' }, kcalEl, h('span', { text: ' cal' })),
    pills,
    insightsEl,
    milkBtn,
    h('label', { class: 'label', for: 'qty', text: 'Amount' }),
    h('div', { class: 'qty-row' },
      h('button', { 'aria-label': 'Less', text: '−', onclick: () => step(-1) }),
      input,
      h('button', { 'aria-label': 'More', text: '+', onclick: () => step(1) }),
    ),
    quickQty,
    guideUnits.length ? [h('span', { class: 'label', text: 'Didn\'t measure? Pick a size' }), guideSel, guideNote] : null,
    h('span', { class: 'label', text: 'Unit' }),
    unitSel,
    h('span', { class: 'label', text: 'Meal' }),
    mealChips(draft.meal, (k) => { draft.meal = k; redrawMeal(); update(); }),
    food.note ? h('div', { class: 'note', style: { marginTop: '14px' }, text: food.note }) : null,
    !food._combo && !entry ? h('div', { style: { marginTop: '14px' } },
      h('button', { class: 'btn sm', text: fav ? '★ Favorite' : '☆ Add to favorites', onclick: (ev) => {
        const on = store.toggleFavorite(state, food.id); persist(); ev.target.textContent = on ? '★ Favorite' : '☆ Add to favorites';
      } })) : null,
    h('div', { class: 'src', text: food.src ? `Source: ${food.src}${food.g ? ', per 100 g: ' + food.n[0] + ' cal' : ''}` : food.chain ? `Source: ${food.chain} published nutrition` : '' }),
  );
  function redrawMeal() {
    const chipsEl = body.querySelectorAll('.chips')[1];
    chipsEl.replaceWith(mealChips(draft.meal, (k) => { draft.meal = k; redrawMeal(); update(); }));
  }
  const foot = entry
    ? h('div', { class: 'grid2' },
      h('button', { class: 'btn danger', text: 'Delete', onclick: () => {
        const removed = store.removeEntry(state, entry.id);
        persist(); closeSheet(); rerender();
        toast('Deleted', { label: 'Undo', run: () => { state.entries.push(removed); persist(); rerender(); } });
      } }),
      saveBtn)
    : saveBtn;
  return { title: food.name, body, foot };
}

function openEdit(entry) {
  let food = resolveFood(entry.ref);
  if (!food) {
    const base = entry.base || [entry.kcal / (entry.qty || 1), entry.p / (entry.qty || 1), entry.c / (entry.qty || 1), entry.f / (entry.qty || 1)];
    food = { id: null, name: entry.name, n: base, u: { [entry.unit || 'serving']: 1 }, du: entry.unit || 'serving', dq: 1, g: false, _combo: true };
  }
  openSheet(() => portionView(food, { qty: entry.qty, unit: entry.unit, entry }));
}

// ---- quick add
function quickAddView(name) {
  const f = { name: name || '', kcal: '', p: '', c: '', f: '' };
  const btn = h('button', { class: 'btn primary block', text: 'Add', id: 'quick-add-save', disabled: true });
  const field = (key, label, ph) => h('div', {},
    h('label', { class: 'label', text: label }),
    h('input', { type: key === 'name' ? 'text' : 'number', inputmode: key === 'name' ? 'text' : 'decimal', placeholder: ph, value: f[key], name: key,
      oninput: (e) => { f[key] = e.target.value; btn.disabled = !(parseFloat(f.kcal) >= 0 && f.kcal !== ''); } }),
  );
  btn.addEventListener('click', () => {
    const kcal = parseFloat(f.kcal);
    if (!Number.isFinite(kcal)) return;
    const n = [kcal, +f.p || 0, +f.c || 0, +f.f || 0];
    store.addEntry(state, {
      date: viewDate, meal: addCtx.meal, name: f.name.trim() || 'Quick add', ref: null, qty: 1, unit: 'serving', base: n,
      kcal, p: n[1], c: n[2], f: n[3],
    });
    persist(); closeSheet(); rerender(); toast(`Added ${fmt(kcal)} cal`);
  });
  return {
    title: 'Quick add',
    body: h('div', {}, field('name', 'Name (optional)', 'Lunch out'), field('kcal', 'Calories', '500'),
      h('div', { class: 'grid3' }, field('p', 'Protein g', '0'), field('c', 'Carbs g', '0'), field('f', 'Fat g', '0'))),
    foot: btn,
    focus: 'input[name=kcal]',
  };
}

// ---- create custom food
function createFoodView({ name = '', barcode = '', existing = null }) {
  const f = existing ? {
    name: existing.name, serving: Object.keys(existing.u)[0] || 'serving', grams: existing.g ? String(Object.values(existing.u)[0] || '') : '',
    kcal: '', p: '', c: '', f: '', na: '', caf: '',
  } : { name, serving: '1 serving', grams: '', kcal: '', p: '', c: '', f: '', na: '', caf: '' };
  if (existing) {
    const mult = existing.g ? (Object.values(existing.u)[0] || 100) / 100 : 1;
    [f.kcal, f.p, f.c, f.f] = existing.n.map((x) => String(Math.round(x * mult * 10) / 10));
    if (existing.x && existing.x.na != null) f.na = String(Math.round(existing.x.na * mult));
    if (existing.x && existing.x.caf != null) f.caf = String(Math.round(existing.x.caf * mult));
  }
  const btn = h('button', { class: 'btn primary block', text: existing ? 'Save food' : 'Save and add', id: 'create-food-save' });
  const valid = () => f.name.trim() && f.kcal !== '' && parseFloat(f.kcal) >= 0;
  const field = (key, label, ph, type = 'number') => h('div', {},
    h('label', { class: 'label', text: label }),
    h('input', { type, inputmode: type === 'number' ? 'decimal' : 'text', placeholder: ph, value: f[key], name: key,
      oninput: (e) => { f[key] = e.target.value; btn.disabled = !valid(); } }),
  );
  btn.disabled = !valid();
  btn.addEventListener('click', () => {
    if (!valid()) return;
    const per = [parseFloat(f.kcal), +f.p || 0, +f.c || 0, +f.f || 0];
    const grams = parseFloat(f.grams);
    const label = f.serving.trim() || 'serving';
    const id = existing ? existing.id : barcode ? `b:${barcode}` : `c:${store.uid()}`;
    const x = {};
    const scale = grams > 0 ? 100 / grams : 1;
    if (f.na !== '' && Number.isFinite(+f.na)) x.na = Math.round(+f.na * scale * 10) / 10;
    if (f.caf !== '' && Number.isFinite(+f.caf)) x.caf = Math.round(+f.caf * scale * 10) / 10;
    const food = grams > 0
      ? { id, name: f.name.trim(), cat: barcode ? 'Scanned' : 'My foods', n: per.map((x) => Math.round((x * 100 / grams) * 10) / 10), g: true, u: { [label]: grams }, du: label, dq: 1, src: 'You', barcode: barcode || undefined }
      : { id, name: f.name.trim(), cat: barcode ? 'Scanned' : 'My foods', n: per, g: false, u: { [label]: 1 }, du: label, dq: 1, src: 'You', barcode: barcode || undefined };
    if (Object.keys(x).length) food.x = x;
    store.saveCustomFood(state, food);
    persist();
    if (existing) { closeSheet(); rerender(); toast('Food saved'); return; }
    sheetBack();
    sheetGo(() => portionView(food, {}));
  });
  return {
    title: existing ? 'Edit food' : 'New food',
    body: h('div', {},
      barcode ? h('div', { class: 'note', text: `Barcode ${barcode} was not in the database. Copy the numbers from the label and it will scan instantly next time.` }) : null,
      field('name', 'Name', 'Mom\'s chicken curry', 'text'),
      h('div', { class: 'grid2' }, field('serving', 'Serving name', '1 cup', 'text'), field('grams', 'Grams per serving (optional)', '240')),
      field('kcal', 'Calories per serving', '350'),
      h('div', { class: 'grid3' }, field('p', 'Protein g', '30'), field('c', 'Carbs g', '20'), field('f', 'Fat g', '10')),
      h('div', { class: 'grid2' }, field('na', 'Sodium mg (optional)', '450'), field('caf', 'Caffeine mg (optional)', '0')),
      h('p', { class: 'small faint', text: 'Adding grams lets you log this food in oz or grams later too.' }),
    ),
    foot: btn,
    focus: existing ? null : 'input[name=name]',
  };
}

function myFoodsTab() {
  const foods = state.customFoods;
  return h('div', {},
    h('button', { class: 'btn block', text: '＋ Create food', onclick: () => sheetGo(() => createFoodView({})) }),
    h('div', { class: 'section-title', text: `Saved and scanned (${foods.length})` }),
    foods.length ? foodList(foods) : h('p', { class: 'muted small', text: 'Foods you create or scan show up here, so they are one tap next time.' }),
  );
}

// ---- scan tab
function scanTab() {
  const video = h('video', { muted: true, playsinline: true, autoplay: true });
  const status = h('div', { class: 'status', text: 'Starting camera…' });
  const torchBtn = h('button', { class: 'torch-btn', type: 'button', 'aria-label': 'Turn flashlight on', 'aria-pressed': 'false', id: 'torch-btn', hidden: true }, torchIcon());
  const cam = h('div', { class: 'scanner' }, video, h('div', { class: 'frame' }), h('div', { class: 'laser' }), status, torchBtn);
  let torch = null;
  torchBtn.addEventListener('click', async () => {
    if (!torch) return;
    try {
      const on = await torch.toggle();
      torchBtn.classList.toggle('on', on);
      torchBtn.setAttribute('aria-pressed', String(on));
      torchBtn.setAttribute('aria-label', on ? 'Turn flashlight off' : 'Turn flashlight on');
    } catch {
      torchBtn.hidden = true;
      put(msg, h('div', { class: 'note warn', text: 'This phone will not let the browser use the flashlight. Turn it on from Control Center, then scan.' }));
    }
  });
  const hideTorch = () => { torch = null; torchBtn.hidden = true; torchBtn.classList.remove('on'); torchBtn.setAttribute('aria-pressed', 'false'); };
  const msg = h('div');
  const code = h('input', { type: 'text', inputmode: 'numeric', placeholder: 'Barcode number', id: 'barcode-input', 'aria-label': 'Barcode number' });
  const lookBtn = h('button', { class: 'btn', text: 'Look up', id: 'barcode-lookup', style: { whiteSpace: 'nowrap', flex: 'none' } });
  let stop = null;
  let alive = true;

  async function handle(raw) {
    if (!alive) return;
    if (stop) { stop(); stop = null; hideTorch(); status.textContent = 'Camera paused'; }
    const c = String(raw).replace(/\D/g, '');
    if (c.length < 8) { put(msg, h('div', { class: 'note warn', text: 'Barcodes are 8 to 13 digits long.' })); return; }
    if (navigator.vibrate) navigator.vibrate(40);
    // cached?
    const cached = state.customFoods.find((f) => f.barcode && (f.barcode === c || f.barcode === '0' + c || '0' + f.barcode === c));
    if (cached) {
      sheetGo(() => portionView(cached, {}));
      refreshScanned(cached);
      return;
    }
    put(msg, h('div', { class: 'bones', role: 'status', 'aria-label': `Looking up ${c}` }, h('i', { style: { width: '70%' } }), h('i', { style: { width: '45%' } }), h('i', { style: { height: '44px' } })));
    lookBtn.classList.add('working');
    try {
      const food = await lookupBarcode(c);
      if (!alive) return;
      if (food) {
        food.scannedAt = Date.now();
        store.saveCustomFood(state, food);
        persist();
        sheetGo(() => portionView(food, {}));
        const shown = document.querySelector('#sheet-root .sheet-body');
        if (shown) { shown.classList.add('reveal'); setTimeout(() => shown.classList.remove('reveal'), 700); }
        toast(`Saved ${food.name} to your foods. Search for it any time.`);
      } else {
        put(msg, 
          h('div', { class: 'note warn', text: `${c} is not in the Open Food Facts database yet.` }),
          h('button', { class: 'btn block', style: { marginTop: '8px' }, text: 'Enter it from the label', onclick: () => sheetGo(() => createFoodView({ barcode: c })) }),
          h('button', { class: 'btn block', style: { marginTop: '8px' }, text: 'Scan again', onclick: () => { put(msg); begin(); } }),
        );
      }
    } catch {
      if (!alive) return;
      put(msg,
        h('div', { class: 'note warn', text: inFrame
          ? 'Online lookups are off in this preview. They work in the installed app. You can still add it from the label.'
          : 'No connection right now. You can add it by hand from the label.' }),
        h('button', { class: 'btn block', style: { marginTop: '8px' }, text: 'Enter it from the label', onclick: () => sheetGo(() => createFoodView({ barcode: c })) }),
      );
    }
  }
  const look = (v) => handle(v).finally(() => lookBtn.classList.remove('working'));
  lookBtn.addEventListener('click', () => look(code.value));
  code.addEventListener('keydown', (e) => { if (e.key === 'Enter') look(code.value); });

  async function begin() {
    if (inFrame) {
      status.textContent = 'Camera works in the installed app';
      put(msg, h('div', { class: 'note', text: 'This is a preview. Once Fuel is on your home screen the camera scans barcodes. For now, type the number below.' }));
      return;
    }
    if (!cameraSupported() || !window.isSecureContext) {
      status.textContent = 'Camera needs the https version of the app';
      return;
    }
    status.textContent = 'Point at a barcode';
    stop = await startScanner(video, (c) => { status.textContent = `Got ${c}`; look(c); }, (m) => { status.textContent = 'Camera unavailable'; put(msg, h('div', { class: 'note warn', text: m })); });
    if (!alive && stop) { stop(); return; }
    torch = torchFor(video);
    torchBtn.hidden = !torch;
  }
  setTimeout(begin, 350);

  return {
    body: h('div', {},
      cam,
      h('div', { style: { marginTop: '12px' } }, msg),
      h('span', { class: 'label', text: 'Or type it in' }),
      h('div', { class: 'row' }, code, lookBtn),
      h('p', { class: 'small faint', text: 'Product data from Open Food Facts. Scanned foods are saved to My foods so they work offline next time.' }),
    ),
    cleanup: () => { alive = false; if (stop) stop(); },
  };
}

// ------------------------------------------------------------------ RESTAURANTS
function remainingFor(date) {
  const t = targetsFor();
  return t.target - sumEntries(store.entriesOn(state, date)).kcal;
}

function chainsList() {
  const left = remainingFor(viewDate);
  return h('div', {},
    h('p', { class: 'muted small', text: `You have ${fmt(Math.max(0, left))} cal left ${viewDate === todayISO() ? 'today' : niceDate(viewDate).toLowerCase()}. Picks that fit are marked.` }),
    h('div', { class: 'stack' }, h('button', {
      class: 'card school-entry', style: { width: '100%', textAlign: 'left', margin: 0 }, 'data-chain': 'school',
      onclick: () => sheetGo(() => (addCtx.meal === 'breakfast' ? breakfastView(viewDate) : schoolView(viewDate))),
    }, h('div', { class: 'row between' }, h('b', { text: 'BSD 405 school breakfast and lunch' }), h('span', { class: 'muted', text: '›' })),
    h('div', { class: 'small muted', text: schoolSubtitle(viewDate) })),
    CHAINS.map((c) => h('button', {
      class: 'card', style: { width: '100%', textAlign: 'left', margin: 0 }, 'data-chain': c.id,
      onclick: () => sheetGo(() => chainView(c)),
    }, h('div', { class: 'row between' }, h('b', { text: c.name }), h('span', { class: 'muted', text: '›' })),
    h('div', { class: 'small muted', text: c.id === 'chipotle' ? 'Bowl builder + healthy bowls' : `${c.items.length} items + smart picks` })))),
  );
}

// ------------------------------------------------------------------ SCHOOL LUNCH (BSD 405)
function schoolSubtitle(date) {
  const sd = schoolDay(date);
  if (sd.status === 'menu' && sd.day.main.length) return `${niceDate(date)}: ${sd.day.main.map((id) => getSchoolItem(id).name).join(' or ')}`;
  if (sd.status === 'break') return `${sd.breakName}. Grill line, pizza and deli menus are still here.`;
  if (sd.status === 'weekend') return 'No school today. Full menu is still here.';
  return 'Entrées, grill line, pizza, deli, salad bar and milk';
}

function trayTotals(items) {
  return items.reduce((t, x) => ({ kcal: t.kcal + x.n[0], p: t.p + x.n[1], c: t.c + x.n[2], f: t.f + x.n[3] }), { kcal: 0, p: 0, c: 0, f: 0 });
}

function logTray(items, meal, date, label) {
  const added = items.map((x) => store.addEntry(state, {
    date, meal, name: x.name, ref: x.id, qty: 1, unit: 'serving', ...portion(x, 1, 'serving', sys()),
  }));
  persist();
  closeSheet();
  rerender();
  toast(`Added ${label} · ${fmt(trayTotals(items).kcal)} cal`, { label: 'Undo', run: () => { added.forEach((e) => store.removeEntry(state, e.id)); persist(); rerender(); } });
}

function trayCard(mainId, day, date, meal) {
  const items = trayFor(day, mainId);
  const t = trayTotals(items);
  return h('div', { class: 'card', style: { margin: '0 0 8px' }, 'data-tray': mainId },
    h('div', { class: 'row between' }, h('b', { text: getSchoolItem(mainId).name }), h('span', { class: 'small muted num', text: `${fmt(t.kcal)} cal` })),
    h('div', { class: 'small muted', text: items.slice(1).map((x) => x.name.toLowerCase()).join(', ') ? `With ${items.slice(1).map((x) => x.name.toLowerCase()).join(', ')}` : '' }),
    h('div', { class: 'row between', style: { marginTop: '8px' } },
      h('span', { class: 'small num', text: `P ${Math.round(t.p)} · C ${Math.round(t.c)} · F ${Math.round(t.f)}` }),
      h('button', { class: 'btn sm primary', text: 'Add tray', onclick: () => logTray(items, meal, date, 'school lunch') }),
    ),
  );
}

function schoolMealSwitch(date, which) {
  return h('div', { class: 'meal-switch chips', role: 'tablist' },
    [['breakfast', 'Breakfast'], ['lunch', 'Lunch']].map(([k, l]) => h('button', {
      class: `chip${which === k ? ' on' : ''}`, role: 'tab', 'aria-selected': String(which === k), 'data-school-meal': k, text: l,
      onclick: () => { if (which !== k) { addCtx.meal = k; sheetReplace(() => (k === 'breakfast' ? breakfastView(date) : schoolView(date))); } },
    })));
}

function breakfastTrayCard(id, date, meal, featured) {
  const items = breakfastTray(id);
  const t = trayTotals(items);
  return h('div', { class: 'card', style: { margin: '0 0 8px' }, 'data-tray': id },
    h('div', { class: 'row between' }, h('b', { text: getBreakfastItem(id).name }), h('span', { class: 'small muted num', text: `${fmt(t.kcal)} cal` })),
    h('div', { class: 'small muted', text: `${featured ? 'Today\'s featured breakfast. ' : ''}With 1% milk and a fruit` }),
    h('div', { class: 'row between', style: { marginTop: '8px' } },
      h('span', { class: 'small num', text: `P ${Math.round(t.p)} · C ${Math.round(t.c)} · F ${Math.round(t.f)}` }),
      h('button', { class: 'btn sm primary', text: 'Add tray', onclick: () => logTray(items, meal, date, 'school breakfast') }),
    ),
  );
}

function breakfastView(date) {
  const bd = breakfastDay(date);
  const meal = addCtx.meal && addCtx.meal !== 'lunch' ? addCtx.meal : 'breakfast';
  const body = h('div', {}, schoolMealSwitch(date, 'breakfast'));
  body.append(h('p', { class: 'small muted', style: { marginTop: 0 }, text: 'Breakfast at Bellevue, Interlake, Newport and Sammamish. Calories are estimates for standard school portions; the district\'s digital menu has the exact numbers.' }));
  if (bd.status === 'menu') {
    body.append(h('div', { class: 'section-title', style: { marginTop: 0 }, text: `${niceDate(date)}'s breakfast` }));
    body.append(breakfastTrayCard(bd.featured, date, meal, true));
    if (bd.guess) body.append(h('p', { class: 'small faint', text: 'Based on the December weekday rotation. The new month\'s menu may change it.' }));
  } else {
    body.append(h('div', { class: 'note', text: bd.status === 'break' ? `${bd.breakName}: no school breakfast. Here's the usual menu.` : 'No school breakfast on weekends. Here\'s the usual menu.' }));
  }
  body.append(h('div', { class: 'section-title', text: 'Featured, one per weekday' }), foodList(BREAKFAST_ITEMS.filter((x) => x.section === 'Featured'), { quickPlus: true }));
  body.append(h('div', { class: 'section-title', text: 'Every day' }), foodList(breakfastDaily(), { quickPlus: true }));
  body.append(h('div', { class: 'section-title', text: 'Milk and fruit' }), foodList(['bsd-milk-1', 'bsd-milk-choc', 'bsd-fruit'].map(getSchoolItem), { quickPlus: true }));
  body.append(h('p', { class: 'small faint', style: { marginTop: '14px' }, text: 'Menu: BSD December 2026 high school menu. Every breakfast comes with milk and the fruit bar.' }));
  return { title: 'School breakfast', body };
}

function schoolView(date) {
  const sd = schoolDay(date);
  const meal = addCtx.meal && addCtx.meal !== 'breakfast' ? addCtx.meal : 'lunch';
  const body = h('div', {}, schoolMealSwitch(date, 'lunch'));
  body.append(h('p', { class: 'small muted', style: { marginTop: 0 }, text: `${SCHOOL.level} menu (BSD high schools, from the Bellevue High digital menu). ${SCHOOL.official ? 'Numbers from the district\'s digital menu.' : 'Calories are estimates for standard school portions until the official numbers are added.'}` }));
  if (sd.status === 'menu') {
    body.append(h('div', { class: 'section-title', style: { marginTop: 0 }, text: `${niceDate(date)}'s lunch` }));
    if (sd.day.main.length) {
      body.append(...sd.day.main.map((id) => trayCard(id, sd.day, date, meal)));
      body.append(h('p', { class: 'small faint', text: 'A tray is the entrée, its sides and a 1% milk. Or add single items below.' }));
      body.append(foodList([...sd.day.main, ...sd.day.sides].map(getSchoolItem), { quickPlus: true }));
    } else {
      body.append(h('div', { class: 'note', text: sd.day.note }));
    }
  } else if (sd.status === 'break') {
    body.append(h('div', { class: 'note', text: `${sd.breakName}: no school lunch. Everything below is the regular daily menu.` }));
  } else if (sd.status === 'weekend') {
    body.append(h('div', { class: 'note', text: 'No school lunch on weekends. Everything below is the regular daily menu.' }));
  } else {
    body.append(h('div', { class: 'note warn', text: 'This date\'s menu hasn\'t been added yet. The daily options below are served every day.' }));
  }
  body.append(h('div', { class: 'section-title', text: 'Extra sauces' }), foodList(SCHOOL_ITEMS.filter((x) => x.section === 'Side'), { quickPlus: true }));
  for (const sec of DAILY_SECTIONS) {
    body.append(h('div', { class: 'section-title', text: `${sec} (every day)` }), foodList(dailyItems(sec), { quickPlus: true }));
  }
  body.append(h('p', { class: 'small faint', style: { marginTop: '14px' }, text: `Menu and nutrition: ${SCHOOL.source}. Allergens: the BSD digital menu (My School Menus).` }));
  return { title: 'School lunch', body };
}

function schoolTodayCard(date, entries) {
  if (state.settings.schoolLunch === false) return null;
  const now = new Date();
  const morning = date === todayISO() && (now.getHours() < 10 || (now.getHours() === 10 && now.getMinutes() < 30));
  const bd = breakfastDay(date);
  if (morning && bd.status === 'menu' && !entries.some((e) => e.meal === 'breakfast')) {
    const items = breakfastTray(bd.featured);
    const t = trayTotals(items);
    return h('section', { class: 'card', id: 'school-today', 'data-school-meal': 'breakfast' },
      h('div', { class: 'row between' },
        h('h2', { style: { margin: 0 }, text: 'School breakfast today' }),
        h('button', { class: 'link', text: 'Menu', onclick: () => { addCtx.meal = 'breakfast'; openSheet(() => breakfastView(date)); } })),
      h('div', { class: 'row between', style: { marginTop: '8px' } },
        h('div', { style: { flex: '1 1 auto', minWidth: 0 } }, h('div', { style: { fontWeight: 650 }, text: getBreakfastItem(bd.featured).name }),
          h('div', { class: 'small muted num', text: `With milk and fruit · ${fmt(t.kcal)} cal (est.)` })),
        h('button', { class: 'btn sm primary', id: 'school-add-tray', text: 'Add tray', onclick: () => logTray(items, 'breakfast', date, 'school breakfast') })),
    );
  }
  const sd = schoolDay(date);
  if (sd.status !== 'menu' || !sd.day.main.length) return null;
  if (entries.some((e) => e.meal === 'lunch')) return null;
  const items = trayFor(sd.day);
  const t = trayTotals(items);
  return h('section', { class: 'card', id: 'school-today' },
    h('div', { class: 'row between' },
      h('h2', { style: { margin: 0 }, text: 'School lunch today' }),
      h('button', { class: 'link', text: 'Menu', onclick: () => { addCtx.meal = 'lunch'; openSheet(() => schoolView(date)); } })),
    h('div', { class: 'row between', style: { marginTop: '8px' } },
      h('div', { style: { flex: '1 1 auto', minWidth: 0 } }, h('div', { style: { fontWeight: 650 }, text: sd.day.main.map((id) => getSchoolItem(id).name).join(' or ') }),
        h('div', { class: 'small muted num', text: `Tray ${fmt(t.kcal)} cal · ${Math.round(t.p)} g protein${SCHOOL.official ? '' : ' (est.)'}` })),
      h('button', { class: 'btn sm primary', id: 'school-add-tray', text: 'Add tray', onclick: () => logTray(items, 'lunch', date, 'school lunch') })),
  );
}

function chainPicks(chain) {
  if (chain.id === 'chipotle') {
    return chain.picks.map((p) => ({ ...p, totals: chipotleTotals(p.sel, p.portions) }));
  }
  const lookup = (id) => chain.items.find((i) => i.id === id) || getFood(id);
  return chain.picks.map((p) => ({ ...p, totals: comboTotals(p.items, lookup) }));
}

function pickCard(pk, onLog) {
  return h('div', { class: 'card', style: { margin: '0 0 8px' } },
    h('div', { class: 'row between' },
      h('b', { text: pk.name }),
      h('span', { class: `badge${pk.fits ? '' : ' over'}`, text: pk.fits ? 'Fits' : 'Over' }),
    ),
    h('div', { class: 'small muted', text: pk.why }),
    h('div', { class: 'row between', style: { marginTop: '8px' } },
      h('span', { class: 'small num', text: `${fmt(pk.totals.kcal)} cal · P ${pk.totals.p} · C ${pk.totals.c} · F ${pk.totals.f}` }),
      h('button', { class: 'btn sm primary', text: 'Log', onclick: onLog }),
    ),
  );
}

function logCombo(name, totals, meal, date = viewDate) {
  const n = [totals.kcal, totals.p, totals.c, totals.f];
  const extra = {};
  if (totals.na != null) extra.na = totals.na;
  if (totals.caf) extra.caf = totals.caf;
  const e = store.addEntry(state, { date, meal, name, ref: null, qty: 1, unit: 'serving', base: n, kcal: n[0], p: n[1], c: n[2], f: n[3], ...extra });
  persist(); closeSheet(); rerender();
  toast(`Added ${name} · ${fmt(n[0])} cal`, { label: 'Undo', run: () => { store.removeEntry(state, e.id); persist(); rerender(); } });
}

function chainView(chain) {
  const left = remainingFor(viewDate);
  const picks = rankPicks(chainPicks(chain), left);
  const body = h('div', {},
    h('div', { class: 'section-title', style: { marginTop: 0 }, text: `Smart picks for your ${fmt(Math.max(0, left))} cal left` }),
    picks.map((pk) => pickCard(pk, () => {
      const prefix = chain.id === 'chipotle' ? 'Chipotle' : chain.name;
      logCombo(`${prefix}: ${pk.name}`, pk.totals, addCtx.meal);
    })),
  );
  if (chain.id === 'chipotle') {
    body.append(h('button', { class: 'btn primary block', style: { marginTop: '6px' }, text: 'Build your own bowl', onclick: () => sheetGo(() => chipotleBuilder(null)) }));
  } else {
    const sections = [...new Set(chain.items.map((i) => i.section))];
    for (const s of sections) {
      body.append(h('div', { class: 'section-title', text: s }),
        foodList(chain.items.filter((i) => i.section === s).map((i) => restMap.get(i.id)), { quickPlus: true }));
    }
  }
  body.append(h('p', { class: 'small faint', style: { marginTop: '14px' }, text: `Numbers from ${chain.name}'s published nutrition info. Portions in store can vary by 10 percent or so.` }));
  return { title: chain.name, body };
}

function chipotleBuilder(preset) {
  const sel = preset ? JSON.parse(JSON.stringify(preset.sel)) : { base: 'cp-bowl', rice: 'cp-white-rice', beans: 'cp-black-beans', protein: 'cp-chicken', toppings: ['cp-pico', 'cp-lettuce'], sides: [] };
  const portions = preset ? { ...preset.portions } : {};
  const totalEl = h('div');
  const stepsEl = h('div');

  function cyclePortion(step, id) {
    const order = step.double ? [1, 2, 0.5] : [1, 0.5, 2];
    const cur = portions[id] ?? 1;
    portions[id] = order[(order.indexOf(cur) + 1) % order.length];
  }
  function draw() {
    put(stepsEl, ...CHIPOTLE.steps.map((step) => h('div', {},
      h('div', { class: 'section-title', text: step.title + (step.portions ? ' · tap again for light / extra' : '') }),
      h('div', { class: 'opt-grid' }, step.options.map((o) => {
        const chosen = step.pick === 'one' ? sel[step.key] === o.id : (sel[step.key] || []).includes(o.id);
        const m = portions[o.id] ?? 1;
        return h('button', {
          class: `opt${chosen ? ' on' : ''}`, 'data-opt': o.id,
          onclick: () => {
            if (step.pick === 'one') {
              if (sel[step.key] === o.id && step.portions && o.n[0] > 0) cyclePortion(step, o.id);
              else { sel[step.key] = o.id; }
            } else {
              const arr = sel[step.key] || (sel[step.key] = []);
              if (!arr.includes(o.id)) { arr.push(o.id); portions[o.id] = 1; }
              else if (step.portions && (portions[o.id] ?? 1) !== 0.5 && (portions[o.id] ?? 1) !== 2) { portions[o.id] = 2; }
              else if (step.portions && portions[o.id] === 2) { portions[o.id] = 0.5; }
              else { arr.splice(arr.indexOf(o.id), 1); delete portions[o.id]; }
            }
            draw();
          },
        },
        chosen && m !== 1 ? h('span', { class: 'portion-tag', text: m === 2 ? 'EXTRA' : 'LIGHT' }) : null,
        h('b', { text: o.name }), h('span', { text: `${Math.round(o.n[0] * (chosen ? m : 1))} cal · ${Math.round(o.n[1] * (chosen ? m : 1))} g protein` }));
      })),
    )));
    const t = chipotleTotals(sel, portions);
    const left = remainingFor(viewDate);
    put(totalEl, 
      h('div', { class: 'row between' },
        h('div', {}, h('div', { class: 'big num', text: `${fmt(t.kcal)} cal` }), h('div', { class: 'small muted num', text: `P ${t.p} g · C ${t.c} g · F ${t.f} g` })),
        h('span', { class: `badge${t.kcal <= left ? '' : ' over'}`, text: t.kcal <= left ? `Fits (${fmt(left - t.kcal)} left after)` : `${fmt(t.kcal - left)} over` }),
      ),
    );
  }
  draw();
  const btn = h('button', { class: 'btn primary block', text: 'Log this bowl', id: 'log-bowl', onclick: () => logCombo(chipotleName(sel, portions), chipotleTotals(sel, portions), addCtx.meal) });
  return { title: 'Build a Chipotle order', body: stepsEl, foot: h('div', {}, totalEl, h('div', { style: { height: '10px' } }), btn) };
}

// ------------------------------------------------------------------ PROGRESS
function renderProgress() {
  const t = targetsFor();
  const p = state.profile;
  const s = sys();
  const first = state.weights[0];
  const change = first ? t.current - first.lb : 0;
  const input = h('input', { type: 'number', inputmode: 'decimal', step: '0.1', placeholder: s === 'metric' ? 'kg' : 'lb', id: 'weight-input', 'aria-label': 'Today\'s weight' });
  const logBtn = h('button', { class: 'btn primary', text: 'Log', id: 'weight-log', onclick: () => {
    const lb = parseWeight(input.value, s);
    if (!lb || lb < 60 || lb > 800) { toast('Enter a real weight'); return; }
    const before = targetsFor().target;
    store.logWeight(state, todayISO(), lb);
    persist();
    const after = targetsFor().target;
    rerender();
    toast(after !== before ? `Logged. Daily goal now ${fmt(after)} cal` : 'Weight logged');
  } });

  const intake = store.dailyIntake(state);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(todayISO(), -(i + 1)));
  const loggedDays = last7.filter((d) => intake[d] > 0);
  const avg = loggedDays.length ? loggedDays.reduce((a, d) => a + intake[d], 0) / loggedDays.length : 0;
  const days = [...new Set(state.entries.map((e) => e.date))];

  const a = t.adaptive;
  const span = state.weights.length ? daysBetween(state.weights[0].date, todayISO()) : 0;
  const adaptiveCard = h('section', { class: 'card' },
    h('h2', { text: 'Your real burn' }),
    a ? h('div', {},
      h('div', { class: 'row between' }, h('span', { class: 'big num', text: `${fmt(a.tdee)} cal/day` }), h('span', { class: 'badge', text: `${Math.round(a.weight * 100)}% weight` })),
      h('p', { class: 'small muted', text: `Based on ${a.days} days: you averaged ${fmt(a.avgIntake)} cal and your trend weight moved ${a.change > 0 ? '+' : ''}${s === 'metric' ? (lbToKg(a.change)).toFixed(1) + ' kg' : a.change + ' lb'}. The formula guessed ${fmt(t.formulaTdee)}. Your goal now blends both.` }),
    ) : h('p', { class: 'small muted', text: `The formula says you burn about ${fmt(t.formulaTdee)} cal a day, but everyone is a little different. Weigh in a few times a week and log most days. After 2 weeks the app learns your real number and fixes your goal.${span ? ` (${Math.min(span, 14)} of 14 days so far)` : ''}` }),
  );

  return h('div', {},
    h('div', { class: 'topbar' }, h('h1', { text: 'Progress' })),
    h('section', { class: 'card' },
      h('div', { class: 'stat-grid' },
        h('div', { class: 'stat' }, h('b', { class: 'num', text: fmtWeight(t.current, s) }), h('span', { text: 'Current' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: fmtWeight(t.goalLb, s) }), h('span', { text: 'Goal' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: `${change > 0 ? '+' : ''}${s === 'metric' ? lbToKg(change).toFixed(1) + ' kg' : change.toFixed(1) + ' lb'}` }), h('span', { text: 'Change so far' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: t.goalDate ? shortDate(t.goalDate) : t.goalMode === 'maintain' ? 'At goal' : '--' }), h('span', { text: t.goalDate ? `Goal date at ${t.pace} lb/wk` : 'Maintaining' })),
      ),
    ),
    h('section', { class: 'card' },
      h('h2', { text: 'Log weight' }),
      h('div', { class: 'row' }, input, logBtn),
      h('p', { class: 'small faint', style: { marginBottom: 0 }, text: 'Best: same time each morning, after the bathroom, before eating. Day to day swings are normal; the trend line is what counts.' }),
    ),
    h('section', { class: 'card chart' }, h('h2', { text: 'Weight trend' }), weightChart(t.goalLb, s)),
    adaptiveCard,
    h('section', { class: 'card' },
      h('h2', { text: 'Last 7 days' }),
      h('div', { class: 'stat-grid' },
        h('div', { class: 'stat' }, h('b', { class: 'num', text: loggedDays.length ? fmt(avg) : '--' }), h('span', { text: `Avg cal (goal ${fmt(t.target)})` })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: `${loggedDays.length} / 7` }), h('span', { text: 'Days logged' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: String(streak(days)) }), h('span', { text: 'Day streak' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: loggedDays.length ? `${avg <= t.target ? '−' : '+'}${fmt(Math.abs(avg - t.target) * loggedDays.length)}` : '--' }), h('span', { text: 'Cal vs goal this week' })),
      ),
      weekBars(last7.slice().reverse(), intake, t.target),
    ),
    friendsSection(),
    weighInList(s),
  );
}

// ------------------------------------------------------------------ FRIENDS + STARS
const PENDING_KEY = 'fuel.pendingCard';
function takePendingCard() {
  try { const t = localStorage.getItem(PENDING_KEY); localStorage.removeItem(PENDING_KEY); return t; } catch { return null; }
}
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

/** Your card right now. Ends today if today is already on track, otherwise yesterday. */
function myCard() {
  const t = targetsFor();
  const intake = store.dailyIntake(state);
  const today = todayISO();
  const todayStats = weekStats(intake, t.target, today);
  const end = todayStats.days[6].onTrack ? today : addDays(today, -1);
  const stats = weekStats(intake, t.target, end);
  const first = state.weights[0];
  const days = [...new Set(state.entries.map((e) => e.date))];
  const card = buildCard({
    me: state.me, stats, streak: streak(days), stars: starCount(state), date: end,
    weightChange: state.settings.shareWeight && first ? t.current - first.lb : null,
  });
  return { card, stats };
}

function shareLink(card) {
  return `${location.origin}${location.pathname}#s=${encodeCard(card)}`;
}

function weekDots(t, big = false) {
  const labels = ['On track', 'Logged, off goal', 'Not logged'];
  return h('div', { class: `dots${big ? ' big' : ''}`, role: 'img', 'aria-label': [...t].map((x) => labels[2 - +x]).join(', ') },
    [...t].map((x) => h('i', { class: x === '2' ? 'on' : x === '1' ? 'meh' : '' })));
}

async function shareProgress() {
  if (!(state.me.name || '').trim()) { toast('Add your name first'); const n = document.getElementById('share-name'); if (n) n.focus(); return; }
  const { card } = myCard();
  const url = shareLink(card);
  const text = shareText(card);
  try {
    if (navigator.share && !inFrame) { await navigator.share({ title: 'Fuel check-in', text, url }); return; }
  } catch (err) { if (err && err.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Link copied. Paste it in a text to your friend.'); } catch {
    openSheet(() => ({ title: 'Your share link', body: h('div', {}, h('p', { class: 'small muted', text: 'Copy this and text it to your friend.' }), h('textarea', { class: 'share-box', readonly: true, rows: 5, text: `${text}\n${url}` })) }), { short: true });
  }
}

function pasteCardSheet() {
  const input = h('textarea', { class: 'share-box', rows: 4, placeholder: 'Paste the link your friend sent', id: 'paste-card' });
  const go = () => {
    const m = String(input.value).match(/#s=([A-Za-z0-9_-]+)/) || String(input.value).trim().match(/^([A-Za-z0-9_-]{20,})$/);
    if (!m || !decodeCard(m[1])) { toast('That doesn\'t look like a Fuel card link'); return; }
    closeSheet();
    navigate(`s=${m[1]}`);
  };
  openSheet(() => ({
    title: 'Add a friend\'s card',
    body: h('div', {},
      h('p', { class: 'small muted', text: 'Copy the link your friend texted you, then paste it here.' }),
      input,
      navigator.clipboard && navigator.clipboard.readText ? h('button', { class: 'btn block', style: { marginTop: '8px' }, text: 'Paste from clipboard', onclick: async () => {
        try { input.value = await navigator.clipboard.readText(); go(); } catch { toast('Long-press the box and tap Paste'); }
      } }) : null,
    ),
    foot: h('button', { class: 'btn primary block', text: 'Add card', id: 'paste-card-go', onclick: go }),
    focus: '#paste-card',
  }), { short: true });
}

function friendsSection() {
  const { card, stats } = myCard();
  const total = starCount(state);
  const nameInput = h('input', { type: 'text', id: 'share-name', maxlength: 24, placeholder: 'Your first name', value: state.me.name || '', autocomplete: 'given-name',
    onchange: (e) => { state.me.name = e.target.value.trim().slice(0, 24); persist(); } });
  const friends = state.friends.slice().sort((a, b) => (b.cards.at(-1)?.d || '').localeCompare(a.cards.at(-1)?.d || ''));
  return h('section', { class: 'card stack', id: 'friends' },
    h('div', { class: 'row between' },
      h('h2', { style: { margin: 0 }, text: 'Friends and stars' }),
      h('span', { class: 'star-chip num', text: `★ ${total}` })),
    h('p', { class: 'small muted', style: { margin: 0 }, text: `A good week is 5 of 7 days logged and on track (between ${Math.round(80)}% and ${105}% of your goal). Swap cards with a friend: if you both had a good week, you each earn a star.` }),
    h('div', { class: 'my-card' },
      h('div', { class: 'row between' }, h('b', { text: 'Your week' }), h('span', { class: `badge${stats.good ? '' : ' over'}`, text: stats.good ? 'Good week' : `${stats.onTrack}/7 on track` })),
      weekDots(card.t, true),
      h('div', { class: 'small muted', text: `${stats.logged} days logged · ${card.s} day streak` }),
    ),
    h('label', { class: 'label', for: 'share-name', text: 'Your name on the card' }),
    nameInput,
    h('label', { class: 'toggle-row' },
      h('input', { type: 'checkbox', checked: !!state.settings.shareWeight, onchange: (e) => { state.settings.shareWeight = e.target.checked; persist(); } }),
      h('span', { text: 'Include my weight change (off by default)' })),
    h('div', { class: 'grid2' },
      h('button', { class: 'btn primary', id: 'share-progress', text: 'Share progress', onclick: shareProgress }),
      h('button', { class: 'btn', id: 'paste-card-open', text: 'Paste card', onclick: pasteCardSheet })),
    friends.length ? h('ul', { class: 'list' }, friends.map((f) => {
      const last = f.cards.at(-1);
      return h('li', { class: 'item', 'data-friend': f.id },
        h('div', { class: 'main' },
          h('div', { class: 'name', text: f.name }),
          h('div', { class: 'sub', text: `${niceDate(last.d)} · ${last.o}/7 on track · ${last.s} day streak` }),
          weekDots(last.t),
          h('button', { class: 'link', 'data-cheer': f.id, text: 'Send a message', onclick: () => cheerSheet(f) })),
        h('span', { class: 'star-chip num', title: 'Stars earned together', text: `★ ${starsWith(state, f.id)}` }),
        h('button', { class: 'icon-btn', 'aria-label': `Remove ${f.name}`, text: '✕', onclick: () => confirmSheet(`Remove ${f.name}? Stars you already earned stay.`, 'Remove', () => {
          state.friends = state.friends.filter((x) => x.id !== f.id); persist(); rerender();
        }) }));
    })) : h('p', { class: 'small faint', style: { margin: 0 }, text: 'No friends yet. Share your card and ask them to send theirs back.' }),
  );
}

// Quick messages go out through the phone's own texting or chat apps, so Fuel never stores them
function cheerSheet(f) {
  const last = f.cards.at(-1);
  const box = h('textarea', { id: 'cheer-text', class: 'share-box', rows: 3, maxlength: 200, 'aria-label': 'Your message' });
  const picks = cheersFor(f.name, last);
  box.value = picks[0];
  openSheet(() => ({
    title: `Message ${f.name}`,
    body: h('div', { class: 'stack' },
      h('div', {}, weekDots(last.t, true), h('div', { class: 'small muted', text: `As of ${niceDate(last.d).toLowerCase()}: ${last.o}/7 days on track, ${last.s} day streak` })),
      h('span', { class: 'label', text: 'Quick messages' }),
      h('div', { class: 'stack' }, picks.map((t) => h('button', { class: 'btn block cheer', text: t, onclick: () => { box.value = t; } }))),
      h('span', { class: 'label', text: 'Or write your own' }), box),
    foot: h('button', { class: 'btn primary block', id: 'cheer-send', text: 'Send', onclick: async () => {
      const text = box.value.trim();
      if (!text) { toast('Write something first'); return; }
      try {
        if (navigator.share && !inFrame) { await navigator.share({ text }); closeSheet(); return; }
      } catch (err) { if (err && err.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(text); closeSheet(); toast('Copied. Paste it in a text.'); } catch { toast('Copying is blocked here'); }
    } }),
  }));
}

function renderFriendCard(token) {
  const card = decodeCard(token);
  const back = h('a', { class: 'back', href: state.profile ? '#progress' : '#today', text: '‹ Back' });
  if (!card) {
    return h('div', {}, h('div', { class: 'topbar' }, back),
      h('section', { class: 'card' }, h('h2', { text: 'This link is broken' }), h('p', { class: 'muted', text: 'It may have been cut off when it was copied. Ask your friend to share it again.' })));
  }
  const cardView = h('section', { class: 'card friend-card' },
    h('div', { class: 'row between' }, h('div', {}, h('div', { class: 'big', text: card.n }), h('div', { class: 'small muted', text: `Week ending ${parseISO(card.d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` })),
      h('span', { class: 'star-chip num', text: `★ ${card.k}` })),
    weekDots(card.t, true),
    h('div', { class: 'stat-grid', style: { marginTop: '12px' } },
      h('div', { class: 'stat' }, h('b', { class: 'num', text: `${card.o}/7` }), h('span', { text: 'Days on track' })),
      h('div', { class: 'stat' }, h('b', { class: 'num', text: String(card.s) }), h('span', { text: 'Day streak' })),
      card.c != null ? h('div', { class: 'stat' }, h('b', { class: 'num', text: `${card.c > 0 ? '+' : ''}${card.c} lb` }), h('span', { text: 'Since starting' })) : null,
      h('div', { class: 'stat' }, h('b', { text: card.g ? 'Good week' : 'Keep going' }), h('span', { text: 'This week' })),
    ),
  );

  // Not the app they track in (iPhone links open Safari, which has separate storage)
  if (!state.profile) {
    const link = `${location.origin}${location.pathname}#s=${token}`;
    return h('div', {}, h('div', { class: 'topbar' }, h('h1', { text: 'Fuel check-in' })), cardView,
      h('section', { class: 'card stack' },
        h('h2', { text: 'Use Fuel already?' }),
        h('p', { class: 'small muted', style: { margin: 0 }, text: 'Copy this card, open Fuel from your home screen, go to Progress and tap "Paste card".' }),
        h('button', { class: 'btn primary block', id: 'copy-card', text: 'Copy card', onclick: async () => {
          try { await navigator.clipboard.writeText(link); toast('Copied. Now open Fuel from your home screen.'); } catch { toast('Copy the link from your messages instead'); }
        } }),
        h('h2', { style: { marginTop: '12px' }, text: 'New to Fuel?' }),
        h('button', { class: 'btn block', text: 'Set it up here', onclick: () => {
          try { localStorage.setItem(PENDING_KEY, token); } catch { /* fine */ }
          navigate('today');
        } }),
        isStandalone() ? null : h('p', { class: 'small faint', style: { margin: 0 }, text: 'Tip: after setup, add it to your home screen (Share, then Add to Home Screen).' }),
      ));
  }

  const t = targetsFor();
  const mine = weekStats(store.dailyIntake(state), t.target, card.d);
  const res = receiveCard(state, card, mine);
  persist();
  const banner = {
    self: ['note', 'This is your own card. Send it to a friend.'],
    'both-good': ['note celebrate', `You and ${card.n} both had a good week. You each earned a star!`],
    already: ['note', `You already earned the star with ${card.n} for this week.`],
    'friend-week': ['note warn', `${card.n} didn't hit a good week yet, so no star this time. Saved to your friends.`],
    'my-week': ['note warn', `${card.n} had a good week, but you're at ${mine.onTrack}/7 days on track. Get to 5 and open this card again for the star.`],
  }[res.reason];
  return h('div', {},
    h('div', { class: 'topbar' }, back, h('h1', { text: 'Check-in' }), h('span', { style: { width: '50px' } })),
    h('div', { class: banner[0], id: 'card-result', style: { marginBottom: '12px' }, text: banner[1] }),
    cardView,
    res.reason !== 'self' ? h('button', { class: 'btn primary block', id: 'share-back', text: `Send yours back to ${card.n}`, onclick: shareProgress }) : null,
  );
}

function weekBars(dates, intake, target) {
  const W = 320, H = 110, pad = 18;
  const max = Math.max(target * 1.3, ...dates.map((d) => intake[d] || 0));
  const bw = (W - pad * 2) / dates.length;
  const y = (v) => H - 18 - (v / max) * (H - 30);
  return h('svg', { viewBox: `0 0 ${W} ${H}`, style: { marginTop: '14px' }, role: 'img', 'aria-label': 'Calories per day, last 7 days' },
    h('line', { x1: pad, x2: W - pad, y1: y(target), y2: y(target), stroke: 'var(--accent)', 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }),
    dates.map((d, i) => {
      const v = intake[d] || 0;
      const x = pad + i * bw + bw * 0.2;
      return h('g', {},
        h('rect', { x, y: y(v), width: bw * 0.6, height: Math.max(0, H - 18 - y(v)), rx: 4, fill: v > target * 1.05 ? 'var(--fat)' : v ? 'var(--protein)' : 'var(--card-2)' }),
        h('text', { x: x + bw * 0.3, y: H - 4, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)', text: parseISO(d).toLocaleDateString('en-US', { weekday: 'narrow' }) }),
      );
    }),
  );
}

function weightChart(goalLb, s) {
  if (state.weights.length < 2) return h('p', { class: 'muted small', text: 'Log your weight on a couple of days and your trend line shows up here.' });
  const trend = weightTrend(state.weights).slice(-120);
  const conv = (lb) => (s === 'metric' ? lbToKg(lb) : lb);
  const vals = trend.flatMap((r) => [r.lb, r.trend]).filter((v) => v != null).map(conv);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const g = conv(goalLb);
  const showGoal = g >= lo - (hi - lo) - 3;
  if (showGoal) { lo = Math.min(lo, g); hi = Math.max(hi, g); }
  const padV = Math.max(1, (hi - lo) * 0.1);
  lo -= padV; hi += padV;
  const W = 320, H = 170, L = 34, R = 8, T = 8, B = 20;
  const x = (i) => L + (i / Math.max(1, trend.length - 1)) * (W - L - R);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = [lo + padV, (lo + hi) / 2, hi - padV];
  return h('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Weight trend chart' },
    ticks.map((tv) => [
      h('line', { x1: L, x2: W - R, y1: y(tv), y2: y(tv), stroke: 'var(--line)', 'stroke-width': 1 }),
      h('text', { x: L - 6, y: y(tv) + 4, 'text-anchor': 'end', 'font-size': 10, fill: 'var(--faint)', text: tv.toFixed(0) }),
    ]),
    showGoal ? [
      h('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), stroke: 'var(--accent)', 'stroke-dasharray': '5 5', 'stroke-width': 1.5 }),
      h('text', { x: W - R, y: y(g) - 5, 'text-anchor': 'end', 'font-size': 10, fill: 'var(--accent)', text: 'goal' }),
    ] : null,
    trend.map((r, i) => (r.lb != null ? h('circle', { cx: x(i), cy: y(conv(r.lb)), r: 2.6, fill: 'var(--faint)' }) : null)),
    h('polyline', { points: trend.map((r, i) => `${x(i)},${y(conv(r.trend))}`).join(' '), fill: 'none', stroke: 'var(--protein)', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    h('text', { x: L, y: H - 4, 'font-size': 10, fill: 'var(--faint)', text: shortDate(trend[0].date) }),
    h('text', { x: W - R, y: H - 4, 'text-anchor': 'end', 'font-size': 10, fill: 'var(--faint)', text: shortDate(trend[trend.length - 1].date) }),
  );
}

function weighInList(s) {
  const list = state.weights.slice().reverse().slice(0, 30);
  if (!list.length) return null;
  return h('section', { class: 'card' },
    h('h2', { text: 'Weigh-ins' }),
    h('ul', { class: 'list' }, list.map((w) => h('li', { class: 'item' },
      h('div', { class: 'main' }, h('div', { class: 'name', text: niceDate(w.date) })),
      h('div', { class: 'cal', text: fmtWeight(w.lb, s) }),
      h('button', { class: 'icon-btn', 'aria-label': `Delete weigh-in ${w.date}`, text: '✕', onclick: () => {
        store.removeWeight(state, w.date); persist(); rerender();
        toast('Weigh-in removed', { label: 'Undo', run: () => { store.logWeight(state, w.date, w.lb); persist(); rerender(); } });
      } }),
    ))),
  );
}

// ------------------------------------------------------------------ PLAN
function planOpts(t) {
  if (!state.planStart) {
    // start plans on the most recent Monday so weeks line up with the calendar
    const d = parseISO(todayISO());
    const back = (d.getDay() + 6) % 7;
    state.planStart = addDays(todayISO(), -back);
    persist();
  }
  return { target: t.target, protein: t.protein, startDate: state.planStart, rotationWeeks: state.settings.rotationWeeks };
}

function logPlannedMeal(meal, date) {
  if (meal.restaurant) {
    logCombo(`Chipotle: ${meal.rows[0].name}`, meal, meal.slot, date);
    return;
  }
  const added = [];
  for (const r of meal.rows) {
    const food = getFood(r.id);
    const n = portion(food, r.qty, r.unit, 'imperial');
    added.push(store.addEntry(state, { date, meal: meal.slot, name: food.name, ref: r.id, qty: r.qty, unit: r.unit, ...n }));
  }
  persist();
  closeSheet();
  rerender();
  toast(`Logged ${meal.name} · ${fmt(meal.kcal)} cal`, { label: 'Undo', run: () => { added.forEach((e) => store.removeEntry(state, e.id)); persist(); rerender(); } });
}

function renderPlan() {
  const t = targetsFor();
  const opts = planOpts(t);
  if (!planDay) planDay = todayISO();
  const week = weekPlan(planDay, opts);
  const day = week.find((d) => d.date === planDay) || week[0];

  const tabs = h('div', { class: 'seg', style: { marginBottom: '12px' } },
    [['week', 'Meals'], ['grocery', 'Grocery list'], ['out', 'Eating out']].map(([k, l]) => h('button', {
      class: planTab === k ? 'on' : '', text: l, 'data-plantab': k, onclick: () => { planTab = k; rerender(); },
    })));

  let content;
  if (planTab === 'grocery') {
    const items = groceryList(week);
    const key = week[0].date;
    const checked = new Set(state.grocery[key] || []);
    const aisles = [...new Set(items.map((i) => i.aisle))];
    content = h('div', {},
      h('div', { class: 'row between', style: { marginBottom: '8px' } },
        h('span', { class: 'small muted', text: `${shortDate(week[0].date)} to ${shortDate(week[6].date)} · ${week[0].menu}` }),
        h('button', { class: 'btn sm', text: 'Clear checks', onclick: () => { delete state.grocery[key]; persist(); rerender(); } }),
      ),
      aisles.map((a) => h('section', { class: 'card' },
        h('h2', { text: a }),
        items.filter((i) => i.aisle === a).map((i) => h('button', {
          class: `check${checked.has(i.id) ? ' done' : ''}`, 'data-grocery': i.id,
          onclick: () => {
            const list = new Set(state.grocery[key] || []);
            if (list.has(i.id)) list.delete(i.id); else list.add(i.id);
            state.grocery[key] = [...list];
            persist(); rerender();
          },
        }, h('span', { class: 'box', text: checked.has(i.id) ? '✓' : '' }),
        h('span', { style: { flex: 1 } }, h('div', { class: 'name', text: i.name }), h('div', { class: 'small muted', text: i.amount }))),
        ))),
      h('p', { class: 'small faint', text: 'Meat amounts are raw weight to buy (meat shrinks about 25% when cooked). Rice and pasta are dry weight.' }),
    );
  } else if (planTab === 'out') {
    const left = remainingFor(todayISO());
    content = h('div', {},
      h('p', { class: 'small muted', text: left > 150
        ? `Best orders for the ${fmt(left)} cal you have left today. Tap Log to add one to today.`
        : 'You have hit your goal for today, so these are sorted lightest first. Handy for planning tomorrow.' }),
      CHAINS.map((c) => h('section', {},
        h('div', { class: 'section-title', text: c.name }),
        rankPicks(chainPicks(c), left).slice(0, 3).map((pk) => pickCard(pk, () => {
          viewDate = todayISO();
          logCombo(`${c.id === 'chipotle' ? 'Chipotle' : c.name}: ${pk.name}`, pk.totals, defaultMeal());
        })),
      )),
      h('button', { class: 'btn block', style: { marginTop: '6px' }, text: 'Build a Chipotle bowl', onclick: () => { viewDate = todayISO(); addCtx.meal = defaultMeal(); openSheet(() => chipotleBuilder(null)); } }),
    );
  } else {
    const today = todayISO();
    content = h('div', {},
      h('div', { class: 'day-chips' }, week.map((d) => h('button', {
        class: `${d.date === day.date ? 'on' : ''}${d.date === today ? ' today' : ''}`,
        onclick: () => { planDay = d.date; rerender(); },
      }, parseISO(d.date).toLocaleDateString('en-US', { weekday: 'short' }), h('b', { text: String(parseISO(d.date).getDate()) })))),
      h('div', { class: 'row between', style: { marginBottom: '10px' } },
        h('div', {}, h('b', { text: `${niceDate(day.date)} · ${day.menu}` }), h('div', { class: 'small muted num', text: `${fmt(day.total.kcal)} cal · ${Math.round(day.total.p)} g protein · goal ${fmt(t.target)}` })),
        h('div', { class: 'row' },
          h('button', { class: 'icon-btn', 'aria-label': 'Previous week', text: '‹', onclick: () => { planDay = addDays(week[0].date, -7); rerender(); } }),
          h('button', { class: 'icon-btn', 'aria-label': 'Next week', text: '›', onclick: () => { planDay = addDays(week[0].date, 7); rerender(); } }),
        ),
      ),
      day.meals.map((m) => h('section', { class: 'card plan-meal' },
        h('div', { class: 'meal-head' }, h('h3', { text: `${cap(m.slot === 'snack' ? 'snack' : m.slot)}: ${m.name}` })),
        h('div', { class: 'rows' }, m.rows.map((r) => h('div', {},
          h('span', {}, h('span', { class: 'what', text: r.name }), h('span', { class: 'amt', text: r.qtyText || `${fmtQty(r.qty)} ${unitLabel(r.unit, r.qty)}` })),
          h('span', { class: 'num', text: fmt(r.kcal) }),
        ))),
        h('div', { class: 'row between' },
          h('span', { class: 'small muted num', text: `${fmt(m.kcal)} cal · P ${Math.round(m.p)} · C ${Math.round(m.c)} · F ${Math.round(m.f)}` }),
          h('button', { class: 'btn sm primary', text: day.date === today ? 'Log it' : `Log to ${niceDate(day.date).split(',')[0]}`, onclick: () => logPlannedMeal(m, day.date) }),
        ),
      )),
      h('p', { class: 'small faint', text: `Portions are scaled to your goal. Menu A and Menu B swap every ${state.settings.rotationWeeks === 1 ? 'week' : '2 weeks'} (change in Me).` }),
    );
  }
  return h('div', {}, h('div', { class: 'topbar' }, h('h1', { text: 'Plan' })), tabs, content);
}

// ------------------------------------------------------------------ SETTINGS
function renderSettings() {
  const t = targetsFor();
  const p = state.profile;
  const s = sys();
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'import-file', onchange: async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const res = store.importJSON(await file.text());
    e.target.value = '';
    if (!res.ok) { toast(res.error); return; }
    confirmSheet(`Replace everything on this phone with the backup (${res.state.entries.length} foods logged, ${res.state.weights.length} weigh-ins)?`, 'Replace', () => {
      state = res.state; persist(); applyAppearance(); rerender(); toast('Backup restored');
    });
  } });

  const actLabel = (ACTIVITY.find((a) => a.key === p.activity) || ACTIVITY[0]).label;
  const ht = cmToFtIn(p.heightCm);

  return h('div', {},
    h('div', { class: 'topbar' }, h('h1', { text: 'Me' })),
    h('section', { class: 'card' },
      h('h2', { text: 'Your numbers' }),
      h('div', { class: 'stat-grid' },
        h('div', { class: 'stat' }, h('b', { class: 'num', text: fmt(t.target) }), h('span', { text: 'Daily goal (cal)' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: fmt(t.tdee) }), h('span', { text: t.adaptiveUsed ? 'Burn (learned + formula)' : 'Burn (formula)' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: fmt(t.bmr) }), h('span', { text: 'Resting burn (BMR)' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: t.goalMode === 'maintain' ? 'Maintain' : `${t.pace} lb/wk` }), h('span', { text: t.goalMode === 'gain' ? 'Gain pace' : 'Loss pace' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: `${t.protein} g` }), h('span', { text: 'Protein goal' })),
        h('div', { class: 'stat' }, h('b', { class: 'num', text: `${t.carbs} / ${t.fat} g` }), h('span', { text: 'Carbs / fat goal' })),
      ),
      t.goalRaised ? h('div', { class: 'note warn', id: 'goal-raised', style: { marginTop: '10px' }, text: 'Your saved goal weight is too low for your height, so Fuel is using a safer one. You can change it below. If you are worried about your weight or eating, a doctor or an adult you trust can help.' }) : null,
      t.floored ? h('div', { class: 'note warn', style: { marginTop: '10px' }, text: `Your goal is held at the ${fmt(t.floor)} cal safety minimum, so real loss is about ${t.pace} lb a week.` }) : null,
      t.paceCapped ? h('div', { class: 'note warn', style: { marginTop: '10px' }, text: `Pace capped at ${t.allowedPace} lb a week (about 1% of your weight). Faster than that mostly costs muscle.` }) : null,
      h('p', { class: 'small muted', text: `${cap(p.sex)}, ${p.age}, ${s === 'metric' ? Math.round(p.heightCm) + ' cm' : `${ht.ft}′${ht.inch}″`}, ${actLabel.toLowerCase()} activity.` }),
      h('button', { class: 'btn block', text: 'Edit profile and goal', id: 'edit-profile', onclick: () => { editingProfile = true; rerenderOnboard(); } }),
    ),
    h('section', { class: 'card stack', id: 'appearance' },
      h('h2', { text: 'Customize' }),
      h('span', { class: 'label', text: 'Theme' }),
      h('div', { class: 'seg' }, [['system', 'Match phone'], ['dark', 'Dark'], ['light', 'Light']].map(([k, l]) => h('button', {
        class: state.settings.theme === k ? 'on' : '', text: l, 'data-theme-opt': k,
        onclick: () => { state.settings.theme = k; persist(); applyAppearance(); rerender(); },
      }))),
      h('span', { class: 'label', text: 'Sport' }),
      h('div', { class: 'sports' }, SPORTS.map((sp) => h('button', {
        class: `sport${state.settings.sport === sp.key ? ' on' : ''}`, 'data-sport-opt': sp.key, 'aria-pressed': String(state.settings.sport === sp.key),
        onclick: () => { state.settings.sport = sp.key; persist(); applyAppearance(); rerender(); },
      }, h('span', { class: 'pic', style: { background: sp.color } }, sp.surface ? shapeSvg(sp, [h('g', { transform: `translate(${along(sp.path, 0.45).at.join(' ')}) scale(1.5)` }, shapes(sp.marker))]) : classicPic()), sp.label))),
    ),
    h('section', { class: 'card stack' },
      h('h2', { text: 'Preferences' }),
      h('span', { class: 'label', text: 'Units' }),
      h('div', { class: 'seg' }, [['imperial', 'lb, oz, ft'], ['metric', 'kg, g, cm']].map(([k, l]) => h('button', {
        class: s === k ? 'on' : '', text: l, onclick: () => { state.settings.units = k; persist(); rerender(); },
      }))),
      h('span', { class: 'label', text: 'Meal plan rotation' }),
      h('div', { class: 'seg' }, [[1, 'Swap every week'], [2, 'Every 2 weeks']].map(([k, l]) => h('button', {
        class: state.settings.rotationWeeks === k ? 'on' : '', text: l, onclick: () => { state.settings.rotationWeeks = k; persist(); rerender(); },
      }))),
      h('span', { class: 'label', text: 'School breakfast and lunch card on Today (BSD 405 high schools)' }),
      h('div', { class: 'seg' }, [[true, 'Show'], [false, 'Hide']].map(([k, l]) => h('button', {
        class: (state.settings.schoolLunch !== false) === k ? 'on' : '', text: l, 'data-school-opt': String(k),
        onclick: () => { state.settings.schoolLunch = k; persist(); rerender(); },
      }))),
      h('span', { class: 'label', text: 'Water goal (8 oz glasses)' }),
      h('div', { class: 'seg' }, [6, 8, 10, 12].map((k) => h('button', {
        class: state.settings.waterGoal === k ? 'on' : '', text: String(k), onclick: () => { state.settings.waterGoal = k; persist(); rerender(); },
      }))),
    ),
    h('section', { class: 'card' },
      h('h2', { text: `My foods (${state.customFoods.length})` }),
      state.customFoods.length ? h('ul', { class: 'list' }, state.customFoods.map((f) => h('li', { class: 'item' },
        h('button', { class: 'main', onclick: () => openSheet(() => createFoodView({ existing: f })) },
          h('div', { class: 'name', text: f.name }), h('div', { class: 'sub', text: f.cat === 'Scanned' ? `Scanned · ${f.n[0]} cal per 100 g` : 'Made by you' })),
        h('button', { class: 'icon-btn', 'aria-label': `Delete ${f.name}`, text: '✕', onclick: () => confirmSheet(`Delete "${f.name}"? Foods you already logged stay logged.`, 'Delete', () => { store.deleteCustomFood(state, f.id); persist(); rerender(); }) }),
      ))) : h('p', { class: 'small muted', text: 'Foods you create or scan show up here.' }),
    ),
    h('section', { class: 'card stack' },
      h('h2', { text: 'Backup' }),
      h('p', { class: 'small muted', style: { margin: 0 }, text: 'Your food and weight stay on this phone. Save a backup now and then so you never lose your history.' }),
      h('div', { class: 'grid2' },
        h('button', { class: 'btn', text: 'Save backup', id: 'export', onclick: exportBackup }),
        h('label', { class: 'btn', for: 'import-file', text: 'Restore' }),
      ),
      fileInput,
    ),
    feedbackSection(),
    privacySection(),
    h('section', { class: 'card stack' },
      h('h2', { text: 'About' }),
      h('p', { class: 'small muted', style: { margin: 0 }, text: 'Calorie goal uses the Mifflin-St Jeor equation, then learns from your weigh-ins. Food data: USDA FoodData Central, Open Food Facts and each restaurant\'s published nutrition. This is a tracking tool, not medical advice.' }),
      h('button', { class: 'btn danger block', text: 'Erase all data', onclick: () => confirmSheet('This deletes your profile, food log and weigh-ins from this phone. Save a backup first if you might want it.', 'Erase everything', () => {
        state = store.emptyState(); stats.forget(); try { localStorage.removeItem(INSTALL_KEY); } catch { /* fine */ } persist(); applyAppearance(); navigate('today');
      }) }),
    ),
  );
}

// Taps only, no typing, so nothing personal can be sent by accident
const RATINGS = [['feedback-love', 'Love it'], ['feedback-ok', 'It\'s ok'], ['feedback-bad', 'Not great']];
const WISHES = [
  ['feedback-want-foods', 'More foods'], ['feedback-want-restaurants', 'More restaurants'], ['feedback-want-speed', 'Faster logging'],
  ['feedback-found-bug', 'Something broke'], ['feedback-confusing', 'It\'s confusing'],
];
const feedbackSent = new Set();
function feedbackSection() {
  if (!stats.configured && !FEEDBACK_FORM_URL) return null;
  const btn = ([name, label]) => h('button', {
    class: 'btn sm', 'data-feedback': name, text: feedbackSent.has(name) ? `✓ ${label}` : label, disabled: feedbackSent.has(name),
    onclick: async (e) => {
      const el = e.currentTarget;
      el.disabled = true;
      if (await stats.feedback(name)) { feedbackSent.add(name); el.textContent = `✓ ${label}`; toast('Sent. Thank you!'); } else { el.disabled = false; toast('Could not send. Check your connection.'); }
    },
  });
  const row = (list) => h('div', { class: 'row', style: { flexWrap: 'wrap', gap: '8px' } }, list.map(btn));
  return h('section', { class: 'card stack', id: 'feedback' },
    h('h2', { text: 'Feedback' }),
    stats.configured ? [
      h('p', { class: 'small muted', style: { margin: 0 }, text: 'Tap any that fit. It is anonymous: only the button you tapped is sent.' }),
      h('span', { class: 'label', text: 'How is Fuel?' }), row(RATINGS),
      h('span', { class: 'label', text: 'What should be better?' }), row(WISHES),
    ] : null,
    FEEDBACK_FORM_URL ? h('a', { class: 'btn block', href: FEEDBACK_FORM_URL, target: '_blank', rel: 'noopener noreferrer', text: 'Write a message' }) : null,
  );
}

const COUNT_NOTE = 'Fuel counts anonymous totals, like how many phones opened it today. Your food, weight, age and name are never sent.';
function privacySection() {
  if (!stats.configured) return null;
  return h('section', { class: 'card stack', id: 'privacy' },
    h('h2', { text: 'Privacy' }),
    h('p', { class: 'small muted', style: { margin: 0 }, text: `${COUNT_NOTE} The counts go to GoatCounter, which also sees your country, browser and phone type but says it does not store IP addresses.` }),
    h('div', { class: 'seg' }, [[false, 'Count me'], [true, 'Don\'t count me']].map(([off, l]) => h('button', {
      class: stats.isOff() === off ? 'on' : '', text: l, 'data-stats-off': String(off),
      onclick: () => { stats.setOff(off); if (!off) stats.opened(todayISO(), { homeScreen: inHomeScreenApp }); rerender(); },
    }))),
  );
}

async function exportBackup() {
  const text = store.exportJSON(state);
  if (inFrame) {
    try { await navigator.clipboard.writeText(text); toast('Backup copied. Paste it into a note to keep it.'); } catch { toast('Backups work in the installed app'); }
    return;
  }
  const name = `fuel-backup-${todayISO()}.json`;
  try {
    const file = new File([text], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Fuel backup' });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Backup saved');
}

// ------------------------------------------------------------------ ONBOARDING / PROFILE
let editingProfile = false;
function rerenderOnboard() {
  const app = document.getElementById('app');
  document.getElementById('tabbar').hidden = !state.profile;
  put(app, renderOnboarding());
  window.scrollTo(0, 0);
}

function renderOnboarding() {
  const p = state.profile;
  const s = sys();
  const ht = p ? cmToFtIn(p.heightCm) : { ft: '', inch: '' };
  const d = {
    sex: p ? p.sex : 'male',
    age: p ? String(p.age) : '',
    ft: p ? String(ht.ft) : '', inch: p ? String(ht.inch) : '',
    cm: p ? String(Math.round(p.heightCm)) : '',
    weight: p ? (s === 'metric' ? lbToKg(store.currentWeight(state)).toFixed(1) : String(store.currentWeight(state))) : '',
    goal: p ? (s === 'metric' ? lbToKg(p.goalLb).toFixed(1) : String(p.goalLb)) : '',
    activity: p ? p.activity : 'light',
    pace: p ? p.pace : 1,
  };
  const result = h('div', { class: 'card result', id: 'onboard-result' });
  const saveBtn = h('button', { class: 'btn primary block', id: 'onboard-save', text: p ? 'Save' : 'Start tracking' });

  function parsed() {
    const age = parseInt(d.age, 10);
    const heightCm = s === 'metric' ? parseFloat(d.cm) : ftInToCm(parseFloat(d.ft) || 0, parseFloat(d.inch) || 0);
    const weightLb = parseWeight(d.weight, s);
    const goalLb = parseWeight(d.goal, s);
    const errors = [];
    if (!(age >= 13 && age <= 100)) errors.push('age (13 to 100)');
    if (!(heightCm >= 120 && heightCm <= 230)) errors.push('height');
    if (!(weightLb >= 70 && weightLb <= 700)) errors.push('weight');
    if (!(goalLb >= 70 && goalLb <= 700)) errors.push('goal weight');
    return { ok: !errors.length, errors, profile: { sex: d.sex, age, heightCm, weightLb, goalLb, activity: d.activity, pace: d.pace } };
  }
  function update() {
    const r = parsed();
    if (!r.ok) {
      put(result, h('div', { class: 'muted small', text: `Fill in ${r.errors.join(', ')} to see your daily goal.` }));
      saveBtn.disabled = true;
      return;
    }
    if (goalTooLow(r.profile)) {
      put(result, h('div', { class: 'note warn', id: 'goal-too-low', style: { textAlign: 'left' }, text: 'That goal is too low for your height, so Fuel will not set it. Pick a higher goal, or enter your current weight to hold steady. If you are worried about your weight or eating, a doctor or an adult you trust can help.' }));
      saveBtn.disabled = true;
      return;
    }
    saveBtn.disabled = false;
    const t = computeTargets(r.profile, { today: todayISO() });
    put(result, 
      h('div', { class: 'small muted', text: 'Your daily goal' }),
      h('div', { class: 'big num', text: `${fmt(t.target)} cal` }),
      h('div', { class: 'small muted num', text: `Protein ${t.protein} g · Carbs ${t.carbs} g · Fat ${t.fat} g` }),
      h('div', { class: 'small', style: { marginTop: '8px' }, text: t.goalMode === 'maintain' ? 'You are at your goal, so this keeps you there.' : `${t.goalMode === 'gain' ? 'Gaining' : 'Losing'} about ${t.pace} lb a week${t.goalDate ? `, reaching goal around ${parseISO(t.goalDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}` : ''}.` }),
      t.paceCapped ? h('div', { class: 'note warn', style: { marginTop: '10px', textAlign: 'left' }, text: `Pace capped at ${t.allowedPace} lb/week. Losing more than about 1% of your weight a week mostly costs muscle.` }) : null,
      t.floored ? h('div', { class: 'note warn', style: { marginTop: '10px', textAlign: 'left' }, text: `Held at the ${fmt(t.floor)} cal minimum so you still get enough food. Actual pace is a bit slower.` }) : null,
      r.profile.age < 18 ? h('div', { class: 'note', style: { marginTop: '10px', textAlign: 'left' }, text: 'Under 18: the formula was built for adults, and growing bodies need more fuel, so the app uses a higher minimum and caps loss at 1 lb a week. Treat the number as a guide.' }) : null,
    );
  }
  const inputEl = (key, ph, unit) => h('div', { style: { position: 'relative' } },
    h('input', { type: 'number', inputmode: 'decimal', placeholder: ph, value: d[key], name: key, 'aria-label': ph,
      oninput: (e) => { d[key] = e.target.value; update(); } }),
    unit ? h('span', { class: 'muted small', style: { position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)' }, text: unit }) : null,
  );
  const segBtn = (key, val, label, after) => h('button', {
    class: d[key] === val ? 'on' : '', text: label,
    onclick: (e) => { d[key] = val; [...e.target.parentNode.children].forEach((b) => b.classList.toggle('on', b === e.target)); if (after) after(); update(); },
  });

  saveBtn.addEventListener('click', () => {
    const r = parsed();
    if (!r.ok || goalTooLow(r.profile)) return;
    const prevWeight = p ? store.currentWeight(state) : null;
    state.profile = { ...r.profile, weightLb: p ? p.weightLb : r.profile.weightLb };
    if (!p || Math.abs(prevWeight - r.profile.weightLb) > 0.05) store.logWeight(state, todayISO(), r.profile.weightLb);
    if (!p) state.profile.startDate = todayISO();
    persist();
    editingProfile = false;
    if (!p) stats.once('setup-done');
    navigate(p ? 'me' : 'today');
    toast(p ? 'Profile saved' : 'All set. Log your first meal!');
    const pending = takePendingCard();
    if (!p && pending) navigate(`s=${pending}`);
  });

  update();
  const s2 = (txt) => h('span', { class: 'label', text: txt });
  return h('div', {},
    p ? h('div', { class: 'topbar' },
      h('button', { class: 'back', text: '‹ Back', onclick: () => { editingProfile = false; rerender(); } }),
      h('h1', { text: 'Edit profile' }), h('span', { style: { width: '50px' } }))
      : h('div', { class: 'hero' }, h('div', { class: 'logo' }, logoMark()), h('h1', { text: 'Fuel' }), h('p', { class: 'muted', text: 'Tell me about you and I will work out how much to eat each day.' })),
    h('section', { class: 'card' },
      s2('Sex (for the calorie formula)'),
      h('div', { class: 'seg' }, segBtn('sex', 'male', 'Male'), segBtn('sex', 'female', 'Female')),
      s2('Age'), inputEl('age', 'Age', 'years'),
      s2('Height'),
      s === 'metric' ? inputEl('cm', 'Height', 'cm') : h('div', { class: 'grid2' }, inputEl('ft', 'Feet', 'ft'), inputEl('inch', 'Inches', 'in')),
      h('div', { class: 'grid2' },
        h('div', {}, s2(p ? 'Current weight' : 'Weight'), inputEl('weight', 'Weight', s === 'metric' ? 'kg' : 'lb')),
        h('div', {}, s2('Goal weight'), inputEl('goal', 'Goal', s === 'metric' ? 'kg' : 'lb')),
      ),
    ),
    h('section', { class: 'card' },
      s2('How active are you?'),
      h('div', { class: 'radio-cards' }, ACTIVITY.map((a) => h('button', {
        class: d.activity === a.key ? 'on' : '', 'data-activity': a.key,
        onclick: (e) => { d.activity = a.key; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.toggle('on', b.dataset.activity === a.key)); update(); },
      }, h('b', { text: a.label }), h('span', { text: a.hint })))),
      s2('How fast? (lb per week)'),
      h('div', { class: 'seg' }, PACES.filter((x) => x > 0).map((v) => segBtn('pace', v, String(v)))),
      h('p', { class: 'small faint', text: '1 lb a week is the sweet spot for most people. The app slows you down automatically if a pace is too aggressive.' }),
    ),
    result,
    saveBtn,
    !p && stats.configured ? h('p', { class: 'small faint', text: `${COUNT_NOTE} You can turn this off under Me.` }) : null,
    h('div', { style: { height: '30px' } }),
  );
}

// make Settings' edit button show the form within the settings route
const _renderSettings = renderSettings;
routes.me = () => (editingProfile ? renderOnboarding() : _renderSettings());

// ------------------------------------------------------------------ appearance
const lightQuery = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
function applyAppearance() {
  const pref = state.settings.theme || 'light';
  const theme = pref === 'system' ? (lightQuery && lightQuery.matches ? 'light' : 'dark') : pref;
  document.documentElement.setAttribute('data-theme', theme);
  const sport = getSport(state.settings.sport);
  document.documentElement.setAttribute('data-sport', sport.key);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', sport.key === 'classic' ? (theme === 'light' ? '#0f2a43' : '#2c2e32') : sport.color);
  const bar = document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]');
  if (bar) bar.setAttribute('content', 'black-translucent');
}
if (lightQuery && lightQuery.addEventListener) {
  lightQuery.addEventListener('change', () => { if (state.settings.theme === 'system') applyAppearance(); });
}

// ------------------------------------------------------------------ boot
applyAppearance();
document.getElementById('fab').addEventListener('click', () => openAdd({}));
// In-app links (<a href="#plan">, tab bar) navigate in memory so the URL never changes
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  navigate(a.getAttribute('href').slice(1));
});
// A link opened while the app is already open (or typed in a browser)
window.addEventListener('hashchange', () => {
  if (!takeHash()) current = 'today';
  editingProfile = false;
  route();
  window.scrollTo(0, 0);
});
takeHash();
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetStack.length) closeSheet(); });
// Roll over to the new day if the app stays open past midnight
let lastDay = todayISO();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayISO() !== lastDay) {
    if (viewDate === lastDay) viewDate = todayISO();
    lastDay = todayISO();
    stats.opened(lastDay, { homeScreen: inHomeScreenApp });
    rerender();
  }
});
route();
watchPills();
stats.opened(todayISO(), { homeScreen: inHomeScreenApp });
countFood();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is a bonus */ });
}

// expose for tests / debugging
window.__fuel = { get state() { return state; }, resolveFood, targetsFor, validCheckDigit, kgToLb, maxPace, releaseCamera, cameraIsWarm, navigate };

// Small motions that show what changed. All of them switch off with the phone's Reduce Motion setting.
export const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

// ---- where the last tap was, so sheets can grow out of the button that opened them
let tap = null;
addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });
export function growFromTap(sheet) {
  if (still() || !tap || Date.now() - tap.t > 1200) return;
  const box = { left: sheet.offsetLeft, top: sheet.offsetTop };
  sheet.style.setProperty('--ox', `${tap.x - box.left}px`);
  sheet.style.setProperty('--oy', `${tap.y - box.top}px`);
  sheet.classList.add('grow');
  setTimeout(() => sheet.classList.remove('grow'), 450);
}

// ---- segmented controls: the pill's front edge leaves first and the back edge catches up
const lastSpot = new Map();
function placePill(seg) {
  const on = seg.querySelector(':scope > button.on');
  let pill = seg.querySelector(':scope > .pill-bg');
  if (!on || !seg.clientWidth) { if (pill) pill.remove(); return; }
  const key = [...seg.querySelectorAll(':scope > button')].map((b) => b.textContent).join('|');
  const spot = { l: on.offsetLeft, r: seg.clientWidth - on.offsetLeft - on.offsetWidth };
  const fresh = !pill;
  if (!pill) { pill = document.createElement('i'); pill.className = 'pill-bg'; pill.setAttribute('aria-hidden', 'true'); seg.prepend(pill); }
  if (!fresh && pill.dataset.at === `${spot.l},${spot.r}`) return;
  const from = lastSpot.get(key);
  pill.dataset.at = `${spot.l},${spot.r}`;
  lastSpot.set(key, { ...spot, w: seg.clientWidth });
  const set = (s) => { pill.style.left = `${s.l}px`; pill.style.right = `${s.r}px`; };
  if (from && from.w === seg.clientWidth && (from.l !== spot.l || from.r !== spot.r) && !still()) {
    if (fresh) { pill.style.transition = 'none'; set(from); void pill.offsetWidth; }
    const ahead = '0.18s cubic-bezier(.3,.7,.3,1)', behind = '0.38s cubic-bezier(.3,.9,.3,1)';
    pill.style.transition = spot.l > from.l ? `right ${ahead}, left ${behind}` : `left ${ahead}, right ${behind}`;
  } else pill.style.transition = 'none';
  set(spot);
}
const placeAll = () => document.querySelectorAll('.seg').forEach(placePill);
export function watchPills() {
  new MutationObserver(placeAll).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', placeAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeAll);
  placeAll();
}

// ---- hold to confirm: let go early and it drains back
export const HOLD_MS = 900;
export function holdToConfirm(btn, onDone) {
  const label = btn.textContent;
  let timer = 0, done = false, pressed = false;
  const begin = () => {
    if (done || timer) return;
    pressed = true;
    btn.classList.add('holding');
    timer = setTimeout(() => { done = true; timer = 0; if (navigator.vibrate) navigator.vibrate(30); onDone(); }, HOLD_MS);
  };
  const stop = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    btn.classList.remove('holding');
    btn.lastChild.textContent = 'Keep holding';
    setTimeout(() => { if (!done && !timer) btn.lastChild.textContent = label; }, 1600);
  };
  const fill = document.createElement('i');
  fill.className = 'hold-fill';
  fill.style.setProperty('--hold', `${HOLD_MS}ms`);
  const text = document.createElement('span');
  text.textContent = label;
  btn.replaceChildren(fill, text);
  btn.classList.add('hold');
  btn.addEventListener('pointerdown', begin);
  for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) btn.addEventListener(e, stop);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); begin(); } });
  btn.addEventListener('keyup', stop);
  // Voice Control and some screen readers click without pressing. They already had a "sure?" step.
  btn.addEventListener('click', () => { if (!pressed && !done) { done = true; onDone(); } pressed = false; });
  return btn;
}

// ---- water: fills, sloshes, settles
let lastLevel = null;
export function waveTop(level, slosh, t, W = 300, H = 72) {
  const y0 = H - level * H;
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 10) d += ` L${x} ${(y0 + slosh * 9 * (Math.sin(x / 38 + t * 9) * 0.6 + Math.sin(x / 90 - t * 6) * 0.7)).toFixed(1)}`;
  return `${d} L${W} ${H} Z`;
}
export function fillWater(path, level, key) {
  const from = lastLevel && lastLevel.key === key ? lastLevel.level : level;
  lastLevel = { key, level };
  path.setAttribute('d', waveTop(still() ? level : from, 0, 0));
  if (still() || from === level) return;
  let t0 = 0;
  const tick = (now) => {
    t0 = t0 || now;
    const t = (now - t0) / 1000;
    if (t > 2.2 || !path.isConnected) { path.setAttribute('d', waveTop(level, 0, 0)); return; }
    const rise = 1 - Math.exp(-t * 7) * Math.cos(t * 9);
    path.setAttribute('d', waveTop(from + (level - from) * rise, Math.exp(-t * 2.2) * Math.min(1, t * 8), t));
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(() => path.setAttribute('d', waveTop(level, 0, 0)), 2400); // in case frames are paused
}

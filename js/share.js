// Share cards + stars. A card is a snapshot of how your week went, packed into a link.
// No server: the link itself carries the data, and the friend's phone saves what it reads.
// Pure functions; tested in tests/unit/share.test.mjs.
import { addDays, parseISO } from './calc.js';

export const CARD_VERSION = 1;
export const ON_TRACK_LOW = 0.8; // eating less than 80% of goal is not "on track"
export const ON_TRACK_HIGH = 1.05; // more than 5% over is not "on track"
export const GOOD_DAYS = 5; // of the last 7

/** ISO week key, e.g. "2026-W50". Weeks start Monday. */
export function weekKey(iso) {
  const d = parseISO(iso);
  const day = (d.getDay() + 6) % 7; // Mon = 0
  d.setDate(d.getDate() - day + 3); // Thursday decides the week's year
  const firstThu = new Date(d.getFullYear(), 0, 4, 12);
  const week = 1 + Math.round(((d - firstThu) / 86400000 - 3 + ((firstThu.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

/**
 * How the 7 days ending on `endDate` went.
 * @param intake { 'YYYY-MM-DD': kcal }
 * @param target daily calorie goal
 */
export function weekStats(intake, target, endDate) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(endDate, -i);
    const kcal = intake[d] || 0;
    const logged = kcal > 400;
    const onTrack = logged && kcal >= target * ON_TRACK_LOW && kcal <= target * ON_TRACK_HIGH;
    days.push({ date: d, logged, onTrack });
  }
  const logged = days.filter((d) => d.logged).length;
  const onTrack = days.filter((d) => d.onTrack).length;
  return { days, logged, onTrack, good: logged >= GOOD_DAYS && onTrack >= GOOD_DAYS };
}

/** Build the card for the current user. Weight change is only included if they opt in. */
export function buildCard({ me, stats, streak, stars, date, weightChange = null }) {
  const card = {
    v: CARD_VERSION,
    i: me.id,
    n: (me.name || 'A friend').slice(0, 24),
    d: date,
    w: weekKey(date),
    l: stats.logged,
    o: stats.onTrack,
    g: stats.good ? 1 : 0,
    s: streak,
    k: stars,
    t: stats.days.map((x) => (x.onTrack ? 2 : x.logged ? 1 : 0)).join(''),
  };
  if (weightChange != null && Number.isFinite(weightChange)) card.c = Math.round(weightChange * 10) / 10;
  return card;
}

// ---- link encoding (URL-safe base64 of JSON) ----
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(pad);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export const encodeCard = (card) => b64urlEncode(JSON.stringify(card));

/** Decode and sanitize a card from a link. Returns null for anything malformed. */
export function decodeCard(token) {
  if (typeof token !== 'string' || token.length > 2000) return null;
  let raw;
  try { raw = JSON.parse(b64urlDecode(token)); } catch { return null; }
  if (!raw || typeof raw !== 'object' || raw.v !== CARD_VERSION) return null;
  const int = (x, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : null);
  const card = {
    v: 1,
    i: typeof raw.i === 'string' && /^[a-z0-9]{6,24}$/.test(raw.i) ? raw.i : null,
    n: typeof raw.n === 'string' ? raw.n.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 24) || 'A friend' : 'A friend',
    d: typeof raw.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.d) ? raw.d : null,
    l: int(raw.l, 0, 7),
    o: int(raw.o, 0, 7),
    g: raw.g === 1 ? 1 : 0,
    s: int(raw.s, 0, 100000),
    k: int(raw.k, 0, 100000),
    t: typeof raw.t === 'string' && /^[012]{7}$/.test(raw.t) ? raw.t : null,
  };
  if (raw.c != null && Number.isFinite(raw.c) && Math.abs(raw.c) < 500) card.c = Math.round(raw.c * 10) / 10;
  if (!card.i || !card.d || card.l == null || card.o == null || card.s == null || card.k == null || !card.t) return null;
  card.w = weekKey(card.d);
  // A card can't claim a good week its own day data doesn't support
  const onTrackDays = [...card.t].filter((x) => x === '2').length;
  card.o = Math.min(card.o, onTrackDays);
  card.g = card.g && card.l >= GOOD_DAYS && card.o >= GOOD_DAYS ? 1 : 0;
  return card;
}

/**
 * Save a friend's card and award a star if you both had a good week.
 * Mutates state: state.friends, state.stars. Returns { friend, starred, reason }.
 */
export function receiveCard(state, card, myStatsForThatWeek) {
  if (state.me && card.i === state.me.id) return { friend: null, starred: false, reason: 'self' };
  let friend = state.friends.find((f) => f.id === card.i);
  if (!friend) {
    friend = { id: card.i, name: card.n, cards: [], addedAt: card.d };
    state.friends.push(friend);
  }
  friend.name = card.n;
  // keep the newest card per week, up to 12 weeks
  friend.cards = friend.cards.filter((c) => c.w !== card.w);
  friend.cards.push(card);
  friend.cards.sort((a, b) => a.d.localeCompare(b.d));
  friend.cards = friend.cards.slice(-12);

  const key = `${card.i}:${card.w}`;
  if (state.stars[key]) return { friend, starred: false, reason: 'already' };
  if (!card.g) return { friend, starred: false, reason: 'friend-week' };
  if (!myStatsForThatWeek.good) return { friend, starred: false, reason: 'my-week' };
  state.stars[key] = { friend: card.i, week: card.w, at: card.d };
  return { friend, starred: true, reason: 'both-good' };
}

export const starCount = (state) => Object.keys(state.stars || {}).length;

export function starsWith(state, friendId) {
  return Object.values(state.stars || {}).filter((s) => s.friend === friendId).length;
}

/** The message that goes with the link. */
export function shareText(card) {
  const week = `${card.o}/7 days on track this week`;
  const streak = card.s ? `, ${card.s} day streak` : '';
  const stars = card.k ? `, ${card.k} ★` : '';
  return `${card.n}'s Fuel check-in: ${week}${streak}${stars}. Open it and send yours back. If we both had a good week, we both get a star.`;
}

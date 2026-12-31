// Anonymous counts. Only the fixed event names below can ever be sent: never food, weight,
// age, names, custom text or an ID. Each phone remembers what it already sent so it counts once.
export const EVENTS = [
  'new-phone', 'active-day', 'setup-done', 'first-food', 'back-after-week', 'home-screen',
  'feedback-love', 'feedback-ok', 'feedback-bad',
  'feedback-want-foods', 'feedback-want-restaurants', 'feedback-want-speed', 'feedback-found-bug', 'feedback-confusing',
];
const KEY = 'fuel.stats';

export function eventUrl(code, name) {
  if (!/^[a-z0-9-]+$/i.test(code || '') || !EVENTS.includes(name)) return null;
  return `https://${code}.goatcounter.com/count?p=${name}&e=true&rnd=${Math.random().toString(36).slice(2)}`;
}

const dayNumber = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86400000);

/** What to send when the app opens. Pure, so it can be tested. */
export function openEvents(mem, today, { homeScreen = false } = {}) {
  const out = [];
  if (!mem.sent.includes('new-phone')) out.push('new-phone');
  if (mem.day !== today) out.push('active-day');
  if (mem.first && dayNumber(today) - dayNumber(mem.first) >= 7 && !mem.sent.includes('back-after-week')) out.push('back-after-week');
  if (homeScreen && !mem.sent.includes('home-screen')) out.push('home-screen');
  return out;
}

export function createStats({ code, storage, send, blocked = () => false }) {
  const read = () => {
    let m = null;
    try { m = JSON.parse(storage.getItem(KEY)); } catch { /* start fresh */ }
    return { off: !!(m && m.off), sent: m && Array.isArray(m.sent) ? m.sent : [], day: (m && m.day) || null, first: (m && m.first) || null };
  };
  const write = (m) => { try { storage.setItem(KEY, JSON.stringify(m)); } catch { /* fine */ } };
  const pending = new Set();
  const configured = !!eventUrl(code, 'active-day');
  const enabled = () => configured && !blocked() && !read().off;

  async function fire(name, after) {
    if (!enabled() || pending.has(name)) return false;
    const url = eventUrl(code, name);
    if (!url) return false;
    pending.add(name);
    try {
      await send(url);
      const m = read(); // only remember it once it really went out, so offline opens retry
      after(m);
      write(m);
      return true;
    } catch { return false; } finally { pending.delete(name); }
  }
  return {
    configured,
    isOff: () => read().off,
    setOff(off) { write(off ? { off: true, sent: [], day: null, first: null } : { ...read(), off: false }); },
    /** Count something once per phone, ever. */
    once(name) {
      if (read().sent.includes(name)) return Promise.resolve(false);
      return fire(name, (m) => { if (!m.sent.includes(name)) m.sent.push(name); });
    },
    opened(today, opts) {
      if (!enabled()) return Promise.resolve([]);
      return Promise.all(openEvents(read(), today, opts).map((name) => fire(name, (m) => {
        if (name === 'active-day') { m.day = today; m.first = m.first || today; } else if (!m.sent.includes(name)) m.sent.push(name);
      })));
    },
    /** Sent because the person tapped it, so it works even when counting is off. */
    async feedback(name) {
      const url = name.startsWith('feedback-') ? eventUrl(code, name) : null;
      if (!url) return false;
      try { await send(url); return true; } catch { return false; }
    },
    /** Erase everything here except a choice to stay uncounted. */
    forget() { write({ off: read().off, sent: [], day: null, first: null }); },
  };
}

/** A 1 pixel image request: no third-party script, no cookies, no page address. */
export function sendPixel(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
}

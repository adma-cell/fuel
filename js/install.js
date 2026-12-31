// Getting Fuel onto the Home Screen. Pure helpers, no DOM.
/** 'ios', 'android' or null for computers. */
export function phoneType(ua, touchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return null;
}
/** Instagram, TikTok, Snapchat and similar open links in their own mini browser, which often can't install. */
export const inAppBrowser = (ua) => /Instagram|FBAN|FBAV|musical_ly|BytedanceWebview|TikTok|Snapchat/i.test(ua);

export function installSteps(phone, inApp) {
  const out = [];
  if (inApp) out.push(phone === 'ios' ? 'You are inside another app right now. Tap the ••• menu and choose to open this page in Safari.' : 'You are inside another app right now. Tap the ⋮ menu and choose to open this page in Chrome.');
  if (phone === 'ios') out.push('In Safari, tap the Share button (a square with an arrow). If you don\'t see it, tap ••• first.', 'Scroll down and tap "Add to Home Screen".', 'Leave "Open as Web App" on if you see it, then tap Add.');
  else out.push('In Chrome, tap the ⋮ menu at the top right.', 'Tap "Add to Home screen" or "Install app".', 'Tap Install or Add.');
  out.push('Open Fuel from its new icon.');
  return out;
}

/** Quick messages for a friend. Based only on showing up, never on calories or weight. */
export function cheersFor(name, card) {
  const list = [];
  if (card.g) list.push(`${name}, you had a great week. Keep it rolling! 🔥`);
  if (card.s >= 3) list.push(`${card.s} day streak! Don't break it now 💪`);
  if (card.o < 5) list.push('New week, fresh start. I\'m in if you are 🤝', 'Tough week happens. Log one meal today and you\'re back 👊');
  list.push(`Nice work this week, ${name}! 👏`, 'Check in with me tonight? 👀');
  return list;
}

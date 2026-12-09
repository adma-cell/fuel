import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weekKey, weekStats, buildCard, encodeCard, decodeCard, receiveCard, starCount, starsWith, shareText } from '../../js/share.js';
import { emptyState, migrate } from '../../js/store.js';
import { addDays } from '../../js/calc.js';

const END = '2026-12-13'; // a Sunday
function intakeFor(values) { // 7 values, oldest first
  const o = {};
  values.forEach((v, i) => { if (v) o[addDays(END, i - 6)] = v; });
  return o;
}

test('ISO week keys', () => {
  assert.equal(weekKey('2026-12-07'), '2026-W50'); // Monday
  assert.equal(weekKey('2026-12-13'), '2026-W50'); // Sunday, same week
  assert.equal(weekKey('2026-12-14'), '2026-W51');
  assert.equal(weekKey('2021-01-03'), '2020-W53'); // year boundary
  assert.equal(weekKey('2026-01-01'), '2026-W01');
});

test('on track means near the goal, not starving', () => {
  const s = weekStats(intakeFor([2000, 2100, 1500, 2200, 2050, 0, 1990]), 2100, END);
  // 2000 ok, 2100 ok, 1500 too low (71%), 2200 ok (104.8%), 2050 ok, missing, 1990 ok
  assert.equal(s.logged, 6);
  assert.equal(s.onTrack, 5);
  assert.equal(s.good, true);
  const starving = weekStats(intakeFor([900, 900, 900, 900, 900, 900, 900]), 2100, END);
  assert.equal(starving.onTrack, 0);
  assert.equal(starving.good, false);
  const sparse = weekStats(intakeFor([2100, 2100, 2100, 2100, 0, 0, 0]), 2100, END);
  assert.equal(sparse.good, false);
});

test('cards round-trip through a link and stay small', () => {
  const st = emptyState();
  st.me.name = 'Mike';
  const stats = weekStats(intakeFor([2000, 2100, 2100, 2100, 2050, 0, 1990]), 2100, END);
  const card = buildCard({ me: st.me, stats, streak: 12, stars: 3, date: END });
  const token = encodeCard(card);
  assert.ok(token.length < 200, `link token ${token.length} chars`);
  assert.match(token, /^[A-Za-z0-9_-]+$/);
  const back = decodeCard(token);
  assert.equal(back.n, 'Mike');
  assert.equal(back.o, 6);
  assert.equal(back.g, 1);
  assert.equal(back.w, '2026-W50');
  assert.equal(back.c, undefined, 'weight change only when opted in');
  const withWeight = decodeCard(encodeCard(buildCard({ me: st.me, stats, streak: 1, stars: 0, date: END, weightChange: -3.26 })));
  assert.equal(withWeight.c, -3.3);
  assert.match(shareText(back), /Mike's Fuel check-in: 6\/7 days on track/);
});

test('bad or doctored links are rejected or corrected', () => {
  assert.equal(decodeCard('not-a-card'), null);
  assert.equal(decodeCard(''), null);
  assert.equal(decodeCard('x'.repeat(3000)), null);
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  assert.equal(decodeCard(enc({ v: 1, i: 'abc', n: 'x' })), null, 'missing fields');
  const fake = decodeCard(enc({ v: 1, i: 'abcdef1234', n: '<img src=x onerror=alert(1)>', d: END, l: 7, o: 7, g: 1, s: 5, k: 1, t: '1111111' }));
  assert.equal(fake.o, 0, 'claimed on-track days must match the day data');
  assert.equal(fake.g, 0, 'cannot claim a good week');
  assert.equal(fake.n, '<img src=x onerror=alert', 'name kept as text, trimmed to 24 chars');
});

test('stars: both good = one star each per friend per week, once', () => {
  const me = emptyState();
  const friendState = emptyState();
  friendState.me.name = 'Jake';
  const good = weekStats(intakeFor([2000, 2100, 2100, 2100, 2050, 2000, 1990]), 2100, END);
  const bad = weekStats(intakeFor([2000, 0, 0, 0, 0, 0, 1990]), 2100, END);
  const jakeCard = decodeCard(encodeCard(buildCard({ me: friendState.me, stats: good, streak: 7, stars: 0, date: END })));

  let r = receiveCard(me, jakeCard, bad);
  assert.equal(r.starred, false);
  assert.equal(r.reason, 'my-week');
  assert.equal(me.friends.length, 1);

  r = receiveCard(me, jakeCard, good);
  assert.equal(r.starred, true);
  assert.equal(starCount(me), 1);
  assert.equal(starsWith(me, friendState.me.id), 1);

  r = receiveCard(me, jakeCard, good);
  assert.equal(r.starred, false);
  assert.equal(r.reason, 'already');
  assert.equal(starCount(me), 1, 'same week does not stack');
  assert.equal(me.friends[0].cards.length, 1, 'newest card per week replaces the old one');

  const nextWeek = decodeCard(encodeCard(buildCard({ me: friendState.me, stats: weekStats(intakeFor([2000, 2100, 2100, 2100, 2050, 2000, 1990].map((x) => x)), 2100, END), streak: 14, stars: 1, date: addDays(END, 7) })));
  r = receiveCard(me, nextWeek, good);
  assert.equal(r.starred, true, 'a new good week earns a new star');
  assert.equal(starCount(me), 2);
  assert.equal(me.friends[0].cards.length, 2);
});

test('opening your own card does nothing', () => {
  const me = emptyState();
  const stats = weekStats({}, 2000, END);
  const mine = decodeCard(encodeCard(buildCard({ me: me.me, stats, streak: 0, stars: 0, date: END })));
  assert.equal(receiveCard(me, mine, stats).reason, 'self');
  assert.equal(me.friends.length, 0);
});

test('old saves get an id, friends and stars on load', () => {
  const s = migrate({ entries: [] });
  assert.match(s.me.id, /^[a-z0-9]{6,24}$/);
  assert.deepEqual(s.friends, []);
  assert.deepEqual(s.stars, {});
  const kept = migrate({ entries: [], me: { id: 'abcdef123456', name: 'Mike' } });
  assert.equal(kept.me.id, 'abcdef123456');
});

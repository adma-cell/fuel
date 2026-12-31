import test from 'node:test';
import assert from 'node:assert/strict';
import { phoneType, inAppBrowser, installSteps, cheersFor } from '../../js/install.js';
test('phones, tablets and computers are told apart', () => {
  assert.equal(phoneType('Mozilla/5.0 (iPhone; CPU'), 'ios');
  assert.equal(phoneType('Mozilla/5.0 (Macintosh; Intel', 5), 'ios');
  assert.equal(phoneType('Mozilla/5.0 (Macintosh; Intel', 0), null);
  assert.equal(phoneType('Mozilla/5.0 (Linux; Android 16'), 'android');
  assert.equal(phoneType('Mozilla/5.0 (Windows NT 10.0'), null);
});
test('links opened inside Instagram get an extra first step', () => {
  assert.equal(inAppBrowser('iPhone Instagram 400'), true);
  assert.equal(installSteps('ios', true).length, installSteps('ios', false).length + 1);
});
test('messages are about showing up, never calories or weight', () => {
  for (const c of [{ g: 1, s: 9, o: 6 }, { g: 0, s: 0, o: 1 }]) {
    const all = cheersFor('Sam', c);
    assert.ok(all.length >= 3);
    assert.ok(!/calor|weigh|\blb\b|lose|lost|eat less|fat/i.test(all.join(' ')));
  }
});

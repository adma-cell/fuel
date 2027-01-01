import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPORTS, getSport, along } from '../../js/sports.js';
import { importJSON, emptyState } from '../../js/store.js';
const css = readFileSync(new URL('../../css/app.css', import.meta.url), 'utf8');
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
test('every look has readable text', () => {
  for (const s of SPORTS) {
    const sel = s.key === 'classic' ? ':root { --hero' : `:root[data-sport="${s.key}"] { --hero`;
    const row = css.split('\n').find((l) => l.startsWith(sel));
    const v = Object.fromEntries([...row.matchAll(/--([a-z-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
    assert.equal(v.band || v.hero, s.color, s.key);
    for (const [a, b] of [...(v.band ? [['band', 'band-ink'], ['quick', 'quick-ink']] : []), ['hero', 'hero-ink'], ['fill', 'fill-ink'], ['paper', 'deep'], ['paper', 'stone'], ['night', 'pale']]) {
      assert.ok(contrast(v[a], v[b]) >= 4.5, `${s.key} ${a}/${b} ${contrast(v[a], v[b]).toFixed(2)}`);
    }
  }
});
test('the ball starts at the start, ends at the end, and clamps', () => {
  const p = [[0, 0], [10, 0], [10, 10]];
  assert.deepEqual(along(p, 0).at, [0, 0]);
  assert.deepEqual(along(p, 0.75).at, [10, 5]);
  assert.deepEqual(along(p, 1).at, [10, 10]);
  assert.deepEqual(along(p, 3).at, [10, 10]);
  assert.deepEqual(along(p, NaN).at, [0, 0]);
});
test('old backups move to the Classic look and keep their dark setting', () => {
  const s = emptyState(); s.settings = { ...s.settings, theme: 'dark', accent: 'purple', sport: 'curling' };
  const r = importJSON(JSON.stringify(s));
  assert.equal(r.state.settings.sport, 'classic'); assert.equal(r.state.settings.theme, 'dark'); assert.equal('accent' in r.state.settings, false);
  assert.equal(getSport('hockey').label, 'Hockey');
});

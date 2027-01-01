// The look of the app: Classic, or one per sport. Each sport draws its own playing surface,
// and a ball, puck or swimmer moves along `path` as you eat through the day. No DOM here.
export const W = 320;
export const H = 150;

const rect = (x, y, width, height, fill, extra) => ['rect', { x, y, width, height, fill, ...extra }];
const ring = (cx, cy, r, stroke, w = 2) => ['circle', { cx, cy, r, fill: 'none', stroke, 'stroke-width': w }];
const dot = (cx, cy, r, fill) => ['circle', { cx, cy, r, fill }];
const line = (x1, y1, x2, y2, stroke, w = 2) => ['line', { x1, y1, x2, y2, stroke, 'stroke-width': w }];
const path = (d, stroke, w = 2, fill = 'none') => ['path', { d, fill, stroke, 'stroke-width': w, 'stroke-linejoin': 'round' }];
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

export const SPORTS = [
  { key: 'classic', label: 'Classic', color: '#122b1e' },
  {
    key: 'hockey', label: 'Hockey', color: '#17409a', path: [[28, 75], [292, 75]],
    surface: [
      rect(3, 3, 314, 144, '#fafdff', { rx: 44 }),
      line(28, 9, 28, 141, '#cf1f36'), line(292, 9, 292, 141, '#cf1f36'),
      rect(108, 5, 6, 140, '#2f66d0'), rect(206, 5, 6, 140, '#2f66d0'), rect(157.5, 5, 5, 140, '#cf1f36'),
      ring(160, 75, 23, '#2f66d0'),
      ...[[66, 40], [66, 110], [254, 40], [254, 110]].flatMap(([x, y]) => [ring(x, y, 18, '#cf1f36'), dot(x, y, 2.5, '#cf1f36')]),
      path('M292 63 A12 12 0 0 0 292 87 Z', '#cf1f36', 2, '#bfd9f2'), rect(293, 67, 8, 16, 'none', { stroke: '#10204a', 'stroke-width': 2 }),
      rect(3, 3, 314, 144, 'none', { rx: 44, stroke: '#0b1a40', 'stroke-width': 4 }),
    ],
    trail: '#10204a',
    marker: [['ellipse', { cx: 0, cy: 3, rx: 12, ry: 8, fill: '#05080f' }], ['ellipse', { cx: 0, cy: 0, rx: 12, ry: 8, fill: '#2b3552' }]],
  },
  {
    key: 'soccer', label: 'Soccer', color: '#2a7433', path: [[20, 75], [90, 46], [170, 100], [240, 58], [303, 75]],
    surface: [
      ...many(8, (i) => rect(i * 40, 0, 40, H, i % 2 ? '#3a8c40' : '#439a49')),
      rect(8, 8, 304, 134, 'none', { stroke: '#fff', 'stroke-width': 2 }), line(160, 8, 160, 142, '#fff'), ring(160, 75, 24, '#fff'), dot(160, 75, 3, '#fff'),
      rect(8, 35, 42, 80, 'none', { stroke: '#fff', 'stroke-width': 2 }), rect(270, 35, 42, 80, 'none', { stroke: '#fff', 'stroke-width': 2 }),
      rect(8, 55, 16, 40, 'none', { stroke: '#fff', 'stroke-width': 2 }), rect(296, 55, 16, 40, 'none', { stroke: '#fff', 'stroke-width': 2 }),
      rect(312, 60, 6, 30, '#fff'),
    ],
    trail: '#ffffff',
    marker: [dot(0, 0, 10, '#fff'), ['path', { d: 'M0 -4.5 L4.3 -1.4 L2.6 3.6 L-2.6 3.6 L-4.3 -1.4 Z M0 -10 L0 -4.5 M9.5 -3 L4.3 -1.4 M5.9 8 L2.6 3.6 M-5.9 8 L-2.6 3.6 M-9.5 -3 L-4.3 -1.4', fill: '#141414', stroke: '#141414', 'stroke-width': 1.3 }], ring(0, 0, 10, '#141414', 1.3)],
  },
  {
    key: 'basketball', label: 'Basketball', color: '#e0954f', path: [[22, 96], [80, 96], [150, 96], [200, 72], [250, 40], [285, 60], [296, 75]],
    surface: [
      rect(0, 0, W, H, '#f1c48f'), ...many(9, (i) => line(0, 15 + i * 15, W, 15 + i * 15, '#e6b277', 1)),
      rect(6, 6, 308, 138, 'none', { stroke: '#4a210b', 'stroke-width': 2.5 }), line(160, 6, 160, 144, '#4a210b', 2.5), ring(160, 75, 20, '#4a210b', 2.5),
      rect(6, 51, 58, 48, '#c9572a', { stroke: '#4a210b', 'stroke-width': 2 }), rect(256, 51, 58, 48, '#c9572a', { stroke: '#4a210b', 'stroke-width': 2 }),
      path('M6 18 H30 A58 58 0 0 1 30 132 H6', '#4a210b'), path('M314 18 H290 A58 58 0 0 0 290 132 H314', '#4a210b'),
      line(304, 62, 304, 88, '#fff', 3), ring(296, 75, 7, '#fff', 2.5),
    ],
    trail: '#4a210b',
    marker: [dot(0, 0, 10, '#ef7a22'), path('M-10 0 H10 M0 -10 V10 M-7 -7 Q-1 0 -7 7 M7 -7 Q1 0 7 7', '#3a1605', 1.4), ring(0, 0, 10, '#3a1605', 1.4)],
  },
  {
    key: 'football', label: 'Football', color: '#4a2416', path: [[32, 75], [288, 75]],
    surface: [
      rect(0, 0, W, H, '#3f7d3a'), rect(0, 0, 32, H, '#a8441e'), rect(288, 0, 32, H, '#a8441e'),
      ...many(11, (i) => line(32 + i * 25.6, 0, 32 + i * 25.6, H, '#fff', i === 5 ? 3 : 1.6)),
      ...many(50, (i) => [32 + i * 5.12, i]).filter(([, i]) => i % 5).flatMap(([x]) => [line(x, 50, x, 54, '#dbe8d6', 1), line(x, 96, x, 100, '#dbe8d6', 1)]),
    ],
    trail: '#ffffff',
    marker: [['path', { d: 'M-16 0 Q0 -15 16 0 Q0 15 -16 0 Z', fill: '#7a3518', stroke: '#2a1008', 'stroke-width': 1.3 }], path('M-6 0 H6 M-4 -2.5 V2.5 M0 -2.5 V2.5 M4 -2.5 V2.5', '#fff', 1.5)],
  },
  {
    key: 'baseball', label: 'Baseball', color: '#a92d29', path: [[160, 130], [232, 76], [160, 24], [88, 76], [160, 130]],
    surface: [
      rect(0, 0, W, H, '#4c8c46'),
      path('M160 146 L268 70 A118 118 0 0 0 52 70 Z', 'none', 0, '#c98a55'), path('M160 112 L210 76 L160 41 L110 76 Z', 'none', 0, '#4c8c46'),
      path('M160 130 L310 18 M160 130 L10 18', '#fff', 2), dot(160, 78, 9, '#c98a55'), rect(156, 76.5, 8, 2.5, '#fff'),
      ...[[232, 76], [160, 24], [88, 76]].map(([x, y]) => rect(x - 5, y - 5, 10, 10, '#fff', { transform: `rotate(45 ${x} ${y})` })),
      path('M154 125 H166 V130 L160 135 L154 130 Z', 'none', 0, '#fff'),
    ],
    trail: '#1b2a49',
    marker: [dot(0, 0, 9.5, '#fff'), path('M-6 -7 Q-1 0 -6 7 M6 -7 Q1 0 6 7', '#c8202b', 1.6), ring(0, 0, 9.5, '#1b2a49', 1.3)],
  },
  {
    key: 'tennis', label: 'Tennis', color: '#3d4a9e', path: [[34, 106], [90, 62], [160, 42], [226, 66], [286, 104]],
    surface: [
      rect(0, 0, W, H, '#2f7d6b'), rect(18, 14, 284, 122, '#4a5cc0', { stroke: '#fff', 'stroke-width': 2 }),
      line(18, 30, 302, 30, '#fff'), line(18, 120, 302, 120, '#fff'), line(88, 30, 88, 120, '#fff'), line(232, 30, 232, 120, '#fff'), line(88, 75, 232, 75, '#fff'),
      line(160, 6, 160, 144, '#10183f', 4), line(160, 6, 160, 144, '#fff', 1.2),
    ],
    trail: '#ffffff',
    marker: [dot(0, 0, 9, '#dbf24a'), path('M-6 -6.5 Q0 0 -6 6.5 M6 -6.5 Q0 0 6 6.5', '#fff', 1.7), ring(0, 0, 9, '#4d5c10', 1.2)],
  },
  {
    key: 'swimming', label: 'Swimming', color: '#0a6580', path: [[20, 75], [300, 75]],
    surface: [
      rect(0, 0, W, H, '#3bb4d6'),
      ...many(5, (i) => line(24, 15 + i * 30, 296, 15 + i * 30, '#1f83a8', 4)),
      ...many(4, (i) => 30 + i * 30).flatMap((y) => [line(0, y, W, y, '#fff', 5), ['line', { x1: 0, y1: y, x2: W, y2: y, stroke: '#d9372c', 'stroke-width': 5, 'stroke-dasharray': '9 9' }]]),
      rect(0, 0, 6, H, '#f4f5f2'), rect(314, 0, 6, H, '#f4f5f2'),
    ],
    trail: '#ffffff',
    marker: [path('M-20 -7 Q-13 0 -20 7', '#fff', 2.5), path('M-3 0 L8 -11 L15 -11 M-3 0 L-11 11', '#f0b58a', 4), ['ellipse', { cx: -7, cy: 0, rx: 10, ry: 5, fill: '#f0b58a' }], dot(7, 0, 6.5, '#ffb81c')],
  },
];

export const getSport = (key) => SPORTS.find((s) => s.key === key) || SPORTS[0];

/** The point a fraction (0 to 1) of the way along a path, plus the points passed so far. */
export function along(points, pct) {
  const p = Math.max(0, Math.min(1, pct || 0));
  const lens = points.slice(1).map((b, i) => Math.hypot(b[0] - points[i][0], b[1] - points[i][1]));
  let left = lens.reduce((a, b) => a + b, 0) * p;
  const passed = [points[0]];
  for (let i = 0; i < lens.length; i++) {
    const [a, b] = [points[i], points[i + 1]];
    if (left <= lens[i] + 1e-9) {
      const k = lens[i] ? left / lens[i] : 0;
      const at = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      return { at, passed: [...passed, at] };
    }
    left -= lens[i];
    passed.push(b);
  }
  return { at: points[points.length - 1], passed };
}

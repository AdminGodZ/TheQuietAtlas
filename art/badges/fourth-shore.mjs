import { P, L, O, Q, C, E, mirror, grad, glow, u, at, save, maple, blossom, line, star } from './kit.mjs'
const ink = '#13262b',
  gold = '#f0bd4c',
  goldLit = '#ffe49a'
const cx = 627,
  cy = 650
const f = (n) => +n.toFixed(1)
const rad = Math.PI / 180
const polar = (r, a) => [cx + Math.sin(a * rad) * r, cy - Math.cos(a * rad) * r]
const start = 74
const lapPath = () =>
  `M${cx} ${cy}` +
  Array.from(
    { length: 9 },
    (_, i) =>
      'L' +
      polar(700, start + 352 + i * 17)
        .map(f)
        .join(' '),
  ).join('') +
  'Z'
const defs = [
  glow('cave', [
    [0, '#fff3d6'],
    [0.62, '#f7dcc2'],
    [1, '#c98f86'],
  ]),
  glow('lamp', [
    [0, '#fffbe6'],
    [0.5, '#ffd873'],
    [1, '#f2963c'],
  ]),
  glow('shine', [
    [0, '#ffe9a8', 0.85],
    [1, '#ffd070', 0],
  ]),
  `<clipPath id="ID-lap"><path d="${lapPath()}"/></clipPath>`,
  grad('rind', [
    [0, '#2f7f6b'],
    [1, '#164a48'],
  ]),
].join('')

// An agate is never round: every band follows the one outside it, a little calmer.
const wave = (a) => {
  const t = a * rad
  return (
    Math.sin(2 * t + 0.7) * 0.5 +
    Math.sin(3 * t + 2.1) * 0.42 +
    Math.sin(5 * t + 0.4) * 0.26 +
    Math.sin(8 * t) * 0.1
  )
}
function band(r, wild) {
  const pts = Array.from({ length: 36 }, (_, i) => polar(r + wave(i * 10) * wild, i * 10))
  const at = (i) => pts[(i + 36) % 36]
  return (
    `M${f(pts[0][0])} ${f(pts[0][1])}` +
    pts
      .map((p, i) => {
        const a = at(i - 1),
          q = at(i + 1),
          z = at(i + 2)
        return `C${f(p[0] + (q[0] - a[0]) / 6)} ${f(p[1] + (q[1] - a[1]) / 6)} ${f(q[0] - (z[0] - p[0]) / 6)} ${f(q[1] - (z[1] - p[1]) / 6)} ${f(q[0])} ${f(q[1])}`
      })
      .join('') +
    'Z'
  )
}
const bands = [
  [506, 34, u('rind')],
  [474, 34, '#3f9a80'],
  [458, 33, '#a9dcc2'],
  [446, 32, '#f6efdc'],
  [430, 30, '#eec0ae'],
  [418, 28, '#f8f0de'],
  [408, 26, '#d98f86'],
  [398, 24, '#fbf4e4'],
]
const agate = [
  Q(band(520, 34), ink),
  ...bands.map(([r, wild, c]) => P(band(r, wild), c)),
  L(band(488, 34), gold, 9),
  L(band(438, 31), '#5bab92', 5),
  L(band(412, 27), gold, 5),
  P(band(376, 20), ink),
]
// Crystals line the hollow: a rough edge of facets, and a few long ones between them.
const crystals = Array.from({ length: 30 }, (_, i) => {
  const a = i * 12 + (i % 3) * 2,
    long = [34, 20, 30, 18, 58][i % 5],
    wide = i % 5 === 4 ? 4.6 : 7.4
  const lean = [2, -3, 1, 4, -4][i % 5]
  const p = (...s) =>
    'M' +
    s
      .map(([r, d]) =>
        polar(r + 20 * wave(a + d), a + d)
          .map(f)
          .join(' '),
      )
      .join('L') +
    'Z'
  const [lit, dark] = [
    ['#ffffff', '#d9cfe2'],
    ['#ffe3d8', '#dd9f9c'],
    ['#eafff4', '#96cfba'],
    ['#fff6df', '#e4c69c'],
    ['#ffffff', '#c9b9da'],
  ][i % 5]
  const top = 362 - long
  return (
    Q(
      p([372, -wide], [top + 12, lean - wide * 0.62], [top, lean], [top + 9, lean + wide * 0.5], [372, wide]),
      dark,
      ink,
      8,
    ) + P(p([372, -wide], [top + 12, lean - wide * 0.62], [top, lean], [368, lean * 0.4]), lit)
  )
})

// The traveller, rolled up. Its body is one long coil: `a` runs from the neck in
// degrees, over the back, to the tip of the tail that lies over the shoulder.
const whole = 440
const outer = (a) => (a < 330 ? 286 + 26 * Math.min(1, a / 180) : 312 - 34 * ((a - 330) / 110) ** 2)
const inner = (a) => (a < 270 ? 138 : 138 + 112 * ((a - 270) / (whole - 270)) ** 0.9)
const tones = [
  ['#eeb463', '#c37f3c'],
  ['#e09e4e', '#ad6a32'],
  ['#f7c87e', '#d08c48'],
]
const turn = 24
function scale(a, k, rows, n) {
  const o = outer(a),
    i = inner(a),
    thick = (o - i) / rows
  const [x, y] = polar(i + thick * (k + 0.46), start + a)
  const w = thick * (rows > 1 ? 0.7 : 0.62),
    h = Math.max(66, thick * 1.02)
  const [lit, dark] = tones[(k + n * 2) % 3]
  // Broad at the shoulders, with a blunt point, like the real ones.
  const half = (s) =>
    `M0 ${f(-h * 0.8)}C${f(s * w * 0.9)} ${f(-h * 0.8)} ${f(s * w * 1.12)} ${f(-h * 0.1)} ${f(s * w * 0.86)} ${f(h * 0.3)}C${f(s * w * 0.62)} ${f(h * 0.62)} ${f(s * w * 0.24)} ${f(h * 0.74)} 0 ${f(h)}Z`
  const ray = (s) => L(`M${f(s * w * 0.5)} ${f(-h * 0.1)}L${f(s * w * 0.3)} ${f(h * 0.42)}`, goldLit, 4)
  return (
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(start + a - 90 - (k ? 12 : 0))})">` +
    Q(half(1), dark, ink, 14) +
    Q(half(-1), lit, ink, 14) +
    Q(half(1), dark) +
    Q(half(-1), lit) +
    L(`M0 ${f(-h * 0.1)}V${f(h * 0.72)}`, goldLit, 5) +
    C(0, f(-h * 0.1), 7, goldLit) +
    ray(1) +
    ray(-1) +
    '</g>'
  )
}
// Every scale lies over the one that follows it towards the tail.
function coil(from, to) {
  const out = []
  for (let n = Math.floor(to / turn); n >= Math.ceil(from / turn); n--) {
    const a = n * turn
    const rows = a > 350 ? 1 : 2
    for (let k = 0; k < rows; k++) out.push(scale(Math.min(whole, a + k * turn * 0.5), k, rows, n))
  }
  return out
}
const head = at(
  0,
  0,
  1,
  0,
  [
    Q(
      'M800 640C800 540 740 478 650 478C566 478 512 536 494 610C482 660 470 704 452 742C442 772 462 790 488 780C540 756 584 730 632 730C690 730 800 760 800 640Z',
      '#f7d8ae',
      ink,
      14,
    ),
    Q(
      'M800 640C800 540 740 478 650 478C566 478 512 536 494 610C560 566 640 580 676 628C706 668 706 706 694 738C740 752 800 740 800 640Z',
      '#e0a052',
    ),
    // Small plates on the forehead, engraved like the large ones.
    L(
      'M526 566C552 536 590 518 632 516M568 560C600 544 640 546 670 566M618 498C664 502 706 526 730 566M700 600C716 630 722 664 718 700',
      goldLit,
      7,
    ),
    C(632, 516, 8, goldLit),
    C(700, 600, 8, goldLit),
    Q('M452 742C442 772 462 790 488 780C500 774 512 768 522 763C500 760 474 744 462 716Z', '#6e4238'),
    // An eye that has been closed for a long time, and a small ear.
    L('M548 652C562 676 592 680 612 660', ink, 14),
    L('M544 668L532 678M562 680L554 694M584 684L584 698', ink, 8),
    Q('M656 650C684 628 716 646 712 684C690 698 662 688 656 650Z', '#f7d8ae', ink, 10),
    C(538, 716, 17, '#ee9d86'),
  ].join(''),
)
// The coil closes over its own beginning, so the tail is drawn twice: the second
// time only where it lies on the shoulder.
const paw = (x, y, a) =>
  at(
    x,
    y,
    1,
    a,
    [
      [-26, 0, 26]
        .map((d) =>
          Q(
            `M${d - 11} 22C${d - 12} 52 ${d - 4} 66 ${d + 4} 74C${d + 14} 62 ${d + 14} 44 ${d + 11} 22Z`,
            '#fff1d6',
            ink,
            9,
          ),
        )
        .join(''),
      Q('M-46 -40C-58 0 -48 40 -14 40H14C48 40 58 0 46 -40Z', '#e8b274', ink, 12),
    ].join(''),
  )
const ball = [
  C(cx, cy, 262, ink),
  ...coil(40, whole),
  C(cx, cy, 158, ink),
  C(cx, cy, 150, '#b06c48'),
  // The hem of an indigo cloak.
  Q('M500 770C590 724 700 742 806 700L802 772C716 812 610 790 530 822Z', '#33417f', ink, 12),
  L('M526 802C610 770 712 792 796 752', goldLit, 7),
  paw(584, 776, 14),
  paw(676, 780, -8),
  head,
  `<g clip-path="${u('lap')}">`,
  ...coil(260, whole),
  '</g>',
]

const lantern = [
  C(0, -40, 170, u('shine')),
  Q('M-62 236L-50 200H50L62 236Z', '#8fa69c', ink, 12),
  Q('M0 200H50L62 236H0Z', '#6b867f'),
  Q('M-26 204L-20 60H20L26 204Z', '#dfe6d8', ink, 12),
  Q('M0 204V60H20L26 204Z', '#9fb5aa'),
  Q('M-74 62L-56 30H56L74 62Z', '#dfe6d8', ink, 12),
  Q('M0 62V30H56L74 62Z', '#9fb5aa'),
  Q('M-52 32V-62H52V32Z', '#c3d0c4', ink, 12),
  Q('M-30 22V-26C-30 -58 30 -58 30 -26V22Z', u('lamp'), ink, 9),
  L('M0 -48V22M-30 -12H30', '#b5692c', 6),
  Q('M-112 -48C-70 -66 -40 -98 -22 -128H22C40 -98 70 -66 112 -48L98 -32H-98Z', '#e9eee0', ink, 12),
  Q('M0 -128H22C40 -98 70 -66 112 -48L98 -32H0Z', '#a7bcb0'),
  Q('M0 -186C20 -164 26 -146 16 -128H-16C-26 -146 -20 -164 0 -186Z', '#e9eee0', ink, 11),
]
const gravel = [
  Q(
    'M96 1112C250 1040 1004 1040 1158 1112C1110 1196 900 1236 627 1236C354 1236 144 1196 96 1112Z',
    '#f7f0e2',
    ink,
    14,
  ),
  // Raked around the stone somebody sits on.
  [330, 262, 194].map((r, i) => E(cx, 1132, r, 74 - i * 18, 'none', ` stroke="#d9c7b0" stroke-width="9"`)),
  L(
    'M150 1112C210 1090 250 1080 300 1074M190 1150C220 1162 250 1170 290 1176M1104 1112C1044 1090 1004 1080 954 1074M1064 1150C1034 1162 1004 1170 964 1176',
    '#d9c7b0',
    9,
  ),
  E(cx, 1132, 112, 22, '#2f7f6b', line(ink, 12)),
  L('M560 1130C600 1118 640 1142 700 1126', gold, 6),
]
const twig = (d) => [L(d, ink, 36), L(d, '#6f5148', 18)]
save(
  'fourth-shore',
  'm27',
  defs,
  [
    twig('M120 520C130 380 200 250 350 160M176 330C150 270 150 220 170 170'),
    twig('M1134 520C1124 380 1054 250 904 160M1078 330C1104 270 1104 220 1084 170'),
    agate,
    P(band(367, 20), u('cave')),
    crystals,
    gravel,
    E(cx, 930, 236, 34, '#13262b', ' opacity=".22"'),
    ball,
    at(180, 960, 1, 0, lantern.join('')),
    at(1074, 960, 1, 0, lantern.join('')),
    [
      [170, 150, 0.62, 10],
      [300, 190, 0.8, 40],
      [150, 330, 0.8, 0],
      [410, 122, 0.55, 20],
      [92, 470, 0.58, 30],
    ].map(([x, y, s, r]) => blossom(x, y, s, r, '#ffdfe6', '#ef9fb4', ink)),
    [
      [1084, 150, 0.68, 24],
      [954, 176, 0.86, -18],
      [1112, 330, 0.86, 40],
      [846, 118, 0.6, -40],
      [1166, 474, 0.6, 70],
    ].map(([x, y, s, r], i) =>
      maple(x, y, s, r, i % 2 ? '#f27a3c' : '#e5482f', i % 2 ? '#c8482a' : '#a82a2c', ink),
    ),
    star(627, 74, 46, 46, goldLit, 0.2),
  ],
  104,
)

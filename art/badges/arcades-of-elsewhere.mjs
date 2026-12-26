import { P, L, O, Q, C, E, line, grad, u, at, polar, save, inDish } from './kit.mjs'
const ink = '#2a2036',
  wh = '#fffaf0',
  wh2 = '#d3d3e4',
  wh3 = '#a9aeca',
  st = '#f3dcb4',
  st2 = '#d9b27f',
  st3 = '#ad7d52',
  br = '#d9552f',
  br2 = '#b23a24',
  go = '#ffc84a',
  go2 = '#d98f1e'
const defs = [
  inDish,
  grad('dawn', [
    [0, '#0e5a4a'],
    [0.45, '#5b9a68'],
    [0.8, '#f3cf78'],
    [1, '#ffe7a6'],
  ]),
  grad('night', [
    [0, '#08222e'],
    [0.6, '#12555a'],
    [1, '#2c8c81'],
  ]),
  grad('noon', [
    [0, '#1146b8'],
    [0.6, '#2f82e4'],
    [1, '#a5dcf7'],
  ]),
  grad('neck', [
    [0, wh],
    [0.5, wh],
    [1, '#eceaf2'],
  ]),
  `<clipPath id="ID-front"><path d="M-60-60H1314V640H1079A452 452 0 0 1 175 640H-60Z"/></clipPath>`,
].join('')
const f = (n) => +n.toFixed(1)
const dir = (a, r, x = 627, y = 640) => [
  f(x + Math.sin((a * Math.PI) / 180) * r),
  f(y - Math.cos((a * Math.PI) / 180) * r),
]
// One long feather of the train, with its eye, standing out behind the ring.
const plume = (a, r) =>
  `<g transform="translate(627 640) rotate(${f(a)})">${[
    Q(
      `M-10-380C-40-${r - 130} -62-${r - 90} -60-${r - 40}C-56-${r + 14} -24-${r + 34} 0-${r + 40}C24-${r + 34} 56-${r + 14} 60-${r - 40}C62-${r - 90} 40-${r - 130} 10-380Z`,
      wh,
      ink,
      22,
    ),
    P(`M0-380L0-${r + 40}C24-${r + 34} 56-${r + 14} 60-${r - 40}C62-${r - 90} 40-${r - 130} 10-380Z`, wh2),
    ...[0, 1, 2].map((k) =>
      L(`M-${46 - k * 7}-${r - 88 - k * 46}L0-${r - 116 - k * 46}L${46 - k * 7}-${r - 88 - k * 46}`, wh3, 7),
    ),
    E(0, -(r - 24), 36, 43, go2),
    E(0, -(r - 24), 27, 34, go),
    E(0, -(r - 32), 17, 21, '#17707c'),
    E(0, -(r - 36), 8, 10, ink),
  ].join('')}</g>`
const fan = Array.from({ length: 17 }, (_, i) => (i - 8) * 13.2)
// An arch with another sky in it: its opening and the stones around it.
const arch = (x, w, spring, sky, inside) => {
  const d = `M${x - w} 960V${spring}A${w} ${w} 0 0 1 ${x + w} ${spring}V960Z`,
    W = w + 30,
    id = 'a' + x
  return [
    `<clipPath id="ID-${id}"><path d="${d}"/></clipPath>`,
    Q(`M${x - W} 960V${spring}A${W} ${W} 0 0 1 ${x + W} ${spring}V960Z`, st, ink, 9),
    P(
      `M${x + w} 960V${spring}A${w} ${w} 0 0 0 ${x} ${spring - w}V${spring - W}A${W} ${W} 0 0 1 ${x + W} ${spring}V960Z`,
      st2,
    ),
    `<g clip-path="url(#ID-${id})">`,
    P(d, u(sky)),
    inside,
    '</g>',
    L(d, ink, 11),
    // Deep in the shade of the wall on one side.
    P(
      `M${x + w - 5} 960V${spring}A${w - 5} ${w - 5} 0 0 0 ${x + w * 0.62} ${f(spring - w * 0.77)}C${x + w * 0.74} ${spring - w * 0.4} ${x + w - 32} ${spring - w * 0.2} ${x + w - 32} ${spring}V960Z`,
      st3,
    ),
    Q(`M${x - 20} ${spring - W - 10}H${x + 20}L${x + 14} ${spring - w + 6}H${x - 14}Z`, wh, ink, 8),
  ]
}
const ripple = (y, c) =>
  [0, 1, 2].map((i) => L(`M${760 + i * 60} ${y + (i % 2) * 22}l22-12 22 12 22-12`, c, 7))
save(
  'arcades-of-elsewhere',
  'ae',
  defs,
  [
    fan.filter((_, i) => i % 2).map((a) => plume(a, 560 - Math.abs(a) * 0.12)),
    fan.filter((_, i) => !(i % 2)).map((a) => plume(a, 598 - Math.abs(a) * 0.2)),
    // The ring is an arch without an end, stone by stone.
    C(627, 640, 452, ink),
    C(627, 640, 440, br),
    Array.from({ length: 24 }, (_, i) => {
      const a = i * 15,
        b = a + 7.5,
        p = [dir(a, 440), dir(b, 440), dir(b, 368), dir(a, 368)]
      return P(
        `M${p[0].join(' ')}A440 440 0 0 1 ${p[1].join(' ')}L${p[2].join(' ')}A368 368 0 0 0 ${p[3].join(' ')}Z`,
        i > 0 && i < 12 ? st2 : st,
      )
    }),
    Array.from({ length: 48 }, (_, i) => {
      const a = i * 7.5,
        p = dir(a, 440),
        q = dir(a, 368)
      return L(`M${p.join(' ')}L${q.join(' ')}`, ink, 7)
    }),
    `<circle cx="627" cy="640" r="440" fill="none" stroke="${wh}" stroke-width="7" opacity=".55"/>`,
    C(627, 640, 376, ink),
    C(627, 640, 366, go),
    C(627, 640, 358, ink),
    C(627, 640, 352, st2),
    `<g clip-path="${u('hole')}">`,
    // A sunlit wall with a cornice, and the long shadow of something not in the picture.
    P('M260 260H1000V960H260Z', '#efc692'),
    P('M260 260H1000V346H260Z', st),
    L('M260 346H1000M260 366H1000', ink, 8),
    P('M640 366H1000V960H780Z', '#dca56d'),
    arch(372, 92, 610, 'dawn', [
      C(352, 742, 40, '#fff4c4'),
      C(352, 742, 29, go),
      P('M250 800H470V960H250Z', '#1f6e58'),
      L('M280 836l22-12 22 12 22-12M340 876l22-12 22 12 22-12M286 906l22-12 22 12', '#d8e6a0', 7),
      Q('M404 960V640H452V960Z', br, ink, 7),
      Q('M398 640H458V622L428 596L398 622Z', br2, ink, 7),
      P('M420 662h16v34h-16zM420 726h16v34h-16z', ink),
    ]),
    arch(882, 92, 610, 'noon', [
      C(906, 590, 26, '#fffbe0'),
      P('M760 806H1000V960H760Z', '#1565c9'),
      E(842, 712, 40, 15, wh),
      E(872, 700, 30, 19, wh),
      E(858, 722, 52, 11, '#cfe6fa'),
      ...ripple(842, '#e8f6ff'),
      ...ripple(902, '#e8f6ff'),
    ]),
    arch(627, 138, 520, 'night', [
      C(556, 668, 54, '#f4ffe4'),
      C(534, 652, 46, '#0e4148'),
      [
        [530, 440, 6],
        [580, 420, 4],
        [520, 590, 5],
        [742, 432, 4],
        [600, 600, 5],
        [560, 770, 4],
        [510, 750, 4],
      ].map(([x, y, r]) => C(x, y, r, '#e9ffe0')),
      P('M480 820H780V960H480Z', '#0a343a'),
      L('M506 850l22-12 22 12 22-12M516 892l22-12 22 12', '#9fd8c4', 7),
    ]),
    // The square in front, with the shadows of a late sun across it.
    P('M260 940H1000V1010H260Z', '#d8802f'),
    L('M260 940H1000', ink, 9),
    '</g>',
    // Its breast comes out over the edge of the ring, and ends in a ruff of lace.
    [-64, -48, -32, -16, 0, 16, 32, 48, 64]
      .sort((a, b) => Math.abs(b) - Math.abs(a))
      .map(
        (a) =>
          `<g transform="translate(640 860) rotate(${180 - a * 0.92})">${Q('M-20-120C-66-190 -64-262 -30-300C-12-318 12-318 30-300C64-262 66-190 20-120Z', wh, ink, 24)}${P('M0-120L0-312C12-316 22-310 30-300C64-262 66-190 20-120Z', wh2)}${L('M-30-218L0-240L30-218M-30-252L0-274L30-252', wh3, 7)}${E(0, -288, 11, 9, go)}</g>`,
      ),
    (() => {
      const body =
        'M596 548C640 630 648 700 598 776C540 862 452 930 444 1020C450 1090 540 1124 640 1124C742 1124 832 1090 838 1020C846 940 812 880 804 780C800 690 800 600 744 520Z'
      return [
        `<clipPath id="ID-body"><path d="${body}"/></clipPath>`,
        Q(body, wh, ink, 26),
        `<g clip-path="url(#ID-body)">`,
        P(
          'M744 520C800 600 800 690 804 780C812 880 846 940 838 1020C832 1090 742 1124 640 1124C730 1050 748 950 736 860C722 760 742 660 690 560Z',
          wh2,
        ),
        [
          [626, 17],
          [664, 19],
          [705, 22],
          [750, 25],
          [800, 29],
          [856, 33],
          [918, 38],
          [988, 43],
          [1064, 48],
        ]
          .map(([y, r], j) =>
            Array.from({ length: 17 }, (_, i) => {
              const x = (y < 720 ? 700 : y < 860 ? 690 : 648) + (i - 8 + (j % 2) / 2) * r * 1.72
              return `M${f(x - r * 0.8)} ${y - r * 0.3}Q${f(x)} ${f(y + r * 1.35)} ${f(x + r * 0.8)} ${y - r * 0.3}`
            }),
          )
          .map((row) => L(row.join(''), wh3, 7)),
        '</g>',
        L(body, ink, 12),
      ]
    })(),
    // The head, turned to the left, and its crown of little fans.
    [-50, -33, -16, 1, 18, 35, 52].map((a, i) => {
      const r = 212 - Math.abs(a) * 0.6,
        [x, y] = dir(a + 2, r, 676, 424)
      return [
        L(`M676 430L${x} ${y}`, ink, 20),
        L(`M676 430L${x} ${y}`, wh, 8),
        `<g transform="translate(${x} ${y}) rotate(${a + 2})">${Q('M0 26C-12 6 -36 -10 -33 -34C-30 -58 30 -58 33 -34C36 -10 12 6 0 26Z', i % 2 ? '#fff1cf' : wh, ink, 15)}${P('M0 26C12 6 36 -10 33 -34C31 -47 17 -53 0 -53Z', wh2)}${C(0, -28, 10, go)}</g>`,
      ]
    }),
    Q(
      'M560 494C562 430 612 398 672 402C738 407 772 456 760 516C750 562 712 588 660 584C606 580 562 550 560 494Z',
      wh,
      ink,
      26,
    ),
    P('M672 402C738 407 772 456 760 516C750 562 712 588 660 584C712 552 728 470 672 402Z', wh2),
    Q('M582 458C530 456 478 480 444 530C482 522 530 526 574 540Z', st, ink, 16),
    P('M444 530C482 522 530 526 574 540L570 500C526 502 482 512 444 530Z', st2),
    L('M448 528C488 512 536 508 578 514', ink, 8),
    E(536, 484, 9, 5, ink),
    // A pale stripe above and below the eye.
    Q('M572 474C604 440 672 440 716 474C676 460 620 464 588 496Z', '#ffd9a8', ink, 7),
    C(648, 494, 34, ink),
    C(648, 494, 25, '#17707c'),
    C(648, 494, 16, ink),
    C(638, 483, 9, wh),
    L('M612 482C628 456 670 454 690 482', ink, 11),
    L('M606 536C634 550 668 548 692 530', wh3, 8),
  ],
  112,
)

// Easy: a garden pressed between the pages. One vine carries the three islands and ends in the sprout itself.
import { along, blob, each, n, path, random } from './kit.mjs'

export const paper = 'radial-gradient(ellipse at 45% 25%, #fdfdee, #f0f3d8 62%, #d9e2b4)'
const blocks = [
  [48, 258, 440, 112],
  [112, 424, 440, 112],
  [48, 592, 440, 112],
]
// A sprig is a bud on the vine that opens once its island is solved.
export const places = [
  { box: blocks[0], medal: [110, 314, 48.5], text: [176, 314, 300], sprig: [72, 262, 12, 196] },
  {
    box: blocks[1],
    medal: [490, 480, 48.5],
    text: [124, 480, 300],
    side: 'right',
    sprig: [532, 412, 32, 12],
  },
  { box: blocks[2], medal: [110, 648, 48.5], text: [176, 648, 300], sprig: [62, 596, 52, 10] },
]
const start = [470, 770]
const vine = [
  [
    [455, 716],
    [330, 730],
    [205, 710],
  ],
  [
    [50, 684],
    [28, 540],
    [120, 520],
  ],
  [
    [215, 482],
    [300, 566],
    [420, 532],
  ],
  [
    [566, 490],
    [566, 344],
    [470, 330],
  ],
  [
    [380, 322],
    [270, 398],
    [160, 372],
  ],
  [
    [20, 330],
    [30, 196],
    [140, 178],
  ],
  [
    [215, 168],
    [262, 176],
    [296, 128],
  ],
]
const leaf = (x, y, a, s, tone, fold = 1) =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${n(s * 10) / 10} ${n(s * fold * 10) / 10})"><path d="M0 0C6-15 26-19 44-3 28 9 10 10 0 0Z" fill="url(#g1-${tone})"/><path d="M0 0C14-5 28-6 44-3 28 9 10 10 0 0Z" fill="#1f5a38" opacity=".17"/><path d="M1 0C14-5 28-6 41-3M12-3l5-7M21-5l6-6M14-3l7 6M24-4l8 4" fill="none" stroke="#2c6b42" stroke-width=".7" opacity=".55"/></g>`
const flower = (x, y, s, r, hue = '#fff') =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${each(5, (i) => `<path transform="rotate(${i * 72})" d="M0 0C-9-6-9-18 0-19 9-18 9-6 0 0Z" fill="${hue}" stroke="#c9a9a0" stroke-width=".5"/><path transform="rotate(${i * 72})" d="M0-3V-13" stroke="#e8b7b0" stroke-width=".7"/>`)}<circle r="4.4" fill="#f3c44c"/><circle r="4.4" fill="none" stroke="#c98a24" stroke-dasharray="1 1.4"/></g>`
const bud = (x, y, a) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0V-12" stroke="#4b8a53" stroke-width="2"/><path d="M0-10C-8-16-6-28 0-33 6-28 8-16 0-10Z" fill="#f4d3cf"/><path d="M0-9C-9-13-7-21-4-25-2-19 2-19 4-25 7-21 9-13 0-9Z" fill="#5fa062"/></g>`
const defs = `<defs>
  <linearGradient id="g1-a" x2="1" y2="1"><stop stop-color="#a5d38a"/><stop offset="1" stop-color="#4d9a5d"/></linearGradient>
  <linearGradient id="g1-b" x2="1" y2="1"><stop stop-color="#cfe39a"/><stop offset="1" stop-color="#7fb85c"/></linearGradient>
  <linearGradient id="g1-c" x2="1" y2="1"><stop stop-color="#74bd92"/><stop offset="1" stop-color="#2f7d5c"/></linearGradient>
  <filter id="wash" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".013" numOctaves="4" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="46" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 -.28"/><feComposite in="s" operator="in" result="p"/><feMerge><feMergeNode in="p"/></feMerge></filter>
  <filter id="soft1"><feDropShadow dx="1.5" dy="2.5" stdDeviation="1.6" flood-color="#2b4a24" flood-opacity=".28"/></filter></defs>`
const frame = `<rect x="17" y="17" width="566" height="716" fill="none" stroke="#7fa267" stroke-width="1.1" opacity=".75"/><rect x="22" y="22" width="556" height="706" fill="none" stroke="#7fa267" stroke-width=".6" opacity=".6"/>`
function leaves(r, pts, every, from, to, size) {
  let s = '',
    side = 1
  for (let i = from; i < to; i += every) {
    const p = pts[i]
    if (!p) break
    side = -side
    s += leaf(
      p.x,
      p.y,
      p.a + side * r(34, 62),
      size * r(0.72, 1.12),
      'abc'[Math.floor(r(0, 3))],
      side < 0 ? 1 : -1,
    )
  }
  return s
}
// One stroke of a wide wet brush behind the chosen island.
const sweep = ([x, y, w, h]) =>
  `M${x + 40} ${y + 26}C${x + w * 0.4} ${y + 6} ${x + w * 0.8} ${y + 14} ${x + w + 6} ${y + 24}L${x + w - 14} ${y + h - 20}C${x + w * 0.6} ${y + h - 6} ${x + w * 0.3} ${y + h - 18} ${x + 24} ${y + h - 14}Z`
export function verso(current) {
  const r = random(7),
    pts = along(start, vine, 40)
  return (
    defs +
    `<g filter="url(#wash)" opacity=".8"><path d="${blob(r, 120, 300, 150, 120)}" fill="#b9dc95"/><path d="${blob(r, 470, 470, 170, 120)}" fill="#cfe7a4"/><path d="${blob(r, 130, 650, 170, 110)}" fill="#a8d6a4"/><path d="${blob(r, 300, 90, 190, 80)}" fill="#e3edb0"/></g>${blocks[current] ? `<path filter="url(#wash)" d="${sweep(blocks[current])}" fill="#f3d96b" opacity=".95"/>` : ''}` +
    frame +
    `<g filter="url(#soft1)"><path d="${path(start, vine)}" fill="none" stroke="#3f7d4a" stroke-width="5" stroke-linecap="round"/><path d="${path(start, vine)}" fill="none" stroke="#8cc47c" stroke-width="1.8" transform="translate(-1 -1.2)"/>
    ${leaves(r, pts, 9, 12, 268, 0.94)}</g>`
  )
}
// What a place on the vine carries before and after its island is solved, around the point where it grows.
export const sprigs = { bud: bud(0, 0, 0), flower: flower(0, 0, 1.05, 0) }
export function recto() {
  const r = random(23)
  const spray = (sx, sy, curves, size) => {
    const pts = along([sx, sy], curves, 26)
    return (
      `<path d="${path([sx, sy], curves)}" fill="none" stroke="#4b8a53" stroke-width="2.6"/>` +
      leaves(r, pts, 3, 1, 26 * curves.length, size)
    )
  }
  return (
    defs +
    `<g filter="url(#wash)" opacity=".75"><path d="${blob(r, 300, 290, 255, 190)}" fill="#cfe6b3"/><path d="${blob(r, 210, 340, 160, 120)}" fill="#b5dcc0"/><path d="${blob(r, 420, 230, 130, 110)}" fill="#ecefb4"/></g>` +
    frame +
    `<g filter="url(#soft1)">${spray(
      600,
      28,
      [
        [
          [540, 40],
          [480, 40],
          [420, 74],
        ],
      ],
      0.8,
    )}${spray(
      585,
      0,
      [
        [
          [585, 60],
          [560, 120],
          [552, 190],
        ],
      ],
      0.8,
    )}
    ${spray(
      10,
      742,
      [
        [
          [40, 660],
          [36, 610],
          [66, 545],
        ],
      ],
      0.86,
    )}${spray(
      0,
      720,
      [
        [
          [60, 716],
          [110, 700],
          [160, 706],
        ],
      ],
      0.8,
    )}
    ${flower(548, 52, 1.5, 10)}${flower(512, 84, 0.95, 50, '#fbe3e0')}${flower(48, 690, 1.45, 30)}${flower(92, 662, 0.9, 0, '#fbe3e0')}${flower(30, 636, 0.8, 0)}</g>
    <g transform="translate(132 104) rotate(-24)"><path d="M0 0C-10-26-44-34-46-14-47 2-20 8 0 0ZM0 0C10-26 44-34 46-14 47 2 20 8 0 0Z" fill="#f4b65a"/><path d="M0 0C-14 4-32 12-28 26-22 38-4 18 0 0ZM0 0C14 4 32 12 28 26 22 38 4 18 0 0Z" fill="#f7d07e"/><path d="M0 0C-10-26-44-34-46-14M0 0C10-26 44-34 46-14M-8-6-36-20M8-6 36-20" fill="none" stroke="#9a5a1e" stroke-width="1.2"/><path d="M0-9V16" stroke="#4a3018" stroke-width="3.4" stroke-linecap="round"/><path d="M0-9q-5-12-12-15M0-9q5-12 12-15" fill="none" stroke="#4a3018"/></g>`
  )
}

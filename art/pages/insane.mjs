// Insane: the notebook of someone who has tried this one too often.
import { along, each, n, random } from './kit.mjs'

export const paper = '#a5641f'
const blocks = [
  [42, 266, 470, 116],
  [96, 418, 470, 116],
  [34, 570, 470, 116],
]
export const places = blocks.map((box) => {
  const [x, y] = box
  return { box, medal: [x + 70, y + 58, 48], text: [x + 138, y + 57, 320] }
})
const ink = '#150a05',
  blood = '#a3200b'
const defs = `<defs>
  <radialGradient id="old6" cx=".5" cy=".42" r=".78"><stop offset="0" stop-color="#e3b469"/><stop offset=".5" stop-color="#c98a37"/><stop offset=".82" stop-color="#8a4c16"/><stop offset="1" stop-color="#3d1b08"/></radialGradient>
  <filter id="dirt6" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .017" numOctaves="5" seed="14"/><feColorMatrix values="0 0 0 0 .16 0 0 0 0 .06 0 0 0 0 .02 0 0 0 2.6 -1.15"/></filter>
  <filter id="grain6" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .1 0 0 0 0 .04 0 0 0 0 0 0 0 0 1.6 -.75"/></filter>
  <filter id="blur6" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
  ${[3, 8, 21, 34].map((s, i) => `<filter id="hand${i}" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="${s}"/><feDisplacementMap in="SourceGraphic" scale="${9 + i * 4}"/></filter>`).join('')}</defs>`
const sheet = `<rect width="600" height="750" fill="url(#old6)"/><rect width="600" height="750" filter="url(#dirt6)" opacity=".75"/><rect width="600" height="750" filter="url(#grain6)" opacity=".5"/>`
// Seven letters are enough for what is written here.
const abc = {
  o: [
    1,
    [
      [0.5, -1],
      [0.02, -0.62],
      [0.2, 0],
      [0.72, -0.1],
      [0.86, -0.62],
      [0.48, -1],
      [0.95, -0.92],
    ],
  ],
  n: [
    0.95,
    [
      [0, -0.9],
      [0.08, 0],
      [0.16, -0.5],
      [0.5, -0.98],
      [0.7, -0.6],
      [0.78, 0],
    ],
  ],
  e: [
    0.92,
    [
      [0.08, -0.42],
      [0.72, -0.62],
      [0.48, -1.02],
      [0.06, -0.6],
      [0.25, 0.02],
      [0.85, -0.18],
    ],
  ],
  m: [
    1.22,
    [
      [0, -0.9],
      [0.06, 0],
      [0.16, -0.62],
      [0.4, -0.98],
      [0.5, 0],
      [0.6, -0.66],
      [0.86, -0.98],
      [1.02, 0],
    ],
  ],
  r: [
    0.72,
    [
      [0, -0.9],
      [0.08, 0],
      [0.12, -0.5],
      [0.34, -0.92],
      [0.64, -0.84],
    ],
  ],
  t: [
    0.78,
    [
      [0.36, -1.75],
      [0.28, -0.3],
      [0.44, 0.02],
      [0.68, -0.12],
    ],
    [
      [-0.05, -1.02],
      [0.74, -1.18],
    ],
  ],
  y: [
    0.95,
    [
      [0, -0.95],
      [0.14, -0.2],
      [0.5, -0.1],
      [0.76, -0.95],
    ],
    [
      [0.76, -0.95],
      [0.62, 0.3],
      [0.2, 0.95],
      [-0.08, 0.6],
    ],
  ],
}
const smooth = (p) => {
  let d = `M${n(p[0][0])} ${n(p[0][1])}`
  for (let i = 1; i < p.length - 1; i++)
    d += `Q${n(p[i][0])} ${n(p[i][1])} ${n((p[i][0] + p[i + 1][0]) / 2)} ${n((p[i][1] + p[i + 1][1]) / 2)}`
  return d + `L${n(p.at(-1)[0])} ${n(p.at(-1)[1])}`
}
// The same words, round and round, starting at (cx, cy) and never stopping.
const chant = (r, cx, cy, r0, r1, gap, size, keep) => {
  const text = 'one more try ',
    groups = [[], [], [], []]
  let a = 2.6,
    k = 0,
    mood = 0,
    tilt = 0
  for (let R = r0; R < r1; k++) {
    const c = text[k % text.length]
    if (!(k % text.length)) {
      mood = r() < 0.12 ? 3 : Math.floor(r(0, 3))
      tilt = r(-0.13, 0.13)
    }
    const s = size * (0.82 + R / 900) * (mood === 3 ? 1.18 : 1),
      wide = c === ' ' ? 0.75 : abc[c][0],
      x = cx + R * Math.cos(a),
      y = cy + R * Math.sin(a),
      t = a - Math.PI / 2 + tilt + r(-0.07, 0.07)
    if (c !== ' ' && x > -20 && x < 620 && y > -20 && y < 770 && keep(x, y))
      for (const stroke of abc[c].slice(1))
        groups[mood].push(
          smooth(
            stroke.map(([u, v]) => {
              const X = (u + r(-0.11, 0.11)) * s,
                Y = (v + r(-0.14, 0.14)) * s
              return [x + X * Math.cos(t) - Y * Math.sin(t), y + X * Math.sin(t) + Y * Math.cos(t)]
            }),
          ),
        )
    const step = ((wide * s * 1.02 + 1.4) / R) * (mood === 3 ? 1.1 : 1)
    a -= step
    R += (gap / 6.283) * step
  }
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${[
    [1, 0.55, ink],
    [1.4, 0.75, ink],
    [2, 0.9, ink],
    [2.1, 0.95, blood],
  ]
    .map(
      ([w, o, c], i) => `<path d="${groups[i].join('')}" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`,
    )
    .join('')}</g>`
}
// Scribbled out, back and forth, until nothing underneath can be read.
const blot = (r, [x, y, w, h], colour, passes = 3) => {
  let d = ''
  for (let q = 0; q < passes; q++) {
    const lean = [26, -20, 40][q % 3]
    let px = x - 6
    d += `M${n(px)} ${n(y + h / 2)}`
    for (let i = 0; px < x + w + 4; i++) {
      px += r(1.5, 5.4)
      const up = i % 2,
        e = r() < 0.12 ? r(6, 17) : r(-5, 5)
      d += `L${n(px + (up ? lean : -lean) * 0.4 + r(-3, 3))} ${n(up ? y - e : y + h + e)}`
    }
  }
  return `<path d="M${x + 6} ${y + 5}H${x + w - 6}V${y + h - 5}H${x + 6}Z" fill="${colour}" opacity=".93" filter="url(#hand0)"/><path d="${d}" fill="none" stroke="${colour}" stroke-width="2.7" stroke-linejoin="round" opacity=".92"/>`
}
const rings = (r, x, y, R, c, colour, w, spread) =>
  each(c, () => {
    const k = R + r(-spread, spread),
      ox = r(-spread, spread) * 0.5,
      oy = r(-spread, spread) * 0.5,
      a0 = r(0, 6.28),
      turn = r(4.4, 7.4),
      f = r(1, 3),
      q = r(0, 6)
    return `<path d="M${Array.from({ length: 40 }, (_, i) => {
      const a = a0 + (i / 39) * turn,
        z = k * (1 + 0.022 * Math.sin(a * f + q))
      return `${n(x + ox + z * Math.cos(a))} ${n(y + oy + z * Math.sin(a))}`
    }).join(
      'L',
    )}" fill="none" stroke="${colour}" stroke-width="${n(r(0.5, 1) * w)}" opacity="${n(r(0.55, 1))}" stroke-linecap="round"/>`
  })
const tallies = (r, x, y, cols, rows, size = 1) =>
  `<path d="${each(cols * rows, (i) => {
    const c = i % cols,
      w = Math.floor(i / cols),
      X = x + c * 27 * size + r(-1.5, 1.5),
      Y = y + w * 25 * size + r(-1.5, 1.5) + c * r(-0.4, 0.4)
    return (
      each(
        4,
        (k) =>
          `M${n(X + k * 4.6 * size + r(-0.8, 0.8))} ${n(Y + r(-2, 1.5))}l${n(r(-1.6, 1.6))} ${n(16 * size + r(-2, 2))}`,
      ) + `M${n(X - 3)} ${n(Y + 12 * size + r(-2, 2))}l${n(21 * size)} ${n(-8 * size + r(-3, 3))}`
    )
  })}" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round" opacity=".85"/>`
// Ink that has run down from the eye.
const lower = along(
  [-14, 318],
  [
    [
      [70, 430],
      [190, 532],
      [308, 532],
    ],
    [
      [426, 532],
      [540, 440],
      [614, 288],
    ],
  ],
  80,
)
const drips = (r, list) =>
  list
    .map(([x, l, w = 3]) => {
      const y = lower.reduce((s, p) => (Math.abs(p.x - x) < Math.abs(s.x - x) ? p : s)).y,
        k = w * 0.42,
        e = y + l
      return `<path d="M${n(x - w * 3.4)} ${n(y - 1)}C${n(x - w * 1.3)} ${n(y + 2)} ${n(x - k * 1.4)} ${n(y + l * 0.16)} ${n(x - k + r(-0.8, 0.8))} ${n(y + l * 0.5)}S${n(x - k)} ${n(e - w * 4)} ${n(x - w)} ${n(e - w)}A${w} ${n(w * 1.15)} 0 1 0 ${n(x + w)} ${n(e - w)}C${n(x + k)} ${n(e - w * 4)} ${n(x + k + r(-0.8, 0.8))} ${n(y + l * 0.7)} ${n(x + k)} ${n(y + l * 0.5)}S${n(x + w * 1.3)} ${n(y + 2)} ${n(x + w * 3.4)} ${n(y - 1)}L${n(x)} ${n(y - 5)}Z" fill="${ink}"/>`
    })
    .join('')
// A line somebody could not stop crossing out.
const cross = (r, x, y, w, a, c) =>
  `<g transform="translate(${x} ${y}) rotate(${a})">${each(c, () => `<path d="M${n(r(-6, 6))} ${n(r(-6, 6))}C${n(w * 0.3)} ${n(r(-9, 9))} ${n(w * 0.7)} ${n(r(-9, 9))} ${n(w + r(-8, 8))} ${n(r(-7, 7))}" fill="none" stroke="${ink}" stroke-width="${n(r(1.2, 3.6))}" stroke-linecap="round" opacity=".9"/>`)}</g>`
const vein = (r, x, y, a, l, w, out = []) => {
  let px = x,
    py = y
  for (let i = 0; i < 7; i++) {
    a += r(-0.42, 0.42)
    const nx = px + Math.cos(a) * (l / 7),
      ny = py + Math.sin(a) * (l / 7)
    out.push(`<path d="M${n(px)} ${n(py)}L${n(nx)} ${n(ny)}" stroke-width="${n(w * (1 - i * 0.1))}"/>`)
    px = nx
    py = ny
    if (l > 26 && r() < 0.42) vein(r, px, py, a + r(-0.9, 0.9), l * r(0.35, 0.6), w * 0.62, out)
  }
  return out
}
const B = [
  [42, 266, 470, 116],
  [96, 418, 470, 116],
  [34, 570, 470, 116],
]
export function verso(current) {
  const r = random(77)
  return (
    defs +
    sheet +
    chant(r, 300, 100, 76, 720, 21, 8.8, () => true) +
    cross(r, 30, 96, 116, -52, 9) +
    cross(r, 470, 60, 100, 38, 8) +
    cross(r, 524, 330, 74, 71, 7) +
    cross(r, 22, 540, 90, 78, 8) +
    cross(r, 500, 706, 92, -17, 8) +
    `<ellipse cx="300" cy="192" rx="160" ry="44" fill="#d59a48" opacity=".96" filter="url(#blur6)"/><ellipse cx="300" cy="184" rx="124" ry="30" fill="#dca557" opacity=".9" filter="url(#blur6)"/>` +
    rings(r, 300, 90, 62, 24, ink, 2.2, 7) +
    `<g font-family="Marcellus" font-size="61" text-anchor="middle" fill="none" stroke="${ink}">${[0, 1, 2, 3].map((i) => `<text x="${300 + [0, 2, -3, 1][i]}" y="${201 + [0, -2, 1, 3][i]}" filter="url(#hand${i})" stroke-width="${[1.6, 1.2, 1, 0.8][i]}" ${i ? '' : `fill="${ink}"`}>Insane</text>`).join('')}</g>` +
    B.map(
      (q, i) =>
        blot(r, q, i === current ? '#b5310c' : ink) +
        rings(r, q[0] + 70, q[1] + q[3] / 2, 52, 7, i === current ? '#ffd08a' : '#c98a37', 1.3, 3.5),
    ).join('')
  )
}
export function recto() {
  const r = random(41),
    cx = 300,
    cy = 288
  const lid = (k, j) =>
      `M${-14 + j} ${318 + j * 0.4}C${90 + j} ${150 - k} ${190 - j} ${44 - k} ${300 + j} ${42 - k}S${520 + j} ${140 - k} ${614 + j} ${288 + j * 0.3}`,
    low = (k, j) =>
      `M${-14 + j} ${318 + j * 0.4}C${70 + j} ${430 + k} ${190 + j} ${532 + k} ${308 + j} ${532 + k}S${540 + j} ${440 + k} ${614 + j} ${288 + j * 0.3}`
  const shape = `M-14 318C90 150 190 44 300 42S520 140 614 288C540 440 428 532 308 532S70 430-14 318Z`
  const fibre = (c, R0, R1, w, colour, o) =>
    `<path d="${each(c, () => {
      const a = r(0, 6.283),
        s = r(R0, R1),
        e = 218 * r(0.93, 1.02),
        b = a + r(-0.05, 0.05)
      return `M${n(cx + s * Math.cos(a))} ${n(cy + s * Math.sin(a))}L${n(cx + e * Math.cos(b))} ${n(cy + e * Math.sin(b))}`
    })}" stroke="${colour}" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`
  return (
    defs +
    sheet +
    chant(
      r,
      300,
      288,
      250,
      640,
      21,
      8.8,
      (x, y) =>
        y < 548 &&
        !(Math.abs(x - 300) < 292 && Math.abs(y - 288) < 246 * Math.sqrt(1 - ((x - 300) / 330) ** 2)),
    ) +
    `<defs><radialGradient id="iris6"><stop offset="0" stop-color="#ffe9b4"/><stop offset=".5" stop-color="#f7c463"/><stop offset=".8" stop-color="#d97a1d"/><stop offset="1" stop-color="#5a2006"/></radialGradient><radialGradient id="white6"><stop offset=".55" stop-color="#f4e7c8"/><stop offset="1" stop-color="#c99a62"/></radialGradient><clipPath id="eye6"><path d="${shape}"/></clipPath></defs>
    <path d="${shape}" fill="url(#white6)"/><g clip-path="url(#eye6)"><g stroke="${blood}" fill="none" stroke-linecap="round" opacity=".85">${each(9, (i) => vein(r, 2, 318 + r(-34, 34), r(-0.75, 0.75), 108, 2.3).join(''))}${each(9, (i) => vein(r, 598, 292 + r(-34, 34), Math.PI + r(-0.75, 0.75), 108, 2.3).join(''))}</g>
    <circle cx="${cx}" cy="${cy}" r="220" fill="url(#iris6)"/>${fibre(330, 120, 200, 1.2, '#7c3208', 0.55)}${fibre(260, 150, 210, 1.5, ink, 0.6)}${fibre(110, 130, 190, 1.1, '#fff0c0', 0.7)}${rings(r, cx, cy, 219, 34, ink, 3.2, 7)}<path d="${lid(-14, 0)}" fill="none" stroke="#3a1606" stroke-width="40" opacity=".34" filter="url(#blur6)"/></g>
    <g fill="none" stroke="${ink}" stroke-linecap="round">${each(17, (i) => `<path d="${lid(r(-7, 9), r(-7, 7))}" stroke-width="${n(r(0.8, 3.6))}" opacity="${n(r(0.6, 1))}"/>`)}${each(12, (i) => `<path d="${low(r(-6, 7), r(-7, 7))}" stroke-width="${n(r(0.6, 2.4))}" opacity="${n(r(0.5, 1))}"/>`)}${each(3, (i) => `<path d="${lid(26 + i * 6 + r(-3, 3), r(-9, 9))}" stroke-width="1.2" opacity=".6"/>`)}</g>` +
    drips(r, [
      [84, 74, 2.6],
      [104, 98, 3.6],
      [121, 50, 2.2],
      [172, 46, 2.8],
      [448, 40, 2.4],
      [482, 78, 3.7],
      [499, 66, 2.4],
      [530, 128, 3],
    ]) +
    `<ellipse cx="300" cy="650" rx="190" ry="76" fill="#d59a48" opacity=".9" filter="url(#blur6)"/>` +
    tallies(r, 34, 602, 4, 5, 0.96) +
    tallies(r, 470, 602, 4, 5, 0.96)
  )
}

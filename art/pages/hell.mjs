// Hell: the page has cracked, and there is fire underneath.
import { along, blob, each, n, path, random, shaky } from './kit.mjs'

export const paper = '#1c0a07'
const blocks = [
  [40, 262, 456, 176],
  [104, 508, 456, 176],
]
export const places = blocks.map((box) => {
  const [x, y] = box
  return { box, medal: [x + 101.5, y + 88, 69.3], text: [x + 195.6, y + 88, 230] }
})
const defs = `<defs><filter id="heat" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="20"/></filter><filter id="warm" filterUnits="userSpaceOnUse" x="-80" y="-80" width="760" height="910"><feGaussianBlur stdDeviation="7"/></filter><filter id="glow8" x="-30%" y="-40%" width="160%" height="180%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="char" filterUnits="userSpaceOnUse" x="-60" y="-60" width="720" height="870"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="12"/><feDisplacementMap in="SourceGraphic" scale="34"/></filter><filter id="stone8"><feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .7 0 0 0 0 .5 0 0 0 .5 -.17"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <linearGradient id="fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#ffab2e"/><stop offset="1" stop-color="#ee4a0c"/></linearGradient><linearGradient id="slab8" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b2a22"/><stop offset="1" stop-color="#24110d"/></linearGradient><linearGradient id="slabhot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a2a12"/><stop offset="1" stop-color="#4d1208"/></linearGradient></defs>`
// The cell around every seed: what is left of a large square after cutting halfway to each neighbour.
const cells = (seeds) =>
  seeds.map((s) => {
    let p = [
      [s[0] - 90, s[1] - 90],
      [s[0] + 90, s[1] - 90],
      [s[0] + 90, s[1] + 90],
      [s[0] - 90, s[1] + 90],
    ]
    for (const o of seeds) {
      const dx = o[0] - s[0],
        dy = o[1] - s[1],
        d = Math.hypot(dx, dy)
      if (!d || d > 200) continue
      const side = (q) => (q[0] - (s[0] + o[0]) / 2) * dx + (q[1] - (s[1] + o[1]) / 2) * dy,
        out = []
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          x = side(a),
          y = side(b)
        if (x <= 0) out.push(a)
        if (x * y < 0) {
          const t = x / (x - y)
          out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
        }
      })
      p = out
    }
    return p
  })
const shape = (p) => 'M' + p.map((q) => q.map(n).join(' ')).join('L') + 'Z'
const middle = (p) => [0, 1].map((k) => p.reduce((s, q) => s + q[k], 0) / p.length)
const shrink = (p, by) => {
  const m = middle(p)
  return p.map((q) => {
    const l = Math.hypot(q[0] - m[0], q[1] - m[1])
    return [q[0] - ((q[0] - m[0]) / l) * by, q[1] - ((q[1] - m[1]) / l) * by]
  })
}
const crust = (r, near, stay) => {
  const seeds = []
  for (let y = -20; y < 790; y += 52)
    for (let x = -20; x < 640; x += 56) seeds.push([x + r(-20, 20) + ((y / 52) % 2) * 26, y + r(-19, 19)])
  return cells(seeds)
    .map((p, i) => {
      const d = near(...seeds[i])
      if (d < 26 || !stay(...seeds[i])) return ''
      const gap = Math.max(1.1, 6.5 - d / 34) * r(0.75, 1.25),
        q = shrink(p, gap),
        k = r(0.75, 1.2),
        c = (v) => Math.round(v * k)
      return `<path d="${shape(q)}" fill="rgb(${c(48)} ${c(23)} ${c(18)})"/><path d="${shape(shrink(q, 5))}" fill="rgb(${c(60)} ${c(31)} ${c(25)})"/>`
    })
    .join('')
}
const sparks = (r, c, x0, x1, y0, y1) =>
  `<g>${each(c, () => {
    const s = r(0.7, 2.6)
    return `<circle cx="${n(r(x0, x1))}" cy="${n(r(y0, y1))}" r="${n(s)}" fill="${s > 1.7 ? '#ffd46a' : '#ff8a2c'}" opacity="${n(r(0.5, 1))}"/>`
  })}</g>`
const river = [
  [300, 170],
  [
    [380, 232],
    [560, 200],
    [540, 330],
  ],
  [
    [528, 440],
    [380, 470],
    [220, 474],
  ],
  [
    [90, 478],
    [48, 520],
    [62, 610],
  ],
  [
    [70, 680],
    [90, 700],
    [70, 770],
  ],
]
const flow = (w, c, more = '') =>
  `<path d="${path(river[0], river.slice(1))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${more}/>`
const points = along(river[0], river.slice(1), 26)
const slab = ([x, y, w, h], r, hot) => {
  const p = [
    [x + 26, y + 2],
    [x + w * 0.4, y - 5],
    [x + w * 0.72, y + 5],
    [x + w - 34, y - 2],
    [x + w - 4, y + 34],
    [x + w + 5, y + h * 0.62],
    [x + w - 24, y + h - 3],
    [x + w * 0.6, y + h + 5],
    [x + w * 0.28, y + h - 4],
    [x + 18, y + h + 2],
    [x - 5, y + h * 0.7],
    [x + 4, y + h * 0.3],
  ]
  const inner = shrink(p, 11),
    crack = (pts) => shaky(r, pts, 13, 5)
  const cracks = [
    [
      [x + w - 8, y + 40],
      [x + w - 70, y + 52],
      [x + w - 96, y + 26],
      [x + w - 128, y + 8],
    ],
    [
      [x + w - 70, y + 52],
      [x + w - 58, y + 96],
      [x + w - 84, y + h - 6],
    ],
    [
      [x + w * 0.5, y + h],
      [x + w * 0.44, y + h - 26],
      [x + w * 0.3, y + h - 20],
    ],
    [
      [x + 6, y + h * 0.72],
      [x + 30, y + h * 0.8],
      [x + 40, y + h],
    ],
    [
      [x + w * 0.42, y],
      [x + w * 0.46, y + 22],
      [x + w * 0.56, y + 26],
    ],
  ]
    .map(crack)
    .join('')
  return (
    `<path d="${shape(p)}" fill="none" stroke="${hot ? '#ffb02e' : '#ff5a14'}" stroke-width="${hot ? 26 : 14}" filter="url(#warm)" opacity="${hot ? 1 : 0.8}"/><path d="${shape(p)}" fill="${hot ? '#c23f10' : '#120705'}" stroke="${hot ? '#ffd36b' : '#7a230c'}" stroke-width="${hot ? 3 : 1.4}" stroke-linejoin="round"/><path d="${shape(inner)}" fill="url(#${hot ? 'slabhot' : 'slab8'})"/><path d="${shape(inner)}" fill="#fff" filter="url(#stone8)" opacity=".35"/>` +
    (hot
      ? `<path d="${cracks}" fill="none" stroke="#ff7a1c" stroke-width="7" filter="url(#warm)"/><path d="${cracks}" fill="none" stroke="#ffce5c" stroke-width="2.6" stroke-linejoin="round"/>`
      : `<path d="${cracks}" fill="none" stroke="#0f0503" stroke-width="2.6" stroke-linejoin="round"/>`)
  )
}
export function verso(current) {
  const r = random(31),
    near = (x, y) => Math.min(...points.map((p) => Math.hypot(p.x - x, p.y - y)))
  return (
    defs +
    `<rect width="600" height="750" fill="#6e1606"/>` +
    flow(190, '#d9430b', 'filter="url(#heat)"') +
    flow(80, '#ff8a1c', 'filter="url(#warm)"') +
    flow(34, '#ffc440', 'filter="url(#warm)"') +
    flow(10, '#fff3b0', 'filter="url(#warm)" opacity=".9"') +
    crust(r, near, () => true) +
    `<ellipse cx="300" cy="130" rx="170" ry="120" fill="#1c0a07" opacity=".72" filter="url(#heat)"/>` +
    blocks.map((s, i) => slab(s, r, i === current)).join('') +
    sparks(r, 46, 20, 580, 30, 730) +
    `<text x="300" y="197" text-anchor="middle" font-family="Marcellus" font-size="62" fill="url(#fire)" filter="url(#glow8)">Hell</text><path fill-rule="evenodd" d="M-30-30H630V780H-30ZM9 9V741H591V9Z" fill="#0c0403" filter="url(#char)"/>`
  )
}
export function recto() {
  const r = random(37),
    hole = blob(r, 300, 288, 246, 236, 0.07, 15)
  return (
    defs +
    `<rect width="600" height="750" fill="#33190f"/><rect width="600" height="750" fill="#fff" filter="url(#stone8)" opacity=".16"/>` +
    `<g filter="url(#char)"><path d="${hole}" fill="none" stroke="#0d0403" stroke-width="86" opacity=".55" filter="url(#warm)"/><path d="${hole}" fill="none" stroke="#0a0302" stroke-width="42"/><path d="${hole}" fill="none" stroke="#ff6a14" stroke-width="20" filter="url(#warm)"/><path d="${hole}" fill="none" stroke="#ffc24a" stroke-width="7"/><path d="${hole}" fill="url(#pit)"/></g>
    <defs><radialGradient id="pit" cx=".5" cy=".58"><stop offset="0" stop-color="#ffc55a"/><stop offset=".4" stop-color="#f0741a"/><stop offset=".75" stop-color="#b8330a"/><stop offset="1" stop-color="#6a1405"/></radialGradient></defs>` +
    sparks(r, 60, 40, 560, 20, 560) +
    `<path fill-rule="evenodd" d="M-30-30H630V780H-30ZM9 9V741H591V9Z" fill="#0c0403" filter="url(#char)"/>`
  )
}

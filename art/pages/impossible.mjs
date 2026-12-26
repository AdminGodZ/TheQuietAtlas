// Impossible: cut diamond, clear and colourless, in bars that turn a corner they cannot turn.
import { each, impossible, n, random } from './kit.mjs'

export const paper = '#eef1f4'

const fires = [
  ['#ff5a5f', '#ffd34d'],
  ['#ffe45c', '#5be08a'],
  ['#4fe0d2', '#4f8dff'],
  ['#6f7bff', '#d45cff'],
  ['#ff6ac1', '#ff9d4d'],
]
const defs = `<defs>${fires.map(([a, b], i) => `<linearGradient id="f10${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}
  <linearGradient id="s10" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7fafc"/><stop offset=".3" stop-color="#9aa5b1"/><stop offset=".5" stop-color="#ffffff"/><stop offset=".72" stop-color="#8b96a3"/><stop offset="1" stop-color="#eef2f6"/></linearGradient>
  <linearGradient id="rain10"><stop offset="0" stop-color="#ff5a5f" stop-opacity="0"/><stop offset=".15" stop-color="#ff5a5f"/><stop offset=".32" stop-color="#ffd34d"/><stop offset=".5" stop-color="#5be08a"/><stop offset=".68" stop-color="#4fb4ff"/><stop offset=".85" stop-color="#b45cff"/><stop offset="1" stop-color="#b45cff" stop-opacity="0"/></linearGradient>
  <radialGradient id="clear10"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#fff" stop-opacity=".92"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></radialGradient><radialGradient id="flare10"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <filter id="float" x="-15%" y="-15%" width="130%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#1c232c" flood-opacity=".42"/></filter><filter id="hush" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter></defs>`
const P = (list) => 'M' + list.map((p) => p.map(n).join(' ')).join('L') + 'Z'
// Light, middle and dark facets, as a clear stone shows them.
const glass = {
  light: ['#ffffff', '#f3f6f9', '#e2e8ee', '#ffffff', '#cfd8e1'],
  mid: ['#aeb9c4', '#c9d2da', '#95a2af', '#dbe2e8', '#a1adb9'],
  dark: ['#2a323c', '#4b5663', '#161b22', '#74808d', '#3a4450'],
}
const facet = (r, pts, kind, fire) => {
  const c = glass[kind][Math.floor(r(0, 4.99))]
  return (
    `<path d="${P(pts)}" fill="${c}"/>` +
    (r() < fire
      ? `<path d="${P(pts)}" fill="url(#f10${Math.floor(r(0, 4.99))})" opacity="${n(r(0.35, 0.85))}"/>`
      : '')
  )
}
const flare = (x, y, s) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${s})"><circle r="13" fill="url(#flare10)"/><path d="M0-30C.7-4 4-.7 30 0 4 .7.7 4 0 30-.7 4-4 .7-30 0-4-.7-.7-4 0-30Z" fill="#fff"/><path transform="rotate(45) scale(.45)" d="M0-30C.7-4 4-.7 30 0 4 .7.7 4 0 30-.7 4-4 .7-30 0-4-.7-.7-4 0-30Z" fill="#fff"/></g>`
const page = (r) => {
  let d = ''
  const s = 120,
    h = s * 0.866
  for (let j = -1; j < 9; j++)
    for (let i = -1; i < 7; i++) {
      const x = i * s + (j % 2 ? s / 2 : 0),
        y = j * h,
        m = [x + s / 2, y + h * 0.33],
        a = [x, y],
        b = [x + s, y],
        c = [x + s / 2, y + h],
        e = [x + s * 1.5, y + h],
        q = [x + s, y + h * 0.67]
      for (const t of [
        [a, b, m],
        [b, c, m],
        [c, a, m],
        [b, e, q],
        [e, c, q],
        [c, b, q],
      ])
        d += `<path d="${P(t)}" fill="${['#ffffff', '#c3ccd6', '#eef2f5', '#aab5c1', '#dde4ea'][Math.floor(r(0, 4.99))]}" opacity="${n(r(0.1, 0.5))}"/>`
    }
  return `<rect width="600" height="750" fill="#eef1f4"/><g>${d}</g>`
}
// Where the sun leaves the stone again: short bands of colour on the paper.
const cast = (list) =>
  list
    .map(
      ([x, y, w, h, a, o]) =>
        `<g transform="translate(${x} ${y}) rotate(${a})" opacity="${o}"><path d="M0 0H${w}L${w - 6} ${h}H-6Z" fill="url(#rain10)" filter="url(#soft10)"/></g>`,
    )
    .join('')
const soft = `<defs><filter id="soft10" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>`
const edge = `<g fill="none" stroke="url(#s10)"><path d="M18 18H582V732H18Z" stroke-width="3.4"/><path d="M27 27H573V723H27Z" stroke-width="1.2"/></g>`
// One bar triangle, every face cut into facets of its own.
const bars = (r, v, w, lit) => {
  const faces = impossible(v, w),
    N = v.length
  const strip = (i, k, kind) => {
    const a = v[i % N],
      b = v[(i + 1) % N],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      g = [v[0], v[1], v[2]].reduce((s, p) => [s[0] + p[0] / 3, s[1] + p[1] / 3], [0, 0])
    let m = [-u[1], u[0]]
    if ((g[0] - a[0]) * m[0] + (g[1] - a[1]) * m[1] < 0) m = [-m[0], -m[1]]
    const at = (s, q) => [a[0] + u[0] * s + m[0] * w * q, a[1] + u[1] * s + m[1] * w * q]
    let s = -20,
      t = -8,
      d = ''
    while (s < l + 24) {
      const s2 = s + r(13, 27),
        t2 = t + r(13, 27)
      d +=
        facet(r, [at(s, k - 0.03), at(s2, k - 0.03), at(t, k + 1.03)], kind, lit ? 0.3 : 0.05) +
        facet(r, [at(s2, k - 0.03), at(t2, k + 1.03), at(t, k + 1.03)], kind, lit ? 0.3 : 0.05)
      s = s2
      t = t2
    }
    return d
  }
  const kinds = ['light', 'dark', 'mid'],
    id = 'b' + Math.round(v[0][0])
  return `<g filter="url(#float)">${faces.map((d, i) => `<clipPath id="${id}${i}"><path d="${d}"/></clipPath><g clip-path="url(#${id}${i})">${strip(i, 0, kinds[i])}${strip(i + 1, 1, kinds[i])}</g><path d="${d}" fill="none" stroke="#1c232c" stroke-width="1.1" stroke-linejoin="round" opacity=".75"/>`).join('')}</g>`
}
// Two triangles, one on its foot and one on its head, that fit into each other.
const height = 252,
  side = (height * 2) / Math.sqrt(3)
const triangle = (x, y, way) => {
  const [foot, tip] = way > 0 ? [y + height, y] : [y, y + height]
  return {
    x,
    y: tip + (way * height * 2) / 3,
    corners: [
      [x, tip],
      [x + (way * side) / 2, foot],
      [x - (way * side) / 2, foot],
    ],
  }
}
const frames = [triangle(180, 250, 1), triangle(428, 400, -1)]
const glints = [
  [
    [180, 270, 1.1],
    [280, 486, 0.8],
    [98, 406, 0.6],
  ],
  [
    [308, 412, 1.1],
    [474, 558, 0.8],
    [539, 424, 0.6],
  ],
]
const lines = [
  [310, 380],
  [46, 652],
]
export const places = frames.map(({ x, y }, i) => ({
  box: [x - side / 2, [250, 400][i], side, height],
  medal: [x, y, 48],
  text: [
    [310, 327.7, 260],
    [46, 599.7, 240],
  ][i],
}))
export function verso(current) {
  const shine = frames[current]
    ? glints[current].map((g) => flare(...g)).join('') +
      `<path d="M${lines[current].join(' ')}h168v2.6h-168Z" fill="url(#rain10)"/>`
    : ''
  return (
    defs +
    soft +
    page(random(4)) +
    cast([
      [-20, 250, 150, 12, -28, 0.5],
      [180, 745, 230, 10, -28, 0.5],
      [452, 236, 190, 12, -28, 0.5],
      [420, 728, 200, 8, -28, 0.4],
    ]) +
    `<ellipse cx="300" cy="130" rx="190" ry="116" fill="#fff" opacity=".95" filter="url(#hush)"/>` +
    frames
      .map(
        ({ x, y, corners }, i) =>
          `<circle cx="${n(x)}" cy="${n(y)}" r="60" fill="#fff" opacity=".9" filter="url(#hush)"/>` +
          bars(random(12 + i), corners, 15, i === current) +
          `<circle cx="${n(x)}" cy="${n(y)}" r="50" fill="#fff"/>`,
      )
      .join('') +
    shine +
    edge
  )
}
export function recto() {
  const r = random(29),
    cx = 300,
    cy = 284,
    R = 264,
    T = 0.735,
    St = 0.87
  const at = (a, k) => [cx + R * k * Math.cos(a), cy + R * k * Math.sin(a)],
    q = Math.PI / 8,
    kind = () => {
      const v = r()
      return v < 0.46 ? 'light' : v < 0.76 ? 'mid' : 'dark'
    }
  // A round brilliant from above: stars, kites and the small facets along the girdle, each broken by what it mirrors.
  const cut = (pts, kd = kind()) => {
    if (pts.length === 3) {
      const [a, b, c] = pts,
        t = r(0.3, 0.7),
        u = r(0.3, 0.7),
        m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        o = [b[0] + (c[0] - b[0]) * u, b[1] + (c[1] - b[1]) * u]
      return (
        facet(r, [a, m, c], kd, 0.2) + facet(r, [m, b, o], kind(), 0.24) + facet(r, [m, o, c], kind(), 0.2)
      )
    }
    const m = middle(pts)
    return pts.map((p, i) => facet(r, [p, pts[(i + 1) % pts.length], m], kind(), 0.2)).join('')
  }
  const middle = (p) => [0, 1].map((k) => p.reduce((s, z) => s + z[k], 0) / p.length)
  let stone = '',
    lines = ''
  for (let k = 0; k < 8; k++) {
    const a = k * 2 * q + q,
      b = a + q,
      c = a - q,
      e = a + 2 * q
    const star = [at(a, T), at(e, T), at(b, St)],
      kite = [at(a, T), at(b, St), at(a, 1), at(c, St)],
      g1 = [at(b, St), at(b, 1), at(b - q / 2, 1.0), at(a, 1)],
      g2 = [at(c, St), at(a, 1), at(c + q / 2, 1.0), at(c, 1)]
    stone += cut(star) + cut(kite) + cut(g1) + cut(g2)
    lines += P(star) + P(kite) + P(g1) + P(g2)
  }
  const table = Array.from({ length: 8 }, (_, k) => at(k * 2 * q + q, T))
  const under = each(8, (k) => {
    const a = k * 2 * q,
      tip = at(a, 0.3)
    return (
      facet(r, [at(a - 0.11, 0.7), at(a + 0.11, 0.7), tip], 'mid', 0.25) +
      facet(r, [at(a + 0.13, 0.7), at(a + 0.36, 0.69), at(a + 0.2, 0.42)], 'light', 0.3) +
      facet(r, [at(a - 0.13, 0.7), at(a - 0.36, 0.69), at(a - 0.2, 0.42)], 'mid', 0.12)
    )
  })
  return (
    defs +
    soft +
    page(random(9)) +
    cast([
      [-20, 610, 170, 13, -28, 0.55],
      [410, 690, 220, 11, -28, 0.5],
      [470, 90, 170, 9, -28, 0.4],
      [-30, 90, 120, 8, -28, 0.35],
    ]) +
    `<g filter="url(#float)"><path d="${P(Array.from({ length: 64 }, (_, i) => at((i / 64) * 2 * Math.PI, 1.012)))}" fill="#59646f"/></g><clipPath id="round10"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><g clip-path="url(#round10)">${stone}</g><path d="${lines}" fill="none" stroke="#fff" stroke-width="1" opacity=".85" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#fff" stroke-width="2.4"/>
    <path d="${P(table)}" fill="#f7f9fb"/><g opacity=".5">${under}</g><path d="${P(table)}" fill="url(#clear10)"/><path d="${P(table)}" fill="none" stroke="#fff" stroke-width="3"/>` +
    flare(at(q * 3, T)[0], at(q * 3, T)[1], 0.7) +
    flare(at(-q * 3, T)[0], at(-q * 3, T)[1], 1.35) +
    flare(at(-q * 13, 0.93)[0], at(-q * 13, 0.93)[1], 0.95) +
    flare(at(q * 7.4, 0.86)[0], at(q * 7.4, 0.86)[1], 0.8) +
    `<ellipse cx="300" cy="650" rx="230" ry="66" fill="#fff" opacity=".92" filter="url(#hush)"/>` +
    edge
  )
}

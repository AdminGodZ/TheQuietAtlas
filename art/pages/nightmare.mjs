// Nightmare: three moons over a forest, and the forest is looking back.
import { each, n, random } from './kit.mjs'

export const paper = 'linear-gradient(#130a36, #2b1866 46%, #51309a 72%, #1a0d42)'
const moons = [
  [110, 344],
  [300, 326],
  [490, 344],
]
export const places = moons.map(([x, y]) => ({
  box: [x - 90, y - 80, 180, 252],
  medal: [x, y, 55],
  text: [x - 90, y + 126.5, 180],
  side: 'center',
}))
const defs = `<defs><radialGradient id="moon7" cx=".38" cy=".34"><stop offset="0" stop-color="#fffdf4"/><stop offset=".6" stop-color="#e3d3ff"/><stop offset="1" stop-color="#a98be8"/></radialGradient><radialGradient id="hot7" cx=".4" cy=".36"><stop offset="0" stop-color="#fff2ff"/><stop offset=".6" stop-color="#ffb0f4"/><stop offset="1" stop-color="#d85fe0"/></radialGradient>
  <radialGradient id="glow7"><stop offset=".45" stop-color="#d9b8ff" stop-opacity=".75"/><stop offset="1" stop-color="#8b5cf0" stop-opacity="0"/></radialGradient><radialGradient id="hotglow7"><stop offset=".45" stop-color="#ff8df2" stop-opacity=".9"/><stop offset="1" stop-color="#c13be0" stop-opacity="0"/></radialGradient><filter id="mist7" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="14"/></filter><filter id="shine7" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
const stars = (r, c, to, off = () => false) =>
  `<g fill="#e9dcff">${each(c, () => {
    const x = r(10, 590),
      y = r(10, to),
      s = r(0.5, 1.9)
    if (off(x, y)) return ''
    return s > 1.6
      ? `<path transform="translate(${n(x)} ${n(y)}) scale(${n(s)})" d="M0-5C.5-1 1-.5 5 0 1 .5.5 1 0 5-.5 1-1 .5-5 0-1-.5-.5-1 0-5Z"/>`
      : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(s)}" opacity="${n(r(0.4, 1))}"/>`
  })}</g>`
const pine = (r, x, base, h) => {
  const w = h * 0.36,
    k = 7
  let l = '',
    rr = ''
  for (let i = 0; i < k; i++) {
    const t = (i + 1) / k,
      y = base - h + h * 0.94 * t,
      s = (w / 2) * t ** 0.85 * r(0.82, 1.15)
    l += `L${n(x - s)} ${n(y + r(0, 4))}L${n(x - s * 0.42)} ${n(y - 1)}`
    rr = `L${n(x + s * 0.42)} ${n(y - 1)}L${n(x + s * r(0.85, 1.1))} ${n(y + r(0, 4))}` + rr
  }
  return `M${n(x)} ${n(base - h)}${l}V${base}H${n(x + w * 0.05)}${rr}Z`
}
const wood = (r, base, lo, hi, step, fill, shape = () => 1, more = '') => {
  let d = ''
  for (let x = -12; x < 620; x += step * r(0.7, 1.3)) d += pine(r, x, base, r(lo, hi) * shape(x))
  return `<path d="${d}" fill="${fill}" ${more}/><path d="M-5 ${base - 6}H605V760H-5Z" fill="${fill}"/>`
}
const glare = (x, y, s, flip = 1, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s * flip} ${s})"><path d="M-22-13C-8-7 10 0 24 9 14 21-10 21-18 9-22 2-23-6-22-13Z" fill="#ff5cf3"/><path d="M-18-8C-6-3 8 3 18 9 8 15-6 15-14 7Z" fill="#ffc2fb"/><path d="M2-3C7 3 7 9 2 15-3 9-3 3 2-3Z" fill="#fff"/></g>`
const pair = (x, y, s, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="#ff7df5"><path d="M-9-3 -2 1C-3 5-9 4-9-3ZM9-3 2 1C3 5 9 4 9-3Z"/></g>`
const crater = (cx, cy, R, list) =>
  list
    .map(
      ([x, y, s]) =>
        `<ellipse cx="${n(cx + x * R)}" cy="${n(cy + y * R)}" rx="${n(s * R)}" ry="${n(s * R * 0.9)}" fill="#8f70d6" opacity=".34"/><path d="M${n(cx + (x - s) * R)} ${n(cy + y * R)}a${n(s * R)} ${n(s * R * 0.9)} 0 0 0 ${n(2 * s * R)} 0" fill="none" stroke="#fff" stroke-width="1.2" opacity=".6"/>`,
    )
    .join('')
const bat = (x, y, s, a = 0) =>
  `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="#120833" d="M0-5 3-11 5-4C14-14 28-18 44-14 38-9 37-3 38 4 31-1 25 1 22 7 17 2 10 4 0 14-10 4-17 2-22 7-25 1-31-1-38 4-37-3-38-9-44-14-28-18-14-14-5-4L-3-11Z"/>`
const twig = (r, x, y, a, l, w, out = []) => {
  if (w < 0.6 || l < 7) return out
  const steps = 4
  let px = x,
    py = y
  for (let i = 0; i < steps; i++) {
    a += r(-0.22, 0.22)
    const nx = px + Math.cos(a) * (l / steps),
      ny = py + Math.sin(a) * (l / steps)
    out.push(`<path d="M${n(px)} ${n(py)}L${n(nx)} ${n(ny)}" stroke-width="${n(w * (1 - i * 0.12))}"/>`)
    px = nx
    py = ny
    if (i) twig(r, px, py, a + (i % 2 ? 1 : -1) * r(0.5, 0.95), l * r(0.45, 0.62), w * 0.55, out)
  }
  twig(r, px, py, a + r(-0.2, 0.2), l * 0.66, w * 0.62, out)
  return out
}
const phase = [16, 38, 200]
export function verso(current) {
  const r = random(9)
  const moon = ([x, y], i) => {
    const R = 76,
      on = i === current
    return (
      `<circle cx="${x}" cy="${y}" r="${on ? 124 : 104}" fill="url(#${on ? 'hotglow7' : 'glow7'})" opacity="${on ? 1 : 0.5}"/><clipPath id="m7${i}"><circle cx="${x}" cy="${y}" r="${R}"/></clipPath><g clip-path="url(#m7${i})"><circle cx="${x}" cy="${y}" r="${R}" fill="url(#${on ? 'hot7' : 'moon7'})"/>${crater(
        x,
        y,
        R,
        [
          [-0.78, 0.3, 0.12],
          [-0.6, -0.66, 0.1],
          [0.2, -0.86, 0.08],
          [0.7, 0.56, 0.12],
          [-0.2, 0.88, 0.09],
        ],
      )}<circle cx="${x + phase[i]}" cy="${y - phase[i] * 0.25}" r="${i === 1 ? 80 : 76}" fill="#2a1767"/></g>` +
      (i === 2
        ? `<circle cx="${x}" cy="${y}" r="61" fill="#2a1767" opacity=".9"/>`
        : `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${on ? '#ff9bf6' : '#8d6fdd'}" stroke-width="1.2" opacity=".8"/>`)
    )
  }
  const hump = (x) => 0.75 + 0.55 * Math.abs((x - 300) / 300) ** 1.5
  return (
    defs +
    stars(r, 110, 520, (x, y) => (y > 236 && y < 505) || (x > 170 && x < 430 && y > 20 && y < 240)) +
    moons.map(moon).join('') +
    wood(r, 660, 90, 150, 17, '#3d2486', hump) +
    `<ellipse cx="300" cy="640" rx="330" ry="34" fill="#a77cf5" opacity=".42" filter="url(#mist7)"/>` +
    `<path d="M112 760C104 700 122 640 160 612L150 566 190 594C214 574 236 566 256 564L268 526 288 560H312L332 526 344 564C364 566 386 574 410 594L450 566 440 612C478 640 496 700 488 760Z" fill="#170a3d"/><g filter="url(#shine7)">${glare(238, 634, 1.5)}${glare(362, 634, 1.5, -1)}</g>
    <path transform="translate(0 -16)" d="M196 690 214 700 222 730 236 702 256 706 268 740 282 708 300 710 318 708 332 740 344 706 364 702 378 730 386 700 404 690C396 740 360 756 300 756S204 740 196 690Z" fill="#f1e6ff" opacity=".92"/>` +
    wood(r, 742, 64, 118, 21, '#0b0424', (x) => 0.24 + 1.15 * Math.abs((x - 300) / 300) ** 1.5) +
    `<path d="M130 760Q300 706 470 760Z" fill="#0b0424"/>` +
    pair(60, 700, 1.1, 4) +
    pair(540, 688, 1.25, -6) +
    pair(112, 728, 0.8) +
    pair(498, 730, 0.75) +
    pair(28, 668, 0.7, 8) +
    bat(92, 180, 0.62, -12) +
    bat(520, 206, 0.5, 14) +
    bat(478, 130, 0.36, -8)
  )
}
export function recto() {
  const r = random(21),
    cx = 300,
    cy = 286
  return (
    defs +
    stars(r, 70, 560) +
    `<circle cx="${cx}" cy="${cy}" r="330" fill="url(#glow7)" opacity=".8"/><circle cx="${cx}" cy="${cy}" r="238" fill="url(#moon7)"/>` +
    crater(cx, cy, 238, [
      [-0.62, -0.42, 0.13],
      [-0.3, -0.76, 0.08],
      [0.55, -0.6, 0.11],
      [0.8, -0.12, 0.08],
      [-0.84, 0.14, 0.07],
      [0.12, -0.84, 0.05],
      [0.72, 0.42, 0.1],
      [-0.6, 0.6, 0.09],
    ]) +
    `<circle cx="${cx}" cy="${cy}" r="205" fill="#5a3bb0" opacity=".2"/>` +
    wood(r, 620, 80, 150, 19, '#1b0c46', (x) => 0.35 + 1.25 * Math.abs((x - 300) / 300) ** 2) +
    wood(r, 700, 60, 120, 22, '#0b0424', (x) => 0.2 + 1.7 * Math.abs((x - 300) / 300) ** 2.4) +
    `<rect y="600" width="600" height="160" fill="#0b0424"/><path d="M0 604Q300 520 600 604Z" fill="#0b0424"/>` +
    `<g stroke="#0b0424" fill="none" stroke-linecap="round">${twig(r, 610, 70, 3.0, 120, 13).join('')}${twig(r, -10, 20, 0.35, 100, 11).join('')}</g>` +
    bat(158, 116, 0.9, -10) +
    bat(224, 78, 0.5, 8) +
    bat(438, 150, 0.62, 12) +
    pair(54, 630, 1.2, 5) +
    pair(546, 622, 1.35, -7) +
    pair(92, 690, 0.8) +
    pair(520, 700, 0.8)
  )
}

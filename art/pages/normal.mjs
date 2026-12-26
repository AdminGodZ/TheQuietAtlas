// Normal: a sea chart. Depths in bands around two coasts, and a course that calls at three buoys.
import { blob, each, n, random, scatter } from './kit.mjs'

export const paper = 'linear-gradient(#e9f5f2, #d3ebec)'
const blocks = [
  [56, 262, 430, 108],
  [128, 420, 430, 108],
  [64, 578, 430, 108],
]
const buoys = [
  [116.1, 316],
  [188.1, 474],
  [124.1, 632],
]
export const places = blocks.map((box, i) => ({
  box,
  medal: [...buoys[i], 39.1],
  text: [buoys[i][0] + 64, buoys[i][1], 290],
}))
const scale = (x, y, w, h, step) => {
  let s = ''
  const bar = (x, y, w, h, k) =>
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${k % 2 ? '#1d5670' : '#f4fbf8'}"/>`
  for (let i = 0; i * step < w; i++)
    s +=
      bar(x + i * step, y, Math.min(step, w - i * step), 6, i) +
      bar(x + i * step, y + h - 6, Math.min(step, w - i * step), 6, i + 1)
  for (let i = 0; i * step < h - 12; i++)
    s +=
      bar(x, y + 6 + i * step, 6, Math.min(step, h - 12 - i * step), i + 1) +
      bar(x + w - 6, y + 6 + i * step, 6, Math.min(step, h - 12 - i * step), i)
  return (
    s +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#1d5670" stroke-width="1.2"/><rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" fill="none" stroke="#1d5670" stroke-width="1"/><rect x="${x + 11}" y="${y + 11}" width="${w - 22}" height="${h - 22}" fill="none" stroke="#1d5670" stroke-width=".5" opacity=".7"/>`
  )
}
const frame = scale(16, 16, 568, 718, 35.5)
// The same coast drawn wider and wider gives exact lines of equal depth.
const coast = (d) =>
  [
    [190, '#cbe7ea'],
    [132, '#b9dfe4'],
    [82, '#a3d4dc'],
    [40, '#89c6d1'],
  ]
    .map(
      ([w, c]) =>
        `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#3b8296" stroke-width="${w + 1.2}" stroke-linejoin="round" opacity=".0"/>`,
    )
    .join('') +
  `<path d="${d}" fill="#f1e3b8" stroke="#2b6679" stroke-width="2" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#c9a867" stroke-width="7" opacity=".35" stroke-linejoin="round"/>`
const palm = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#6d7a45" stroke-width="2" stroke-linecap="round"><path d="M0 0q3-10 0-18M0-18q-8-5-12 2M0-18q8-5 12 2M0-18q-5-9-11-7M0-18q5-9 11-7" /></g>`
const hill = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="#8d7340" fill="#e2cc93" stroke-width="1.6" stroke-linejoin="round"><path d="M-16 0 0-22 16 0Z"/><path d="M0-22 4-8-2-3 3 0" fill="none"/></g>`
const wave = (x, y, s = 1) => `<path d="M${n(x)} ${n(y)}q${5 * s}-6 ${10 * s} 0t${10 * s} 0 ${10 * s} 0" />`
const rose = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><circle r="60" fill="#eef8f4" opacity=".75"/><circle r="60" fill="none" stroke="#1d5670" stroke-width="1.6"/><circle r="55" fill="none" stroke="#1d5670" stroke-width="4" stroke-dasharray="1 3.8"/><circle r="38" fill="none" stroke="#1d5670" stroke-width=".9"/>${each(4, (i) => `<path transform="rotate(${45 + i * 90})" d="M0-46 7-9 0 0Z" fill="#7fb6c2" stroke="#1d5670" stroke-width=".8"/><path transform="rotate(${45 + i * 90})" d="M0-46-7-9 0 0Z" fill="#eef8f4" stroke="#1d5670" stroke-width=".8"/>`)}${each(4, (i) => `<path transform="rotate(${i * 90})" d="M0-76 10-12 0 0Z" fill="${i ? '#1d5670' : '#c2482f'}" stroke="#1d5670" stroke-width=".8"/><path transform="rotate(${i * 90})" d="M0-76-10-12 0 0Z" fill="#fdfdf4" stroke="#1d5670" stroke-width=".8"/>`)}<circle r="6" fill="#f3d27c" stroke="#1d5670"/></g>`
const ship = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0H32L22 15H-20Z" fill="#7d4a2a" stroke="#1d3f50" stroke-width="1.6"/><path d="M0 0V-48M-16 0V-34M17 0V-36" stroke="#1d3f50" stroke-width="2"/><path d="M-1-46C16-38 17-20 13-12H-9C-3-22-3-36-1-46ZM-17-32c12 5 13 15 10 22H-23c4-7 6-14 6-22ZM18-34c11 5 12 16 9 24H13c4-8 5-16 5-24Z" fill="#fffdf2" stroke="#1d3f50" stroke-width="1.2"/><path d="M0-48l12-4-12-4Z" fill="#c2482f"/></g>`
const west = 'M-60 380C10 372 44 402 40 438 36 470 74 486 62 520 52 552 12 548 4 580-6 612-60 606-60 606Z'
const east =
  'M660 120C600 116 560 142 556 176 552 206 522 214 528 246 534 274 578 268 588 292 598 316 660 312 660 312Z'
const south = 'M380 800C384 742 430 716 474 714 520 712 536 690 570 690 610 690 660 680 660 680V800Z'
export function verso(current) {
  const r = random(5)
  const course = 'M262 134C150 150 112 226 112 316S184 398 184 474 120 548 120 632 196 730 330 744'
  return (
    `<g>${coast(west)}${coast(east)}${coast(south)}</g>
    ${hill(8, 470, 1.1)}${hill(28, 508, 0.8)}${palm(20, 560, 1)}${hill(585, 200, 1.2)}${palm(562, 232, 1)}${palm(580, 268, 0.8)}${hill(540, 738, 1.1)}${palm(500, 738, 1)}
    <g fill="none" stroke="#4e93a5" stroke-width="1.3" stroke-linecap="round" opacity=".75">${scatter(
      r,
      24,
      blocks,
      [50, 50, 520, 700],
    )
      .map(([x, y]) => wave(x, y, r(0.6, 0.95)))
      .join('')}</g>
    <g font-family="Marcellus" font-size="11" fill="#2f7388" opacity=".75">${scatter(
      r,
      16,
      blocks,
      [50, 60, 540, 700],
    )
      .map(([x, y]) => `<text x="${n(x + 20)}" y="${n(y + 20)}">${Math.round(r(3, 88))}</text>`)
      .join('')}</g>
    <path d="${course}" fill="none" stroke="#fdfdf4" stroke-width="5" opacity=".7"/><path d="${course}" fill="none" stroke="#c2482f" stroke-width="2.6" stroke-dasharray="9 7" stroke-linecap="round"/>
    ${buoys
      .map(([x, y], i) => {
        const R = 46.5
        return (
          `<circle cx="${x}" cy="${y}" r="${R * 1.02}" fill="#f3fbf8"/>` +
          (i === current
            ? `<circle cx="${x}" cy="${y}" r="${R * 1.1}" fill="none" stroke="#c2482f" stroke-width="3.4"/><circle cx="${x}" cy="${y}" r="${R * 1.2}" fill="none" stroke="#c2482f" stroke-width="1.2"/>`
            : `<circle cx="${x}" cy="${y}" r="${R * 1.04}" fill="none" stroke="#1d5670" stroke-width="1.4"/>`)
        )
      })
      .join('')}${ship(470, 590, 0.9)}` + frame
  )
}
export function recto() {
  const r = random(31),
    cx = 494,
    cy = 104
  return (
    `<g fill="none"><path d="${blob(random(3), 300, 300, 292, 228, 0.07)}" fill="#c3e4e8"/><path d="${blob(random(3), 300, 300, 246, 188, 0.07)}" fill="#aed9e0"/><path d="${blob(random(3), 300, 302, 200, 146, 0.07)}" fill="#97cdd7"/></g>
    <g stroke="#2f7388" stroke-width=".7" opacity=".4">${each(32, (i) => {
      const a = (i * Math.PI) / 16
      return `<path d="M${cx} ${cy}L${n(cx + 900 * Math.cos(a))} ${n(cy + 900 * Math.sin(a))}"/>`
    })}</g>
    <g fill="none" stroke="#4e93a5" stroke-width="1.3" stroke-linecap="round" opacity=".7">${[
      [70, 520],
      [505, 505],
      [450, 535],
      [90, 590],
      [520, 600],
      [66, 668],
      [500, 690],
      [118, 700],
    ]
      .map(([x, y]) => wave(x, y, 0.9))
      .join('')}</g>
    ${rose(cx, cy, 0.86)}${ship(92, 96, 0.8)}<path d="M120 122C190 160 160 220 210 246" fill="none" stroke="#c2482f" stroke-width="2.4" stroke-dasharray="8 7" stroke-linecap="round"/>` +
    frame
  )
}

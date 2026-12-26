// Hard: a crystal, measured. White ink on blue, every island on its own cut stone.
import { each, n } from './kit.mjs'

export const paper = 'radial-gradient(ellipse at 50% 30%, #3a5fc8, #2443a4 52%, #16277a)'
const blocks = [
  [38, 258, 436, 118],
  [126, 412, 436, 118],
  [38, 566, 436, 118],
]
export const places = blocks.map((box) => {
  const [x, y] = box
  return { box, medal: [x + 81.2, y + 59, 48.4], text: [x + 150, y + 59, 272] }
})
const W = '#dbe8ff'
const grid = `<path d="${each(39, (i) => `M${(i + 1) * 15} 0V750`)}${each(49, (i) => `M0 ${(i + 1) * 15}H600`)}" stroke="#fff" stroke-width=".5" opacity=".09"/><path d="${each(7, (i) => `M${(i + 1) * 75} 0V750`)}${each(9, (i) => `M0 ${(i + 1) * 75}H600`)}" stroke="#fff" stroke-width=".7" opacity=".17"/>`
const corner = (x, y, a) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-12 14H30M14-12V30" /><circle cx="14" cy="14" r="6"/></g>`
const frame = `<g fill="none" stroke="${W}" stroke-width="1.1"><rect x="18" y="18" width="564" height="714" opacity=".85"/><g stroke-width=".9">${corner(4, 4, 0)}${corner(596, 4, 90)}${corner(596, 746, 180)}${corner(4, 746, 270)}</g></g>`
// A six-sided prism with a pointed head, leaning by an angle.
const crystal = (x, y, w, h, a, tone = 1) => {
  const t = w * 0.95,
    l = -w / 2,
    m1 = -w * 0.16,
    m2 = w * 0.24,
    r = w / 2,
    tip = w * 0.06
  const face = (p, o) =>
    `<path d="M${p.map((q) => q.map(n).join(' ')).join('L')}Z" fill="#cfe0ff" fill-opacity="${o * tone}"/>`
  return `<g transform="translate(${x} ${y}) rotate(${a})" stroke="${W}" stroke-width="1.2" stroke-linejoin="round"><path d="M${n(l)} 0L${n(l)} ${n(-h + t * 0.42)}L${n(tip)} ${n(-h)}L${n(r)} ${n(-h + t * 0.3)}L${n(r)} 0Z" fill="#1d3590"/>${face(
    [
      [l, 0],
      [l, -h + t * 0.42],
      [m1, -h + t * 0.62],
      [m1, 0],
    ],
    0.16,
  )}${face(
    [
      [m1, 0],
      [m1, -h + t * 0.62],
      [m2, -h + t * 0.56],
      [m2, 0],
    ],
    0.4,
  )}${face(
    [
      [m2, 0],
      [m2, -h + t * 0.56],
      [r, -h + t * 0.3],
      [r, 0],
    ],
    0.08,
  )}${face(
    [
      [l, -h + t * 0.42],
      [tip, -h],
      [m1, -h + t * 0.62],
    ],
    0.3,
  )}${face(
    [
      [m1, -h + t * 0.62],
      [tip, -h],
      [m2, -h + t * 0.56],
    ],
    0.62,
  )}${face(
    [
      [m2, -h + t * 0.56],
      [tip, -h],
      [r, -h + t * 0.3],
    ],
    0.14,
  )}
    <path d="${each(Math.floor((h - t) / 11), (i) => `M${n(m2 + 2)} ${n(-8 - i * 11)}L${n(r - 1)} ${n(-16 - i * 11)}`)}" stroke-width=".6" opacity=".7"/></g>`
}
// An emerald cut from above: the outer edge, the table, and the facets between.
const stone = ([x, y, w, h], lit) => {
  const oct = (d, c) => [
    [x + d + c, y + d],
    [x + w - d - c, y + d],
    [x + w - d, y + d + c],
    [x + w - d, y + h - d - c],
    [x + w - d - c, y + h - d],
    [x + d + c, y + h - d],
    [x + d, y + h - d - c],
    [x + d, y + d + c],
  ]
  const a = oct(0, 26),
    b = oct(11, 21),
    p = (q) => 'M' + q.map((v) => v.join(' ')).join('L') + 'Z'
  const tones = lit
    ? ['#ffffff', '#f3f8ff', '#cfdffb', '#b9cef5', '#a9c1ef', '#c3d5f7', '#e2ecff', '#fbfdff']
    : ['#6f93ea', '#5a80de', '#4166c8', '#3353b0', '#2d4aa4', '#3a5dbf', '#4f75d6', '#6388e4']
  return (
    `<g stroke="${lit ? '#fff' : W}" stroke-width="1.1" stroke-linejoin="round">${a.map((q, i) => `<path d="${p([q, a[(i + 1) % 8], b[(i + 1) % 8], b[i]])}" fill="${tones[i]}" fill-opacity="${lit ? 1 : 0.75}"/>`).join('')}<path d="${p(b)}" fill="${lit ? '#eef4ff' : '#294aa8'}" fill-opacity="${lit ? 1 : 0.86}"/></g>` +
    (lit
      ? `<path d="M${x + w - 120} ${y + 11}L${x + w - 168} ${y + h - 11}H${x + w - 190}L${x + w - 142} ${y + 11}ZM${x + w - 104} ${y + 11}L${x + w - 152} ${y + h - 11}H${x + w - 158}L${x + w - 110} ${y + 11}Z" fill="#fff" opacity=".9"/>`
      : '')
  )
}
const measure = (x1, y1, x2, y2) => {
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI,
    l = Math.hypot(x2 - x1, y2 - y1)
  return `<g transform="translate(${x1} ${y1}) rotate(${a})" stroke="${W}" stroke-width=".9" opacity=".85"><path d="M0 0H${n(l)}M0-8V8M${n(l)}-8V8"/><path d="M0 0 11-3.4V3.4ZM${n(l)} 0l-11-3.4v6.8Z" fill="${W}" stroke="none"/></g>`
}
export function verso(current) {
  return (
    grid +
    `<g opacity=".9">${crystal(548, 760, 62, 190, 9)}${crystal(586, 770, 54, 128, 24)}${crystal(502, 764, 44, 112, -8)}</g>
    <g fill="none" stroke="${W}" stroke-width=".9"><circle cx="300" cy="96" r="84" opacity=".55" stroke-dasharray="10 5 2 5"/><path d="M300 0V40M168 96H222M378 96H432" opacity=".6"/><path d="M96 120 206 96M504 120 394 96" opacity=".35"/></g>` +
    blocks.map((q, i) => stone(q, i === current)).join('') +
    measure(504, 258, 504, 376) +
    measure(96, 412, 96, 530) +
    measure(38, 700, 474, 700) +
    `<path d="M474 684V712M38 684V712M474 258H514M474 376H514M126 412H86M126 530H86" stroke="${W}" stroke-width=".7" opacity=".6"/>` +
    frame
  )
}
export function recto() {
  const cx = 300,
    cy = 296
  return (
    grid +
    `<g fill="none" stroke="${W}"><circle cx="${cx}" cy="${cy}" r="252" stroke-width="1.1" opacity=".75"/><circle cx="${cx}" cy="${cy}" r="244" stroke-width="7" stroke-dasharray="1 12.2" opacity=".6"/><circle cx="${cx}" cy="${cy}" r="186" stroke-width=".9" stroke-dasharray="14 5 2 5" opacity=".6"/>
    ${each(8, (i) => {
      const a = (i * Math.PI) / 4 + Math.PI / 8,
        b = a + Math.PI / 4,
        c = a + (3 * Math.PI) / 4
      const p = (t, R) => `${n(cx + R * Math.cos(t))} ${n(cy + R * Math.sin(t))}`
      return `<path d="M${p(a, 252)}L${p(b, 252)}" stroke-width="1.2" opacity=".8"/><path d="M${p(a, 252)}L${p(c, 252)}" stroke-width=".7" opacity=".34"/>`
    })}
    <path d="M${cx} 30V560M34 ${cy}H566" stroke-width=".8" stroke-dasharray="18 5 3 5" opacity=".5"/></g>` +
    `<circle cx="${cx}" cy="${cy}" r="180" fill="#7fa4f5" opacity=".16"/>` +
    `<g opacity=".95">${crystal(560, 742, 50, 140, 7)}${crystal(588, 746, 40, 92, 22)}${crystal(38, 744, 46, 122, -8)}${crystal(12, 746, 38, 84, -24)}</g>` +
    frame
  )
}

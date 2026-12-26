// Very hard: a heavy banner. The islands are three woven bands between rows of pattern, held by gold thread.
import { each, n } from './kit.mjs'

export const paper =
  'repeating-linear-gradient(0deg, #0000 0 2px, #00000024 2px 3px), repeating-linear-gradient(90deg, #ffffff0a 0 1px, #0000 1px 3px), radial-gradient(ellipse at 50% 35%, #7b3a92, #572669 60%, #3b1750)'
const blocks = [
  [52, 266, 496, 112],
  [52, 404, 496, 112],
  [52, 542, 496, 112],
]
const discs = blocks.map(([x, y]) => [x + 75.7, y + 56])
export const places = blocks.map(([, y, , h], i) => ({
  box: [40, y, 520, h],
  medal: [...discs[i], 43.7],
  text: [193.6, discs[i][1], 340],
}))
const gold = '#e9ba5e',
  pale = '#ffe3a3',
  dark = '#2f1040'
const defs = `<defs>
  <pattern id="weave4" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H2V2H0ZM2 2H4V4H2Z" fill="#000" opacity=".13"/><path d="M2 0H4V2H2ZM0 2H2V4H0Z" fill="#fff" opacity=".07"/></pattern>
  <pattern id="satin" width="5" height="16" patternUnits="userSpaceOnUse" patternTransform="skewX(-22)"><rect width="5" height="16" fill="${gold}"/><path d="M0 0V16" stroke="#a86f26" stroke-width="1.6"/><path d="M2.6 0V16" stroke="${pale}" stroke-width="1"/></pattern>
  <filter id="raise4" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.1" flood-color="#1b0526" flood-opacity=".75"/></filter></defs>`
const stitch = (d, c = pale, w = 2.2) =>
  `<path d="${d}" fill="none" stroke="${dark}" stroke-width="${w + 1.4}" stroke-dasharray="8 5" transform="translate(.6 1.2)" opacity=".6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="8 5" stroke-linecap="round"/>`
const box = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`
const frame =
  `<g filter="url(#raise4)"><path fill-rule="evenodd" d="${box(14, 14, 572, 722)}${box(27, 27, 546, 696)}" fill="url(#satin)"/></g>` +
  stitch(box(35, 35, 530, 680), '#d79be0', 1.6)
// Rows of pattern, counted in threads like real weaving.
const row = (y, kind) => {
  const u = 520 / 20
  const cell = [
    (x) =>
      `<path d="M${x + 13} ${y + 3}l10 10-10 10-10-10Z" fill="${gold}"/><path d="M${x + 13} ${y + 8}l5 5-5 5-5-5Z" fill="#8d2f6d"/>`,
    (x, i) =>
      `<path d="M${x} ${y + (i % 2 ? 4 : 22)}L${x + 26} ${y + (i % 2 ? 22 : 4)}" stroke="${i % 2 ? gold : '#f08fb0'}" stroke-width="4.5"/>`,
    (x) =>
      `<path d="M${x + 4} ${y + 5}q1 15 9 15t9-15q0 9-9 9t-9-9Z" fill="${gold}"/><circle cx="${x + 13}" cy="${y + 7}" r="2.6" fill="#f08fb0"/>`,
    (x, i) =>
      `<path d="M${x + 2} ${y + 22}V${y + 14}h6V${y + 9}h10v5h6v8" fill="none" stroke="${i % 2 ? gold : '#f08fb0'}" stroke-width="3.4"/>`,
  ][kind]
  return (
    `<rect x="40" y="${y}" width="520" height="26" fill="#35124a"/><path d="M40 ${y}H560M40 ${y + 26}H560" stroke="${gold}" stroke-width="2"/>` +
    each(20, (i) => cell(40 + i * u, i))
  )
}
const band = ([x, y, w, h], c, lit) =>
  `<rect x="40" y="${y}" width="520" height="${h}" fill="${lit ? '#eec275' : c}"/><rect x="40" y="${y}" width="520" height="${h}" fill="url(#weave4)"/>` +
  (lit ? stitch(box(48, y + 8, 504, h - 16), '#8d2f6d', 2) : '')
// A stitched star: eight satin points around a knot.
const star = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" filter="url(#raise4)">${each(8, (i) => `<path transform="rotate(${i * 45})" d="M0-6L7-14 0-${i % 2 ? 26 : 40}-7-14Z" fill="${i % 2 ? '#f08fb0' : 'url(#satin)'}" stroke="${dark}" stroke-width=".8"/>`)}<circle r="5.5" fill="#8d2f6d" stroke="${pale}" stroke-width="1.6"/></g>`
const fringe = `<g>${each(52, (i) => `<path d="M${41 + i * 10} 683q${(i % 3) - 1} 10 ${((i * 7) % 5) - 2} ${19 + ((i * 5) % 6)}" stroke="${i % 4 ? gold : '#f08fb0'}" stroke-width="3" fill="none" stroke-linecap="round"/>`)}</g>`
export function verso(current) {
  return (
    defs +
    row(240, 0) +
    band(blocks[0], '#7d3b93', current === 0) +
    row(378, 1) +
    band(blocks[1], '#5b2f8c', current === 1) +
    row(516, 2) +
    band(blocks[2], '#84356f', current === 2) +
    row(654, 3) +
    fringe +
    blocks
      .map((_, i) => {
        const [x, y] = discs[i],
          R = 48.5
        return (
          `<circle cx="${x}" cy="${y}" r="${R * 0.98}" fill="${i === current ? '#7d3b93' : '#3d1752'}"/>` +
          stitch(
            `M${x - R * 0.98} ${y}a${R * 0.98} ${R * 0.98} 0 1 0 ${R * 1.96} 0a${R * 0.98} ${R * 0.98} 0 1 0 ${-R * 1.96} 0`,
            i === current ? '#fff1cc' : gold,
            2,
          )
        )
      })
      .join('') +
    star(112, 122, 1.05) +
    star(488, 122, 1.05) +
    `<g filter="url(#raise4)" font-family="Marcellus" font-size="53" text-anchor="middle"><text x="300" y="193" fill="url(#satin)" stroke="#7b4a17" stroke-width="1">Very hard</text></g>` +
    frame
  )
}
export function recto() {
  const cx = 300,
    cy = 292
  const ring = (R, len, w, colours, count) =>
    each(count, (i) => {
      const a = (i / count) * 2 * Math.PI
      return `<path d="M${n(cx + R * Math.cos(a))} ${n(cy + R * Math.sin(a))}L${n(cx + (R + len) * Math.cos(a + 0.035))} ${n(cy + (R + len) * Math.sin(a + 0.035))}" stroke="${colours[Math.floor((i / count) * 48) % colours.length]}" stroke-width="${w}" stroke-linecap="round"/>`
    })
  return (
    defs +
    `<circle cx="${cx}" cy="${cy}" r="236" fill="#a45cb8" opacity=".35"/><circle cx="${cx}" cy="${cy}" r="236" fill="url(#weave4)"/>
    <g filter="url(#raise4)">${ring(230, 20, 3.6, [gold, '#d99a3f'], 330)}</g>` +
    stitch(`M${cx - 222} ${cy}a222 222 0 1 0 444 0a222 222 0 1 0-444 0`, '#f08fb0', 2) +
    each(24, (i) => {
      const a = (i * Math.PI) / 12
      const x = cx + 262 * Math.cos(a),
        y = cy + 262 * Math.sin(a)
      return y > 40 && y < 515 && x > 45 && x < 555
        ? `<path transform="translate(${n(x)} ${n(y)}) rotate(${i * 15 + 45})" d="M-5-5H5V5H-5Z" fill="#f08fb0"/>`
        : ''
    }) +
    star(92, 664, 0.95) +
    star(508, 664, 0.95) +
    frame
  )
}

// Extreme: a woodcut. Two inks, hard edges, and a sun that is too close.
import { each, n, random } from './kit.mjs'

export const paper = 'radial-gradient(ellipse at 45% 35%, #f8ead0, #f0dcb8 70%, #dfc493)'
const blocks = [
  [44, 276, 512, 118],
  [44, 414, 512, 118],
  [44, 552, 512, 118],
]
const discs = blocks.map(([x, y]) => [x + 76.3, y + 59])
export const places = blocks.map((box, i) => ({
  box,
  medal: [...discs[i], 47.4],
  text: [189, discs[i][1], 290],
}))
const red = '#c5341f',
  black = '#231510',
  cream = '#f8ead0'
const defs = `<defs><filter id="ink" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="5.5" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".5 .06" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 6.5"/><feComposite in="s" operator="in"/></filter><filter id="cut" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="6" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="5.5"/></filter></defs>`
const rays = (cx, cy, r0, r1, count, share, colour, r = null) =>
  `<path fill="${colour}" d="${each(count, (i) => {
    const a = (i / count) * 2 * Math.PI,
      w = (Math.PI / count) * share,
      R = r ? r1 * r(0.86, 1.05) : r1
    return `M${n(cx + r0 * Math.cos(a - w * 0.55))} ${n(cy + r0 * Math.sin(a - w * 0.55))}L${n(cx + R * Math.cos(a - w))} ${n(cy + R * Math.sin(a - w))}L${n(cx + R * Math.cos(a + w))} ${n(cy + R * Math.sin(a + w))}L${n(cx + r0 * Math.cos(a + w * 0.55))} ${n(cy + r0 * Math.sin(a + w * 0.55))}Z`
  })}"/>`
// Cuts of the gouge: slim wedges that taper to nothing.
const cuts = (r, x, y, w, h, count, colour, way = 1) =>
  `<path fill="${colour}" d="${each(count, (i) => {
    const yy = y + ((i + 0.5) / count) * h,
      l = w * r(0.35, 1),
      t = (h / count) * 0.32
    return `M${n(x)} ${n(yy - t)}L${n(x + way * l)} ${n(yy + r(-1, 1))}L${n(x)} ${n(yy + t)}Z`
  })}"/>`
const frame = `<path fill="${black}" fill-rule="evenodd" d="M14 14H586V736H14ZM25 25V725H575V25Z"/>`
const peaks = (d, r, lines) =>
  `<path d="${d}" fill="${black}"/>` +
  lines
    .map(
      ([x, y, w, h, c]) =>
        `<path stroke="${cream}" stroke-width="0" fill="${cream}" d="${each(c, (i) => {
          const t = i / c
          return `M${n(x + w * t)} ${n(y + h * t)}l${n(r(8, 26))} ${n(r(26, 52))}l-5-1Z`
        })}"/>`,
    )
    .join('')
export function verso(current) {
  const r = random(11)
  const block = ([x, y, w, h], i) => {
    const c = i === current ? red : black
    return (
      `<path d="M${x} ${y + 3}L${x + w - 4} ${y}L${x + w} ${y + h - 5}L${x + 5} ${y + h}Z" fill="${c}"/>` +
      cuts(r, x + w - 1, y + 5, 74, h - 12, 12, cream, -1) +
      cuts(r, x + 2, y + 8, 16, h - 16, 9, cream) +
      (i === current ? '' : '')
    )
  }
  return (
    defs +
    `<g filter="url(#ink)"><path d="M14 14H586V252H14Z" fill="${black}"/>${rays(300, 100, 74, 420, 34, 0.86, red, null)}<circle cx="300" cy="100" r="78" fill="${red}"/><circle cx="300" cy="100" r="71" fill="none" stroke="${cream}" stroke-width="3"/>
    <path d="M14 252H586V736H14Z" fill="${cream}"/>
    <path fill="${red}" d="M25 725V704${each(22, (i) => `L${25 + i * 25 + 12} ${n(690 + (i % 3) * 5)}L${25 + (i + 1) * 25} ${n(712 - (i % 2) * 5)}`)}V725Z"/>${frame}</g><g filter="url(#cut)"><path d="M112 164C190 154 410 154 488 164L480 250C400 242 200 242 120 250Z" fill="${black}"/>${blocks.map(block).join('')}${discs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="51.5" fill="${cream}"/>`).join('')}</g>`
  )
}
export function recto() {
  const r = random(17)
  return (
    defs +
    `<g filter="url(#ink)">${rays(300, 300, 150, 560, 40, 0.74, red, null)}<path d="M14 556C110 540 200 566 300 560S500 540 586 556V736H14Z" fill="${cream}"/><circle cx="300" cy="300" r="222" fill="${cream}"/><circle cx="300" cy="300" r="222" fill="none" stroke="${black}" stroke-width="5"/><circle cx="300" cy="300" r="211" fill="none" stroke="${red}" stroke-width="2.4"/>
    ${peaks('M14 736V596L36 548 56 596 70 648 92 634 118 676 134 664 170 736Z', r, [
      [37, 562, 14, 50, 5],
      [92, 644, 20, 40, 4],
    ])}${peaks('M586 736V590L566 540 546 594 532 652 508 632 482 678 466 662 428 736Z', r, [
      [565, 554, 10, 50, 5],
      [507, 644, 20, 40, 4],
    ])}${frame}</g>`
  )
}

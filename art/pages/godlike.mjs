// Godlike: two shrines cut into jade and lined with gold.
import { each, n } from './kit.mjs'

export const paper = 'radial-gradient(ellipse at 50% 20%, #0f7a63, #075243 48%, #033227)'
const niches = [
  [42, 262, 246, 414],
  [312, 262, 246, 414],
]
export const places = niches.map((box) => {
  const [x, y, w] = box
  return { box, medal: [x + w / 2, y + 174, 68], text: [x + 22, y + 322.5, w - 44], side: 'center' }
})
const defs = `<defs><linearGradient id="gold9" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".35" stop-color="#e2b75c"/><stop offset=".6" stop-color="#a87527"/><stop offset="1" stop-color="#f3d68c"/></linearGradient><linearGradient id="deep9" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c5c4a"/><stop offset="1" stop-color="#02231b"/></linearGradient><radialGradient id="light9" cx=".5" cy=".36" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#d5f8e3"/><stop offset="1" stop-color="#7fd6ae"/></radialGradient>
  <radialGradient id="halo9"><stop offset="0" stop-color="#d6fbe6"/><stop offset=".55" stop-color="#6fd0a8"/><stop offset="1" stop-color="#1c8568"/></radialGradient>
  <filter id="jade" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".006 .011" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 .62 0 0 0 0 .95 0 0 0 0 .8 -5 0 0 0 .75"/></filter><filter id="soft9" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/></filter><filter id="cast9" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#001a13" flood-opacity=".7"/></filter></defs>`
const marble = `<rect width="600" height="750" filter="url(#jade)" opacity=".3"/>`
const gold = 'url(#gold9)'
const rays = (cx, cy, r0, list, count, w) =>
  `<path fill="${gold}" d="${each(count, (i) => {
    const a = (i / count) * 2 * Math.PI - Math.PI / 2,
      R = list[i % list.length],
      p = (t, q) => `${n(cx + q * Math.cos(t))} ${n(cy + q * Math.sin(t))}`
    return `M${p(a - w, r0)}L${p(a, R)}L${p(a + w, r0)}Z`
  })}"/>`
// An ogee arch: straight sides, then two curves that meet in a point.
const arch = (x, y, w, h, d = 0) => {
  const l = x + d,
    r = x + w - d,
    b = y + h - d,
    s = y + w * 0.56,
    m = x + w / 2,
    t = y + d * 1.5
  return `M${l} ${b}V${n(s)}C${l} ${n(s - w * 0.3)} ${n(m - w * 0.12)} ${n(t + w * 0.2)} ${m} ${n(t)}C${n(m + w * 0.12)} ${n(t + w * 0.2)} ${r} ${n(s - w * 0.3)} ${r} ${n(s)}V${b}Z`
}
// A cloud of the old kind: one curl, and a tail of small scallops.
const cloud = (x, y, s, f = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s * f} ${s})" fill="#0a5a49" stroke="${gold}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M-66 24C-80 24-82 6-66 4-66-10-44-16-36-4-32-26 4-30 10-8 20-20 42-14 40 2 54-2 64 10 56 18 72 18 84 22 96 24Z"/><path d="M-14 24C-30 20-30-2-13-3-1-3 2 13-9 14-16 14-17 5-11 5M28 24C18 20 19 6 29 6 37 7 37 17 30 16M-54 24C-60 18-54 10-48 13" fill="none"/></g>`
const edge = `<g fill="none" stroke="${gold}"><path d="M16 16H584V734H16Z" stroke-width="3.4"/><path d="M26 44V26H44M556 26H574V44M574 706V724H556M44 724H26V706" stroke-width="2"/><path d="M52 24H548M52 726H548M24 52V698M576 52V698" stroke-width="1.1"/></g>`
const niche = (x, y, w, h, lit) =>
  `<g filter="url(#cast9)"><path d="${arch(x, y, w, h)}" fill="${gold}"/></g><path d="${arch(x, y, w, h, 6)}" fill="#033026"/><path d="${arch(x, y, w, h, 9)}" fill="url(#${lit ? 'light9' : 'deep9'})"/>` +
  `<clipPath id="n9${x}"><path d="${arch(x, y, w, h, 9)}"/></clipPath><g clip-path="url(#n9${x})"><path fill="${lit ? '#fff' : '#3fb08c'}" opacity="${lit ? 0.75 : 0.16}" d="${each(
    24,
    (i) => {
      const a = (i / 24) * 2 * Math.PI,
        c = [x + w / 2, y + 174]
      return `M${c}L${n(c[0] + 420 * Math.cos(a - 0.06))} ${n(c[1] + 420 * Math.sin(a - 0.06))}L${n(c[0] + 420 * Math.cos(a + 0.06))} ${n(c[1] + 420 * Math.sin(a + 0.06))}Z`
    },
  )}"/></g><path d="${arch(x, y, w, h, 15)}" fill="none" stroke="${gold}" stroke-width="1.4"/>` +
  `<circle cx="${x + w / 2}" cy="${y + 174}" r="80" fill="${lit ? '#f7fff6' : '#04392d'}" stroke="${gold}" stroke-width="3"/>` +
  each(36, (i) => {
    const a = (i * Math.PI) / 18
    return `<circle cx="${n(x + w / 2 + 87 * Math.cos(a))}" cy="${n(y + 174 + 87 * Math.sin(a))}" r="1.9" fill="${gold}"/>`
  }) +
  `<path d="M${x - 5} ${y + h}h${w + 10}v9h${-w - 10}ZM${x - 10} ${y + h + 9}h${w + 20}v10h${-w - 20}Z" fill="${gold}" stroke="#5f4212" stroke-width=".8"/>`
const N = [
  [42, 262, 246, 414],
  [312, 262, 246, 414],
]
export function verso(current) {
  return (
    defs +
    marble +
    `<circle cx="300" cy="96" r="120" fill="#8ff0c6" opacity=".28" filter="url(#soft9)"/>` +
    rays(300, 96, 76, [132, 100, 114, 100], 48, 0.028) +
    `<circle cx="300" cy="96" r="76" fill="#0b6552" stroke="${gold}" stroke-width="3.4"/><circle cx="300" cy="96" r="69" fill="none" stroke="${gold}" stroke-width="1.2"/>` +
    `<path d="M118 158Q300 136 482 158L470 244Q300 226 130 244Z" fill="#064a3c" opacity=".78" filter="url(#soft9)"/>` +
    cloud(92, 150, 0.85) +
    cloud(508, 150, 0.85, -1) +
    N.map((q, i) => niche(...q, i === current)).join('') +
    `<text x="300" y="193" text-anchor="middle" font-family="Marcellus" font-size="55" fill="${gold}" stroke="#7a5418" stroke-width=".6">Godlike</text>` +
    edge
  )
}
export function recto() {
  const cx = 300,
    cy = 290
  return (
    defs +
    marble +
    `<circle cx="${cx}" cy="${cy}" r="290" fill="#8ff0c6" opacity=".25" filter="url(#soft9)"/>` +
    rays(cx, cy, 214, [272, 236, 252, 236], 96, 0.0135) +
    `<circle cx="${cx}" cy="${cy}" r="215" fill="${gold}"/><circle cx="${cx}" cy="${cy}" r="209" fill="#04392d"/><circle cx="${cx}" cy="${cy}" r="204" fill="url(#halo9)"/><g opacity=".5"><path fill="#fff" opacity=".55" d="${each(
      32,
      (i) => {
        const a = (i / 32) * 2 * Math.PI
        return `M${cx} ${cy}L${n(cx + 203 * Math.cos(a - 0.045))} ${n(cy + 203 * Math.sin(a - 0.045))}L${n(cx + 203 * Math.cos(a + 0.045))} ${n(cy + 203 * Math.sin(a + 0.045))}Z`
      },
    )}"/></g><circle cx="${cx}" cy="${cy}" r="196" fill="none" stroke="${gold}" stroke-width="1.4"/>` +
    cloud(98, 506, 1.05) +
    cloud(502, 506, 1.05, -1) +
    cloud(86, 704, 0.9) +
    cloud(514, 704, 0.9, -1) +
    edge
  )
}

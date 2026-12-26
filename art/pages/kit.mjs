// Drawing helpers shared by the pages of the book. A page is 600 wide and 750 high.

// The same seed always draws the same page.
export function random(seed) {
  let s = seed * 9301 + 49297
  return (a = 0, b = 1) => {
    s = (s * 1103515245 + 12345) % 2147483648
    return a + (s / 2147483648) * (b - a)
  }
}
export const n = (x) => +x.toFixed(1)
export const each = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
export const path = (start, curves) => 'M' + start + curves.map((c) => 'C' + c.join(' ')).join('')

// Points and directions along cubic curves given as [x, y], [[control, control, end], …].
export function along(start, curves, count) {
  const points = []
  let from = start
  for (const [c1, c2, to] of curves) {
    for (let i = 0; i < count; i++) {
      const t = i / count,
        u = 1 - t
      const [x, y] = [0, 1].map(
        (k) => u ** 3 * from[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * to[k],
      )
      const [dx, dy] = [0, 1].map(
        (k) => 3 * u * u * (c1[k] - from[k]) + 6 * u * t * (c2[k] - c1[k]) + 3 * t * t * (to[k] - c2[k]),
      )
      points.push({ x, y, a: (Math.atan2(dy, dx) * 180) / Math.PI })
    }
    from = to
  }
  return points
}

// A closed, softly irregular outline around a centre.
export function blob(r, cx, cy, rx, ry, rough = 0.12, count = 12) {
  const p = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 2 * Math.PI,
      k = 1 + r(-rough, rough)
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]
  })
  let d = ''
  for (let i = 0; i < count; i++) {
    const [a, b, c, e] = [-1, 0, 1, 2].map((k) => p[(i + k + count) % count])
    if (!i) d += `M${n(b[0])} ${n(b[1])}`
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`
  }
  return d + 'Z'
}

// An open line that trembles.
export function shaky(r, points, step, amount) {
  const out = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1],
      [x1, y1] = points[i],
      l = Math.hypot(x1 - x0, y1 - y0),
      count = Math.max(1, Math.round(l / step))
    for (let k = 1; k <= count; k++) {
      const t = k / count,
        off = k === count ? 0 : r(-amount, amount)
      out.push([x0 + (x1 - x0) * t - ((y1 - y0) / l) * off, y0 + (y1 - y0) * t + ((x1 - x0) / l) * off])
    }
  }
  return 'M' + out.map((p) => p.map(n).join(' ')).join('L')
}

// Points spread over a page, clear of its title and of everything else there is to read.
export function scatter(r, count, blocks, [x0, y0, x1, y1]) {
  const zones = [
      ...blocks.map(([x, y, w, h]) => [x - 8, y - 4, x + w * 0.86 + 8, y + h + 4]),
      [165, 25, 435, 232],
    ],
    out = []
  for (let t = 0; t < 4000 && out.length < count; t++) {
    const x = r(x0, x1),
      y = r(y0, y1)
    if (zones.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) continue
    if (out.every((p) => Math.hypot(p[0] - x, p[1] - y) >= 44)) out.push([x, y])
  }
  return out
}

// The impossible bar. Every side of the outline shows two faces, and each face turns
// the next corner. Returns one path for each face, with the outer corners trimmed.
export function impossible(corners, width) {
  const count = corners.length
  const area = corners.reduce((sum, p, i) => {
    const q = corners[(i + 1) % count]
    return sum + p[0] * q[1] - q[0] * p[1]
  }, 0)
  const line = (i, k) => {
    const a = corners[(i + count) % count],
      b = corners[(i + 1 + count) % count],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.sign(area)
    return [
      a[0] - ((b[1] - a[1]) / l) * width * k,
      a[1] + ((b[0] - a[0]) / l) * width * k,
      b[0] - a[0],
      b[1] - a[1],
    ]
  }
  const meet = (i, k, j, m) => {
    const [x, y, dx, dy] = line(i, k),
      [X, Y, DX, DY] = line(j, m),
      t = ((X - x) * DY - (Y - y) * DX) / (dx * DY - dy * DX)
    return [x + dx * t, y + dy * t]
  }
  return corners.map((_, i) => {
    const tip = meet(i, 0, i - 1, 0),
      foot = meet(i, 1, i - 1, 0),
      next = corners[(i + 1) % count],
      t = Math.hypot(foot[0] - tip[0], foot[1] - tip[1]) / Math.hypot(next[0] - tip[0], next[1] - tip[1])
    const face = [
      [tip[0] + (next[0] - tip[0]) * t, tip[1] + (next[1] - tip[1]) * t],
      meet(i, 0, i + 1, 1),
      meet(i + 1, 1, i + 2, 2),
      meet(i + 1, 2, i + 2, 2),
      meet(i + 1, 2, i, 1),
      foot,
    ]
    return 'M' + face.map((p) => p.map(n).join(' ')).join('L') + 'Z'
  })
}

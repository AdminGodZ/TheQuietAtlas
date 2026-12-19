const moduleSize = 0.055
export const pressure = (20 * Math.PI) / 180
export const radius = (teeth: number) => (teeth * moduleSize) / 2
// Generate both involutes from the base circle, with a little backlash and
// 1.25 modules of dedendum. Join the flanks below the base with root relief.
export function contour(teeth: number) {
  const r = radius(teeth),
    base = r * Math.cos(pressure)
  const outer = r + moduleSize,
    root = r - 1.25 * moduleSize
  const points: [number, number][] = []
  const vertex = (angle: number, d: number) => points.push([d * Math.cos(angle), d * Math.sin(angle)])
  const involute = (alpha: number) => Math.tan(alpha) - alpha
  const halfAt = (d: number) =>
    Math.PI / (2 * teeth) - 0.0035 + involute(pressure) - involute(Math.acos(Math.min(1, base / d)))
  for (let i = 0; i < teeth; i++) {
    const a = (2 * Math.PI * i) / teeth
    vertex(a - Math.PI / teeth, root)
    for (const s of [-1, 1]) {
      const relief = halfAt(base) + 0.012
      if (s === -1) vertex(a - relief, root)
      for (let j = 0; j <= 6; j++) {
        const u = s === -1 ? j / 6 : 1 - j / 6
        const d = base + (outer - base) * u
        vertex(a + s * halfAt(d), d)
      }
      if (s === 1) vertex(a + relief, root)
    }
  }
  return points
}

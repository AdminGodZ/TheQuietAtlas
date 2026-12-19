// All wheels share a module and pressure angle. Positions and rotations
// come from the pitch circles, including the half-tooth engagement offset.
const moduleSize = 0.055
export const pressure = (20 * Math.PI) / 180
export const radius = (teeth: number) => (teeth * moduleSize) / 2
const drive = { x: -0.286, y: -0.139, teeth: 24, axis: 0 }
function pinion(angle: number) {
  const teeth = 12,
    d = radius(teeth) + radius(drive.teeth)
  return { x: drive.x + d * Math.cos(angle), y: drive.y + d * Math.sin(angle), teeth, axis: angle }
}
export const train = [drive, pinion(0.352), pinion(1.695)]
export function rotationAt(index: number, turn: number) {
  if (index === 0) return turn
  const { axis, teeth } = train[index]!
  return axis + Math.PI + ((axis - turn) * drive.teeth) / teeth - Math.PI / teeth
}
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

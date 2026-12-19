// All wheels share a module and pressure angle. Positions and rotations
// come from the pitch circles, including the half-tooth engagement offset.
import { radius } from '../../physics/gearing.ts'
export { radius, contour, pressure } from '../../physics/gearing.ts'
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

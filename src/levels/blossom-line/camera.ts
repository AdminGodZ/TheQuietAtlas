import type { Vector3 } from 'three'
import { volume, dome, keepOutside } from '../../world/clearance.ts'

const land = [
  volume(-5.033, 1.498, -0.896, 5.94, 3.681, 4.138),
  volume(5.517, 1.514, 0.014, 6.394, 3.932, 4.184),
  volume(0.209, 3.149, -0.217, 5.79, 0.673, 3.56),
  volume(4.313, 3.541, 2.026, 9.051, 0.467, 1.651),
  volume(6.122, 1.077, 4.023, 5.441, 2.131, 3.717),
  volume(6.852, 5.796, 3.664, 3.611, 1.742, 1.78),
  volume(-4.893, 2.018, -5.606, 4.039, 4.437, 2.849),
  dome(-4.938, 1.22, -7.164, 1.458),
  volume(0.519, 2.61, -6.365, 6.816, 1.267, 1.234),
  volume(-4.804, 0.637, 2.58, 5.031, 1.631, 3.701),
  volume(-4.413, 0.172, 7.056, 4.728, 1.234, 1.443),
]
const tram = [
  volume(-2.391, 5.532, -0.214, 7.384, 3.179, 2.653),
  dome(-5.829, 5.37, -0.236, 1.673),
  dome(1.058, 5.401, -0.218, 1.637),
]
const station = [
  volume(5.776, 4.947, -3.13, 4.316, 3.131, 3.743),
  volume(5.777, 6.511, -3.146, 5.035, 1.677, 4.473),
]
export function cameraClearance() {
  const outside = keepOutside([...land, ...tram, ...station])
  const openCar = keepOutside([
    ...land,
    ...station,
    volume(-2.391, 4.074, -0.22, 9.161, 1.525, 2.536),
  ])
  const openHall = keepOutside([...land, ...tram, volume(5.777, 4.263, -3.13, 4.231, 1.94, 3.771)])
  return (eye: Vector3, target: Vector3, view: string) => {
    const check = view === 'station' ? openHall : view === 'tram' ? openCar : outside
    check(eye, target)
    // The mill projects beyond the old river bank. Ease outward around
    // the back of the island only when orbiting at overview distance.
    const range = eye.distanceTo(target)
    if (range > 23) {
      const back = Math.max(0, (target.z - eye.z) / range)
      const weight = Math.min(1, (range - 23) / 6) * back * back
      eye.lerp(target, -0.131 * weight)
    }
  }
}

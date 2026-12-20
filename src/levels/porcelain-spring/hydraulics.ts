import { g } from '../../world/motion.ts'
import site from './layout.json' with { type: 'json' }
import { Vector3 } from 'three'
const { sin, cos, sqrt, hypot } = Math

export type Fall = {
  lip: Vector3
  direction: Vector3
  width: number
  speed: number
  end: number
  round: boolean
  target: number
}
const channel: Fall[] = site.drops.map(({ source, angle, width, exit, target }) => {
  const { center, rx, rz } = site.baths[source]!
  const lip = new Vector3().fromArray(center)
  lip.x += rx * cos(angle)
  lip.z += rz * sin(angle)
  const direction = new Vector3(cos(angle) / rx, 0, sin(angle) / rz).normalize()
  lip.addScaledVector(direction, 0.317)
  return {
    lip,
    direction,
    width,
    speed: exit,
    end: site.baths[target]?.center[1] ?? 0,
    round: false,
    target,
  }
})
const lip = new Vector3().fromArray(site.kettle.lip)
export const falls: Fall[] = [
  {
    lip: lip.add(new Vector3(-0.166, -0.122, 0.022)),
    direction: new Vector3(-0.994, 0, 0.109).normalize(),
    width: 0.586,
    speed: 1.413,
    end: site.baths[2]!.center[1]!,
    round: true,
    target: 2,
  },
  ...channel,
]
export const flight = (f: Fall) => sqrt((2 * (f.lip.y - f.end)) / g)
// At fixed volume flux, section normal to the velocity decreases as the
// stream accelerates. Use the flight time as the material coordinate so
// small disturbances fall with the sheet instead of sliding down it.
export function drop(f: Fall, time: number) {
  const t = Math.max(0, time),
    down = g * t,
    velocity = hypot(f.speed, down)
  const point = f.lip.clone().addScaledVector(f.direction, time * f.speed)
  point.y -= 0.5 * g * t * t
  const vertical = new Vector3().copy(f.direction).multiplyScalar(down / velocity)
  vertical.y = f.speed / velocity
  const across = new Vector3(f.direction.z, 0, -f.direction.x)
  const squash = f.speed / velocity
  return {
    point,
    vertical,
    across,
    velocity,
    width: f.width * (f.round ? sqrt(squash) : 1),
    depth: f.round ? f.width * sqrt(squash) : 0.146 * squash,
  }
}

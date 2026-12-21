import { Quaternion } from 'three'
import { hydrostatics, floatHull } from '../../physics/water.ts'
import { Tether } from '../../physics/tether.ts'
import { HullOpening, type WaveField } from '../../physics/waves.ts'
import {
  type Physics,
  engine,
  type Position,
  vec,
  yAxis,
  turn,
  rotation,
  position,
  cylinder,
} from '../../physics/world.ts'

type Layout = {
  hull: { at: number[]; yaw: number; sections: number[][] }
  lines: { pin: number[]; hook: number[]; length: number }[]
}
// Use a single watertight envelope. Strips follow the same offsets as
// the lofted planks. The rim includes a contact skin for the outer beads.
export function launch(physics: Physics, lake: WaveField, layout: Layout) {
  const { hull, lines } = layout
  const { mass, probes } = hydrostatics(hull.sections)
  const points: number[] = []
  let half = 0,
    maxBeam = 0
  for (const row of hull.sections) {
    const [z, b, base, rim] = row as [number, number, number, number]
    for (let i = -6; i <= 6; i++)
      points.push((i * b) / 6, base + (rim - base) * Math.abs(i / 6) ** 2.18, z)
    points.push(-b, rim + 0.074, z, b, rim + 0.074, z)
    half = Math.max(half, z)
    maxBeam = Math.max(maxBeam, b)
  }
  const body = physics.body('hull', hull.at as Position, turn(yAxis, hull.yaw), 0.273, 1.353, false)
  const shape = engine.ColliderDesc.roundConvexHull(new Float32Array(points), 0.046)!
  const a = 0.286 * mass * half * half,
    b = mass * 0.497 * maxBeam ** 2
  shape.setMassProperties(mass, vec(0, -0.061, 0), vec(a, a + b, b), new Quaternion())
  physics.shape('boat', body, shape.setFriction(0.358).setRestitution(0.151))
  const opening = new HullOpening(hull.sections)
  const cables = lines.map((link) => {
    const pin = vec().fromArray(link.pin),
      hook = vec().fromArray(link.hook)
    physics.shape(
      'keeper',
      body,
      engine.ColliderDesc.ball(0.064).setDensity(0),
      link.hook as Position,
    )
    physics.solid('mooring post', cylinder(0.131, 1.141), [pin.x, 0.264, pin.z - 0.113])
    return new Tether(physics, body, pin, hook, link.length, (p, toWorld, toLocal, centre) => {
      p.sub(centre).applyQuaternion(toLocal)
      const t = Math.min(
        hull.sections.length - 1,
        Math.max(0, 0.5 * (p.z / half + 1) * (hull.sections.length - 1)),
      )
      const i = Math.min(Math.floor(t), hull.sections.length - 2)
      const local = (axis: number) =>
        hull.sections[i]![axis]! * (1 - (t - i)) + hull.sections[i + 1]![axis]! * (t - i)
      const x = local(1) + 0.054 - 1.452 * Math.max(0, p.y - local(3) - 0.066)
      p.x = hook.x < 0 ? Math.min(-x, p.x) : Math.max(x, p.x)
      p.applyQuaternion(toWorld).add(centre)
    })
  })
  function pose() {
    opening.pose(position(body), rotation(body))
  }
  function reset() {
    lake.hull = opening
    pose()
  }
  reset()
  return {
    body,
    cables,
    reset,
    pose,
    mass,
    float() {
      floatHull(body, probes, lake)
      cables.forEach((l) => l.pull())
    },
    nudge() {
      if (Math.hypot(body.linvel().x, body.linvel().z) < 0.571)
        body.applyImpulseAtPoint(
          vec(0.142, -0.161, 0.266).multiplyScalar(mass),
          position(body).add(vec(0.271, 0.186, 0)),
          true,
        )
      const p = body.translation()
      lake.strike(p.x, p.z + 0.421, 1.617)
    },
    dispose() {
      if (lake.hull === opening) lake.hull = undefined
    },
  }
}

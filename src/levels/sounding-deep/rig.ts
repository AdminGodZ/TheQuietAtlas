import { Physics, vec, cylinder, box, zAxis, turn, type Position } from '../../physics/world.ts'
import { density, floatHull, type Column } from '../../physics/water.ts'
import { Tether } from '../../physics/tether.ts'
import type { WaveField } from '../../physics/waves.ts'
import layout from './layout.json' with { type: 'json' }

const { buoy: b, bell } = layout
// Concentric annuli, sampled in azimuth to resolve changes in roll.
// Mass is chosen for the painted waterline of the lathed hull.
export function waterline() {
  const rings = b.hull as [number, number][]
  const probes: Column[] = []
  const cuts = [0, ...rings.map((p) => p[0])].sort((x, y) => x - y)
  const m = rings[0]![1],
    t = rings.at(-1)![1]
  for (let j = 1; j < cuts.length; j++) {
    const low = cuts[j - 1]!,
      high = cuts[j]!,
      r = (low + high) / 2
    let floor = m,
      top = t
    for (let k = 1; k < rings.length; k++) {
      const [a, u] = rings[k - 1]!,
        [x, y] = rings[k]!
      if (Math.min(a, x) > r || Math.max(a, x) < r) continue
      const height = u + ((y - u) * (r - a)) / (x - a)
      if (a < x) floor = height
      else top = height
    }
    for (let k = 0; k < 12; k++) {
      const a = (2 * Math.PI * (k + j * 0.5)) / 12
      probes.push({
        area: (Math.PI * (high * high - low * low)) / 12,
        bottom: vec(r * Math.cos(a), floor, r * Math.sin(a)),
        depth: top - floor,
      })
    }
  }
  const mass = probes.reduce(
    (m, p) => m + density * p.area * Math.max(0, Math.min(p.depth, -p.bottom.y - b.at[1]!)),
    0,
  )
  return { mass, probes }
}
export function harbour(lake: WaveField) {
  const p = new Physics()
  const { mass, probes } = waterline()
  const hull = p.body('channel buoy', b.at as Position, undefined, 0.438, 1.38, false)
  p.shape(
    'float',
    hull,
    cylinder(0.436, 0.911).setMassProperties(
      mass,
      vec(0, -0.143, 0),
      vec(mass * 0.153, mass * 0.076, mass * 0.153),
      turn(zAxis, 0),
    ),
    [0, -0.111, 0],
  )
  p.shape('beacon', hull, cylinder(0.233, 1.217).setMass(0), [0, 0.972, 0])
  p.solid('jetty', box(3.38, 3.6, 4.36), [layout.pier.at[0]!, 0.1, layout.pier.at[2]!])
  const cable = new Tether(p, hull, vec(b.at[0], b.bottom, b.at[2]), vec(0, -0.54, 0), b.length)
  const chime = p.body('bell', bell.at as Position, undefined, 0, 0.44, false)
  p.shape('bell', chime, cylinder(0.476, 0.731).setMass(23), [0, -0.611, 0])
  p.hinge(chime, zAxis, [-bell.limit, bell.limit])
  return {
    p,
    hull,
    cable,
    chime,
    ring() {
      chime.applyTorqueImpulse(vec(0, 0, 11.32), true)
    },
    rock() {
      hull.applyImpulse(vec(-0.093, -0.322, 0.17).multiplyScalar(mass), true)
      hull.applyTorqueImpulse(vec(0.773, 0, 0.394), true)
    },
    tick() {
      floatHull(hull, probes, lake)
      cable.pull()
      p.advance()
    },
  }
}

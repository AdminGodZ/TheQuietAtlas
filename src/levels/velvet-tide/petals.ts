import * as T from 'three'
import { sequence, cos, sin, tau, v, panel } from '../../world/craft'
import { SurfaceField } from '../../world/surface'
import { type WaveField } from '../../physics/waves'
import { step, g } from '../../world/motion'

const ambient = 193,
  count = ambient + 568
const unitY = v(0, 1, 0)
const flutter = panel(
  [
    -0.24, 0, 0, -0.486, 0.06, 0.469, -0.331, 0.233, 0.914, 0, 0.161, 0.834, 0.331, 0.233, 0.914,
    0.473, 0.074, 0.469, 0.199, 0.039, 0, 0, -0.079, 0.513,
  ],
  [0, 1, 7, 0, 7, 6, 1, 2, 7, 2, 3, 7, 3, 4, 7, 4, 5, 7, 5, 6, 7],
)
const colors = [0xf06f66, 0xefa764, 0xffb7a1, 0xd24338, 0xffdf9b, 0xf67638]
const metallic = [0xffcf56, 0xd63624, 0xf77665, 0xf9e7bd, 0x4abeb6]
export function petals(root: T.Group, water: WaveField) {
  const r = sequence(10379)
  const field = new SurfaceField(328)
  const catchers = new Set<T.Material>()
  root.traverse((n) => {
    if (n instanceof T.Mesh && n.material.isMeshStandardMaterial) catchers.add(n.material)
  })
  field.bake(root, [...catchers], (m) => {
    let n: T.Object3D | null = m
    while (n) {
      if (
        ['Paddle', 'Drift', 'Silk pennant', 'Festival lines', 'Scalloped pelmet', 'Swallow'].includes(
          n.name,
        )
      )
        return false
      n = n.parent
    }
    return true
  })
  const fabric = new T.MeshStandardMaterial({
    roughness: 0.451,
    metalness: 0.243,
    side: T.DoubleSide,
    emissive: 0x361507,
    emissiveIntensity: 0.187,
  })
  const petals = new T.InstancedMesh(flutter, fabric, count)
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  petals.name = 'Fallen petals'
  petals.raycast = () => {}
  petals.frustumCulled = false
  root.add(petals)
  const object = new T.Object3D(),
    col = new T.Color()
  const motes = Array.from({ length: count }, (_, i) => ({
    p: v(),
    d: v(),
    phase: tau * r(),
    age: 99,
    stop: 0,
    life: 0,
    rx: 0,
    rz: 0,
    speed: i < ambient ? 0.693 + r() * 0.81 : 1.42 + 0.839 * r(),
    size: i < ambient ? 0.062 + 0.078 * r() : 0.083 + 0.116 * r(),
    F: i >= ambient,
    shade: (i >= ambient ? metallic : colors)[
      Math.floor(r() * (i >= ambient ? metallic.length : colors.length))
    ]!,
  }))
  let time = 0
  type Mote = (typeof motes)[number]
  function launch(a: Mote, begin = false) {
    a.age = 0
    a.life = 8.11 + r() * 9
    a.stop = 0
    if (a.F) {
      const s = r() > 0.5 ? 1 : -1
      a.p.set(s * (4.101 + 0.527 * r()), 2.416 + 0.12 * r(), 3.102 + 0.139 * r())
      a.d.set((r() - 0.608 * s - 0.5) * 6.5, 7.666 + r() * 8.32, 0.871 + r() * 3.1)
    } else {
      if (r() > 0.72) a.p.set(10.881 + r() * 0.711, 5.413 + 4.34 * r(), -4.613 + 3.033 * r())
      else if (r() > 0.67) a.p.set(-10.556 + 2.24 * r(), 5.823 + 2.95 * r(), -2.284 + 3.088 * r())
      else a.p.set((r() - 0.5) * 26, 8.24 + r() * 4.182, 3.617 + 7.778 * r())
      if (begin) a.p.y *= r()
      a.p.y = Math.max(field.sample(a.p.x, a.p.z) + 0.131, a.p.y)
      a.d.set(-0.734 - 0.171 * r(), -a.speed, 0.111 + 0.661 * r())
    }
    a.rx = tau * r()
    a.rz = tau * r()
  }
  const vanes = v()
  function advance(wind: number) {
    time += step
    for (const a of motes) {
      a.age += step
      if (a.age > a.life) {
        if (!a.F) launch(a)
        continue
      }
      const { p, d, phase } = a
      if (a.stop) {
        if (a.stop === 2) {
          p.x -= 0.059 * step
          p.z += 0.045 * step * sin(phase + time * 0.31)
          p.y = water.height(p.x, p.z) + 0.012
        }
        continue
      }
      const roll = sin(a.age * 3.97 + phase)
      const f = a.F && a.age < 0.62
      // Quadratic drag gives a different terminal speed for tissue and foil.
      const down = g * (1 + (d.y * Math.abs(d.y)) / (a.speed * a.speed)) + 0.428 * roll
      d.y -= (f ? g + 1.284 * d.y : down) * step
      d.x += (-0.714 - 0.943 * wind + 0.64 * roll - d.x) * step * (f ? 0.536 : 1.42)
      d.z +=
        (0.114 + 0.469 * wind + 0.536 * cos(phase + time * 0.921) - d.z) * step * (f ? 0.336 : 1.39)
      p.addScaledVector(d, step)
      a.rx += step * (2.677 + 1.294 * roll)
      a.rz += step * (1.285 + 2.764 * cos(time * 1.41 + phase))
      const surface = field.sample(p.x, p.z)
      const floor = surface > 0.027 ? surface : p.y < 0.15 ? water.height(p.x, p.z) : 0
      if (p.y < floor + 0.011 && d.y < 0) {
        if (p.y < floor - 0.092) {
          a.life = 0
          continue
        }
        a.stop = surface > 0.027 ? 1 : 2
        a.life = a.age + 0.779 + r() * (a.stop === 1 ? 3.167 : 5.318)
        a.rx = 0
        a.rz = 0
        p.y = floor + 0.012
      }
    }
  }
  return {
    reset() {
      time = 0
      motes.forEach((a) => {
        if (a.F) {
          a.age = 99
          a.life = 0
        } else launch(a, true)
      })
    },
    scatter() {
      for (const a of motes) if (a.F) launch(a)
    },
    shake() {
      for (let j = 0; j < 39; j++) launch(motes[j]!)
    },
    advance,
    draw() {
      let n = 0
      for (const a of motes) {
        if (a.age >= a.life) continue
        object.position.copy(a.p)
        if (!a.stop) object.rotation.set(a.rx, a.phase, a.rz)
        else object.quaternion.setFromAxisAngle(unitY, a.phase)
        const size = a.size * Math.min(1, (a.life - a.age) * 2.68)
        vanes.set(size * (a.F ? 0.71 : 0.769), size, size)
        object.scale.copy(vanes)
        object.updateMatrix()
        petals.setMatrixAt(n, object.matrix)
        petals.setColorAt(n, col.set(a.shade).multiplyScalar(a.F ? 1.322 : 1))
        n++
      }
      petals.count = n
      petals.instanceMatrix.needsUpdate = true
      if (petals.instanceColor) petals.instanceColor.needsUpdate = true
    },
  }
}

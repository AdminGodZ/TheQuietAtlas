import * as T from 'three'
import { mat, panel, sequence, cos, sin, tau } from '../../world/craft'
import { g, step } from './mechanics'

import { SurfaceField } from '../../world/surface'

function corolla() {
  const geo = panel(
    [
      0, 0, -0.98, -0.526, 0.159, -0.209, -0.5, 0.213, 0.43, -0.278, 0.144, 0.749, 0, 0.087, 0.637,
      0.302, 0.155, 0.764, 0.554, 0.184, 0.41, 0.508, 0.154, -0.224, 0, -0.06, 0.084,
    ],
    [8, 0, 1, 8, 1, 2, 8, 2, 3, 8, 3, 4, 8, 4, 5, 8, 5, 6, 8, 6, 7, 8, 7, 0],
  )
  geo.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      Array.from({ length: 9 }, (_, i) => (i === 0 ? [1, 0.33, 0.368] : [1, 0.92, 0.93])).flat(),
      3,
    ),
  )
  return geo
}

export function spring(root: T.Group) {
  const surface = new SurfaceField()
  const random = sequence(1611)
  const count = 536
  const carrier = new T.Object3D()
  const fall = new T.InstancedMesh(
    corolla(),
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.81,
      emissive: 0x4e2127,
      emissiveIntensity: 0.38,
    }),
    count,
  )
  const colors = [0xffd6d2, 0xffb3b6, 0xffeee1, 0xee9ca5]
  const petals = Array.from({ length: count }, (_, i) => {
    fall.setColorAt(i, new T.Color(colors[i % 4]!))
    return {
      x: 0,
      y: 0,
      z: 0,
      dx: 0,
      dy: 0,
      dz: 0,
      phase: random() * tau,
      terminal: 0.72 + random() * 0.61,
      age: 0,
      w: 0.029 + random() * 0.043,
      dwell: 0,
    }
  })
  const settling = 372
  const emit = (p: (typeof petals)[number], burst = false) => {
    const n = random(),
      a = random() * tau,
      r = Math.sqrt(random())
    const east = n > 0.71,
      small = n < 0.205
    p.x = (small ? -5.9 : east ? 7.15 : -4.16) + cos(a) * r * (small ? 1.94 : east ? 2.26 : 4.1)
    p.z = (small ? 3.5 : east ? -3.42 : -1.81) + sin(a) * r * (small ? 1.27 : 2.24)
    p.y = (small ? 4.56 : east ? 6.24 : 8.75) + 1.4 * random()
    p.dx = (random() - 0.28) * (burst ? 2.47 : 0.47)
    p.dz = random() * (burst ? 1.78 : 0.68)
    p.dy = -random() * 0.2
    p.age = 0
    p.dwell = 0
  }
  fall.frustumCulled = false
  fall.raycast = () => {}
  root.add(fall)
  function tick(p: (typeof petals)[number], time: number, gust: number) {
    p.age += step
    if (p.dwell > 0) {
      p.dwell -= step
      if (p.y < 0.03) {
        p.x += 0.04 * step
        p.z += step * 0.073
      }
      if (p.dwell <= 0) emit(p)
      return
    }
    const theta = p.phase + 4.76 * time
    const flutter = sin(theta)
    const airX = 0.719 + sin(p.z * 0.73 + time * 1.71) * 0.321 + 1.87 * gust + 0.379 * flutter
    const airZ = 0.718 + cos(p.x * 0.13 + time * 0.621) * 0.367 + 0.513 * gust + 0.258 * cos(theta)
    const airY = 0.144 * sin(p.x + 0.91 * time) + 0.18 * gust
    const vx = airX - p.dx,
      vy = airY - p.dy,
      vz = airZ - p.dz
    // Quadratic drag relative to the moving air; the projected area changes
    // as the petal tumbles. Terminal speeds are calibrated for dry petals.
    const resistance =
      ((Math.sqrt(vx * vx + vy * vy + vz * vz) * g) / (p.terminal * p.terminal)) *
      (0.83 + 0.19 * flutter)
    p.dx += step * vx * resistance
    p.dy += step * (vy * resistance - g)
    p.dz += step * vz * resistance
    p.x += step * p.dx
    p.y += step * p.dy
    p.z += step * p.dz
    const limit = surface.sample(p.x, p.z)
    if (p.y <= limit + 0.013) {
      if (p.y < limit - 0.14 || Math.abs(p.x) > 9.5) {
        emit(p)
        return
      }
      p.y = limit + 0.013
      p.dx = p.dy = p.dz = 0
      p.dwell = 1.5 + random() * 4
    }
    if (p.age > 20 || Math.abs(p.x) > 13 || p.z > 11) emit(p)
  }
  function rebake(reset: boolean) {
    const materials = new Set<T.Material>([mat.stone, mat.wood, mat.slate, mat.copper])
    root.traverseVisible((node) => {
      if (
        node instanceof T.Mesh &&
        ['Enamel', 'Copper', 'Kawara', 'Timber', 'Stone'].includes(node.material.name)
      )
        materials.add(node.material)
    })
    surface.bake(root, Array.from(materials))
    if (!reset) {
      for (const p of petals) {
        if (p.age < 0) continue
        const y = surface.sample(p.x, p.z)
        if (p.y < y - 0.035) emit(p)
        else if (p.y - y > 0.033) p.dwell = 0
      }
      return
    }
    for (const [i, p] of petals.entries()) {
      if (i >= settling) {
        p.age = -1
        continue
      }
      emit(p)
      p.age = 1 + random() * 4
      p.y -= p.age * 0.95
      p.x += 0.53 * p.age
      p.z += 0.74 * p.age
      if (i % 4 === 0) {
        p.x = -7 + random() * 14
        p.z = -2 + random() * 7
      }
      const floor = surface.sample(p.x, p.z)
      if (i % 4 === 0 || p.y <= floor) {
        p.y = floor + 0.013
        p.dwell = 0.29 + random() * 6
      }
    }
  }
  return {
    rebake,
    gust() {
      for (let i = settling; i < count; i++) emit(petals[i]!, true)
    },
    advance(time: number, wind: number) {
      for (let i = 0; i < count; i++) {
        const p = petals[i]!
        if (p.age < 0) continue
        if (i >= settling && p.age > 6) {
          p.age = -1
          continue
        }
        tick(p, time, wind)
      }
    },
    draw(t: number) {
      for (let i = 0; i < count; i++) {
        const p = petals[i]!,
          a = p.phase + t * 3.36
        const ratio = Math.max(
          0,
          Math.min(1, p.age * 3, p.dwell > 0 ? p.dwell * 3 : 1, i >= settling ? (6 - p.age) * 2 : 1),
        )
        carrier.scale.setScalar(p.w * ratio)
        carrier.position.set(p.x, p.y, p.z)
        if (p.dwell > 0) carrier.rotation.set(0, p.phase, 0)
        else carrier.rotation.set(0.894 * sin(a), a * 0.572, 0.775 * cos(a * 1.72))
        carrier.updateMatrix()
        fall.setMatrixAt(i, carrier.matrix)
      }
      fall.instanceMatrix.needsUpdate = true
    },
  }
}

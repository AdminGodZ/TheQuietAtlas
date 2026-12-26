import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sequence } from '../../world/random'
import type { Growth } from './growth'
import { single } from './spare'

const { sin, cos, PI } = Math
export type Bank = (places: T.Matrix4[], beds: T.BufferGeometry) => void

// The gardener's hands: single plants, earth, fallen leaves, full urns and
// creepers. Where all of it goes is in garden.ts.
export function sower(seed: number) {
  const random = sequence(seed)
  const vary = (a: number, b: number) => a + (b - a) * random()
  const lists = new Map<string, T.Matrix4[]>()
  const place = new T.Object3D()
  place.rotation.order = 'YXZ'
  function put(name: string, at: T.Vector3, size = 1, yaw = vary(0, 2 * PI), lean = 0, roll = 0) {
    place.position.copy(at)
    place.rotation.set(lean, yaw, roll)
    place.scale.setScalar(size)
    place.updateMatrix()
    if (!lists.has(name)) lists.set(name, [])
    lists.get(name)!.push(place.matrix.clone())
  }
  const banks: T.Matrix4[] = []
  function earth(at: T.Vector3, yaw: number, long: number, wide = long, high = 1) {
    place.position.copy(at)
    place.rotation.set(0, yaw, 0)
    place.scale.set(long, high, wide)
    place.updateMatrix()
    banks.push(place.matrix.clone())
  }
  // A strip of earth at the foot of a wall, running down into the water. It is one
  // long skin that swells and sinks, so nothing shows where a heap would end.
  const beds: T.BufferGeometry[] = []
  function soil(at: (t: number) => [T.Vector3, T.Vector3], long: number, seed: number) {
    const rows = Math.round(long / 0.09),
      across = 12
    const position: number[] = [],
      uv: number[] = [],
      index: number[] = []
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        x = t * long + seed
      const [p, n] = at(t)
      const wide = 0.86 + 0.13 * sin(x * 1.9) + 0.08 * sin(x * 4.3 + 1),
        high = 0.17 + 0.035 * sin(x * 1.3 + 2) + 0.02 * sin(x * 3.7)
      // At both ends it runs out under water.
      const end = Math.min(1, Math.min(t, 1 - t) * long * 2.2)
      for (let i = 0; i <= across; i++) {
        const q = i / across
        const y =
          (high * (1 - q ** 2.6) + 0.016 * sin(x * 7 + i * 1.7) * sin(i * 2.3 + x * 3) - 0.16 * q ** 2.2) *
            end -
          0.2 * (1 - end)
        position.push(p.x + n.x * wide * q, y, p.z + n.z * wide * q)
        uv.push(x * 0.8, q * wide * 0.8)
        if (j && i) {
          const b = j * (across + 1) + i
          index.push(b - across - 2, b - 1, b, b - across - 2, b, b - across - 1)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    beds.push(g)
  }
  // Leaves that came down and were never swept up.
  function litter(p: T.Vector3) {
    put(
      random() < 0.5 ? 'IvyA' : 'IvyB',
      p,
      vary(0.5, 0.9),
      vary(0, 6),
      -PI / 2 + vary(-0.3, 0.3),
      vary(-0.3, 0.3),
    )
  }
  // The urns are full to the brim. Ivy trails from their lips and hangs free.
  const stems: T.BufferGeometry[] = []
  const vine = (points: T.Vector3[], thick: number, steps = 46) => {
    const line = new T.CatmullRomCurve3(points)
    stems.push(new T.TubeGeometry(line, steps, thick, 4))
    return line
  }
  function filled(
    at: T.Vector3,
    face: number,
    size: number,
    plants: [string, number, number, number, number, number?][],
    trails = 9,
  ) {
    for (const [name, x, y, z, k, turn = 0] of plants)
      put(
        name,
        new T.Vector3(x, y, z)
          .multiplyScalar(size)
          .applyAxisAngle(new T.Vector3(0, 1, 0), face)
          .add(at),
        k,
        face + turn,
      )
    for (let i = 0; i < trails; i++) {
      const a = (2 * PI * (i + vary(-0.35, 0.35))) / trails,
        long = vary(0.25, 0.75),
        out = new T.Vector3(cos(a), 0, sin(a))
      const on = (r: number, y: number, s = 0) =>
        at
          .clone()
          .addScaledVector(out, r * size)
          .add(new T.Vector3(-out.z * s, y * size, out.x * s))
      const drift = vary(-0.07, 0.07)
      const line = vine(
        [
          on(0.2, 0.0),
          on(0.32, 0.15),
          on(0.4, 0.15),
          on(0.425, 0.05),
          on(0.42, -0.4 * long, drift * 0.5),
          on(0.405, -long, drift),
        ],
        0.005,
        18,
      )
      for (let t = 0.24; t < 1; t += 0.042 / long) {
        const p = line.getPoint(t),
          side = vary(-0.9, 0.9)
        put(
          random() < 0.6 ? 'IvyA' : 'IvyB',
          p.addScaledVector(out, 0.012),
          vary(0.5, 0.95) * (1.1 - 0.45 * t),
          PI / 2 - a + side * 0.6,
          -0.25 - 0.5 * Math.max(0, 0.45 - t),
          PI + side,
        )
      }
    }
  }
  // Creepers follow the iron, thick at the foot and loose at the tips.
  function climb(
    path: T.Vector3[],
    out: T.Vector3 | ((p: T.Vector3) => T.Vector3),
    count: number,
    wide = 0.16,
    thin = 0.7,
  ) {
    const line = new T.CatmullRomCurve3(path)
    // Three stems wind round each other, the first to the very top.
    const wound = [1, 0.78, 0.5].map((share, k) => {
      const points = Array.from({ length: 30 }, (_, i) => {
        const t = (share * i) / 29,
          a = i * (0.62 + 0.2 * k) + 2.1 * k
        return line
          .getPoint(t)
          .add(
            new T.Vector3(sin(a), 0.2 * cos(i * 1.9), cos(a)).multiplyScalar(
              wide * (0.62 + 0.1 * k) * (1 - 0.35 * t),
            ),
          )
      })
      return { share, line: vine(points, 0.009 - 0.0015 * k) }
    })
    for (let i = 0; i < count * 2.5; i++) {
      const { share, line: stem } = wound[i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2]!
      const t = random() ** (1 + thin * share),
        p = stem.getPoint(t)
      const away = p.clone().sub(line.getPoint(t * share))
      const n = (typeof out === 'function' ? out(p) : out).clone().addScaledVector(away, 0.9 / wide)
      // Each leaf holds on to its stem and turns its face to the light.
      // Some sit close, some reach out, and now and then the stem is bare.
      if (sin(t * 23 + (i % 5)) + 0.7 * sin(t * 51) < -0.75) continue
      p.addScaledVector(n.normalize(), 0.006 + 0.1 * random() ** 1.8)
      p.add(away.set(vary(-0.05, 0.05), vary(-0.05, 0.05), vary(-0.05, 0.05)))
      put(
        random() < 0.68 ? 'IvyA' : 'IvyB',
        p,
        (0.45 + 0.95 * random() ** 1.6) * (1.1 - 0.4 * t * share),
        Math.atan2(n.x, n.z) + vary(-0.35, 0.35),
        -0.3 * n.y - vary(0.05, 0.4),
        PI + vary(-0.75, 0.75),
      )
    }
  }
  function finish(root: T.Object3D, sown: Growth['sown'], bank: Bank) {
    const drift = new T.Color()
    for (const [name, places] of lists) {
      // Any part of the list has to stand for the whole of it.
      if (name.startsWith('Ivy'))
        for (let i = places.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1))
          ;[places[i], places[j]] = [places[j]!, places[i]!]
        }
      const ivy = name.startsWith('Ivy')
      // No two leaves are quite the same colour.
      const tints = places.map(() =>
        drift
          .clone()
          .setHSL(ivy ? vary(-0.03, 0.05) : 0.03, ivy ? 0.35 : 0.12, ivy ? vary(0.55, 0.98) : vary(0.82, 1))
          .multiplyScalar(ivy ? 1.25 : 1),
      )
      sown(root, name, places, tints)
    }
    bank(banks, mergeGeometries(beds))
    const wood = new T.Mesh(
      mergeGeometries(stems),
      new T.MeshStandardMaterial({ color: 0x6d4044, roughness: 0.85 }),
    )
    wood.name = 'Creepers'
    wood.castShadow = wood.receiveShadow = true
    wood.raycast = () => {}
    single(wood, 8, 24, [0.5, 0.2])
    root.add(wood)
  }
  return { random, vary, put, earth, soil, litter, filled, climb, finish }
}

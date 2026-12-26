import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Tailor } from '../../world/tailor'
import { sequence } from '../../world/random'
import { goat, stance, type Pose } from './goat'
import { bound, turnTo } from './leap'
import { mouth, petals } from './wind'

const { sin, cos, PI, floor, min } = Math
const { smoothstep, clamp } = T.MathUtils
export const span = 9.5

// The ways of the kids: out of the cave, over two steps in the water, and then
// among the stones, each to a place of its own.
const way = (...rest: [number, number, number][]) =>
  (
    [
      [-5.9, 0.27, -2.3],
      [-5.65, 0.08, -1.0],
      [-5.2, 0.24, 0.75],
      [-4.95, 0.22, 2.95],
      [-4.5, 0.15, 5],
      ...rest,
    ] as [number, number, number][]
  ).map((p) => new T.Vector3(...p))
const kids = [
  {
    kind: 2,
    from: 2.5,
    yaw: 0.5,
    path: way([-2.7, 0.24, 7.3], [-0.6, 0.21, 8.35], [1.0, 0.1, 8.95], [2.5, 0.19, 8.6]),
  },
  { kind: 0, from: 3.25, yaw: -0.35, path: way([-2.7, 0.24, 7.3], [-0.5, 0.21, 8.35]) },
  { kind: 1, from: 4.0, yaw: 0.9, path: way([-3.1, 0.24, 7.0]) },
]
const hop = 0.4

// All three are at their salt. The stones begin to sing together, the trees
// come into flower, and what was hidden in the cave comes out to have a look.
export function finale(v: Visit, cut: Tailor) {
  const root = new T.Group()
  root.visible = false
  v.world.root.add(root)
  const small = kids.map((k) => {
    const g = goat(v.parts, cut, k.kind, true)
    root.add(g.root)
    return g
  })
  const play = (i: number, c: number, time: number): Pose => {
    const wild = Math.max(0, sin(time * 1.7 + 2.1 * i))
    return stance({
      neck: 0.42 + 0.1 * sin(time * 2.3 + i),
      nod: 0.35 + 0.14 * sin(time * 1.9 + 2 * i),
      look: 0.4 * sin(time * 0.8 + i),
      ears: [0.6 * sin(time * 3 + i), 0.6 * cos(time * 2.6 + i)],
      tail: 1.2 + 0.7 * sin(time * 15) * wild,
      rise: 0.004 * sin(time * 3 + i),
      feet: [
        [0, 0, 0.02],
        [0, 0, -0.02],
        [0, 0, -0.03],
        [0, 0, 0.03],
      ],
      lids: c > 0 ? 1 : 0.9,
    })
  }
  // Petals of all six stones rise along the cliff and turn about its crown.
  const r = sequence(91),
    count = 420
  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, -0.07, -0.04, 0.012, 0, 0.04, 0.012, 0, 0, 0, 0.075], 3),
  )
  leaf.setIndex([0, 1, 2, 1, 3, 2])
  leaf.computeVertexNormals()
  const storm = new T.InstancedMesh(
    leaf,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.7,
      emissive: 0xffffff,
      emissiveIntensity: 0.05,
    }),
    count,
  )
  storm.frustumCulled = false
  storm.raycast = () => {}
  const seeds = Array.from({ length: count }, (_, i) => {
    storm.setColorAt(i, new T.Color(petals[i % 6]!).multiplyScalar(0.8 + 0.4 * r()))
    return [r(), r(), r(), r()] as const
  })
  root.add(storm)
  const m = new T.Matrix4(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    s = new T.Vector3()
  const gates = petals.map((_, k) => mouth(k))
  return {
    root,
    // "c" is the time since the last goat arrived, 0 as long as none has.
    draw(c: number, time: number) {
      root.visible = c > 0
      if (!root.visible) return
      kids.forEach((k, i) => {
        const g = small[i]!
        const last = k.path.length - 1
        const t = v.world.still ? 1e3 : c - k.from
        const beat = clamp(floor(t / hop), 0, last - 1)
        const pose = play(i, c, v.world.still ? 0 : time)
        let at = k.path[last]!.clone(),
          yaw = k.yaw,
          now = pose
        if (t < last * hop) {
          const trot = stance({ neck: 0.62, nod: 0.4, ears: [0.3, 0.3], tail: 1.4 })
          const f = clamp(t / hop - beat, 0, 1)
          const go = bound(
            t < 0 ? 0 : 0.1 + f * 0.82,
            { at: k.path[beat]!, yaw, pose: trot },
            { at: k.path[beat + 1]!, yaw, pose: beat === last - 1 ? pose : trot },
            beat > 0 && beat < 4 ? 0.62 : 0.42,
          )
          at = go.at
          yaw = go.yaw
          now = go.pose
        } else if (!v.world.still) {
          // Kids cannot stand still. They jump for no reason, all four feet at once.
          const joy = (time * 0.55 + 0.37 * i) % 1
          const up = joy < 0.2 ? sin((PI * joy) / 0.2) : 0
          at.y += 0.34 * up
          yaw = turnTo(k.yaw, k.yaw + 0.8 * sin(floor(time * 0.55 + 0.37 * i) * 2.3), smoothstep(joy, 0, 0.2))
          now = {
            ...pose,
            rise: pose.rise + 0.03 * up,
            curl: 0.16 * up,
            feet: pose.feet.map(([x, , z]) => [x, 0.1 * up, z]) as Pose['feet'],
          }
        }
        g.root.position.copy(at)
        g.root.rotation.y = yaw
        g.draw(now)
      })
      const rise = v.world.still ? 1 : 0
      for (let i = 0; i < count; i++) {
        const [a, b, d, w] = seeds[i]!
        const life = 5.5 + 3 * b
        const age = rise ? a * life : c - 0.25 - 4.2 * a
        const f = clamp(age / life, 0, 1)
        const from = gates[i % 6]!
        const turn = 2.2 * PI * f * (0.7 + 0.6 * d) + 6 * w,
          wide = smoothstep(f, 0, 0.7)
        p.set(
          -1.2 + (8.5 + 3 * d) * cos(turn),
          3 + 12.5 * f + 1.6 * sin(5 * f + 6 * b),
          1.4 + (4.2 + 1.6 * w) * sin(turn),
        )
        p.lerp(from, 1 - wide)
        p.z += 2.4 * sin(PI * min(1, f * 1.3)) * (1 - 0.4 * wide)
        const grow = age <= 0 ? 0 : min(1, 9 * f, 5 * (1 - f)) * (0.9 + 0.9 * w)
        e.set(time * 2.2 * (d - 0.3) + 9 * a, time * 1.9 * b + 5 * d, 7 * w)
        storm.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s.setScalar(grow)))
      }
      storm.instanceMatrix.needsUpdate = true
    },
    // The moments at which a kid touches the ground, for the sound of it.
    steps: kids.flatMap((k) => k.path.slice(1).map((at, j) => ({ time: k.from + (j + 0.75) * hop, at }))),
  }
}

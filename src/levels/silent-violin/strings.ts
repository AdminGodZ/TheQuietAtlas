import * as T from 'three'
import { action } from '../../world/craft'
import { clamp, smooth } from './ease'
import { cord } from './tube'

// The four strings from the nut onwards. At first they lie slack on the
// fingerboard and end in coils, like hawsers on a quay. In the end they run
// over the bridge to the tailpiece. The measures of neck and board are those of
// art/silent-violin/neck.py.
const nut = -18.05,
  end = -10.45,
  crown = 0.2,
  board = 1.36 + 0.66
const gauge = [0.066, 0.056, 0.047, 0.032]
const tints = [0xe4dfd6, 0xe4dccb, 0xe6d3a8, 0xd9d3c8]
const coils = [
  [-0.6, -12.95, 0.46],
  [0.44, -12.55, 0.4],
  [-0.5, -11.45, 0.42],
  [0.6, -11.3, 0.37],
] as const
const { sin, cos, exp, PI } = Math
const across = (z: number, a: number, b: number) => a + (b - a) * clamp((z - nut) / (end - nut), 0, 1)
const lane = (i: number, z: number) => (i - 1.5) * across(z, 0.37, 0.5)
function deck(x: number, z: number) {
  let y = board + crown * (1 - (x / across(z, 0.86, 1.2)) ** 2)
  const hold = 0.4 + 0.6 * exp(-(((z + 15.6) / 1.7) ** 2))
  for (let i = 0; i < 4; i++) y -= 0.02 * hold * exp(-(((x - lane(i, z)) / 0.07) ** 2))
  return y
}

const steps = 250
interface Loose {
  // Where a point of the string lies, and the middle of the coil it belongs to.
  at: T.Vector3
  about: T.Vector3
}
function slack(i: number): { points: Loose[]; length: number; head: T.Vector3 } {
  const r = gauge[i]!,
    [cx, cz, cr] = coils[i]!
  const x0 = lane(i, nut)
  const head = new T.Vector3(x0, board + crown * (1 - (x0 / 0.9) ** 2) * 0.96 + 0.03 + r, nut - 0.1)
  const raw: Loose[] = [{ at: head.clone(), about: head.clone() }]
  for (let k = 0; k < 60; k++) {
    const f = k / 59,
      z = nut + 0.25 + (cz - cr * 1.02 - nut - 0.25) * f
    const turn = smooth(f, 0.62, 1)
    let x = lane(i, z) * (1 - turn) + (i % 2 ? cx - cr : cx + cr) * turn
    x += 0.085 * sin(2.3 * z + i * 2.1) * sin(PI * f) ** 0.8 + 0.035 * sin(5.7 * z + i) * sin(PI * f)
    const rest = deck(x, z) + r
    const at = new T.Vector3(x, rest + (head.y - 0.02 - rest) * exp(-f * 16), z)
    const about = at.clone().lerp(new T.Vector3(cx, deck(cx, cz) + r, cz), smooth(f, 0.85, 1))
    raw.push({ at, about })
  }
  const spin = i % 2 ? -1 : 1,
    from = i % 2 ? PI : 0
  const turns = 2.55 + 0.21 * i,
    count = Math.floor(60 * turns)
  for (let k = 0; k < count; k++) {
    const a = 0.12 + ((turns * 2 * PI - 0.12) * k) / (count - 1),
      lay = a / (2 * PI)
    // Every loop has slipped a little to one side of the one below.
    const rr = cr * (1 - 0.16 * lay) + 0.03 * sin(a * 0.61 + 2 * i)
    const x = cx + 0.07 * lay * sin(2.1 * i + lay * 1.9) + rr * cos(from + spin * a),
      z = cz + 0.08 * lay * cos(1.3 * i + lay * 2.3) + rr * sin(from + spin * a) * 0.94
    const spring = 0.16 * smooth(lay, turns - 0.42, turns) ** 1.5
    raw.push({
      at: new T.Vector3(x, deck(x, z) + r + 1.5 * r * lay * (0.9 + 0.1 * sin(3 * a)) + spring, z),
      about: new T.Vector3(cx, deck(cx, cz) + r, cz),
    })
  }
  for (let n = 0; n < 2; n++)
    for (let k = 1; k < raw.length - 1; k++)
      raw[k]!.at.lerp(new T.Vector3().addVectors(raw[k - 1]!.at, raw[k + 1]!.at).multiplyScalar(0.5), 0.5)
  // Spread the points evenly along the way.
  const run = [0]
  for (let k = 1; k < raw.length; k++) run.push(run[k - 1]! + raw[k]!.at.distanceTo(raw[k - 1]!.at))
  const length = run.at(-1)!
  const points: Loose[] = []
  for (let k = 0, j = 1; k <= steps; k++) {
    const want = (length * k) / steps
    while (j < raw.length - 1 && run[j]! < want) j++
    const f = clamp((want - run[j - 1]!) / Math.max(1e-6, run[j]! - run[j - 1]!), 0, 1)
    points.push({
      at: raw[j - 1]!.at.clone().lerp(raw[j]!.at, f),
      about: raw[j - 1]!.about.clone().lerp(raw[j]!.about, f),
    })
  }
  return { points, length, head }
}

export interface Stringing {
  // Where each string passes the bridge, and where it is knotted in.
  over: T.Vector3[]
  knot: T.Vector3[]
}
export function strings(violin: T.Object3D, wound: T.Material, brass: T.Material) {
  const group = new T.Group()
  group.name = 'Loose strings'
  violin.add(group)
  const all = gauge.map((r, i) => {
    const lies = slack(i)
    const line = cord(steps, 10, r, lies.length, tints[i]!)
    const mesh = action(new T.Mesh(line.geometry, wound), 'coils', 'Loose strings')
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
    // A little brass ball on the end, as on every violin string.
    const ball = action(
      new T.Mesh(
        new T.LatheGeometry(
          [
            [0, -1.5],
            [1.1, -1.2],
            [1.75, 0],
            [1.1, 1.2],
            [0, 1.5],
          ].map(([x, y]) => new T.Vector2(x! * r, y! * r)),
          18,
        ),
        brass,
      ),
      'coils',
      'Loose strings',
    )
    ball.castShadow = true
    ball.rotation.set(0.3, 0, -0.3)
    group.add(ball)
    return { line, ball, lies, drawn: -1 }
  })
  const straight = new T.Vector3(),
    off = new T.Vector3()
  return {
    group,
    // "tight" says how far each string has been drawn over the bridge, "ring"
    // how strongly it swings.
    draw(time: number, tight: readonly number[], ring: readonly number[], to?: Stringing) {
      all.forEach((s, i) => {
        const e = tight[i]!,
          swing = ring[i]!
        // A string at rest keeps its shape, and nothing is worked out again.
        const mark = swing < 0.002 ? e : NaN
        if (mark === s.drawn) return
        s.drawn = mark
        const { points, head } = s.lies
        const over = to?.over[i],
          knot = to?.knot[i]
        const first = over ? head.distanceTo(over) : 1,
          total = over && knot ? first + over.distanceTo(knot) : 1
        for (let k = 0; k <= steps; k++) {
          const f = k / steps,
            { at, about } = points[k]!,
            p = s.line.path[k]!
          if (e <= 0 || !over || !knot) {
            // A slack coil only quivers like a spring.
            const coil = smooth(f, 0.4, 1)
            p.copy(at)
            p.y += Math.max(0, at.y - about.y + 0.03) * swing * coil * (0.7 + 0.7 * sin(time * 31 + 9 * f))
            p.x += 0.05 * swing * coil * sin(time * 23 + 14 * f)
            continue
          }
          const reach = f * total
          if (reach < first) straight.lerpVectors(head, over, reach / first)
          else straight.lerpVectors(over, knot, (reach - first) / (total - first))
          // The pull runs from the peg towards the loose end. What still lies in
          // loops rises, turns on its side and is drawn out like a spring.
          const u = smooth(e * 1.75 - 0.75 * f, 0, 1),
            tilt = 1.5 * smooth(u, 0, 0.5)
          off.subVectors(at, about).multiplyScalar((1 - u) ** 0.8)
          const { y, z } = off
          off.y = y * cos(tilt) - z * sin(tilt)
          off.z = y * sin(tilt) + z * cos(tilt)
          p.lerpVectors(about, straight, u).add(off)
          p.y += 1.9 * sin(PI * u) * f * (1 - e * 0.3)
          if (swing > 0.002 && u > 0.98) {
            const free = reach < first ? sin((PI * reach) / first) : 0
            p.x += 0.085 * swing * free * sin(time * (71 + 13 * i))
            p.y += 0.04 * swing * free * sin(time * (71 + 13 * i) + 1.2)
          }
        }
        s.line.lay()
        s.ball.position.copy(s.line.path[steps]!)
      })
    },
  }
}
export type Strings = ReturnType<typeof strings>

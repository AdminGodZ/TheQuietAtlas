import { Vector3 } from 'three'
import site from './layout.json' with { type: 'json' }

// The plan of the glasshouse. The same curves are in art/mantis-court/house.py.
export const base = 0.72
const { sin, cos, PI } = Math
export type Place = { at: number[]; face: number }
function frame({ at, face }: Place) {
  const u = new Vector3(cos(face), 0, -sin(face)),
    n = new Vector3(sin(face), 0, cos(face)),
    origin = new Vector3(at[0]!, 0, at[1]!)
  return {
    u,
    n,
    face,
    origin,
    // u runs along the house, y up, s towards the viewer.
    site: (a: number, y: number, s: number) =>
      new Vector3(0, y, 0).add(origin).addScaledVector(u, a).addScaledVector(n, s),
  }
}
export type Frame = ReturnType<typeof frame>

type Hall = (typeof site.bays)[number]
function hall(d: Hall) {
  const f = frame(d)
  const across = (i: number) => (i - (d.ribs - 1) / 2) * d.pitch
  const crown = (i: number) => d.crown[0]! + ((d.crown[1]! - d.crown[0]!) * i) / (d.ribs - 1)
  const half = d.depth / 2
  return {
    ...f,
    ...d,
    half,
    across,
    top: crown,
    // Above rib i, with the angle measured from the back eaves.
    arch(i: number, angle: number) {
      const t = (angle * PI) / 180
      return f.site(across(i), d.eaves + (crown(i) - d.eaves) * sin(t), -half * cos(t))
    },
    wall: (i: number, y: number) => f.site(across(i), y, -half),
  }
}
export const halls = site.bays.map(hall)
export const ruin = hall(site.ruin)

function shell() {
  const d = site.dome,
    f = frame(d),
    p = d.profile as [number, number][],
    q = [p[0]!.map((x, j) => 2 * x - p[1]![j]!), ...p, p.at(-1)!.map((x, j) => 2 * x - p.at(-2)![j]!)]
  // Radius and height, from the eaves at 0 to the lantern at 1.
  function along(t: number) {
    const x = Math.min(t, 1) * (p.length - 1),
      i = Math.min(Math.floor(x), p.length - 2),
      w = x - i
    return [0, 1].map((j) => {
      const [a, b, c, e] = [q[i]![j]!, q[i + 1]![j]!, q[i + 2]![j]!, q[i + 3]![j]!]
      return (
        0.5 * (2 * b + (c - a) * w + (2 * a - 5 * b + 4 * c - e) * w * w + (3 * b - a - 3 * c + e) * w ** 3)
      )
    }) as [number, number]
  }
  // k counts the ribs from the middle of the back, to the right.
  const ring = (k: number, r: number, y: number) => {
    const a = (2 * PI * k) / d.ribs
    return f.site(r * sin(a), y, -r * cos(a))
  }
  return { ...f, ...d, radius: p[0]![0], along, ring, skin: (k: number, t: number) => ring(k, ...along(t)) }
}
export const dome = shell()

// How far each rib of the dome still reaches, as a share of the whole.
const kept: Record<number, number> = { 6: 0.36, 7: 0, 8: 0, 9: 0, 10: 0.29 }
export const reach = (k: number) => kept[((k % 16) + 16) % 16] ?? 1

// The three courts hang in two halls and under the dome.
export const rooms: Frame[] = [halls[0]!, halls[1]!, dome]

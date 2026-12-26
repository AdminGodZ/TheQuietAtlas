import { clamp } from '../../world/motion.ts'
import { rest, type Pose } from './play.ts'
import * as rules from './rules.ts'
import type { Shore } from './rules.ts'
import { cell } from './space.ts'

// The ending, in seconds. The other courts come out of the haze and unfold on all
// four sides, the whole turns twice through the direction nobody sees, everything
// folds into one garden, and a door opens in the void.
export const cues = {
  fade: 0.9,
  open: 1.0,
  opened: 2.7,
  turn: 1.3,
  turned: 6.5,
  fold: 6.1,
  folded: 7.5,
  clear: 6.7,
  cleared: 7.7,
  stones: 7.5,
  door: 7.9,
  ajar: 9.1,
  leave: 8.0,
  follow: 9.5,
  through: 12.1,
  span: 14.2,
}
// The door stands in the void to the left and looks back at the island.
export const door = { x: -17.4, z: -7.4, y: 5.3, facing: 0.62, wide: 2.3 }

const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * t * (t * (6 * t - 15) + 10)
}
type Spot = [number, number]
export interface Ending extends Pose {
  // How far the mirages have gone, and how far the four courts have unfolded.
  gone: number
  open: number
  // The traveller on its way out, in the picture.
  out?: { x: number; z: number; facing: number }
  stones: { x: number; z: number; size: number }[]
  ajar: number
  // How long ago it went through the door.
  inside: number
}

export function ending(s: Shore) {
  const turned = [0, 1].reduce(
    (v, way) => rules.turn({ ...rules.initial(), view: v }, way as 0 | 1).view,
    s.view,
  )
  const last: Shore = { ...s, view: turned }
  const [x, y] = rules.views[turned]!
  const spot = (c: number): Spot => [
    (rules.along(c, x) + 0.5) * cell - 5,
    5 - (rules.along(c, y) + 0.5) * cell,
  ]
  // The planters are gone by then. Only the lanterns stand in its way to the
  // open side.
  const came = new Map([[s.at, -1]])
  for (const at of came.keys())
    for (const axis of [x, y])
      for (const way of [-1, 1]) {
        const n = rules.beside(at, axis, way)
        if (n >= 0 && !came.has(n) && !s.lanterns.includes(n)) came.set(n, at)
      }
  const exits = [...came.keys()].filter((c) => rules.along(c, x) === 0)
  const far = (c: number) => Math.abs(spot(c)[1] + 1)
  const exit = exits.sort((a, b) => far(a) - far(b))[0] ?? s.at
  const way: Spot[] = []
  for (let c = exit; c !== -1; c = came.get(c)!) way.unshift(spot(c))
  // Over the rim, along the stones and through the round door.
  const z = way.at(-1)![1]
  const nx = Math.sin(door.facing),
    nz = Math.cos(door.facing)
  const bridge: Spot[] = [
    [-8.2, z * 0.92],
    [-10.3, z * 0.7 - 1.1],
    [-12.3, z * 0.42 - 2.5],
    [-14.2, z * 0.16 - 3.9],
    [door.x + 1.55 * nx, door.z + 1.75 * nz],
  ]
  way.push([-6.2, z], ...bridge, [door.x - 2.6 * nx, door.z - 2.6 * nz])
  const lengths = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i]![0], p[1] - way[i]![1]))
  const whole = lengths.reduce((a, b) => a + b, 0)
  function along(d: number) {
    let i = 0
    while (i < lengths.length - 1 && d > lengths[i]!) d -= lengths[i++]!
    const [ax, az] = way[i]!,
      [bx, bz] = way[i + 1]!
    const k = clamp(d / lengths[i]!, 0, 1)
    return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, facing: Math.atan2(bx - ax, bz - az) }
  }
  const crossing = whole - 2.6
  return {
    // For somebody who wants no motion: it has just reached the door.
    portrait: cues.leave + (cues.through - cues.leave) * 0.86,
    at(t: number): Ending {
      // Two quarters in one breath, first sideways, then inwards.
      const u = (t - cues.turn) / (cues.turned - cues.turn)
      const soft = 0.22
      const v = clamp(u, 0, 1)
      const even =
        v < soft
          ? (v * v) / (2 * soft)
          : v > 1 - soft
            ? 1 - soft - ((1 - v) * (1 - v)) / (2 * soft)
            : v - soft / 2
      const quarters = (2 * even) / (1 - soft)
      const second = quarters >= 1
      const view = second ? rules.turn({ ...s, act: 0 }, 0).view : s.view
      const pose = rest(t >= cues.turned ? last : { ...s, view })
      if (t < cues.turned) {
        pose.turning = second ? 1 : 0
        pose.angle = (Math.PI / 2) * (second ? quarters - 1 : Math.max(0, quarters))
      }
      const d =
        whole *
        (() => {
          const w = clamp((t - cues.leave) / (cues.through + 0.5 - cues.leave), 0, 1)
          return w < 0.06 ? (w * w) / 0.12 / 0.97 : (w - 0.03) / 0.97
        })()
      pose.walked = d / cell
      pose.bow = ease(0.15, 0.5, t) * (1 - ease(0.8, 1.15, t))
      pose.sunk = ease(cues.clear, cues.cleared, t)
      return {
        ...pose,
        gone: ease(0, cues.fade, t),
        open: ease(cues.open, cues.opened, t) * (1 - ease(cues.fold, cues.folded, t)),
        out: t > cues.leave ? along(d) : undefined,
        stones: bridge.map(([sx, sz], i) => {
          const k = ease(cues.stones + i * 0.24, cues.stones + i * 0.24 + 0.55, t)
          return { x: sx, z: sz, size: k * (1 + 0.22 * Math.sin(k * Math.PI)) }
        }),
        ajar: ease(cues.door, cues.ajar, t),
        inside: d >= crossing ? t - cues.leave - ((cues.through + 0.5 - cues.leave) * crossing) / whole : -1,
      }
    },
  }
}

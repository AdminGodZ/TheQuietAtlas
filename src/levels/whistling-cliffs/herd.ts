import * as T from 'three'
import { tailor } from '../../world/tailor'
import type { Visit } from '../../world/isles/stage'
import { blend, goat, stance, type Pose } from './goat'
import { after, columns, home, type Herd } from './rules'
import site from './layout.json' with { type: 'json' }

const shelf = (i: number) => new T.Vector3(...(site.shelves[i] as [number, number, number]))
// Which way a goat looks when it has nothing better to do.
const facing = (goat: number, ledge: number) => {
  if (home[goat] === ledge) return ledge % columns === columns - 1 ? -1 : 1
  const x = ledge % columns
  return x < 2 ? 1 : x > 2 ? -1 : [1, -1, 1][goat]!
}
const turned = (goat: number, ledge: number) => facing(goat, ledge) * [1.02, 1.12, 0.94][goat]!

// Three characters. The proud one stands above it all, the greedy one is
// always eating, and the nervous one has already heard something.
const idle: Partial<Pose>[] = [
  { neck: 0.34, nod: 0.62, turn: 0.1, look: 0.2, ears: [-0.35, -0.2], slope: -0.02 },
  { neck: 1.95, nod: 1.05, turn: 0.35, look: 0.1, ears: [-0.25, 0.1], slope: 0.05, rise: -0.012, lids: 0.8 },
  { neck: 0.62, nod: 0.72, turn: -0.3, look: -0.45, ears: [0.1, -0.6], slope: 0.02, tail: 0.5 },
]
const licking: Partial<Pose> = {
  neck: 1.62,
  nod: 0.72,
  turn: 0.08,
  ears: [-0.1, -0.1],
  slope: 0.05,
  rise: -0.015,
  tail: 0.6,
  lids: 0.45,
}
const feet = (goat: number, listening: boolean): Pose['feet'] => {
  const s = [0.03, 0.045, 0.05][goat]!
  return listening
    ? [
        [0, 0, 0.015],
        [0, 0, 0.03],
        [0, 0, -0.045],
        [0, 0, 0.02],
      ]
    : [
        [0, 0, s],
        [0.004, 0, -s],
        [0, 0, -s * 1.3],
        [0, 0, s * 1.1],
      ]
}

export function herd(v: Visit) {
  const cut = tailor()
  const goats = site.herd.map((_, i) => {
    const g = goat(v.parts, cut, i)
    v.world.root.add(g.root)
    return g
  })
  const pose = (goat: number, h: Herd): Pose => {
    const listens = h.all || h.who === goat
    const ledge = h.at[goat]!
    if (!listens) return stance({ ...(home[goat] === ledge ? licking : idle[goat]), feet: feet(goat, false) })
    // Head up, both ears towards the stones, nothing moves. If the next call is
    // meant the other way round, it listens over its shoulder.
    const aside = -turned(goat, ledge)
    const back = h.back ? -Math.sign(aside) * 0.75 : 0
    return stance({
      neck: 0.06,
      nod: 0.4,
      turn: h.back ? back : aside * 0.55,
      look: h.back ? back : aside * 0.3,
      tilt: h.back ? 0.16 * Math.sign(back) : 0,
      ears: h.back ? [0.4, 1] : [1, 1],
      slope: -0.045,
      rise: 0.004,
      tail: 1.1,
      feet: feet(goat, true),
    })
  }
  const shown = goats.map(() => stance())
  let state: Herd = after('')
  function draw(from: Herd, to: Herd, f: number) {
    goats.forEach((g, i) => {
      const a = shelf(from.at[i]!),
        b = shelf(to.at[i]!)
      const jump = a.distanceTo(b)
      const s = f * f * (3 - 2 * f)
      g.root.position.lerpVectors(a, b, s)
      g.root.position.y += jump > 0.1 ? Math.sin(Math.PI * f) * (0.55 + 0.12 * jump) : 0
      const y0 = turned(i, from.at[i]!),
        y1 = turned(i, to.at[i]!)
      g.root.rotation.y = y0 + (y1 - y0) * s
      shown[i] = blend(pose(i, from), pose(i, to), s)
      g.draw(shown[i]!)
    })
    state = to
  }
  return {
    goats,
    draw,
    get state() {
      return state
    },
  }
}

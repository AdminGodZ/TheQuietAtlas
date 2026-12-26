import { Vector3 } from 'three'
import { elevation } from '../../physics/waves.ts'
import { clamp } from '../../world/motion.ts'
import { sequence } from '../../world/random.ts'
import { afloat, bow, curve, holds, plants, settled, steps, upper, type Curve } from './hanging.ts'
import { rooms } from './house.ts'
import { garden, whole } from './rules.ts'

// One court of plants in motion. What hangs is a net of knots that swing about their
// resting places and pull at each other along the stems. What is cut becomes a loose
// string of four points that falls, is caught by the water and drifts to its place.
const { exp, max, min, sin, PI } = Math
export const gone = 0,
  held = 1,
  loose = 2,
  floating = 3
// Everything falls as if the air were thick. It should look like silk, not like stones.
const gravity = 5.4
const down = new Vector3(0, -1, 0),
  up = new Vector3(0, 1, 0)
export interface Strand {
  curve: Curve
  aim: Vector3
  drop: Vector3
  grown: number
  glow: number
  phase: number
  lying: number
  mode: number
  // Which colour it has, and which of its ends hangs higher.
  colour: number
  top: number
  index: number
}
interface Knot {
  at: Vector3
  go: Vector3
  rest: Vector3
  size: number
  fixed: boolean
  // The stem that takes the blossom along when it falls.
  on: [stem: number, end: number] | null
  // Seconds after planting at which it opens.
  from: number
}
interface Body {
  stem: number
  strand: Strand
  go: Vector3[]
  long: number[]
  ties: [end: number, other: Body, end: number][]
  grip: { end: number; knot: Knot; left: number } | null
  wet: number
  roll: number
  spin: number
  sway: number
}
export interface Falling {
  // Something meets the water, with a speed in metres a second.
  splash(at: Vector3, speed: number, stem: Strand): void
  // A stem has just lost its hold.
  shed(stem: Strand): void
  // A blossom comes apart on the water.
  burst(at: Vector3): void
}

const [p, q, r] = [new Vector3(), new Vector3(), new Vector3()]
export function swinging(court: number, events: Falling) {
  const { stems, nodes, columns } = plants[court]!,
    room = rooms[court]!,
    all = whole(court),
    random = sequence(70 + court)
  const strands: Strand[] = stems.map(([, , colour], i) => ({
    curve: curve(),
    aim: room.n.clone(),
    drop: down.clone(),
    grown: 1,
    glow: 0,
    phase: random(),
    lying: 0,
    mode: held,
    colour,
    top: upper(court, i),
    index: i,
  }))
  const knots = new Map<number, Knot>()
  for (const n of nodes.keys())
    knots.set(n, {
      at: new Vector3(),
      go: new Vector3(),
      rest: room.site(...nodes.get(n)!),
      size: 1,
      fixed: holds(court, n),
      on: null,
      from: 0,
    })
  // The middle of a stem follows its ends a little late.
  const bend = stems.map(() => new Vector3()),
    bending = stems.map(() => new Vector3()),
    before = stems.map(() => new Vector3())
  const deepest = max(...[...steps[court]!.values()])
  const born = stems.map(([a, b]) => (min(steps[court]!.get(a)!, steps[court]!.get(b)!) / deepest) * 0.62)
  let left = all,
    long = stems.map(() => 1),
    bodies: Body[] = [],
    leaving: Body[] = [],
    ghosts: { strand: Strand; age: number }[] = [],
    growing = Infinity,
    preview = 0,
    chosen = -1,
    clock = 0

  // Where everything rests with the stems that are left.
  function aimFor(bits: number) {
    for (const [n, [a, y, s]] of settled(court, bits)) knots.get(n)!.rest.copy(room.site(a, y, s))
    long = stems.map(([a, b], i) =>
      bits & (1 << i) ? knots.get(a)!.rest.distanceTo(knots.get(b)!.rest) : long[i]!,
    )
  }
  const touches = (n: number, bits: number) =>
    stems.some(([a, b], i) => bits & (1 << i) && (a === n || b === n))
  function hang(i: number) {
    const [a, b] = stems[i]!,
      s = strands[i]!
    bow(court, i, knots.get(a)!.at, knots.get(b)!.at, s.curve)
    s.curve[1].add(bend[i]!)
    s.curve[2].add(bend[i]!)
    s.aim.copy(room.n)
    // What hangs from it trails a little behind.
    s.drop.set(-0.16 * bending[i]!.x, -1, -0.16 * bending[i]!.z).normalize()
  }
  function lay(i: number) {
    const s = strands[i]!,
      { curve: rest, drop } = afloat[court]![i]!
    s.mode = floating
    s.lying = s.grown = 1
    s.glow = 0
    rest.forEach((x, k) => s.curve[k]!.copy(x))
    s.aim.copy(up)
    s.drop.copy(drop)
  }
  // Show a court at rest. "drifting" are the stems that lie on the water.
  function reset(bits: number, drifting: number) {
    left = bits
    bodies = []
    leaving = []
    ghosts = []
    growing = Infinity
    preview = 0
    chosen = -1
    aimFor(bits)
    for (const [n, k] of knots) {
      k.at.copy(k.rest)
      k.go.set(0, 0, 0)
      k.size = touches(n, bits) || k.fixed ? 1 : 0
      k.on = null
    }
    strands.forEach((s, i) => {
      bend[i]!.set(0, 0, 0)
      bending[i]!.set(0, 0, 0)
      s.grown = 1
      s.glow = s.lying = 0
      if (bits & (1 << i)) {
        s.mode = held
        hang(i)
      } else if (drifting & (1 << i)) lay(i)
      else s.mode = gone
    })
  }

  // Stems in "bits" lose their hold. Those that hung together fall together. The one
  // that was cut still swings from its lower knot for a moment, if that knot stays.
  function drop(bits: number, cut = -1) {
    const next = left & ~bits
    const fresh: Body[] = []
    for (let i = 0; i < stems.length; i++) {
      if (!(bits & left & (1 << i))) continue
      const s = strands[i]!,
        [a, b] = stems[i]!
      hang(i)
      s.mode = loose
      s.grown = 1
      const c = s.curve
      const far = (k: number, m: number) => c[k]!.distanceTo(c[m]!)
      const ends = [knots.get(a)!, knots.get(b)!]
      // A slow turn of its own, so that no two pieces come down alike.
      const turn = p.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(1.5)
      const middle = q.copy(c[0]).add(c[3]).multiplyScalar(0.5)
      const go = [0, 1, 2, 3].map((k) =>
        ends[0]!.go
          .clone()
          .lerp(ends[1]!.go, k / 3)
          .add(r.copy(c[k]!).sub(middle).cross(turn))
          .addScaledVector(room.n, 0.25 * random()),
      )
      const body: Body = {
        stem: i,
        strand: s,
        go,
        long: [far(0, 1), far(1, 2), far(2, 3), far(0, 2), far(1, 3)],
        ties: [],
        grip: null,
        wet: -1,
        roll: 0,
        spin: (random() - 0.5) * 3.4,
        sway: 6.3 * random(),
      }
      if (i === cut) {
        const lower = 1 - s.top
        if (touches([a, b][lower]!, next)) body.grip = { end: 3 * lower, knot: ends[lower]!, left: 0.34 }
        go[3 * s.top]!.addScaledVector(up, 0.5)
      }
      fresh.push(body)
      events.shed(s)
    }
    fresh.forEach((one, k) => {
      for (const two of fresh.slice(k + 1))
        for (const e of [0, 1])
          for (const f of [0, 1]) {
            const n = stems[one.stem]![e]!
            if (n !== stems[two.stem]![f] || touches(n, next) || holds(court, n)) continue
            one.ties.push([3 * e, two, 3 * f])
          }
      for (const e of [0, 1]) {
        const n = stems[one.stem]![e]!,
          knot = knots.get(n)!
        if (!knot.fixed && !touches(n, next) && !knot.on) knot.on = [one.stem, 3 * e]
      }
    })
    bodies.push(...fresh)
    left = next
    aimFor(next)
    // Rid of the weight, what still hangs springs up and swings.
    if (cut >= 0)
      for (const n of stems[cut]!.slice(0, 2)) {
        const knot = knots.get(n)!
        if (!knot.fixed && touches(n, next))
          knot.go.add(p.set(0, 0.55 + 0.12 * fresh.length, 0)).addScaledVector(room.u, 0.5 * (random() - 0.5))
      }
    study()
    return fresh.length
  }
  // A knock against a stem, as when blades slip off it.
  function knock(i: number, way: Vector3) {
    bending[i]!.addScaledVector(way, 1.4)
    for (const n of stems[i]!.slice(0, 2)) knots.get(n)!.go.addScaledVector(way, 0.35)
  }
  const spirit = (s: Strand): Strand => ({
    ...s,
    curve: s.curve.map((c) => c.clone()) as Curve,
    aim: s.aim.clone(),
    drop: s.drop.clone(),
  })
  // Everything on the water goes under, and the court grows anew from its ribs.
  function plant() {
    // What is still in the air falls to the end first.
    const late = bodies.filter((b) => b.wet < 0)
    for (const b of late) Object.assign(b, { strand: spirit(b.strand), grip: null })
    leaving.push(...late)
    for (const s of strands)
      if (
        s.mode !== gone &&
        (s.mode !== held || Math.abs(s.grown) > 0.5) &&
        !late.some((b) => b.stem === s.index)
      )
        ghosts.push({ strand: spirit(s), age: 0 })
    left = all
    bodies = []
    aimFor(all)
    growing = 0
    for (const [n, k] of knots) {
      k.at.copy(k.rest)
      k.go.set(0, 0, 0)
      k.on = null
      if (!k.fixed) k.size = 0
      k.from = min(
        ...stems.flatMap(([a, b], i) =>
          a === n || b === n ? [born[i]! + (upperOf(i) === n ? 0 : 0.24)] : [],
        ),
      )
    }
    strands.forEach((s, i) => {
      s.mode = held
      s.lying = s.glow = 0
      s.grown = s.top ? -1e-5 : 1e-5
      bend[i]!.set(0, 0, 0)
      bending[i]!.copy(room.u).multiplyScalar(0.5 * (random() - 0.5))
      hang(i)
    })
  }
  const upperOf = (i: number) => stems[i]![strands[i]!.top]!
  // Pieces on the water that are no longer wanted sink.
  function clear(keep: number) {
    strands.forEach((s, i) => {
      if (s.mode !== floating || keep & (1 << i)) return
      ghosts.push({ strand: spirit(s), age: -0.5 * random() })
      s.mode = gone
    })
  }

  function study() {
    const bit = 1 << chosen
    preview = chosen < 0 || !(left & bit) ? 0 : left & ~garden(court).hanging(left & ~bit)
  }
  function swing(dt: number, gust: number) {
    for (const [n, k] of knots) {
      if (k.fixed || k.on || !touches(n, left)) continue
      const home = p.copy(k.rest)
      // Whatever hangs by the stem in question sags and trembles.
      if (preview && !touches(n, left & ~preview)) {
        home.y -= 0.075
        home.addScaledVector(room.n, 0.012 * sin(clock * 21 + n))
      }
      const deep = steps[court]!.get(n)!
      const wind = (0.22 + 1.5 * gust) * min(1.4, 0.35 * deep)
      const pull = 9 + 5 / deep
      k.go.x +=
        ((home.x - k.at.x) * pull - 0.95 * k.go.x + wind * sin(clock * 0.83 + k.rest.z * 0.9 + 0.3 * n)) * dt
      k.go.z +=
        ((home.z - k.at.z) * pull - 0.95 * k.go.z + wind * 0.8 * sin(clock * 0.67 + k.rest.x * 1.1)) * dt
      k.go.y += ((home.y - k.at.y) * 46 - 2.3 * k.go.y) * dt
      k.at.addScaledVector(k.go, dt)
    }
    // Stems do not stretch. Each correction travels on as speed, so a swing runs through the net.
    for (let round = 0; round < 2; round++)
      stems.forEach(([a, b], i) => {
        if (!(left & (1 << i))) return
        const one = knots.get(a)!,
          two = knots.get(b)!
        const wa = one.fixed ? 0 : 1,
          wb = two.fixed ? 0 : 1
        if (!(wa + wb)) return
        p.copy(two.at).sub(one.at)
        const now = p.length() || 1
        p.multiplyScalar(((now - long[i]!) / now / (wa + wb)) * 0.5)
        one.at.addScaledVector(p, wa)
        two.at.addScaledVector(p, -wb)
        one.go.addScaledVector(p, (wa * 0.6) / dt)
        two.go.addScaledVector(p, (-wb * 0.6) / dt)
      })
    stems.forEach(([a, b], i) => {
      if (!(left & (1 << i))) return
      const mean = p.copy(knots.get(a)!.go).add(knots.get(b)!.go).multiplyScalar(0.5)
      const push = q.copy(mean).sub(before[i]!)
      before[i]!.copy(mean)
      const f = bend[i]!,
        g = bending[i]!
      g.addScaledVector(push, -0.8)
      g.addScaledVector(f, -34 * dt).multiplyScalar(exp(-1.7 * dt))
      g.addScaledVector(room.n, 0.2 * (0.5 + 3 * gust) * sin(clock * 1.3 + 7 * strands[i]!.phase) * dt)
      f.addScaledVector(g, dt)
      f.clampLength(0, 0.3 * long[i]!)
      const s = strands[i]!
      const wanted = i === chosen ? 1 : preview & (1 << i) ? 0.62 : 0
      s.glow += (wanted - s.glow) * (1 - exp(-9 * dt))
      hang(i)
    })
  }
  const pairs = [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [0, 2, 0.3],
    [1, 3, 0.3],
  ] as const
  function fall(b: Body, dt: number) {
    const s = b.strand,
      c = s.curve,
      rest = afloat[court]![b.stem]!
    b.sway += dt * 4.1
    if (b.grip) {
      b.grip.left -= dt
      if (b.grip.left < 0) b.grip = null
    }
    const calm = b.wet < 0 ? 0 : min(1, b.wet / 1.1)
    for (let k = 0; k < 4; k++) {
      const at = c[k]!,
        go = b.go[k]!
      const water = elevation(at.x, at.z, clock) + 0.035
      if (b.wet < 0) {
        go.y -= gravity * dt
        // It sails from side to side like a leaf.
        go.addScaledVector(room.u, 0.9 * sin(b.sway + 0.7 * k) * dt)
        go.addScaledVector(room.n, 0.7 * sin(0.7 * b.sway + k) * dt)
        go.multiplyScalar(exp(-0.62 * dt))
      } else {
        // Drawn out along the lines on which it will lie.
        const w = 2.5 * calm
        go.x += ((rest.curve[k]!.x - at.x) * w * w - (2 * w + 1.6 * (1 - calm)) * go.x) * dt
        go.z += ((rest.curve[k]!.z - at.z) * w * w - (2 * w + 1.6 * (1 - calm)) * go.z) * dt
        go.y += ((water - at.y) * 70 - 9 * go.y) * dt
      }
      at.addScaledVector(go, dt)
      if (at.y < water && b.wet < 0) {
        b.wet = 0
        events.splash(at, -go.y, s)
        for (const [n, knot] of knots)
          if (knot.on?.[0] === b.stem && knot.size > 0) {
            events.burst(at)
            knots.get(n)!.size = 0
          }
      }
      // Later parts of the same stem slap down one after another.
      if (b.wet >= 0 && at.y < water && go.y < -1) {
        events.splash(at, -go.y, s)
        go.y *= 0.12
      }
    }
    if (b.grip) {
      c[b.grip.end]!.copy(b.grip.knot.at)
      b.go[b.grip.end]!.copy(b.grip.knot.go)
    }
    if (b.wet < 1.4)
      for (let round = 0; round < 3; round++) {
        if (b.wet < 0)
          for (const [e, other, f] of b.ties) {
            if (other.wet >= 0) continue
            const here = c[e]!,
              there = other.strand.curve[f]!
            p.copy(there).sub(here).multiplyScalar(0.5)
            here.add(p)
            there.sub(p)
            b.go[e]!.addScaledVector(p, 0.5 / dt)
            other.go[f]!.addScaledVector(p, -0.5 / dt)
          }
        pairs.forEach(([i, j, firm], k) => {
          p.copy(c[j]!).sub(c[i]!)
          const now = p.length() || 1
          p.multiplyScalar((((now - b.long[k]!) / now) * firm * (1 - calm)) / 2)
          c[i]!.add(p)
          c[j]!.sub(p)
          b.go[i]!.addScaledVector(p, 0.7 / dt)
          b.go[j]!.addScaledVector(p, -0.7 / dt)
        })
      }
    // In the air it turns about its own line and what hangs from it streams upwards.
    if (b.wet < 0) b.roll += b.spin * dt
    else {
      b.wet += dt
      const even = 2 * PI * Math.round(b.roll / (2 * PI))
      b.roll += (even - b.roll) * (1 - exp(-3.2 * dt))
    }
    const lie = calm * calm * (3 - 2 * calm)
    s.lying = lie
    r.copy(c[3]).sub(c[0]).normalize()
    s.aim.copy(room.n).lerp(up, lie).applyAxisAngle(r, b.roll).normalize()
    q.copy(b.go[1]!)
      .add(b.go[2]!)
      .multiplyScalar(-0.17 * (1 - lie))
    s.drop.copy(down).lerp(rest.drop, lie).add(q).normalize()
    s.glow *= exp(-3 * dt)
    if (b.wet > 5.5) {
      lay(b.stem)
      return false
    }
    return true
  }

  return {
    court,
    strands,
    knots,
    get left() {
      return left
    },
    // What does not belong to the court any more, but can still be seen.
    get ghosts() {
      return [...leaving.map((b) => b.strand), ...ghosts.map((g) => g.strand)]
    },
    // Whether there is anything to compute besides the breath of the wind.
    get busy() {
      return bodies.length > 0 || leaving.length > 0 || ghosts.length > 0 || growing < 1.4
    },
    get airborne() {
      return bodies.some((b) => b.wet < 0)
    },
    reset,
    drop,
    plant,
    clear,
    knock,
    // Show what hangs by one stem alone.
    show(i: number, still: boolean) {
      if (i === chosen) return
      chosen = i
      study()
      if (still)
        strands.forEach(
          (s, k) => (s.glow = s.mode === held ? (k === i ? 1 : preview & (1 << k) ? 0.62 : 0) : 0),
        )
    },
    tick(dt: number, time: number, gust: number) {
      clock = time
      if (left) swing(dt, gust)
      bodies = bodies.filter((b) => fall(b, dt))
      leaving = leaving.filter((b) => {
        fall(b, dt)
        if (b.wet < 0.3) return true
        ghosts.push({ strand: b.strand, age: 0 })
        return false
      })
      for (const k of knots.values()) if (k.on && k.size > 0) k.at.copy(strands[k.on[0]]!.curve[k.on[1]]!)
      for (const g of ghosts) {
        g.age += dt
        if (g.age > 0) for (const c of g.strand.curve) c.y -= 1.9 * g.age * dt + 0.1 * dt
      }
      if (ghosts.length) ghosts = ghosts.filter((g) => g.age < 0.75)
      if (growing < 1.4) {
        growing += dt
        strands.forEach((s, i) => {
          const f = clamp((growing - born[i]!) / 0.42, 0, 1)
          s.grown = (s.top ? -1 : 1) * max(1e-5, 1 - (1 - f) ** 2.2)
        })
        for (const k of knots.values()) {
          if (k.fixed) continue
          const f = clamp((growing - k.from) / 0.3, 0, 1)
          // A blossom opens a little too far and settles.
          k.size = f < 1 ? f * f * (3 - 2 * f) * (1 + 0.5 * sin(PI * f)) : 1
        }
        if (growing >= 1.4) strands.forEach((s) => (s.grown = 1))
      }
    },
    columns,
  }
}
export type Swinging = ReturnType<typeof swinging>

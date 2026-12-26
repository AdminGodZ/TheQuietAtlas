import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { ajar, perch, turned } from './poses'
import type { Props } from './props'
import { dust, smoke, spray } from './puffs'
import {
  bench,
  biscuit,
  bridged,
  candle,
  garden,
  gap,
  glass,
  gull,
  harbour,
  key,
  lock,
  pier,
  pump,
  ruler,
  spent,
  stove,
  teapot,
  tower,
  well,
  type Desk,
} from './rules'
import { height, outside, seat, sky, up, weight, type Hand } from './hand'
import { stir, thump } from './stir'
import layout from './layout.json'

const { sin, min, max, PI } = Math
const smooth = (x: number) => T.MathUtils.smootherstep(x, 0, 1)
/** One thing after the other. Each act is handed the time that has passed. */
export type Act = Generator<void, void, number>

const v3 = (p: readonly number[]) => new T.Vector3(p[0], p[1], p[2])
const lockAt = v3(layout.places.lock),
  pumpAt = v3(layout.pump),
  stoveAt = v3(layout.places.stove)
// Where the pump lets go of its water.
const nozzle = pumpAt.clone().add(new T.Vector3(0, 0.96, 0.72))
// What flies up where a giant comes down.
const ground: Record<number, number> = {
  [well]: 0xd9d2a6,
  [garden]: 0x9a7654,
  [harbour]: 0xe0d6c0,
  [tower]: 0xe4dac4,
  [gap]: 0xd8cdb4,
}

export function acts(v: Visit, p: Props, hand: Hand, audio: Song) {
  const { seen, drift } = hand
  const spot = new T.Vector3(),
    last = new T.Vector3(),
    tilt = new T.Quaternion(),
    pivot = new T.Vector3()
  // How far the doors of the cabinet, the gates and the lid stand open.
  let gate = 0

  function* wait(seconds: number, each?: (f: number, dt: number) => void): Act {
    for (let t = 0; t < seconds;) {
      const dt = yield
      t += dt
      each?.(min(1, t / seconds), dt)
    }
  }
  /** Follow a thing with a path, and let it swing by its speed. */
  function* along(i: number, seconds: number, step: (f: number) => void): Act {
    const s = seen[i]!
    for (let t = 0; t < seconds;) {
      const dt = yield
      t += dt
      last.copy(s.at)
      step(min(1, t / seconds))
      last.subVectors(s.at, last).divideScalar(max(dt, 1e-4))
      drift[i]!.lerp(last, min(1, dt * 9))
    }
  }
  function* together(...list: Act[]): Act {
    for (const act of list) act.next()
    let open = list
    while (open.length) {
      const dt = yield
      open = open.filter((act) => !act.next(dt).done)
    }
  }

  function cabinet(f: number) {
    p.doors[0].root.rotation.y = -f * ajar * 0.94
    p.doors[1].root.rotation.y = f * ajar
  }
  function gates(f: number) {
    gate = f
    p.gates[0].root.rotation.y = -1.35 * f
    p.gates[1].root.rotation.y = 1.35 * f
  }
  function cap(open: number) {
    p.lid.rotation.z = open
  }
  /** Where and how the island is for a state, once everything has come to rest. */
  function rest(s: Desk) {
    hand.rest(s)
    p.fire.burn(+s.lit)
    for (const o of p.swallows) o.visible = s.at[key] === garden
    p.crumbs.visible = s.at[biscuit] === pier
    cap(s.full ? 0.62 : 0)
    p.brim.visible = s.full
    p.brim.scale.setScalar(1)
    p.hose[0].root.visible = s.at[glass] === well
    p.hose[1].root.visible = !p.hose[0].root.visible
    p.handle.root.rotation.x = 0
    cabinet(+(s.at[key] === spent))
    gates(+s.sea)
    p.crew.show(s)
    p.water.fill(+s.sea)
    p.bird.sit(perch(s))
    p.nest.root.visible = gull(s) && s.at.every((place) => place !== tower)
    p.spout.stop()
    p.trickle.stop()
  }

  /** The sound of a small thing that is put down. */
  function set(i: number) {
    if (i === glass) audio.play('glass', 1245)
    else if (i === key || i === teapot) audio.play('strike', i === key ? 1046 : 698)
    else audio.play(i === ruler ? 'wood' : 'tap')
  }

  /** A giant comes down. Everything on the island feels it. */
  function land(i: number, place: number) {
    const s = seen[i]!
    const g = outside(s.at)
    const force = weight[i]!
    thump(g.x, g.z, force)
    const wet = place === gap && i !== ruler && i !== glass && i !== teapot
    if (wet) p.dust.burst(spray, { x: 11.8, y: 0.1, z: g.z }, 0xf2fbfa, 0.5, 0.7, 5.5)
    const r = [1.9, 1.3, 1.45, 0.85, 1.2, 1.4][i]!
    const wide = i === key || i === ruler
    if (!wide)
      p.dust.burst(dust, { ...spot.copy(g).setY(place === gap ? 1.85 : g.y) }, ground[place]!, 0.85, r, 2.6)
    else {
      // A long thing raises a cloud at both ends.
      const d = new T.Vector3(1.7, 0, 0).applyQuaternion(s.turn)
      for (const k of [-1, 1])
        p.dust.burst(dust, { x: g.x + k * d.x, y: g.y, z: g.z + k * d.z }, ground[place]!, 0.62, 0.8, 1.7)
    }
    audio.play('giant', force)
    if (wet) audio.play('splash')
    hand.rock(i, i === key ? 0.4 : 1)
    p.him.startle(force)
    p.him.look(g.clone().addScaledVector(up, 1.5), 2.6)
    p.crew.jump(force)
    for (let j = 0; j < seen.length; j++) if (j !== i) hand.shiver(j, 0.5 * force)
    v.gust(0.8 * force)
  }

  /** The giant clings to the ground for a moment before it comes free. */
  function* tug(i: number): Act {
    const s = seen[i]!
    const g = outside(s.at)
    audio.play('loft', 0.4)
    yield* wait(0.36, (f) => hand.shiver(i, 0.5 + 0.6 * f))
    s.shiver = 0
    thump(g.x, g.z, 0.32)
    p.dust.burst(dust, { x: g.x, y: g.y - 0.1, z: g.z }, 0xcdbf9a, 0.62, 1.2, 1.5)
  }
  /** What happens as soon as a thing leaves its place. */
  function leave(i: number, s: Desk) {
    const place = s.at[i]
    if (i === key && place === garden) {
      for (const o of p.swallows) o.visible = false
      audio.play('flap')
    }
    if (i === glass && place === well && !s.covered) {
      // The well can breathe again, and water shoots into the hose.
      p.hose[0].root.visible = false
      p.hose[1].root.visible = true
      audio.play('steam')
      p.dust.burst(spray, { x: 3.0, y: 2.4, z: -1.2 }, 0xeffaf8, 0.26, 0.2, 2.4)
    }
    if (i === ruler && place === gap) p.crew.clear()
    if (i === teapot && place === harbour) p.crew.lighten()
    if (i === biscuit && place === pier) p.crumbs.visible = false
  }

  /** From wherever a thing is to the air above a place. */
  function* bring(
    i: number,
    to: { at: T.Vector3; turn: T.Quaternion; giant: boolean },
    high: number,
    lone = 1,
  ): Act {
    const s = seen[i]!
    const was = s.rise < sky
    const from = s.at.clone(),
      turn = s.turn.clone(),
      rise = s.rise
    const via = to.at.clone().addScaledVector(up, high)
    const far = from.distanceTo(via)
    const arc = (0.05 + 0.15 * far) * lone
    const there = outside(to.at)
    if (was && !to.giant) audio.play('loft', 1)
    else audio.play('cloth')
    yield* along(i, 0.34 + 0.15 * far + (was && !to.giant ? 0.5 : 0), (f) => {
      const u = smooth(f)
      s.at.lerpVectors(from, via, u)
      s.at.y += arc * sin(PI * u)
      s.turn.copy(turn).slerp(to.turn, u)
      if (was && !to.giant) {
        // Up into the sky, faster and faster.
        s.rise = rise + (sky - rise) * min(1, f * 1.25) ** 2.1
        hand.loom(i, 1 - f, undefined, 0.6 * (1 - f))
      } else if (was) {
        s.rise = rise * (1 - u) + 1.6 * sin(PI * u)
        hand.loom(i, 1, undefined, 0.7)
      } else if (to.giant) {
        s.rise = sky
        hand.loom(i, min(1, 2.4 * f), there)
      }
      p.him.look(s.at, 0.8)
    })
  }

  /** Down onto its place: a small hand movement, and outside a mountain that falls. */
  function* lower(
    i: number,
    to: { at: T.Vector3; turn: T.Quaternion; giant: boolean },
    high: number,
    place: number,
  ): Act {
    const s = seen[i]!
    const start = min(s.rise, sky - 0.01)
    if (!to.giant) {
      yield* along(i, 0.24 + 0.2 * high, (f) => {
        s.at.copy(to.at).addScaledVector(up, high * (1 - f * f))
        s.turn.slerp(to.turn, 0.2)
      })
      s.at.copy(to.at)
      s.turn.copy(to.turn)
      drift[i]!.set(0, 0, 0)
      set(i)
      hand.rock(i, 0.35)
      return
    }
    const there = outside(to.at)
    let fell = false
    yield* along(i, start > 6 ? 1.6 : 1.05, (f) => {
      // It comes slowly to a hand's breadth above the ground, and is let go.
      const u = smooth(min(1, f / 0.87)),
        w = max(0, (f - 0.87) / 0.13)
      s.rise = start * (1 - u) ** 1.35
      s.at.copy(to.at).addScaledVector(up, (high - 0.05) * (1 - u) + 0.05 * (1 - w * w))
      s.turn.slerp(to.turn, 0.14)
      hand.loom(i, 1, there, 0.35 + 0.65 * u)
      if (u > 0.35 && !fell) {
        fell = true
        audio.play('loom')
      }
      p.him.look(u < 0.4 ? s.at : outside(s.at).addScaledVector(up, s.rise), 0.8)
    })
    s.at.copy(to.at)
    s.turn.copy(to.turn)
    s.rise = 0
    drift[i]!.set(0, 0, 0)
    land(i, place)
  }

  /** The bird follows its biscuit, or goes back to its tower. */
  function call(s: Desk) {
    const span = p.bird.fly(perch(s))
    if (!span) return
    audio.play('voice', 990)
    audio.play('flap')
  }

  function* turnKey(s1: Desk): Act {
    const s = seen[key]!
    const shutAt = turned(0)
    const back = new T.Quaternion()
    p.him.look(lockAt, 3)
    yield* along(key, 0.32, (f) => {
      s.at.copy(shutAt.at)
      s.at.z += 0.2 * (1 - smooth(f))
      s.turn.copy(shutAt.turn)
    })
    drift[key]!.set(0, 0, 0)
    audio.play('tap')
    yield* wait(0.45, (f) => {
      back.setFromAxisAngle(new T.Vector3(0, 0, 1), (PI / 2) * smooth(f))
      s.turn.copy(shutAt.turn).premultiply(back)
    })
    audio.play('gear')
    const twist = back.clone()
    // The doors swing open, and what stood behind them comes out to the bench.
    const [pot, bun] = [seat(s1, teapot), seat(s1, biscuit)]
    yield* together(
      wait(1.15, (f) => {
        const open = 1 - (1 - f) ** 3 * Math.cos(f * 5)
        cabinet(open)
        const pose = turned(open)
        s.at.copy(pose.at)
        twist.setFromAxisAngle(up, open * ajar).multiply(back)
        s.turn.copy(shutAt.turn).premultiply(twist)
      }),
      after(0.35, () => audio.play('wood'), hop(teapot, pot)),
      after(0.75, () => {}, hop(biscuit, bun)),
    )
  }
  function* after(seconds: number, first: () => void, act: Act): Act {
    yield* wait(seconds)
    first()
    yield* act
  }
  /** A small thing jumps to a place in the workshop. */
  function* hop(i: number, to: ReturnType<typeof seat>): Act {
    yield* bring(i, to, 0.16, 1.7)
    yield* lower(i, to, 0.16, bench)
  }

  function* draw(): Act {
    const pot = seen[teapot]!
    const into = pot.at.y + 0.34
    const way = new T.Vector3(0, 0, 0.1)
    p.him.look(nozzle, 4)
    yield* wait(0.3, (f) => cap(1.25 * smooth(f)))
    p.brim.visible = true
    for (let i = 0; i < 3; i++) {
      audio.play('turn')
      yield* wait(0.26, (f) => (p.handle.root.rotation.x = -0.62 * smooth(f)))
      audio.play('water')
      yield* wait(0.46, (f) => {
        p.handle.root.rotation.x = -0.62 + 0.8 * smooth(f) - 0.18 * smooth((f - 0.7) / 0.3)
        p.trickle.flow(nozzle, way, into, f * 4, max(0, (f - 0.72) / 0.28))
        // Deep inside at first, then up to the brim.
        p.brim.scale.setScalar(0.62 + 0.38 * ((i + f) / 3))
        if (f > 0.3) hand.shiver(teapot, 0.16)
      })
    }
    p.trickle.stop()
    p.dust.burst(spray, { x: nozzle.x, y: into, z: nozzle.z }, 0xeffaf8, 0.12, 0.08, 1.3)
    yield* wait(0.3, (f) => cap(1.25 - 0.63 * smooth(f)))
  }

  /** The giant teapot bows over the dock and lets the sea in. */
  function* pour(): Act {
    const s = seen[teapot]!
    const at = s.at.clone(),
      turn = s.turn.clone()
    const ahead = new T.Vector3(1, 0, 0).applyQuaternion(turn)
    const across = new T.Vector3(0, 0, 1).applyQuaternion(turn)
    pivot.copy(at).addScaledVector(ahead, 0.17)
    const lean = (a: number) => {
      tilt.setFromAxisAngle(across, -a)
      s.turn.copy(turn).premultiply(tilt)
      s.at.copy(at).sub(pivot).applyQuaternion(tilt).add(pivot)
    }
    const lip = new T.Vector3(),
      way = new T.Vector3(),
      foot = new T.Vector3()
    const dock = layout.dock.floor + 0.05
    let level = 0,
      splashed = 0
    const flow = (head: number, tail: number) => {
      outside(lip.set(0.372, 0.335, 0).applyQuaternion(s.turn).add(s.at)).toArray(spotArray)
      lip.fromArray(spotArray)
      way.copy(ahead).multiplyScalar(1.5).setY(0.1)
      p.spout.flow(lip, way, dock * (1 - level) - 0.05, head, tail)
      p.spout.foot(foot)
    }
    p.him.look(outside(at), 6)
    yield* wait(0.35)
    audio.play('turn')
    yield* wait(0.9, (f) => lean(0.3 * smooth(f)))
    audio.play('pour')
    const spill = 3.7
    let gone = false
    yield* wait(spill, (f, dt) => {
      const t = f * spill
      lean(0.3 + 0.13 * smooth(f * 1.2) + 0.008 * sin(t * 7))
      flow(t * 2.4, max(0, (t - 3.15) * 2.4))
      level = smooth((t - 0.35) / 3.2)
      p.water.fill(level)
      p.crew.fill(level)
      p.brim.scale.setScalar(max(0.5, 1 - 0.5 * f))
      splashed -= dt
      if (splashed < 0 && t > 0.4 && t < 3.3) {
        splashed = 0.3
        p.dust.burst(spray, foot, 0xf4fcfb, 0.42, 0.25, 3)
        thump(foot.x, foot.z, 0.16)
      }
      if (t > 2.3 && !gone) {
        gone = true
        audio.play('gear')
      }
      gates(smooth((t - 2.3) / 1.4))
    })
    p.spout.stop()
    p.brim.visible = false
    audio.play('boat')
    yield* wait(0.8, (f) => {
      lean(0.43 * (1 - smooth(f)))
      cap(0.62 * (1 - smooth(f)))
    })
    s.at.copy(at)
    s.turn.copy(turn)
    thump(outside(at).x, outside(at).z, 0.4)
    audio.play('giant', 0.4)
  }
  const spotArray = [0, 0, 0]

  /** Up there the wind blows a naked flame out. */
  function* gustOut(): Act {
    audio.play('leaf')
    v.gust(1)
    yield* wait(1.25, (f) => {
      stir.squall.value = 0.5
      p.fire.burn(1 - 0.35 * f - 0.65 * smooth((f - 0.72) / 0.28), min(1, f * 1.9))
    })
    p.fire.burn(0)
    const wick = outside(seen[candle]!.at)
    p.dust.burst(smoke, { x: wick.x, y: wick.y + 2.75, z: wick.z }, 0xaab0b4, 0.55, 0.15, 1.1)
    audio.play('steam')
    yield* wait(0.5)
  }

  /** What follows from a move, once the thing stands where it belongs. */
  function* follow(i: number, place: number, s0: Desk, s1: Desk): Act {
    p.crew.turnTo(s1)
    call(s1)
    if (i === glass && place === well) {
      p.hose[0].root.visible = true
      p.hose[1].root.visible = false
      audio.play('steam')
    }
    if (i === biscuit) p.crumbs.visible = place === pier
    if (i === teapot && place === pump && !s0.full) yield* draw()
    if (i === teapot && place === harbour && s0.full) {
      yield* pour()
      p.crew.fill(1)
    }
    if (i === candle && place === stove && !s0.lit && s1.lit) {
      p.him.look(stoveAt, 2)
      audio.play('ignition')
      yield* wait(0.6, (f) => p.fire.burn(1.35 * smooth(f * 1.6) - 0.35 * smooth(f * 2 - 1)))
    }
    if (i === candle && s0.lit && !s1.lit) yield* gustOut()
    if (i === ruler && bridged(s1)) p.him.smile()
    p.nest.root.visible = gull(s1) && s1.at.every((at) => at !== tower)
  }

  /** The glass goes over the candle, or comes off again. */
  function* cover(s1: Desk): Act {
    const s = seen[glass]!
    const one = seen[candle]!
    p.him.look(one.at, 2)
    if (s1.covered) {
      // Both stand still on the bench. The glass flies over and slips down.
      const over = { at: one.at.clone(), turn: one.turn.clone(), giant: false }
      yield* bring(glass, over, 0.52)
      yield* along(glass, 0.5, (f) => {
        s.at.copy(over.at).addScaledVector(up, 0.52 * (1 - smooth(f)))
        s.turn.slerp(over.turn, 0.2)
      })
      drift[glass]!.set(0, 0, 0)
      hand.pair = true
      audio.play('glass', 1480)
    } else {
      hand.pair = false
      const at = s.at.clone()
      yield* along(glass, 0.42, (f) => s.at.copy(at).addScaledVector(up, 0.52 * smooth(f)))
      const to = seat(s1, glass)
      yield* bring(glass, to, 0.2)
      yield* lower(glass, to, 0.2, bench)
    }
  }

  /** Take a thing from where it is to a place, with everything that follows. */
  function* move(i: number, place: number, s0: Desk, s1: Desk, lifted: boolean): Act {
    const s = seen[i]!
    if (!lifted) {
      if (s.rise < sky) yield* tug(i)
      leave(i, s0)
    }
    if (place === lock) {
      const t = turned(0)
      yield* bring(i, { at: t.at.clone().add(new T.Vector3(0, 0, 0.2)), turn: t.turn, giant: false }, 0)
      yield* turnKey(s1)
    } else {
      const to = seat(s1, i)
      const high = to.giant ? 0.5 : 0.22
      yield* bring(i, to, high)
      yield* lower(i, to, high, place)
    }
    yield* follow(i, place, s0, s1)
  }

  /** Back to where it came from, without a word. */
  function* back(i: number, s: Desk): Act {
    const to = seat(s, i)
    const high = to.giant ? 0.3 : 0.12
    yield* bring(i, to, high, 0.6)
    yield* lower(i, to, high, s.at[i]!)
    p.crew.turnTo(s)
    if (i === glass && s.at[glass] === well && !s.covered) {
      p.hose[0].root.visible = true
      p.hose[1].root.visible = false
    }
    p.crumbs.visible = s.at[biscuit] === pier
  }

  /** It hovers over the place, one sees why it cannot stay, and it goes home. */
  function* refuse(i: number, place: number, s: Desk, lifted: boolean): Act {
    const one = seen[i]!
    if (!lifted) {
      if (one.rise < sky) yield* tug(i)
      leave(i, s)
    }
    const other = s.at.findIndex(
      (at, j) => j !== i && at === place && place !== bench && !(i === glass && s.covered),
    )
    const to = seat({ ...s, at: s.at.map((at, j) => (j === i ? place : at)) }, i)
    if (place === lock) {
      const t = turned(0)
      to.at.copy(t.at).add(new T.Vector3(0, -0.12, 0.3))
    }
    const guarded = place === tower && gull(s) && other < 0
    // On top of what stands there, if something does.
    const top = other >= 0 ? height[other]! : 0
    const high = guarded ? 0.25 : max(0.1, top + 0.03)
    yield* bring(i, to, high + 0.24)
    if (to.giant) {
      const start = min(one.rise, sky - 0.01)
      yield* along(i, start > 6 ? 1.15 : 0.45, (f) => {
        one.rise = start * (1 - smooth(f)) ** 1.35
        one.at.copy(to.at).addScaledVector(up, high + 0.24 - 0.22 * smooth(f))
        hand.loom(i, 1, outside(to.at), 0.6)
        p.him.look(one.at, 0.6)
        if (guarded && f > 0.35) p.bird.scold()
      })
      one.rise = 0
    } else
      yield* along(i, 0.22, (f) => one.at.copy(to.at).addScaledVector(up, high + 0.24 - 0.22 * smooth(f)))
    if (guarded) {
      // The gull lets nothing onto its lighthouse. It screams and flaps until
      // the thing has gone.
      audio.play('voice', 1180)
      audio.play('flap')
      const at = one.at.clone()
      yield* along(i, 1.1, (f) => {
        p.bird.scold()
        one.at.copy(at)
        one.at.x -= 0.13 * smooth(f * 2.2)
        one.at.y += 0.16 * smooth(f * 2) + 0.012 * sin(f * 40)
        hand.loom(i, 1, undefined, 0.4)
        hand.shiver(i, 0.8)
      })
      audio.play('voice', 1320)
    } else if (other >= 0) {
      // Taken. It knocks against what stands there, and that knocks back.
      const at = one.at.clone()
      for (const k of [1, 0.6]) {
        yield* along(i, 0.3, (f) => {
          one.at.copy(at).addScaledVector(up, -0.02 + 0.07 * k * Math.abs(sin(PI * f)))
          hand.loom(i, +to.giant, undefined, 0.3)
        })
        hand.shiver(other, k)
        hand.shiver(i, 0.6 * k)
        audio.play(i === glass || other === glass ? 'glass' : 'wood', 880)
        if (to.giant) thump(outside(to.at).x, outside(to.at).z, 0.3 * k)
      }
    } else if (place === pump && i === teapot) {
      // The well cannot breathe below its glass. The pump coughs up a drop.
      const under = seen[glass]!
      yield* wait(0.2, (f) => cap(1.25 * smooth(f)))
      for (const k of [1, 0.6]) {
        audio.play('turn')
        yield* wait(0.26, (f) => (p.handle.root.rotation.x = -0.62 * k * smooth(f)))
        audio.play('valve')
        yield* wait(0.42, (f) => {
          p.handle.root.rotation.x = -0.62 * k + 0.62 * k * smooth(f)
          under.shiver = max(under.shiver, 1.1 * k)
          p.hose[0].root.position.y = 0.03 * k * Math.abs(sin(f * 22))
        })
        p.dust.burst(smoke, nozzle, 0xe8e2d2, 0.16, 0.05, -0.5)
      }
      p.hose[0].root.position.y = 0
      p.him.look(outside(under.at).addScaledVector(up, 2.5), 2)
      const g = outside(under.at)
      thump(g.x, g.z, 0.22)
      yield* wait(0.5, (f) => cap(1.25 * (1 - smooth(f))))
    } else {
      // It does not belong here and shakes its head.
      const turn = one.turn.clone(),
        no = new T.Quaternion()
      audio.play('tap')
      yield* wait(0.62, (f) => {
        no.setFromAxisAngle(up, 0.42 * sin(f * PI * 5) * (1 - f))
        one.turn.copy(turn).premultiply(no)
        if (to.giant) hand.loom(i, 1)
      })
    }
    yield* back(i, s)
  }

  return {
    rest,
    move,
    cover,
    back,
    refuse,
    tug,
    leave,
    wait,
    call,
    /** A locked cabinet rattles. */
    *rattle(): Act {
      audio.play('wood')
      yield* wait(0.45, (f) => cabinet(0.035 * Math.abs(sin(f * 21)) * (1 - f)))
      cabinet(0)
    },
    get gate() {
      return gate
    },
  }
}
export type Acts = ReturnType<typeof acts>

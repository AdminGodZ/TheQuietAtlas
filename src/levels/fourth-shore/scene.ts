import type { Visit } from '../../world/isles/stage'
import { clamp } from '../../world/motion'
import { dim, settle, space } from './body'
import type { edges } from './edges'
import type { frame } from './frame'
import type { garden } from './garden'
import type { hands } from './hands'
import type { gate } from './door'
import { ending, type Ending } from './finale'
import { petal, station } from './mirages'
import { gateOf, grown, thing, type Thing } from './places'
import { middle, type play, type Pose } from './play'
import * as rules from './rules'
import { cell, layers, petals, slice, type Layer, type Slice, type Three } from './space'
import type { swing } from './swing'
import { beside, spot, tall } from './tour'
import type { traveller } from './traveller'

const dot = (a: Three, b: Three) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const less = (a: Three, b: Three) => a.map((v, i) => v - b[i]!) as Three

// Puts what the game says into the picture, and touches only what has changed: a
// step moves the traveller, a push moves one lantern, and only a turn lays the
// whole garden anew.
export function stage(cast: {
  v: Visit
  game: ReturnType<typeof play>
  ground: ReturnType<typeof frame>
  court: ReturnType<typeof garden>
  walker: ReturnType<typeof traveller>
  grip: ReturnType<typeof edges>
  reach: ReturnType<typeof hands>
  door: ReturnType<typeof gate>
}) {
  const { v, game, ground, court, walker, grip, reach, door } = cast
  let base: Slice | undefined,
    all: Layer[] = [],
    laid = '',
    lit = '',
    posed = '',
    fitted: rules.Shore | undefined
  let last: ReturnType<typeof ending> | undefined
  // A planter or a lantern that was touched from afar trembles a little.
  let poked: { at: Three; power: number } | undefined
  let x = 0,
    z = 0

  function lay(pose: Pose & Partial<Ending>) {
    const hidden = rules.views[pose.view]![2]
    // At rest it does not matter where in the picture the pivot lies.
    const key = [
      pose.act,
      pose.view,
      pose.turning,
      pose.angle,
      pose.angle || pose.sliding ? pose.pivot : pose.pivot[hidden],
      space.steep.value > 0,
      tall(),
      pose.gone,
      pose.open,
    ].join()
    if (key === laid) return false
    laid = key
    ground.act(pose.act)
    court.fill(pose.act)
    base = slice(pose.pivot, pose.view, pose.turning, pose.angle)
    const own = layers(base).filter((l) => !l.n)
    const { open = 0, gone = 0 } = pose
    if (open) all = settle(base, petal(open, own[0]!.half), false, [...own, ...petals(base)])
    else if (gone >= 1) all = settle(base, station, false, own)
    else {
      const faint = (n: number) => {
        const s = station(n)
        return n ? { ...s, veil: 1 - (1 - s.veil) * (1 - gone) } : s
      }
      all = settle(base, faint, pose.sliding)
    }
    ground.draw(all)
    court.draw(base, all, open > 0)
    const here = own[0]!
    beside.right = all.some((l) => l.n === 1)
    grip.fit(here.half[0] * cell, here.half[1] * cell)
    return true
  }
  function place(pose: Pose & Partial<Ending>, still: boolean) {
    const s = base!,
      here = all.find((l) => !l.n)!
    const d = less(pose.at, s.pivot)
    x = (dot(d, s.across) - here.middle[0]) * cell
    z = -(dot(d, s.into) - here.middle[1]) * cell
    if (pose.out) {
      x = pose.out.x
      z = pose.out.z
      walker.face(pose.out.facing, still)
    }
    walker.stand(pose.at, x, z)
    if (pose.heading) {
      const right = dot(pose.heading, s.across),
        away = dot(pose.heading, s.into)
      if (Math.hypot(right, away) > 0.05) walker.face(Math.atan2(right, -away), still)
    }
    walker.act(pose)
    walker.dream(Math.min(1, space.stir.value * 3))
    spot.x = x
    spot.z = z
    spot.facing = walker.facing
  }
  // A stone of the way out, given in the picture, wherever the slice lies.
  function stone({ x: sx, z: sz, size }: Ending['stones'][number]): Thing {
    const s = base!,
      here = all.find((l) => !l.n)!
    const u = sx / cell + here.middle[0],
      w = -sz / cell + here.middle[1]
    const at = s.pivot.map((p, i) => p + s.across[i]! * u + s.into[i]! * w) as Three
    return thing('Step', at, { size: size * 0.92, turn: sx })
  }
  let trees = new Set<number>(),
    wood = -1
  spot.screened = (px, pz) => {
    const { act, at, lanterns } = fitted ?? game.state
    if (!rules.acts[act]) return false
    if (act !== wood) {
      wood = act
      const tall = grown(act).filter((t) => t.name.endsWith('Tree'))
      trees = new Set(tall.map((t) => rules.cellAt(t.at.map(Math.floor))))
    }
    const c = reach.cellAt(px, pz)
    return c >= 0 && (c === at || trees.has(c) || lanterns.includes(c))
  }
  // Whether a planter or a lantern stands at a place in the picture.
  spot.blocked = (px, pz) => {
    const { at, act, lanterns } = fitted ?? game.state
    if (!rules.acts[act]) return false
    const c = reach.cellAt(px, pz)
    // The walls stand to the right and at the back.
    if (c < 0) return px > 5 || pz < -5
    return c !== at && (rules.wall(act, c) || lanterns.includes(c))
  }
  return {
    get x() {
      return x
    },
    get z() {
      return z
    },
    poke(c: number) {
      poked = { at: middle(c), power: 0.55 }
    },
    reset() {
      laid = lit = posed = ''
      last = undefined
      door.draw(0, -1)
      fitted = undefined
      poked = undefined
      walker.face(0.3, true)
    },
    tick(dt: number) {
      if (poked && (poked.power -= dt * 1.1) <= 0) poked = undefined
    },
    show(turning: ReturnType<typeof swing>, now: number) {
      const { camera, target, still } = v.world
      const down = (camera.y - target.y) / camera.distanceTo(target)
      const steep = clamp((down - 0.8) / 0.18, 0, 1)
      if (steep !== space.steep.value) {
        space.steep.value = steep
        dim()
      }
      let pose: Pose & Partial<Ending> = game.pose()
      const over = v.ending && !game.waiting
      if (over) {
        last ??= ending(game.finished)
        pose = last.at(still ? last.portrait : now)
      }
      space.keep.value = over ? 1 : 0
      if (turning.angle) {
        pose.turning = turning.way
        pose.angle = turning.angle
      }
      const struck = pose.struck ?? (poked && { ...poked, lantern: -1 })
      if (pose.struck && pose.struck.lantern >= 0) {
        // The stone answers with a hair of movement, and stays where it is.
        const i = pose.struck.lantern
        pose.lanterns[i] = pose.lanterns[i]!.map(
          (n, k) => n + pose.heading![k]! * 0.035 * pose.struck!.power,
        ) as Three
      }
      space.struck.value.set(...(struck?.at ?? ([0, 0, 0] as const)), struck?.power ?? 0)
      space.sunk.value = pose.sunk
      space.hub.value.set(...pose.pivot)
      const again = lay(pose)
      const steps = (pose.stones ?? []).filter((s) => s.size > 0.01)
      const lamps = pose.lanterns.join() + steps.map((s) => s.size).join()
      if (again || lamps !== lit) {
        lit = lamps
        court.move(base!, all, pose.lanterns, steps.map(stone))
        const glow = space.lamps.value
        for (let i = 1; i < glow.length; i++) {
          const at = pose.lanterns[i - 1]
          if (at) glow[i]!.set(...at, 1.5 * (over ? 1 : 1 - pose.sunk))
          else glow[i]!.set(0, 0, 0, 0)
        }
      }
      place(pose, still)
      if (over) door.draw(pose.ajar!, pose.inside!)
      walker.body.visible = !(over && pose.inside! > 0.25)
      const { kind } = game
      reach.shut(over || !!pose.angle || kind === 'cross')
      if (fitted !== game.state) {
        reach.fit((fitted = game.state))
        const { at, view } = fitted
        spot.gate = (gateOf(view, rules.along(at, rules.views[view]![2])) + 0.5) * cell - 5
      }
      const look = [x, z, pose.effort, pose.curl, pose.spin, pose.sunk, pose.bow, walker.facing].join()
      if (again || look !== posed || struck || over) {
        posed = look
        v.world.invalidate(true)
      }
    },
  }
}

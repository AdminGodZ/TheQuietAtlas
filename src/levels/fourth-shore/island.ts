import { Vector3 } from 'three'
import asset from '../../assets/fourth-shore/shore.glb?url'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { journey } from '../../world/isles/travel'
import { music } from '../../world/isles/sound'
import { beside, light, opening, orbit, spot, tall, tour, views } from './tour'
import { expanse } from './void'
import { frame } from './frame'
import { garden } from './garden'
import { dim, settle, space } from './body'
import { traveller } from './traveller'
import { edges } from './edges'
import { station } from './mirages'
import { swing } from './swing'
import { cell, sliceAt } from './space'
import { clamp } from '../../world/motion'
import * as rules from './rules'

const up = new Vector3(0, 1, 0)
export const load = prepare(asset, makeIsland)

export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([0, 3, 0])
    expanse(root, root.parent)
    yield
    const ground = frame(root)
    yield
    const court = garden(root, v.parts.piece)
    yield
    const walker = traveller(root, v.parts.piece)
    yield
    const trip = journey<rules.Shore>(v, rules, () => 0)
    const grip = edges(root)
    const turning = swing(lay, (way) => trip.change(rules.turn(trip.state, way)))
    function show(s: rules.Shore) {
      ground.act(s.act)
      court.fill(s)
      lay()
    }
    let upright = tall()
    function lay() {
      upright = tall()
      const slice = sliceAt(trip.state, turning.turning, turning.angle)
      const all = settle(slice, station)
      ground.draw(all)
      court.draw(slice, all)
      const glow = space.lamps.value
      for (let i = 1; i < glow.length; i++) {
        const c = trip.state.lanterns[i - 1]
        if (c === undefined) glow[i]!.set(0, 0, 0, 0)
        else glow[i]!.set(...([0, 1, 2].map((k) => rules.along(c, k) + 0.5) as [number, number, number]), 1.5)
      }
      const here = all.find((l) => !l.n)!
      beside.right = all.some((l) => l.n === 1)
      const [u, w] = here.middle
      grip.fit(here.half[0] * cell, here.half[1] * cell)
      spot.x = -u * cell
      spot.z = w * cell
      walker.stand(slice.pivot, spot.x, spot.z, spot.facing)
      walker.dream(Math.min(1, space.stir.value * 3))
      v.world.invalidate(true)
    }
    // Whether a planter or a lantern stands at a place in the picture.
    spot.blocked = (x, z) => {
      const s = trip.state
      if (rules.complete(s)) return false
      const [right, away] = rules.views[s.view]!
      const p = [0, 1, 2].map((axis) => rules.along(s.at, axis))
      p[right] = p[right]! + Math.round((x - spot.x) / cell)
      p[away] = p[away]! - Math.round((z - spot.z) / cell)
      if (p.some((v) => v < 0 || v >= rules.size)) return Math.max(...p) >= rules.size
      const c = rules.cellAt(p)
      return rules.wall(s.act, c) || s.lanterns.includes(c)
    }
    if (import.meta.env.DEV)
      (globalThis as { half?: unknown }).half = (angle: number, way: 0 | 1 = 0) => turning.set(angle, way)
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        ownHorizon: true,
        clearAir: true,
        probe: [0, 7, 1],
        optics: { bloom: 0.16, defocus: 0.12, haze: 0.05, vignette: 0.12 },
        duration: 7,
      },
      {
        reset(text) {
          turning.reset()
          trip.reset(text)
          show(trip.state)
        },
        tick(dt) {
          trip.tick(dt)
          turning.tick(dt)
        },
        settle() {
          trip.settle()
          turning.finish()
        },
        draw(time) {
          // A phone was turned: the mirages find other places.
          if (upright !== tall()) lay()
          const { camera, target } = v.world
          const down = (camera.y - target.y) / camera.distanceTo(target)
          const steep = clamp((down - 0.8) / 0.18, 0, 1)
          if (steep !== space.steep.value) {
            const again = !steep !== !space.steep.value
            space.steep.value = steep
            dim()
            if (again) lay()
          }
          walker.draw(time, v.world.still)
        },
        hit(id) {
          if (id === 'turn-0' || id === 'turn-1') turning.go(id === 'turn-1' ? 1 : 0, v.world.still)
        },
        normal: () => up,
        drag(h) {
          if (h.key !== 'turn-0' && h.key !== 'turn-1') return false
          const { x, z } = h.target ?? h.point
          turning.pull(x, z)
          return true
        },
        release: () => turning.release(v.world.still),
        dispose() {
          ground.dispose()
          walker.dispose()
          grip.dispose()
          court.dispose()
        },
      },
    ]
  })
}

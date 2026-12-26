import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { action } from '../../world/craft'
import { elevation } from '../../physics/waves'
import { plants } from './hanging'
import { rooms } from './house'
import { growth, type Growth } from './growth'
import { colours, whole, type Duel } from './rules'
import { bursts } from './burst'
import { gone, held, loose, swinging, type Strand } from './swing'

// The three hanging courts, and all that has fallen out of them.
const { max } = Math
// Of a court that is won only a few pieces stay on the water.
const litter = 0b10010010010010010010010
const seen = new T.Vector3(),
  near = new T.Vector3(),
  mark = new T.Vector3()

// Nobody has to hit a stem itself. Whichever is closest to the finger answers.
function handles(root: T.Object3D, strands: Strand[], middle: T.Vector3) {
  const point = new T.Vector3(),
    last = new T.Vector3()
  const away = (ray: T.Ray, s: Strand) => {
    let least = Infinity
    const [a, b, c, d] = s.curve
    for (let k = 0; k <= 10; k++) {
      const t = k / 10,
        u = 1 - t
      point.set(0, 0, 0)
      point.addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t)
      point.addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t)
      if (k) {
        const far = Math.sqrt(ray.distanceSqToSegment(last, point, undefined, near))
        if (far < least) {
          least = far
          mark.copy(near)
        }
      }
      last.copy(point)
    }
    return least
  }
  return strands.map((s, i) => {
    const handle = action(
      new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1)),
      'stem-' + i,
      `${colours[s.colour]} stem ${i + 1}`,
    )
    // It is never drawn, only touched.
    ;(handle.material as T.Material).visible = false
    handle.frustumCulled = false
    handle.name = 'Handle'
    handle.raycast = ({ ray }, hits) => {
      if (s.mode !== held) return
      const own = away(ray, s)
      seen.copy(mark)
      if (own > 0.3 || strands.some((o) => o !== s && o.mode === held && away(ray, o) < own)) return
      // Leaves, bars and panes in front of the court are no obstacle.
      hits.push({
        distance: max(0.01, ray.origin.distanceTo(middle) - 4.5) + own,
        point: seen.clone(),
        object: handle,
      })
    }
    root.add(handle)
    return handle
  })
}

export function gardens(v: Visit) {
  const root = new T.Group()
  root.name = 'The hanging courts'
  v.world.root.add(root)
  const { shapes, bundle, copies, sown, look } = growth(v.parts)
  const flying = bursts(v.parts, root)
  let struck = -1
  const beds = plants.map(({ stems, nodes, columns }, court) => {
    const group = new T.Group()
    root.add(group)
    const middle = rooms[court]!.site(0, 3.4, court === 2 ? -2 : 0)
    const sets = shapes.flatMap((pair, colour) =>
      pair.map((shape, k) => {
        const mine = stems.flatMap(([, , c], i) => (c === colour && i % 2 === k ? [i] : []))
        const room = max(1, mine.length * 2)
        return { mine, room, drawn: bundle(group, shape, room, middle) }
      }),
    )
    const meet = new Map<number, number>()
    for (const [a, b] of stems) for (const n of [a, b]) meet.set(n, (meet.get(n) ?? 0) + 1)
    const kinds = [...nodes.keys()].map((n) => [n, n < columns ? 2 : meet.get(n)! > 1 ? 0 : 1] as const)
    const motion = swinging(court, {
      splash(at, speed, stem) {
        const { lake } = v.world
        if (lake.time - struck > 0.07) {
          struck = lake.time
          lake.strike(at.x, at.z, Math.min(1.7, 0.4 + 0.35 * speed))
        }
        flying.spray(at, Math.min(1.8, 0.4 * speed))
        if (stem.mode === loose) flying.petals(at, 1, stem.colour, 0.9)
        heard?.(speed)
      },
      shed(stem) {
        for (const k of [1, 2]) flying.petals(stem.curve[k]!, 2, stem.colour, 0.9)
      },
      burst(at) {
        flying.petals(at, 6, 3, 1.3)
      },
    })
    return {
      court,
      group,
      sets,
      kinds,
      motion,
      handles: handles(group, motion.strands, middle),
      buds: (['knot', 'end', 'basket'] as const).map((kind) => {
        const list = kinds.filter(([, k]) => k === ['knot', 'end', 'basket'].indexOf(kind))
        return copies(group, kind, max(1, list.length), middle)
      }),
      stale: true,
    }
  })
  type Bed = (typeof beds)[number]
  let heard: ((speed: number) => void) | undefined
  const place = new T.Object3D()
  // Afloat, the graphics card adds the waves. What still swims there by itself has them already.
  const ride: T.Vector3[] = [0, 1, 2, 3].map(() => new T.Vector3())
  function paint(bed: Bed, tide: number) {
    const { motion, court, sets, kinds, buds } = bed
    const room = rooms[court]!
    for (const { mine, room: most, drawn } of sets) {
      let k = 0
      const put = (s: Strand) => {
        if (k >= most) return
        if (s.mode === loose && s.lying) {
          s.curve.forEach((c, i) => ride[i]!.copy(c).setY(c.y - s.lying * elevation(c.x, c.z, tide)))
          drawn.put(k++, { ...s, curve: ride })
        } else drawn.put(k++, s)
      }
      for (const i of mine) if (motion.strands[i]!.mode !== gone) put(motion.strands[i]!)
      for (const { strand } of motion.ghosts) if (mine.includes(strand.index)) put(strand)
      drawn.done(k)
    }
    const counts = [0, 0, 0]
    for (const [n, kind] of kinds) {
      const { at, size } = motion.knots.get(n)!
      if (size <= 0) continue
      place.position.copy(at)
      place.scale.setScalar(size)
      if (kind === 2) {
        place.position.y -= 0.06
        place.rotation.set(0, room.face + n, 0)
      } else if (kind === 0) place.rotation.set(-0.12, room.face + 0.35 * Math.sin(n * 2.3), n * 1.7)
      else place.rotation.set(0, room.face, 0)
      place.updateMatrix()
      buds[kind]!.setMatrixAt(counts[kind]!++, place.matrix)
    }
    buds.forEach((m, k) => {
      m.count = counts[k]!
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
    })
    bed.handles.forEach((h, i) => {
      const s = motion.strands[i]!
      h.visible = s.mode === held && active === court
      if (h.visible) h.position.copy(s.curve[1]).add(s.curve[2]).multiplyScalar(0.5)
    })
    bed.stale = false
  }
  let active = 0
  return {
    sown: sown as Growth['sown'],
    copies,
    shapes,
    bundle,
    look,
    flying,
    beds: beds.map((b) => b.motion),
    listen: (f: typeof heard) => void (heard = f),
    // Everything at rest, as it was saved.
    show(s: Duel) {
      active = s.court
      flying.clear()
      struck = -1
      for (const bed of beds) {
        const all = whole(bed.court)
        if (bed.court < s.court) bed.motion.reset(0, all & litter)
        else if (bed.court > s.court) bed.motion.reset(all, 0)
        else bed.motion.reset(s.stems, all & ~s.stems)
        bed.stale = true
      }
    },
    // The court whose stems can be touched.
    turn(court: number) {
      active = court
      for (const bed of beds) bed.stale = true
    },
    tidy: (court: number) => beds[court]!.motion.clear(whole(court) & litter),
    touch: (court: number) => void (beds[court]!.stale = true),
    tick(dt: number, time: number, gust: number) {
      for (const { motion, court } of beds) if (court === active || motion.busy) motion.tick(dt, time, gust)
      flying.tick(dt, time)
    },
    draw(tide: number, still: boolean) {
      for (const bed of beds)
        if (bed.stale || (!still && (bed.court === active || bed.motion.busy))) {
          // One more time after it has come to rest.
          paint(bed, tide)
          if (bed.motion.busy) bed.stale = true
        }
      flying.draw()
    },
  }
}
export type Gardens = ReturnType<typeof gardens>

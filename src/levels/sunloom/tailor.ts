import * as T from 'three'
import { action, panel, PI, sin, v } from '../../world/craft'
import { smooth } from '../../world/normals'
import type { Hit } from '../../world/view'
import type { Song } from '../../world/isles/sound'
import type { Visit } from '../../world/isles/stage'
import { named, tint, touch } from '../../world/isles/shapes'
import { glide, journey, phase } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import { yAxis } from '../../physics/world'
import { bend, drape, home, lines, slide, weave, wide } from './folding'
import { silk, yarn } from './fabric'
import * as rules from './rules'
import { skiff } from './skiff'
import site from './layout.json' with { type: 'json' }

const { cell, layer, pegs, table, edge } = site.silk
const { cells } = rules
const { lerp } = T.MathUtils
type Pose = { folds: readonly number[]; angles: number[]; away: T.Vector3; sewing: number }

// Every change of the silk is a chain of small moves: slide home, open some
// creases, make new ones, slide under the needle, sew.
type Step = { span: number; kind: 'slide' | 'open' | 'fold' | 'sew'; from: rules.Silk; to: rules.Silk }
function steps(from: rules.Silk, to: rules.Silk) {
  const list: Step[] = []
  let at = from
  const go = (kind: Step['kind'], span: number, change: Partial<rules.Silk>) => {
    const next = { ...at, ...change }
    list.push({ span, kind, from: at, to: next })
    at = next
  }
  let same = 0
  while (same < from.folds.length && from.folds[same] === to.folds[same]) same++
  if (from.folds.length !== to.folds.length || same < from.folds.length) {
    if (at.at >= 0) go('slide', 0.55, { at: -1 })
    while (at.folds.length > same) go('open', 0.62, { folds: at.folds.slice(0, -1) })
    while (at.folds.length < to.folds.length)
      go('fold', 0.72, { folds: to.folds.slice(0, at.folds.length + 1) })
  }
  if (at.at !== to.at) go('slide', 0.58, { at: to.at })
  if (from.seams.some((n, i) => n !== to.seams[i])) go('sew', 0.8, { seams: to.seams })
  return list
}

export function tailor(visit: Visit, audio: Song, fibre: T.MeshStandardMaterial) {
  const { world, parts } = visit
  const { root } = world
  const { uv, index } = weave()
  const geometry = panel(Array<number>((uv.length / 2) * 3).fill(0), index, uv)
  const place = geometry.getAttribute('position') as T.BufferAttribute
  place.setUsage(T.DynamicDrawUsage)
  const { material, marks } = silk()
  const cloth = new T.Mesh(geometry, material)
  cloth.name = 'Silk'
  cloth.castShadow = cloth.receiveShadow = true
  cloth.frustumCulled = false
  cloth.raycast = () => {}
  root.add(cloth)
  // One flat volume takes all taps. It covers whatever lies on the bed.
  const pick = touch(root, new T.BoxGeometry(1, 1, 1), 'silk', 'Silk', [0, 0, 0])
  // The squares only matter to the keyboard, so they are never drawn or hit.
  const unseen = new T.MeshBasicMaterial({ visible: false })
  const square = new T.PlaneGeometry(cell, cell).rotateX(-PI / 2)
  const squares = rules.goal.map((_, i) => {
    const o = action(new T.Mesh(square, unseen), 'cell-' + i, rules.square(i))
    o.raycast = () => {}
    root.add(o)
    return o
  })
  const posts = Array.from({ length: 10 }, (_, f) => {
    const key = 'peg-' + f,
      label = rules.post(f)
    const o = action(parts.piece('Peg'), key, label)
    const along = ((f % 5) + 1) * cell
    if (f < 5) {
      o.position.set(home.x + along, pegs.front[0]!, pegs.front[1]!)
      o.rotation.x = PI / 2
    } else o.position.set(pegs.side[0]!, pegs.side[1]!, home.z + along)
    // Flat, and level with the pearl, so that no peg covers the one behind it.
    // It stays out when the peg goes in, so a tap always finds it.
    const spot = touch(root, new T.BoxGeometry(cell * 0.98, 0.04, cell * 0.98), key, label, [0, 0, 0])
    spot.rotation.copy(o.rotation)
    spot.position.copy(o.position).add(v(0, 0.21, 0).applyEuler(o.rotation))
    const [glow] = tint(o, 'Pearl')
    return {
      o,
      glow: glow!,
      base: o.position.clone(),
      out: f < 5 ? v(0, 0, 1) : v(0, 1, 0),
      up: 1,
      bent: 0,
      sunk: 0,
    }
  })
  const spools = rules.threads.map((name, i) => {
    const key = 'spool-' + i,
      label = name + ' thread'
    const o = action(parts.piece('Reel'), key, label)
    o.position.fromArray(site.spools[i]!)
    const skein = named(o, 'Skein')
    for (const m of tint(skein, 'Yarn')) m.color.set(yarn[i]!)
    touch(o, new T.CylinderGeometry(0.4, 0.4, 1.1, 12), key, label, [0, 0.5, 0])
    return { o, skein }
  })
  const boat = skiff(visit)

  const p = v(),
    q = v(),
    w = v()
  // A crease that is being pulled up by hand, before anybody lets go.
  let pull: { fold: number; from: T.Vector3; way: number } | undefined,
    lift = 0,
    lifted = -1,
    lead = 0
  const plans = new WeakMap<object, Step[]>()
  function plan(from: rules.Silk, to: rules.Silk) {
    if (!plans.has(to)) plans.set(to, steps(from, to))
    return plans.get(to)!
  }
  let heard = -1
  const motion = journey(
    visit,
    rules,
    (from, to) => plan(from, to).reduce((n, s) => n + s.span, 0),
    () => {
      heard = -1
      lead = 0
    },
  )
  function now() {
    const list = plan(motion.from, motion.to)
    let left = motion.progress * list.reduce((n, s) => n + s.span, 0)
    for (const [i, step] of list.entries()) {
      if (left < step.span || i === list.length - 1) return { step, i, u: clamp(left / step.span, 0, 1) }
      left -= step.span
    }
    return undefined
  }
  const pose: Pose = { folds: [], angles: [], away: v(), sewing: 1 }
  function measure(end: number) {
    const s = motion.state
    pose.sewing = 1
    const running = motion.ready() ? undefined : now()
    if (!running) {
      pose.folds = s.folds
      pose.angles = s.folds.map(() => PI)
      slide(s.at, pose.away)
      if (!s.folds.length || end <= 0) {
        if (lifted >= 0 && lift > 0.001 && s.at < 0) {
          pose.folds = [...s.folds, lifted]
          pose.angles = [...pose.angles, lift]
        }
      }
    } else {
      const { step, u } = running
      const k = glide(u)
      const longer = step.kind === 'open' ? step.from : step.to
      pose.folds = longer.folds
      pose.angles = longer.folds.map(() => PI)
      if (step.kind === 'open') pose.angles[longer.folds.length - 1] = PI * (1 - k)
      if (step.kind === 'fold') pose.angles[longer.folds.length - 1] = lerp(running.i ? 0 : lead, PI, k)
      slide(step.from.at, pose.away).lerp(slide(step.to.at, w), step.kind === 'slide' ? k : 1)
      if (step.kind === 'sew') pose.sewing = u
      else pose.sewing = -1
    }
    // The finished cloth opens by itself, one crease after the other.
    if (end > 0) {
      const n = s.folds.length
      pose.away.multiplyScalar(1 - phase(end, 0.1, 0.8))
      pose.angles = s.folds.map(
        (_, i) => PI * (1 - phase(end, 0.5 + 0.5 * (n - 1 - i), 1.15 + 0.5 * (n - 1 - i))),
      )
    }
    return pose
  }
  const still = { key: '', fresh: true }
  function shape(end: number, t: number) {
    const { folds, angles, away } = measure(end)
    const fly = clamp((end - 2.1) / 2, 0, 1)
    // Skip the work while nothing moves. A rippling sail is never at rest.
    const key = folds.join() + angles.map((a) => a.toFixed(4)).join() + away.x.toFixed(4) + away.z.toFixed(4)
    if (!fly && !still.fresh && key === still.key) return
    still.key = key
    still.fresh = false
    for (let j = 0; j < wide; j++)
      for (let i = 0; i < wide; i++) {
        const x = lines[i]!,
          z = lines[j]!
        bend(x, z, folds, angles, p)
        const ripple = 0.5 + 0.25 * (sin(p.x * 3.1 + p.z * 2.3) + sin(p.z * 4.7 - p.x * 1.3))
        p.add(home)
        p.y += 0.012 + 0.011 * ripple
        p.add(away)
        drape(p)
        if (fly) {
          const a = x.u / cells,
            b = z.u / cells
          const f = glide(clamp(fly * 1.45 - 0.45 * b, 0, 1))
          boat.surface(a, b, t, 0, q).applyMatrix4(boat.boat.matrixWorld)
          p.lerp(q, f)
          p.y += 1.35 * sin(PI * f) + 0.12 * sin(PI * f) * sin(6 * a + 5 * t)
          p.z += 0.7 * sin(PI * f)
        }
        place.setXYZ(j * wide + i, p.x, p.y, p.z)
      }
    place.needsUpdate = true
    smooth(geometry)
    geometry.computeBoundingSphere()
  }
  function sheets() {
    // Show the seams of the state in view, not of the one already decided.
    const running = motion.ready() ? undefined : now()
    const before = rules.sewn(running ? motion.from : motion.state)
    const after = rules.sewn(running?.step.kind === 'sew' ? motion.to : running ? motion.from : motion.state)
    const u = running?.step.kind === 'sew' ? running.u : 1
    after.forEach((n, i) => {
      if (n === before[i]) marks.write(i, n, 1)
      else if (n >= 0) marks.write(i, n, u)
      else marks.write(i, before[i]!, 1 - u)
    })
    const used = (s: rules.Silk, i: number) => (s.seams[i] ? 1 : 0)
    spools.forEach(({ skein }, i) => {
      const full =
        1 -
        lerp(
          used(running ? motion.from : motion.state, i),
          used(running?.step.kind === 'sew' ? motion.to : running ? motion.from : motion.state, i),
          u,
        )
      const k = lerp(0.47, 1, full)
      skein.scale.set(k, 1, k)
      skein.visible = full > 0.02
    })
    const next = motion.state.seams.indexOf(null)
    fibre.color.set(next < 0 ? 0xb12417 : yarn[next]!)
  }
  function change(next: rules.Silk, sound: 'tap' | 'cloth' = 'cloth') {
    if (next === motion.state || !motion.change(next)) audio.play('tap')
    else audio.play(sound)
  }
  // Which square lies below a point on the silk.
  const local = v()
  const spread = (point: T.Vector3) =>
    local.copy(point).sub(home).sub(slide(motion.state.at, w)).divideScalar(cell)
  function under(point: T.Vector3) {
    const { x, z } = spread(point)
    const [x0, y0, x1, y1] = rules.region(motion.state.folds)
    if (x < x0 || x >= x1 || z < y0 || z >= y1) return -1
    return Math.floor(x) + cells * Math.floor(z)
  }
  return {
    boat,
    ready: motion.ready,
    // The needle comes down. It only sews when some silk lies below it.
    pierce() {
      if (visit.ending || !motion.ready()) return
      const next = rules.sew(motion.state)
      if (next !== motion.state && motion.change(next)) audio.play('chime')
    },
    reset(text: string) {
      motion.reset(text)
      pull = undefined
      lift = lead = 0
      lifted = heard = -1
      still.fresh = true
    },
    settle() {
      motion.settle()
      lift = 0
      still.fresh = true
      posts.forEach((_, f) => settle(f, 1))
    },
    hit(key: string, point: T.Vector3) {
      const n = Number(key.slice(key.indexOf('-') + 1))
      if (key === 'sail') {
        visit.gust()
        audio.play('cloth')
        return true
      }
      const cellar = key === 'silk' ? under(point) : key.startsWith('cell-') ? n : -1
      if (!key.startsWith('peg-') && !key.startsWith('spool-') && key !== 'silk' && cellar < 0) return false
      if (visit.ending) return true
      if (!motion.ready()) return true
      const s = motion.state
      if (key.startsWith('peg-')) change(rules.fold(s, n))
      else if (key.startsWith('spool-')) {
        const next = rules.unpick(s, n)
        if (next !== s) audio.play('snip')
        change(next, 'tap')
      } else if (cellar >= 0) change(rules.place(s, cellar))
      return true
    },
    normal: (key: string) => (key === 'silk' ? yAxis : undefined),
    drag(hit: Hit) {
      if (hit.key !== 'silk') return false
      if (visit.ending || !motion.ready() || !hit.target) return true
      if (!pull) pull = { fold: -1, from: spread(hit.point).clone(), way: 0 }
      const to = spread(hit.target)
      const dx = to.x - pull.from.x,
        dz = to.z - pull.from.z
      const axis = Math.abs(dx) >= Math.abs(dz) ? 0 : 1
      const d = axis ? dz : dx,
        g = axis ? pull.from.z : pull.from.x
      pull.fold = -1
      pull.way = 0
      if (Math.abs(d) < 0.62) return true
      const { folds } = motion.state
      const last = folds.at(-1)
      const r = rules.region(folds)
      // Pulling a flap back out over its own crease opens it again.
      if (last !== undefined) {
        const c = rules.crease(last)
        const first = r[c.axis] === c.line
        if (c.axis === axis && (first ? d < 0 && g + d < c.line : d > 0 && g + d > c.line)) {
          pull.way = -1
          return true
        }
      }
      // The silk under the hand lands on the pointer, so the crease lies halfway.
      const line = clamp(Math.round(g + d / 2), r[axis]! + 1, r[axis + 2]! - 1)
      const first = d > 0
      if (first ? line <= g : line >= g + 1e-6) return true
      for (const f of [axis * 5 + line - 1, axis * 5 + line + 9])
        if (rules.foldable(folds, f) && rules.over(r, f) === first) pull.fold = f
      return true
    },
    release() {
      const done = pull
      pull = undefined
      if (!done || visit.ending || !motion.ready()) return
      if (done.way < 0) change(rules.fold(motion.state, motion.state.folds.at(-1)!))
      else if (done.fold >= 0) {
        lead = done.fold === lifted && motion.state.at < 0 ? lift : 0
        lift = 0
        lifted = -1
        change(rules.fold(motion.state, done.fold))
      }
      world.invalidate(true)
    },
    tick(dt: number) {
      motion.tick(dt)
      const running = motion.ready() ? undefined : now()
      if (running && running.i !== heard) {
        if (heard >= 0) audio.play('cloth')
        heard = running.i
      }
      const want = pull && pull.fold >= 0 ? pull.fold : -1
      if (want !== lifted && lift < 0.02) lifted = want
      const target = want >= 0 && want === lifted ? 1.15 : 0
      lift += (target - lift) * (1 - Math.exp(-dt * (target ? 9 : 16)))
      posts.forEach((_, f) => settle(f, 1 - Math.exp(-dt * 9)))
    },
    draw(t: number) {
      const end = visit.celebration
      boat.draw(t, phase(end, 1.5, 2.6), phase(end, 3.6, 7))
      shape(end, t)
      sheets()
      const [x0, y0, x1, y1] = rules.region(motion.state.folds)
      slide(motion.state.at, w)
      const left = Math.max(edge.left, home.x + x0 * cell + w.x),
        right = home.x + x1 * cell + w.x
      const back = Math.max(edge.back, home.z + y0 * cell + w.z),
        front = Math.min(edge.front + 0.1, home.z + y1 * cell + w.z)
      const thick = 0.03 + layer * 2 ** motion.state.folds.length
      pick.position.set((left + right) / 2, table + thick / 2, (back + front) / 2)
      pick.scale.set(right - left, thick, front - back)
      squares.forEach((o, i) =>
        o.position.set(
          home.x + ((i % cells) + 0.5) * cell + w.x,
          table + thick,
          home.z + (Math.floor(i / cells) + 0.5) * cell + w.z,
        ),
      )
      posts.forEach(({ o, base, out, up, bent, sunk, glow }) => {
        o.position.copy(base).addScaledVector(out, -0.17 * (1 - up) * (1 - sunk) - 0.34 * sunk)
        glow.emissive.set(0xffa42e)
        glow.emissiveIntensity = 1.5 * bent
        glow.color.setRGB(lerp(0.5, 1, up), lerp(0.47, 0.96, up), lerp(0.42, 0.87, up))
      })
    },
  }
  function settle(f: number, k: number) {
    const one = posts[f]!
    const { folds } = motion.to
    const bent = folds.some((n) => n % 10 === f)
    one.bent += ((bent ? 1 : 0) - one.bent) * k
    // Silk that hangs over the edge pushes the pegs in.
    const r = rules.region(folds)
    slide(motion.to.at, w)
    const x = (posts[f]!.base.x - home.x - w.x) / cell
    const hangs = f < 5 && home.z + r[3] * cell + w.z > edge.front && x > r[0] - 0.3 && x < r[2] + 0.3
    one.sunk += ((hangs ? 1 : 0) - one.sunk) * k
    one.up += ((bent || rules.foldable(folds, f) ? 1 : 0) - one.up) * k
  }
}

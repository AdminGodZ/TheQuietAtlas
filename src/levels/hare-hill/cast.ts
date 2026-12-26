import * as T from 'three'
import { action } from '../../world/craft'
import type { Models } from '../../world/models'
import { picture } from '../../world/detail'
import site from './layout.json' with { type: 'json' }
import { ground, slope, spots } from './ground'
import { air } from './ghost'
import { warren, type Hare } from './hares'
import { motes } from './motes'
import { run, sit, sleep, type Mood } from './poses'
import { hares, stones, type Nights } from './rules'
import { stance, type Stance } from './stride'
import { followers } from './followers'
import type { Moment } from './turns'

const { sin, cos, PI } = Math
const { lerp, smoothstep } = T.MathUtils
const bed = site.burrow.floor - 0.05
const nests = site.nests as [number, number, number][]
const above = new T.Vector3(0, 1, 0)

export function cast(root: T.Group, parts: Models, software = false) {
  const { hare } = warren(parts, software)
  const live = Array.from({ length: hares }, (_, i) => hare(i))
  // The last hare only leaves its ghost behind in the morning.
  const ghosts = Array.from({ length: hares }, (_, i) => hare(i, true))
  root.add(...[...live, ...ghosts].map((h) => h.root))
  const dust = motes(root, hares)

  // Something to touch: around everybody, and in every nest.
  const pick = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const body = new T.CapsuleGeometry(0.3, 0.42, 4, 10).translate(0, 0.46, 0)
  const hold = (host: T.Object3D, shape: T.BufferGeometry, id: string, label: string) => {
    const mesh = action(new T.Mesh(shape, pick), id, label)
    mesh.name = 'Pick volume'
    host.add(mesh)
    return mesh
  }
  live.forEach((h, i) => hold(h.root, body, 'hare-' + i, 'Hare'))
  ghosts.forEach((h, i) => hold(h.root, body, 'ghost-' + i, 'Ghost of a hare'))
  // Behind the nests, for a touch that falls between them.
  hold(root, new T.BoxGeometry(2.7, 0.6, 0.6), 'sleepers', 'Sleeping hares').position.set(
    0.17,
    bed + 0.25,
    9.3,
  )
  const round = new T.SphereGeometry(0.4, 12, 8)
  nests.forEach(([x, z], i) => hold(root, round, 'nest-' + i, 'Nest').position.set(x, bed + 0.2, z))
  // How far a touch has woken each sleeper.
  const stir = new Float32Array(hares)

  const up = new T.Vector3(),
    turn = new T.Quaternion(),
    tip = new T.Quaternion()
  function stand(h: Hare, p: Stance, t: number, still: boolean, number: number, mood?: Mood) {
    h.root.visible = true
    h.root.position.set(p.x, p.y - 0.012, p.z)
    const high = stones.includes(p.place) && p.run < 0
    const [gx, gz] = high ? [0, 0] : slope(p.x, p.z, 0.3)
    // A sitting hare keeps itself upright. A running one follows the slope ahead, but hardly
    // leans to the side.
    const ahead = (gx * sin(p.yaw) + gz * cos(p.yaw)) * (p.run < 0 ? 0.3 : 0.75),
      aside = (gx * cos(p.yaw) - gz * sin(p.yaw)) * (p.run < 0 ? 0.3 : 0.2)
    up.set(-ahead * sin(p.yaw) - aside * cos(p.yaw), 1, -ahead * cos(p.yaw) + aside * sin(p.yaw)).normalize()
    tip.setFromUnitVectors(above, up)
    turn.setFromAxisAngle(above, p.yaw)
    h.root.quaternion.copy(tip).multiply(turn)
    if (p.run < 0) sit(h, t, still, number, mood ?? { alert: +high, washes: !high })
    else run(h, p.bound, p.air)
  }
  function rest(h: Hare, i: number, t: number, still: boolean) {
    const [x, z, yaw] = nests[i]!
    h.root.visible = true
    h.root.position.set(x, bed, z)
    h.root.rotation.set(0, (yaw * PI) / 180, 0)
    sleep(h, i, t, still, stir[i])
  }
  // Out of the burrow and up onto its roof: awake, out of the door, and one great leap.
  function climb(h: Hare, i: number, out: number, t: number, still: boolean) {
    const [x, z, yaw] = nests[i]!,
      [ax, az] = spots[0]!
    if (out < 0.16) {
      rest(h, i, t, still)
      return
    }
    const door = [lerp(x, ax, 0.35), 11.45] as const
    const first = smoothstep(out, 0.16, 0.5),
      second = smoothstep(out, 0.5, 1)
    const gx = lerp(lerp(x, door[0], first), ax, second),
      gz = lerp(lerp(z, door[1], first), az, second)
    const roof = ground(ax, az)
    const y =
      second > 0
        ? lerp(bed + 0.02, roof, second ** 0.7) + 0.75 * sin(PI * second) ** 0.9
        : bed + 0.02 + 0.14 * sin(PI * first)
    const way = Math.atan2(door[0] - x, door[1] - z),
      back = Math.atan2(ax - door[0], az - door[1])
    const start = (yaw * PI) / 180
    const from = start + Math.atan2(sin(way - start), cos(way - start)) * smoothstep(out, 0.16, 0.3)
    const half = from + Math.atan2(sin(back - from), cos(back - from)) * smoothstep(out, 0.44, 0.66)
    h.root.visible = true
    h.root.position.set(gx, y, gz)
    h.root.rotation.set(0, half + Math.atan2(sin(0.4 - half), cos(0.4 - half)) * smoothstep(out, 0.84, 1), 0)
    run(h, second > 0 ? 0.08 + 0.84 * second : (first * 0.9 + 0.1) % 1, 0.3 * sin(PI * (second || first)))
  }
  const follow = followers()
  return {
    live,
    ghosts,
    stir: (i: number) => (stir[i] = 1),
    tick(dt: number) {
      for (let i = 0; i < hares; i++) stir[i] = Math.max(0, stir[i]! - dt * 0.42)
    },
    calm: () => stir.fill(0),
    // The state of the night at an hour. The last run belongs to the hare that is awake.
    draw(now: Moment, t: number, still: boolean) {
      const { s, from, blink } = now,
        hour = Math.min(11, now.hour)
      air.tall.value = picture.height
      for (let i = 0; i < hares; i++) {
        const h = live[i]!,
          g = ghosts[i]!
        const awake = i < s.length ? now.flesh(i) : 1
        const out = now.out(i)
        // Whoever would be called back shows by turns where it is and where it would sleep.
        const home = from >= 0 && i > from && blink
        h.root.visible = g.root.visible = false
        g.alpha.value = 1
        dust.at(i).w = 0
        if (i >= s.length && out <= 0) rest(h, i, t, still)
        else if (out < 1) climb(h, i, out, t, still)
        else if (awake > 0.5) {
          if (home) rest(h, i, t, still)
          else stand(h, stance(s, i, hour), t, still, i)
        }
        if (i < s.length && awake < 1) {
          const p = stance(s, i, hour)
          if (home) rest(g, i, t, still)
          else stand(g, p, t, still, i)
          g.alpha.value = Math.min(1, 2 - 2 * awake) * (from >= 0 && i >= from ? 0.75 : 1)
          const { x, y, z } = g.root.position
          dust.at(i).set(x, y, z, g.alpha.value)
        }
      }
    },
    // The morning. Everybody wakes up in the flesh, and all five ghosts run off into the sky.
    rise(s: Nights, e: number, t: number, still: boolean) {
      const awake = smoothstep(e, 2.0, 2.9)
      for (let i = 0; i < hares; i++) {
        const h = live[i]!,
          g = ghosts[i]!
        const p = stance(s, i, 11)
        const look = smoothstep(e, 3.6, 5)
        h.root.visible = g.root.visible = false
        if (awake > 0.5 || i === hares - 1)
          stand(h, p, t, still, i, {
            alert: Math.max(look, +stones.includes(p.place)),
            up: look,
            aside: 0.5 * look,
          })
        const gone = follow(g, i, e, t, still, p)
        if (!gone && (i < hares - 1 || e > 2)) stand(g, p, t, still, i)
        const { x, y, z } = g.root.position
        g.alpha.value = i < hares - 1 ? 1 : smoothstep(e, 2, 2.8)
        dust.at(i).set(x, y, z, gone ? 1.4 : 1)
      }
    },
  }
}

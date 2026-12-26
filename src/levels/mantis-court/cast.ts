import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { action } from '../../world/craft'
import { clamp } from '../../world/motion'
import { glide } from '../../world/isles/travel'
import { elevation } from '../../physics/waves'
import type { Growth } from './growth'
import type { Bursts } from './burst'
import { dome, halls } from './house'
import { pad, screen, stands, type Shape } from './stands'
import { mantis } from './mantis'
import { hummingbird } from './bird'
import { rival } from './rival'
import { pilot } from './pilot'

const [first, second] = halls as [(typeof halls)[0], (typeof halls)[0]]
type Place = [u: number, y: number, s: number, look: number]
// Where the bird waits beside each court, in clear air.
const perches: ({ room: (typeof halls)[0] | typeof dome } & Record<Shape, Place>)[] = [
  { room: first, wide: [-4.9, 2.9, 2.6, 1.1], low: [-4.3, 3.2, 1.6, 1.1], tall: [-1.75, 1.75, 1.7, 0.75] },
  { room: second, wide: [-1.9, 2.1, 5.2, 0.9], low: [-4.7, 3.6, 3.6, 0.9], tall: [-1.7, 1.5, 2.1, 0.8] },
  { room: dome, wide: [1.5, 1.5, 4.2, -0.9], low: [3.7, 5.1, 0.5, -0.9], tall: [1.05, 1.2, 2.3, 1.15] },
]
// The ways from one court into the next, closed by two curtains of vines each.
const ways = [
  { room: first, u: first.across(4.54), y: 0.24, s: 1.16, size: 1.02 },
  { room: second, u: second.across(5.62), y: 0.07, s: 1.13, size: 0.97 },
]
// Something to touch where nothing is drawn.
function feel(root: T.Object3D, id: string, label: string, form: number | T.BufferGeometry) {
  const shape = typeof form === 'number' ? new T.SphereGeometry(form, 10, 7) : form
  const ball = action(new T.Mesh(shape, new T.MeshBasicMaterial()), id, label)
  ;(ball.material as T.Material).visible = false
  ball.name = 'Handle'
  root.add(ball)
  return ball
}

export function cast(v: Visit, copies: Growth['copies'], flying: Bursts, heard: () => void) {
  const { root } = v.world
  const host = mantis(v.parts, root)
  const bird = pilot(hummingbird(v.parts, root))
  const curtains = copies(root, 'gate', ways.length * 2, second.site(0, 2, 0))
  curtains.count = ways.length * 2
  const place = new T.Object3D(),
    spot = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  let court = 0,
    shape: Shape = 'wide',
    dip = 0,
    dipping = 0,
    pour = Infinity
  const drawn = ways.map(() => ({ now: 0, from: 0, to: 0, t: 1 }))
  function open(way: number, share: number) {
    const { room, u, y, s, size } = ways[way]!
    ;[-1, 1].forEach((side, k) => {
      place.position.copy(room.site(u, y, side * s))
      // Drawn aside like a curtain, they gather at their posts.
      place.rotation.set(0, room.face - (side * Math.PI) / 2, 0)
      place.scale.set(size * (1 - 0.74 * share), size, size * (1 + 1.1 * share))
      place.updateMatrix()
      curtains.setMatrixAt(way * 2 + k, place.matrix)
    })
    curtains.instanceMatrix.needsUpdate = true
  }
  // One giant pad for each court. Dark, so that whoever stands on it is seen from afar.
  const leaves = copies(root, 'pad', 3, second.site(0, 0, 4))
  leaves.count = 3
  const shade = new T.Color(0x9d8a94)
  const rafts = stands.map((_, i) => {
    leaves.setColorAt(i, shade)
    return { at: new T.Vector3(), size: 1, turn: 1.1 + 2.2 * i }
  })
  // Whoever lands on a pad pushes it down for a moment.
  const actor = rival(host, () => {
    dipping -= 0.55
    const { lake } = v.world
    lake.strike(actor.at.x, actor.at.z, 1.5)
    for (let k = 0; k < 5; k++) {
      const a = (2 * Math.PI * k) / 5 + 0.4
      spot.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(pad * 1.3)
      flying.spray(spot.add(actor.at), 0.5)
    }
    heard()
  })
  const can = new T.Group()
  can.name = 'The watering can'
  v.parts.piece('Can', can)
  root.add(can)
  const touch = {
    mantis: feel(root, 'mantis', 'The mantis', 0.62),
    can: feel(root, 'again', 'Plant the court again', 0.3),
    bird: feel(root, 'bird', 'Hummingbird', 0.45),
    // The whole of an empty court.
    bare: feel(root, 'again', 'Plant the court again', new T.BoxGeometry(7, 5.4, 0.2)),
  }
  touch.bare.visible = false
  const stand = (n: number) => {
    const { room, ...at } = stands[n]!,
      { u, s, size } = at[shape]
    return {
      at: room.site(u, 0.08, s),
      yaw: room.face + (n === 2 || shape !== 'tall' ? 0.3 : -0.3),
      size,
    }
  }
  const perch = (n: number) => {
    const p = perches[n]!,
      [a, y, b, look] = p[shape]
    return [p.room.site(a, y, b), p.room.face + look, shape === 'tall' ? 1.7 : 2.3] as const
  }
  function arrange() {
    stands.forEach(({ room, ...at }, i) => {
      const { u, s, size } = at[shape]
      rafts[i]!.at.copy(room.site(u, 0.065, s))
      rafts[i]!.size = pad * size
    })
  }
  return {
    host,
    actor,
    bird,
    raft: () => rafts[court]!,
    get shape() {
      return shape
    },
    // Everyone in their place for a court. The ways into the ones already won stand open.
    enter(n: number, name: 'bow' | 'waiting' = 'waiting') {
      court = Math.min(n, 2)
      shape = screen()
      drawn.forEach((d, i) => {
        d.now = d.from = d.to = n > i ? 1 : 0
        d.t = 1
        open(i, d.now)
      })
      arrange()
      actor.stand(stand(court), name)
      bird.stand(...perch(court))
      dip = dipping = 0
      pour = Infinity
    },
    // Without motion a lost court waits, and a touch anywhere in it plants it again.
    rest(empty: boolean) {
      const { room } = stands[court]!
      touch.bare.position.copy(room.site(0, 3.2, 1.1))
      touch.bare.rotation.y = room.face
      touch.bare.visible = empty
    },
    // The next court: a leap across the water, and the bird follows.
    follow(n: number) {
      court = n
      actor.settle(0.95, stand(n), 1.5)
      bird.move(...perch(n))
      bird.home(1.3)
    },
    // For the end the bird comes over and hovers beside the mantis.
    gather() {
      const { room, ...at } = stands[court]!,
        { u, s, size } = at[shape]
      const [, , scale] = perch(court)
      const aside = shape === 'tall' ? 0.78 : 1.05
      bird.move(room.site(u + aside * size, 1.55 * size, s + 0.1), room.face - 1.1, scale)
      bird.home(1.3)
    },
    part(way: number) {
      const d = drawn[way]
      if (d) Object.assign(d, { from: d.now, to: 1, t: 0 })
    },
    water() {
      pour = 0
    },
    tick(dt: number) {
      actor.tick(dt)
      bird.tick(dt)
      dipping += (-60 * dip - 7 * dipping) * dt
      dip += dipping * dt
      drawn.forEach((d, i) => {
        if (d.t >= 1) return
        d.t = Math.min(1, d.t + dt / 1.5)
        d.now = d.from + (d.to - d.from) * glide(d.t)
        open(i, d.now)
      })
      if (pour < 1.2) {
        const before = pour
        pour += dt
        // The rose of the can gives a little water.
        if (pour > 0.25 && pour < 0.85 && Math.floor(pour * 22) !== Math.floor(before * 22)) {
          can.updateMatrixWorld()
          flying.spray(can.localToWorld(spot.set(-0.29, 0.27, 0.17)), 0.12)
        }
      }
    },
    draw(time: number, tide: number) {
      const { still, camera } = v.world
      // Someone may turn the phone.
      if (shape !== screen()) this.enter(court)
      rafts.forEach(({ at, size, turn }, i) => {
        const own = i === court ? dip : 0
        place.position.set(at.x, at.y + elevation(at.x, at.z, tide) + own, at.z)
        place.rotation.set(0.25 * own, turn, 0.4 * own)
        place.scale.setScalar(size)
        place.updateMatrix()
        leaves.setMatrixAt(i, place.matrix)
      })
      leaves.instanceMatrix.needsUpdate = true
      const float = elevation(actor.at.x, actor.at.z, tide) + dip
      actor.draw(time, float, camera, still)
      bird.draw(time, still)
      const { at, size } = rafts[court]!,
        big = size / pad
      const yaw = stand(court).yaw
      can.position.set(0.86, 0.03, -0.16).multiplyScalar(big).applyAxisAngle(up, yaw).add(at)
      can.position.y += elevation(at.x, at.z, tide) + dip
      const tip = pour < 1.2 ? Math.sin(Math.PI * glide(clamp(pour / 1.2, 0, 1))) : 0
      can.rotation.set(0.1 * tip, yaw + 0.5, 0.75 * tip)
      can.position.y += 0.22 * tip
      can.scale.setScalar(1.25 * big)
      touch.can.position.copy(can.position).y += 0.2
      touch.bird.position.copy(bird.root.position)
      touch.mantis.position.copy(host.root.position).y += 1.0 * big
      touch.mantis.scale.setScalar(big)
    },
  }
}
export type Cast = ReturnType<typeof cast>

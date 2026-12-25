import * as T from 'three'
import { coats } from '../../world/coats'
import { action, cos, PI, radiance, sin, tau, v } from '../../world/craft'
import { lids } from '../../world/lids'
import { clamp } from '../../world/motion'
import type { Models } from '../../world/models'
import type { Hit } from '../../world/view'
import { named, touch } from '../../world/isles/shapes'
import type { Song } from '../../world/isles/sound'
import type { Visit } from '../../world/isles/stage'
import { glide, journey, phase } from '../../world/isles/travel'
import site from './layout.json' with { type: 'json' }
import * as rules from './rules'
import { seats, seconds, trip } from './lanes'
import { bubbles } from './signs'
import { garlands } from './strings'

const { lerp } = T.MathUtils
type Actor = {
  // How far its trouble has taken hold, and how deep it sleeps. Both 0 to 1.
  act: (t: number, rest: number, upset: (k: rules.Trouble) => number) => void
}
const voices = [1318, 392, 988, 523, 466, 1046, 784]

function cast(parts: Models): { body: T.Object3D; actor: Actor; head: number }[] {
  const coat = coats(parts)
  const pair = <X>(make: (d: number, side: string) => X) => [make(-1, 'L'), make(1, 'R')] as const
  const blink = (t: number, rest: number, seed: number) =>
    (1 - rest) * (1 - Math.max(0, cos(1.31 * t + seed)) ** 90)
  // A smooth lid that turns over an eye without fur around it.
  const dome = new T.SphereGeometry(1, 26, 12, 0, tau, 0, PI * 0.56)
  function lid(eye: T.Object3D, size: number, color: number) {
    const shell = new T.Mesh(
      dome,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.36,
        side: T.DoubleSide,
      }),
    )
    shell.scale.setScalar(size)
    shell.castShadow = false
    eye.add(shell)
    return (open: number) => {
      shell.rotation.x = lerp(1.18, -0.62, open)
    }
  }
  function dormouse() {
    const body = parts.piece('Mouse'),
      head = parts.piece('Face', body),
      tail = parts.piece('Brush', body),
      paws = parts.piece('Paws', body),
      cap = parts.piece('Bonnet', head)
    tail.scale.set(0.711, 0.799, 0.691)
    tail.position.y += 0.033
    cap.position.set(0.097, 0.349, 0)
    cap.rotation.z = -0.126
    coat.fur(body, 11300)
    coat.fur(head, 21800, 0.016)
    coat.fur(tail, 5200)
    const eyes = pair((d, s) => coat.eye(named(head, 'Pupil' + s), d, 0.093, 0x864426, 0xc77649))
    const ears = pair((_, s) => named(head, 'Ear' + s))
    for (const ear of ears) coat.fur(ear, 3400, 0.013)
    const y = head.position.y,
      hand = paws.position.y
    return {
      body,
      head: 1.5,
      actor: {
        act(t: number, rest: number, upset: (k: rules.Trouble) => number) {
          const lonely = upset('mole')
          head.position.y = y + 0.012 * sin(2.7 * t) - 0.1 * rest
          head.rotation.set(
            0.44 * rest + 0.1 * lonely * (1 - rest),
            (1 - rest) * (0.16 * sin(0.8 * t) + 0.5 * lonely * sin(0.55 * t)),
            0.05 * cos(1.6 * t) + 0.16 * rest,
          )
          paws.position.y = hand + 0.02 * sin(2.2 * t) * (1 - rest) - 0.05 * rest
          tail.rotation.y = 0.09 * cos(2.2 * t) * (1 - 0.7 * rest)
          ears.forEach(
            (o, i) =>
              (o.rotation.x =
                0.06 * sin(3 * t + i) * (1 - rest) +
                0.25 * Math.max(0, cos(1.7 * t + 2.3 * i)) ** 23 +
                0.2 * rest),
          )
          for (const open of eyes) open(blink(t, rest, 0.8))
        },
      },
    }
  }
  function owl() {
    const body = parts.piece('Owl'),
      head = parts.piece('OwlFace', body),
      book = parts.piece('OwlPaws', body),
      lamp = parts.piece('Lamp', body)
    lamp.position.set(0.74, 0, -0.08)
    lamp.scale.setScalar(1.12)
    coat.feathers(body, 512, 0.32)
    coat.fur(head, 21000)
    const wings = pair((d) => {
      const wing = parts.piece('OwlWing', body)
      wing.position.x *= d
      wing.scale.x = d
      return wing
    })
    const lining = new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    })
    const eyes = pair((d, s) => {
      const eye = named(head, 'OwlEye' + s)
      eye.scale.setScalar(0.166 / 0.0382)
      return lids(eye, {
        side: d,
        lining,
        above: 0x7d4a28,
        below: 0xb97a45,
        converge: 0.143,
        gape: [0.03, 0.029],
        face: [0.006, 0, 0],
        slant: 0,
      })
    })
    const y = head.position.y,
      page = book.position.y
    return {
      body,
      head: 1.55,
      actor: {
        act(t: number, rest: number, upset: (k: rules.Trouble) => number) {
          const low = upset('height')
          head.position.y = y + 0.01 * sin(1.9 * t) - 0.05 * rest + 0.05 * low
          head.rotation.set(
            0.3 * rest + (1 - rest) * (0.2 + 0.03 * sin(1.1 * t) - 0.72 * low),
            (1 - rest) * (0.13 * sin(0.5 * t) + 0.3 * low * sin(0.7 * t)),
            0.1 * rest,
          )
          book.position.y = page - 0.13 * rest - 0.1 * low
          book.rotation.x = 0.28 * rest
          wings.forEach(
            (o, i) =>
              (o.rotation.z = (i ? 1 : -1) * (0.04 + 0.02 * sin(1.9 * t) + 0.14 * low * sin(5 * t) ** 2)),
          )
          for (const open of eyes) open(blink(t, rest * 0.94, 2.1))
        },
      },
    }
  }
  function moth() {
    const body = parts.piece('Luna'),
      head = parts.piece('LunaFace', body),
      paws = parts.piece('LunaPaws', body)
    coat.fur(body, 9400, 0.03)
    coat.fur(head, 9800, 0.014)
    const eyes = pair((d, s) => coat.eye(named(head, 'LunaEye' + s), d, 0.108, 0xf4ecd8, 0xf0cbd2))
    const wings = pair((d) => {
      const wing = parts.piece('Wing', body)
      wing.position.set(0.09 * d, 0.83, -0.15)
      wing.scale.set(1.42 * d, 1.42, 1.42)
      return wing
    })
    const y = head.position.y
    return {
      body,
      head: 1.42,
      actor: {
        act(t: number, rest: number, upset: (k: rules.Trouble) => number) {
          const dark = upset('lamp')
          head.position.y = y + 0.012 * sin(2.3 * t) - 0.05 * rest
          head.rotation.set(
            0.4 * rest - 0.1 * dark,
            (1 - rest) * (0.2 * sin(0.9 * t) + 0.62 * dark * sin(1.3 * t)),
            0.06 * sin(1.4 * t) * (1 - rest),
          )
          paws.position.y = 0.6 + 0.03 * sin(2.6 * t) * (1 - rest) - 0.06 * rest
          wings.forEach(
            (o, i) =>
              (o.rotation.y =
                (i ? 1 : -1) *
                (0.36 + 0.5 * rest + (1 - rest) * (0.07 * sin(1.7 * t) + 0.3 * dark * sin(15 * t)))),
          )
          for (const open of eyes) open(blink(t, rest, 3.3))
        },
      },
    }
  }
  function frog() {
    const body = parts.piece('Frog'),
      head = parts.piece('FrogFace', body),
      sac = parts.piece('FrogSac', head)
    sac.position.set(0, -0.2, 0.26)
    const eyes = pair((d) => {
      const eye = parts.piece('FrogEye', head)
      eye.position.set(0.345 * d, 0.262, 0.135)
      eye.rotation.y = 0.32 * d
      return lid(eye, 0.143, 0x6fae3a)
    })
    const y = head.position.y
    return {
      body,
      head: 1.45,
      actor: {
        act(t: number, rest: number, upset: (k: rules.Trouble) => number) {
          const dry = upset('water'),
            still = upset('song')
          const song = (1 - dry) * (1 - still) * (1 - rest)
          const puff =
            0.42 + 0.1 * sin(2.6 * t) + song * 0.5 * Math.max(0, sin(3.4 * t)) ** 2 + 0.12 * dry * sin(9 * t)
          sac.scale.set(puff, puff * 0.94, puff)
          head.position.y = y + 0.014 * sin(2.6 * t) - 0.07 * rest - 0.06 * dry
          head.rotation.set(
            0.24 * rest + 0.2 * dry * (1 - rest),
            (1 - rest) * (0.14 * sin(0.7 * t) + 0.42 * still * sin(0.9 * t)),
            0.07 * rest,
          )
          for (const open of eyes) open(blink(t, rest, 1.7))
        },
      },
    }
  }
  // Two small diggers that reach for their eyes or ears when it gets too much.
  function digger(
    name: 'Mole' | 'Hog',
    hairs: [number, number],
    eye: [number, number, number],
    tall: number,
    pose: (
      parts: {
        body: T.Object3D
        head: T.Object3D
        paws: T.Object3D
        seat: T.Vector3
        brow: T.Vector3
      },
      t: number,
      rest: number,
      upset: (k: rules.Trouble) => number,
    ) => void,
  ) {
    const body = parts.piece(name),
      head = parts.piece(name + 'Face', body),
      paws = parts.piece(name + 'Paws', body)
    coat.fur(body, hairs[0], 0.02)
    coat.fur(head, hairs[1], 0.013)
    const eyes = pair((d, s) => coat.eye(named(head, name + 'Eye' + s), d, ...eye))
    const all = {
      body,
      head,
      paws,
      seat: paws.position.clone(),
      brow: head.position.clone(),
    }
    return {
      body,
      head: tall,
      actor: {
        act(t: number, rest: number, upset: (k: rules.Trouble) => number) {
          pose(all, t, rest, upset)
          for (const open of eyes)
            open(
              blink(t, rest, name === 'Mole' ? 4.4 : 5.2) *
                (1 - 0.9 * Math.max(upset('glare'), 0.3 * upset('noise'))),
            )
        },
      },
    }
  }
  const mole = () =>
    digger(
      'Mole',
      [9200, 12400],
      [0.056, 0x3e3450, 0x5d4f78],
      1.5,
      ({ head, paws, seat, brow }, t, rest, upset) => {
        const glare = upset('glare'),
          high = upset('earth') * (1 - glare)
        const shiver = 0.02 * high * sin(23 * t)
        head.position.set(shiver, brow.y + 0.01 * sin(2 * t) - 0.09 * rest, brow.z + 0.04 * high)
        head.rotation.set(
          0.42 * rest + 0.62 * high * (1 - rest) + 0.12 * glare,
          (1 - rest) * (0.2 * sin(0.7 * t) * (1 - glare) + 0.34 * glare),
          0.05 * sin(1.3 * t) * (1 - rest),
        )
        paws.scale.x = 1 - 0.36 * glare
        paws.position.set(0.03 * glare, seat.y + 0.44 * glare - 0.05 * rest, seat.z + 0.26 * glare)
        paws.rotation.x = -0.36 * glare
      },
    )
  const hedgehog = () =>
    digger(
      'Hog',
      [7600, 9800],
      [0.081, 0xb87a4c, 0xead2ac],
      1.45,
      ({ head, paws, seat, brow }, t, rest, upset) => {
        const noise = upset('noise'),
          alone = upset('moth') * (1 - noise)
        head.position.set(0, brow.y + 0.01 * sin(2.2 * t) - 0.08 * rest - 0.05 * noise, brow.z)
        head.rotation.set(
          0.42 * rest + 0.26 * noise,
          (1 - rest) *
            (0.17 * sin(0.8 * t) * (1 - noise) + 0.5 * alone * sin(0.6 * t) + 0.09 * noise * sin(13 * t)),
          0.05 * cos(1.4 * t) * (1 - rest),
        )
        paws.position.set(0, seat.y + 0.44 * noise - 0.04 * rest, seat.z - 0.2 * noise)
        paws.scale.x = 1 + 0.62 * noise
        paws.rotation.x = -0.5 * noise
      },
    )
  function cricket() {
    const body = parts.piece('Cricket'),
      head = parts.piece('CricketFace', body),
      bow = parts.piece('CricketPaws', body)
    const eyes = pair((_, s) => {
      const eye = named(head, 'CricketEye' + s)
      eye.scale.setScalar(0.107 / 0.0382)
      return lid(eye, 0.0382 * 1.09, 0x5e9e2b)
    })
    const y = head.position.y
    return {
      body,
      head: 1.7,
      actor: {
        act(t: number, rest: number, upset: (k: rules.Trouble) => number) {
          const empty = upset('crowd')
          const stroke = sin(t * lerp(4.6, 2.6, empty)) * (1 - 0.4 * rest)
          bow.rotation.set(0.1 * stroke, 0.24 * stroke, 0.07 * cos(t * 2.3))
          bow.position.x = 0.17 + 0.055 * stroke
          head.position.y = y + 0.014 * sin(4.6 * t) - 0.03 * rest
          head.rotation.set(
            0.18 * rest + 0.16 * empty,
            -0.2 * (1 - empty) + (1 - rest) * 0.55 * empty * sin(0.8 * t),
            0.14 * (1 - empty) + 0.05 * sin(2.3 * t),
          )
          for (const open of eyes) open(blink(t, rest, 0.2))
        },
      },
    }
  }
  return [cricket(), owl(), moth(), frog(), mole(), dormouse(), hedgehog()]
}

const size = 0.74
// Spines, a tail and wings need some room between their owner and the window.
const room = [0, 0, 0.15, 0, 0, 0.2, 0.08]
const warm = new T.Color(1.72, 0.98, 0.33),
  night = new T.Color(0.075, 0.135, 0.36)

export function company(visit: Visit, audio: Song) {
  const { world, parts } = visit
  const { root } = world
  const pane = new T.CircleGeometry(1, 48)
  {
    // A lamp somewhere inside: bright in the middle and darker towards the rim.
    const p = pane.getAttribute('position')
    const tone = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) tone.fill(i ? 0.42 + 0.14 * p.getY(i) : 1.24, i * 3, i * 3 + 3)
    pane.setAttribute('color', new T.BufferAttribute(tone, 3))
  }
  const reach = new T.SphereGeometry(1, 14, 9)
  const windows = site.houses.map((house, i) => {
    const o = new T.Group()
    o.position.set(house.at[0]!, house.at[1]!, house.at[2]!)
    o.rotation.y = house.yaw
    root.add(o)
    const glass = new T.MeshBasicMaterial({ vertexColors: true })
    const disk = new T.Mesh(pane, glass)
    disk.name = 'Pane'
    disk.position.z = -0.12
    disk.scale.setScalar(house.radius * 0.96)
    o.add(disk)
    const label = house.name + ' house'
    touch(o, reach, 'house-' + i, label, [0, -0.08, 0.36]).scale.set(
      house.radius * 1.24,
      house.radius * 1.3,
      0.86,
    )
    const ring = parts.piece('Halo', o)
    ring.name = 'Welcome'
    ring.position.set(0, house.ledge - house.at[1]! + 0.06, 0.5)
    ring.traverse((m) => {
      m.castShadow = false
      m.raycast = () => {}
    })
    return { glass, ring }
  })
  const people = cast(parts).map((one, i) => {
    const { body } = one
    action(body, 'lodger-' + i, rules.title(rules.lodgers[i]!))
    body.name = 'Lodger'
    body.scale.setScalar(size)
    body.rotation.order = 'YXZ'
    return {
      ...one,
      rest: 0,
      upset: new Map<rules.Trouble, number>(),
      sign: 1,
    }
  })
  const halo = parts.piece('Halo')
  halo.name = 'Halo'
  halo.traverse((m) => {
    m.castShadow = false
    m.raycast = () => {}
  })
  const light = new T.PointLight(0xffd9a0, 0, 4.4, 1.7)
  root.add(light)
  const lamp = new T.PointLight(0xffd08a, 0, 7.4, 1.7)
  root.add(lamp)
  const flare = radiance(people[1]!.body, [0.74, 0.78, -0.08], 2.1, 0xffc46a, 0.42)
  // The wick is shared by all lanterns, so give the reading lamp its own.
  const wick: T.MeshStandardMaterial[] = []
  people[1]!.body.traverse((m) => {
    if (m instanceof T.Mesh && m.material.name === 'Wick') wick.push((m.material = m.material.clone()))
  })
  const zeds = people.map(() =>
    [0, 1, 2].map(() => {
      const z = parts.piece('Zed')
      z.traverse((m) => {
        m.castShadow = false
        m.raycast = () => {}
      })
      return z
    }),
  )
  const strings = garlands(root, parts)
  const signs = bubbles(parts, root)

  let held = -1,
    lift = 0,
    drag = false,
    calm = 0
  // Where a dragged lodger hangs, and where it was let go.
  const hang = v()
  // Whoever was held last. It leaves from the height it was held at.
  let risen = -1
  let dropped: { who: number; at: T.Vector3 } | undefined
  const motion = journey(
    visit,
    rules,
    (a, b) => Math.max(...a.map((h, i) => (h === b[i] ? 0 : seconds(route(h, b[i]!).length)))),
    (_, b) => {
      dropped = undefined
      const awake = rules.troubles(b)
      if (awake.every((list) => !list.length)) return
      audio.play(awake.filter((list) => !list.length).length > calm ? 'lantern' : 'wood')
      calm = awake.filter((list) => !list.length).length
    },
  )
  const hoverAt = (i: number, out = v()) => {
    const { seat, out: way } = seats[i]!
    out.copy(seat).addScaledVector(way, 0.2)
    out.y += 0.38
    return out
  }
  // Two lodgers trade places. Whoever comes from the higher window takes the higher track.
  const trips = new Map<string, ReturnType<typeof trip>>()
  function route(from: number, to: number) {
    const key = from + ' ' + to
    if (!trips.has(key)) trips.set(key, trip(from, to, seats[from]!.seat.y > seats[to]!.seat.y ? 1 : 0))
    return trips.get(key)!
  }
  function fly(from: number, to: number, u: number, start: T.Vector3 | undefined, out: T.Vector3) {
    if (!start) return route(from, to).at(u, out)
    // Somebody let go of by hand glides in through the front of the window.
    const { seat, out: way } = seats[to]!
    const k = glide(clamp(u * 1.7, 0, 1))
    out.lerpVectors(start, spot.copy(seat).addScaledVector(way, 1.3 * (1 - k)), k)
    return out
  }
  function grab(who: number) {
    held = risen = who
    audio.play('voice', voices[who])
    world.invalidate(true)
  }
  function put(house: number) {
    const who = held
    held = -1
    const next = rules.swap(motion.state, who, house)
    if (next === motion.state || !motion.change(next)) {
      audio.play('tap')
      dropped = undefined
      return
    }
    audio.play('flap')
  }
  const code = (key: string, kind: string) => (key.startsWith(kind) ? Number(key.slice(kind.length)) : -1)
  function houseOf(key: string) {
    const who = code(key, 'lodger-')
    return who >= 0 ? motion.state[who]! : code(key, 'house-')
  }
  const ray = new T.Ray(),
    spot = v(),
    look = new T.Matrix4()
  const face = (o: T.Object3D) => {
    look.lookAt(world.camera, o.position, T.Object3D.DEFAULT_UP)
    o.quaternion.setFromRotationMatrix(look)
  }
  const normal = v()
  function rate(i: number, dt: number, instant = false) {
    const one = people[i]!
    const arrived = motion.ready() && held !== i
    const list = rules.troubles(motion.to)[i]!
    const ease = instant ? 1 : 1 - Math.exp(-dt * 3.1)
    one.rest += ((arrived && !list.length ? 1 : 0) - one.rest) * ease
    one.sign += ((arrived ? 1 : 0) - one.sign) * (instant ? 1 : 1 - Math.exp(-dt * 6))
    for (const k of [
      'height',
      'lamp',
      'glare',
      'water',
      'song',
      'noise',
      'earth',
      'mole',
      'moth',
      'crowd',
    ] as const) {
      const now = one.upset.get(k) ?? 0
      one.upset.set(k, now + ((arrived && list.includes(k) ? 1 : 0) - now) * ease)
    }
  }
  return {
    ready: motion.ready,
    normal: (key: string) =>
      houseOf(key) >= 0 ? normal.subVectors(world.camera, world.target).normalize() : undefined,
    reset(text: string) {
      motion.reset(text)
      held = -1
      drag = false
      dropped = undefined
      lift = 0
      calm = rules.troubles(motion.state).filter((list) => !list.length).length
      people.forEach((_, i) => rate(i, 0, true))
      strings.settle(motion.state[1]!)
    },
    settle() {
      motion.settle()
      dropped = undefined
      lift = held >= 0 ? 1 : 0
      people.forEach((_, i) => rate(i, 0, true))
      strings.settle(motion.state[1]!)
    },
    hit(key: string) {
      const house = houseOf(key)
      if (house < 0) return false
      if (visit.ending || !motion.ready()) return true
      const who = motion.state.indexOf(house)
      if (held < 0) grab(who)
      else if (held === who && !key.startsWith('house-')) {
        held = -1
        audio.play('tap')
      } else put(house)
      return true
    },
    drag(hit: Hit) {
      const house = houseOf(hit.key)
      if (house < 0) return false
      if (visit.ending || !motion.ready() || !hit.target) return true
      if (!drag) {
        drag = true
        grab(motion.state.indexOf(house))
      }
      hang.copy(hit.target)
      return true
    },
    release(over?: () => Hit | undefined) {
      if (!drag) return
      drag = false
      if (!over || held < 0) {
        held = -1
        return
      }
      // The nearest window below the pointer takes the lodger in.
      ray.origin.copy(world.camera)
      ray.direction.subVectors(hang, world.camera).normalize()
      let house = houseOf(over()?.key ?? '')
      if (house < 0) {
        let best = 1.5
        seats.forEach(({ seat }, i) => {
          const d = ray.distanceToPoint(spot.copy(seat).setY(seat.y + 0.6))
          if (d < best) {
            best = d
            house = i
          }
        })
      }
      if (house >= 0) {
        dropped = { who: held, at: place(held).clone() }
        put(house)
      } else {
        held = -1
        audio.play('tap')
      }
      world.invalidate(true)
    },
    tick(dt: number) {
      motion.tick(dt)
      lift += ((held >= 0 ? 1 : 0) - lift) * (1 - Math.exp(-dt * 7))
      people.forEach((_, i) => rate(i, dt))
      strings.tick(dt, motion.ready() ? motion.state[1]! : -1)
    },
    draw(t: number) {
      const over = clamp(visit.celebration / 2.6, 0, 1)
      const dark = glide(over)
      const u = motion.progress
      const listed = rules.troubles(motion.to)
      signs.hide()
      people.forEach((one, i) => {
        const { body, actor, rest } = one
        const from = motion.from[i]!,
          to = motion.to[i]!
        const away = from !== to
        if (away) {
          const start = dropped?.who === i ? dropped.at : undefined
          fly(from, to, u, start, body.position)
          if (i === risen && !start) {
            hoverAt(from, hover)
              .sub(seats[from]!.seat)
              .multiplyScalar(lift * (1 - u))
            const up = body.position.y - seats[from]!.seat.y
            hover.y = clamp(hover.y - up, 0, hover.y)
            body.position.add(hover)
          }
          const a = seats[from]!.yaw,
            b = seats[to]!.yaw
          body.rotation.y = a + Math.atan2(sin(b - a), cos(b - a)) * phase(u, 0.1, 0.9)
          body.rotation.z = 0.12 * sin(PI * u) * sin(3 * t)
        } else {
          if (i === held) body.position.copy(place(i))
          else body.position.copy(seats[to]!.seat)
          body.rotation.y = seats[to]!.yaw + (i === held ? 0.1 * sin(1.4 * t) * lift : 0)
          body.rotation.z = i === held ? 0.07 * sin(2.3 * t) * lift : 0
        }
        const turned = body.rotation.y
        body.position.x += room[i]! * sin(turned)
        body.position.z += room[i]! * cos(turned)
        body.position.y += i === 6 ? 0.025 : 0
        const breath = 1 + 0.012 * sin((1.5 + 0.7 * (1 - rest)) * t + i)
        body.scale.set(size * (2 - breath), size * breath, size * (2 - breath))
        actor.act(t + 7 * i, rest, (k) => one.upset.get(k) ?? 0)
        const head = spot.copy(body.position)
        head.y += one.head * size - 0.12
        signs.show(
          i,
          listed[i]!,
          head,
          world.still ? one.sign : one.sign * (1 - rest),
          rules.neighbours[to]!.length,
          t,
          face,
          world.camera,
        )
        zeds[i]!.forEach((z, k) => {
          const f = (t * 0.21 + k / 3 + i * 0.13) % 1
          const wide = clamp(rest * 1.6 - 0.6, 0, 1)
          z.visible = wide > 0.02
          if (!z.visible) return
          z.position.copy(body.position)
          z.position.y += one.head * size + 0.02 + 0.95 * f
          z.position.addScaledVector(seats[to]!.out, 0.2)
          z.position.x += 0.26 + 0.42 * f + 0.05 * sin(6 * f + i)
          face(z)
          z.rotateZ(0.16 * sin(5 * f + i))
          z.scale.setScalar(Math.max(0.001, wide * (0.13 + 0.16 * f) * Math.min(1, 6 * f, 5 * (1 - f))))
        })
      })
      const owl = people[1]!
      const flame = (1 - dark) * (0.96 + 0.04 * sin(7 * t))
      for (const m of wick) m.emissiveIntensity = 0.05 + 2.3 * flame
      flare.material.opacity = 0.42 * flame
      lamp.intensity = 7.5 * flame
      lamp.position.copy(owl.body.position).addScaledVector(seats[motion.to[1]!]!.out, 1.15)
      lamp.position.y += 0.75
      windows.forEach(({ glass, ring }, i) => {
        const who = motion.to.indexOf(i)
        const rest = people[who]!.rest
        glass.color.copy(warm).lerp(night, rest)
        const open = held >= 0 && motion.state[held] !== i ? lift : 0
        ring.visible = open > 0.02
        ring.scale.setScalar(open * (0.6 + 0.03 * sin(3.4 * t + i)))
      })
      const carried = held >= 0 ? people[held]!.body.position : undefined
      halo.visible = !!carried && lift > 0.02
      if (carried) {
        halo.position.copy(carried)
        halo.position.y -= 0.05
        halo.scale.setScalar(0.78 * lift)
        light.position
          .copy(carried)
          .addScaledVector(normal.subVectors(world.camera, world.target).normalize(), 1.3)
        light.position.y += 1
      }
      light.intensity = carried ? 8 * lift : 0
      const singer = motion.ready() && held !== 0 ? motion.state[0]! : -1
      strings.draw(
        t,
        singer,
        (1 - dark) * (world.still ? 1 : 1 - (people[0]!.upset.get('crowd') ?? 0) * 0.3),
        1 - 0.82 * dark,
        face,
      )
      return dark
    },
  }
  function place(who: number) {
    if (drag) {
      // Carry it in front of whatever is below the pointer.
      normal.subVectors(world.camera, hang).normalize()
      hold.copy(hang).addScaledVector(normal, 1.1)
      hold.y -= 0.5
    } else hoverAt(motion.state[who]!, hold).lerp(seats[motion.state[who]!]!.seat, 1 - lift)
    return hold
  }
}
const hold = v(),
  hover = v()

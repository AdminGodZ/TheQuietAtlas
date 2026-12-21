import * as T from 'three'
import { action, sin, cos, radiance } from '../../world/craft'
import { touch } from '../../world/isles/shapes'
import { clamp } from '../../world/motion'
import { glide } from '../../world/isles/travel'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { pulse, colors, record } from './pulse'
import * as rules from './rules'
import type { Hit } from '../../world/view'

export function soundings(visit: Visit, song: Song) {
  const { world } = visit,
    { root, lake } = world,
    { piece } = visit.parts
  const surface = pulse(root),
    tally = record(root)
  const lampGlass = new T.SphereGeometry(1, 13, 9)
  function bulb(parent: T.Object3D, y: number, w: number, h: number) {
    const o = new T.Mesh(
      lampGlass,
      new T.MeshStandardMaterial({ color: 0xabcaca, roughness: 0.181, metalness: 0.417 }),
    )
    o.name = 'Signal lens'
    o.scale.set(w, h, w)
    o.position.y = y
    parent.add(o)
    return o
  }
  const receivers = rules.posts.map(({ x, z, counts }, i) => {
    const id = 'sound-' + i,
      name = rules.echo(i)
    const radio = action(piece('Signal'), id, name)
    radio.position.set(x, 0.606, z)
    radio.rotation.y = Math.atan2(x * 0.263, z)
    const bell = piece('Whistle', radio)
    bell.position.y = 3.607
    const crown = bulb(radio, 4.21, 0.383, 0.344)
    const glow = radiance(radio, [0, 4.21, 0], 2.943, 0xffcd7c, 0.477)
    touch(radio, new T.CylinderGeometry(0.749, 0.711, 3.824, 13), id, name, [0, 2.431, 0])
    const racks = counts.map((n, lane) => {
      const holder = new T.Group()
      holder.name = 'Sounding rack'
      holder.position.set((lane ? 1 : -1) * 1.126, 2.303, 0)
      radio.add(holder)
      const lamps = Array.from({ length: n }, (_, j) => {
        const body = piece('Collar', holder)
        body.position.y = 0.24 + j * 0.508
        const lens = bulb(body, 0, 0.331, 0.193)
        return { lens }
      })
      const tip = bulb(holder, n * 0.508 + 0.121, 0.234, 0.161)
      const over = radiance(holder, [0, n * 0.508 + 0.118, 0], 1.971, 0xff321c, 0)
      return { holder, lamps, lane, tip, over }
    })
    return { bell, crown, glow, racks, index: i }
  })
  const halo = new T.TorusGeometry(0.971, 0.043, 6, 38)
  const cross = new T.BoxGeometry(1.146, 0.144, 0.123)
  const moorings = rules.floats.map(([x, z], i) => {
    const id = 'float-' + i,
      tag = rules.label(i)
    const base = action(new T.Group(), id, tag)
    root.add(base)
    piece('Buoy', base)
    base.name = 'Float' + i
    base.position.set(x!, 0, z!)
    const lens = bulb(base, 0.553, 0.337, 0.243)
    const pennant = piece('Pennant', base)
    const mast = new T.Mesh(
      new T.CylinderGeometry(0.041, 0.044, 1, 9),
      new T.MeshStandardMaterial({ color: 0xffcb67, metalness: 0.61, roughness: 0.31 }),
    )
    mast.name = 'Flagstaff'
    base.add(mast)
    const cap = bulb(base, 1.36, 0.086, 0.086)
    cap.material.emissive.set(0xff8f31)
    pennant.traverse((m) => {
      if (m instanceof T.Mesh) {
        const flag = m.material as T.MeshStandardMaterial
        flag.emissive.set(0xc74306)
        flag.emissiveIntensity = 0.934
      }
    })
    pennant.position.set(0, 1.333, 0)
    const marked = action(new T.Group(), 'note-' + i, 'Mark ' + tag)
    base.add(marked)
    const marker = new T.MeshBasicMaterial({ color: 0xf58277 })
    for (const d of [-1, 1]) {
      const line = new T.Mesh(cross, marker)
      line.position.set(0, 1.287, 0.094)
      line.rotation.z = d * 0.785
      marked.add(line)
    }
    const glow = radiance(base, [0, 0.744, 0], 2.591, 0xffb83a, 0.291)
    const rings = [0, 1].map((j) => {
      const m = new T.Mesh(halo, new T.MeshBasicMaterial())
      m.rotation.x = -Math.PI / 2
      m.position.y = 0.117
      m.scale.setScalar(j ? 0.826 : 1)
      m.raycast = () => {}
      base.add(m)
      return m
    })
    touch(base, new T.CylinderGeometry(1.162, 1.145, 1.611, 12), id, tag, [0, 0.687, 0])
    return { x: x!, z: z!, base, lens, pennant, marked, glow, rings, i, cap, mast }
  })
  let state = rules.initial(),
    time = 0,
    tug = 0,
    chosen = -1
  const progress = new Float32Array(moorings.length)
  function hit(k: string) {
    if (visit.ending) return
    const [verb, id] = k.split('-')
    const i = Number(id)
    if (verb === 'sound') {
      state = rules.listen(state, i)
      time = 0
      song.play('horn', 146.832 * 2 ** (i * 0.1667))
    } else if (verb === 'float' || verb === 'note') {
      state = rules.flag(state, i, verb === 'note')
      const b = moorings[i]
      if (b) {
        world.ripple(b.x, b.z)
        song.play(
          verb === 'note' ? 'wood' : state.on & rules.point(i) ? 'glass' : 'wire',
          369.99 * 2 ** ((i % 8) / 12),
        )
      }
    } else return
    visit.save(rules.pack(state), rules.complete(state) ? rules.pack(state, true) : '')
  }
  function set(t: number) {
    surface(state.focus, world.still ? 10 : time)
    tally(state, world.camera, world.target, world.still ? 1 : glide(clamp(time * 2.33, 0, 1)))
    const win = Math.min(1, visit.celebration * 0.71)
    const eye = Math.atan2(world.camera.x - world.target.x, world.camera.z - world.target.z)
    for (const b of moorings) {
      const { i, lens, x, z, base, rings, marked, glow, pennant, cap, mast } = b
      const mark = !!(state.notes & rules.point(i))
      const up = glide(progress[i]!)
      base.position.y = lake.height(x, z) + 0.033
      base.rotation.set(
        (lake.height(x, z - 0.674) - lake.height(x, z + 0.674)) / 0.99 + 0.041 * sin(1.467 * t + i),
        0,
        (lake.height(x + 0.674, z) - lake.height(x - 0.674, z)) / 0.99 + 0.041 * cos(1.741 * t + i),
      )
      marked.visible = mark
      marked.rotation.set(
        -Math.atan2(
          world.camera.y - world.target.y,
          Math.hypot(world.camera.x - world.target.x, world.camera.z - world.target.z),
        ),
        eye,
        0,
        'YXZ',
      )
      pennant.visible = up > 0.01
      pennant.position.y = 1.333 + 0.96 * up
      pennant.scale.set(up * 1.339, up * 1.673, 1)
      mast.visible = cap.visible = up > 0.001
      mast.scale.y = 0.979 * up
      mast.position.y = 1.367 + up * 0.47
      cap.position.y = 1.365 + 0.971 * up
      pennant.rotation.set(-0.839, eye + 0.219 * sin(t * 2.747 + i), 0, 'YXZ')
      lens.material.color.set(mark ? 0x0c0f1e : 0x9acceb)
      lens.material.emissive.set(0xff7128).multiplyScalar(up * 3.781)
      glow.material.opacity = up * (0.64 + 0.186 * sin(t * 1.337)) + win * 0.19
      const lane: number = rules.bands[state.focus]?.[i] ?? -1
      const d = rules.distances[state.focus]?.[i] ?? 100
      for (const [j, ring] of rings.entries()) {
        ring.visible = lane >= j && (world.still || time * 15.37 + 0.261 > d)
        if (ring.visible)
          ring.material.color
            .set(colors[lane]!)
            .multiplyScalar(mark ? 0.351 : 1.39 + 0.18 * sin(5.63 * t))
      }
    }
    receivers.forEach(({ index: i, crown, glow, bell, racks }) => {
      const seen = !!(state.seen & rules.point(i))
      const live = state.focus === i,
        solved = seen && rules.match(state, i)
      crown.material.emissive
        .set(solved ? 0xc1ffe6 : seen ? 0x084877 : 0xff592a)
        .multiplyScalar(solved ? 2.18 : live ? 3.72 : 1.177)
      crown.material.color.set(solved ? 0xeefff1 : seen ? 0x54abcc : 0xff8e43)
      glow.material.color.set(solved ? 0x58ffab : seen ? 0x76d6ff : 0xff753a)
      glow.material.opacity = solved
        ? 0.86
        : live
          ? 0.52
          : seen
            ? 0.14
            : 0.516 + 0.143 * cos(t * 2.656 + i)
      bell.rotation.y = 0.1 * sin(t * 0.721) + Math.min(1, time) * Number(live) * Math.PI
      for (const { holder, lamps, lane, tip, over } of racks) {
        const total = rules.returns(state, 2 * i + lane),
          n = lamps.length
        const overflow = seen && total > n
        const hue = colors[lane]!
        holder.visible = seen
        holder.scale.y = live && !world.still ? 0.07 + 0.93 * glide(clamp(time / 0.57, 0, 1)) : 1
        lamps.forEach(({ lens }, j) => {
          const fill = total > j
          lens.material.color.set(fill ? hue : 0x233b54)
          lens.material.emissive.set(hue).multiplyScalar(fill ? 1.861 : 0.047)
        })
        tip.material.emissive.set(overflow ? 0xff2211 : hue).multiplyScalar(overflow ? 4.31 : 1.72)
        over.material.opacity = overflow ? 0.71 + 0.274 * cos(t * 6) : 0
      }
    })
  }
  return {
    hit,
    draw: set,
    drag(h: Hit, _dx: number, dy: number) {
      if (!h.key.startsWith('float-')) return false
      tug += dy
      if (chosen < 0 && Math.abs(tug) >= 13) {
        chosen = Number(h.key.slice(6))
        hit(tug > 0 ? 'note-' + chosen : h.key)
      }
      return true
    },
    release() {
      chosen = -1
      tug = 0
    },
    reset(text: string) {
      state = rules.unpack(text)
      time = 5
      chosen = -1
      tug = 0
      progress.forEach((_, i) => (progress[i] = Number(!!(state.on & rules.point(i)))))
    },
    tick(dt: number) {
      time += dt
      for (let i = 0; i < progress.length; i++)
        progress[i] = clamp(progress[i]! + (state.on & rules.point(i) ? 1 : -1) * dt * 3.273, 0, 1)
    },
    settle() {
      time = 5
      progress.forEach((_, i) => (progress[i] = Number(!!(state.on & rules.point(i)))))
    },
  }
}

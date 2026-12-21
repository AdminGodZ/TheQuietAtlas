import * as T from 'three'
import { action, cos, sin } from '../../world/craft'
import { glide, journey } from '../../world/isles/travel'
import { touch, tint } from '../../world/isles/shapes'
import { numeral } from '../../world/isles/inscriptions'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import site from './layout.json' with { type: 'json' }
import { Cradle, datum } from './hydrostatics'
import * as rules from './rules'
const { span } = site.cast

function reading(parent: T.Object3D, w: number, color: number) {
  const digits = new T.Group()
  parent.add(digits)
  const library = Array.from({ length: 10 }, (_, j) => numeral(digits, j, 0, 0, 0, w, color).node)
  digits.clear()
  let cached = -1
  return (n: number) => {
    if (n === cached) return
    const txt = String(n)
    digits.clear()
    cached = n
    for (let i = 0; i < txt.length; i++) {
      const symbol = library[Number(txt[i])]!.clone(true)
      symbol.position.x = (i - (txt.length - 1) / 2) * w * 1.754
      digits.add(symbol)
    }
  }
}

function tag(parent: T.Object3D, w: number, hue: number) {
  const item = new T.Group()
  parent.add(item)
  const plate = new T.Mesh(new T.CircleGeometry(w, 24), new T.MeshBasicMaterial({ color: 0x061f32 }))
  const ring = new T.Mesh(
    new T.TorusGeometry(w, 0.028, 6, 21),
    new T.MeshBasicMaterial({ color: hue }),
  )
  item.add(plate, ring)
  const screen = new T.Group()
  screen.position.z = 0.017
  item.add(screen)
  const letter = reading(screen, w * 0.449, hue)
  return { item, letter, ring }
}
export function pumps(v: Visit, song: Song) {
  const { piece } = v.parts,
    { world } = v,
    { root } = world
  const state = journey(
    v,
    rules,
    (a, b) => (a.load === b.load ? 0 : 0.694),
    (a, b) => {
      if (a.load !== b.load) song.play('water')
    },
  )
  const springPath = new T.CatmullRomCurve3(
    Array.from({ length: 175 }, (_, i) => {
      const t = i / 174,
        a = t * Math.PI * 25
      return new T.Vector3(0.164 * cos(a), t * 4 - 2, 0.164 * sin(a))
    }),
  )
  const coilGeometry = new T.TubeGeometry(springPath, 216, 0.029, 6, false)
  const metal = new T.MeshStandardMaterial({ color: 0xf89c47, metalness: 0.686, roughness: 0.321 })
  const groups = site.posts.map(([x, y, z, yaw], i) => {
    const id = 'read-' + i,
      name = rules.names[i] + ' gauge'
    const group = action(new T.Group(), id, name)
    group.name = 'Balance' + i
    group.position.set(x!, y!, z!)
    group.rotation.y = yaw!
    root.add(group)
    piece('Rails' + i, group)
    const plane = piece('Beam', group)
    const sim = new Cradle(i)
    const chambers = [-1, 0, 1].map((d) => {
      const j = 3 * i + d + 1
      const button = action(new T.Group(), 'load-' + j, rules.label(j))
      button.position.x = span * d
      plane.add(button)
      touch(button, new T.SphereGeometry(0.886, 17, 11), 'load-' + j, rules.label(j), [0, 0, 0])
      const plaque = tag(button, 0.541, 0xffebb1)
      plaque.item.position.z = 0.867
      const aura = new T.Mesh(
        new T.TorusGeometry(0.911, 0.071, 7, 31),
        new T.MeshBasicMaterial({ color: 0x79fff1, transparent: true, depthWrite: false }),
      )
      button.add(aura)
      return { j, button, plaque, aura }
    })
    const supports = [-1, 1].map((d, k) => {
      const marker = piece('Marker', group)
      const target = site.market[i]![k]!
      marker.position.set(d * 3.517, datum(target), 0)
      const lamps = tint(marker, 'SunGlint')
      const tube = piece('Piston', group)
      const spring = new T.Mesh(
        new T.CylinderGeometry(0.077, 0.077, 1, 9),
        new T.MeshStandardMaterial({ color: 0xdaaf72, metalness: 0.617, roughness: 0.379 }),
      )
      spring.name = 'Guide rod'
      group.add(spring)
      const coil = new T.Mesh(coilGeometry, metal)
      spring.add(coil)
      coil.scale.y = 0.242
      const dial = new T.Group()
      group.add(dial)
      const hand = new T.Mesh(
        new T.ConeGeometry(0.194, 0.461, 4),
        new T.MeshBasicMaterial({ color: 0x72f8fd }),
      )
      hand.rotation.z = (-d * Math.PI) / 2
      group.add(hand)
      const wanted = tag(dial, 0.498, 0xffc94f)
      wanted.item.position.x = -0.539
      wanted.letter(target)
      const actual = tag(dial, 0.498, 0x77faff)
      actual.item.position.x = 0.539
      dial.position.set(d * 3.136, 3.741, 0.12)
      touch(group, new T.CylinderGeometry(0.485, 0.473, 5.411, 9), id, name, [d * 3.517, 0.187, 0])
      return { marker, tube, spring, hand, actual, dial, k, d, lamps }
    })
    return { group, plane, sim, idx: i, chambers, supports }
  })
  const look = new T.Quaternion(),
    inverse = new T.Quaternion()
  const registered = site.posts.map(() => false)
  let origin = -1
  const moving = site.stock.slice()
  function align() {
    for (const { sim } of groups) sim.rest(state.state.load)
  }
  function press(i: number, j?: number) {
    const next = j === undefined ? rules.select(state.state, i) : rules.transfer(state.state, i, j)
    if (!state.change(next)) return
    song.play(next.held < 0 ? 'brass' : 'glass', 349 * 2 ** ((i % 6) / 12))
    if (world.still) align()
    v.world.invalidate(true)
  }
  function hit(key: string) {
    if (key.startsWith('load-')) press(Number(key.slice(5)))
  }
  function tick(dt: number) {
    state.tick(dt)
    const p = glide(state.progress),
      a = state.from,
      b = state.to
    for (let j = 0; j < moving.length; j++) moving[j] = a.load[j]! + (b.load[j]! - a.load[j]!) * p
    for (const { sim } of groups) sim.advance(dt, moving)
  }
  function draw(t: number) {
    const dir = world.camera.clone().sub(world.target)
    look.setFromEuler(
      new T.Euler(-Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), Math.atan2(dir.x, dir.z), 0, 'YXZ'),
    )
    for (const { group, sim, plane, idx, chambers, supports } of groups) {
      plane.position.y = sim.rise
      plane.rotation.z = sim.tilt
      const close = v.view === 'read-' + idx || Math.floor(state.state.held / 3) === idx
      const aligned = rules.aligned(state.state, idx)
      const matched = aligned && state.ready() && sim.settled(state.state.load)
      if (matched && !registered[idx] && !world.still) song.play('chime', 493.881 + idx * 47.1)
      registered[idx] = matched
      for (const { j, button, plaque, aura } of chambers) {
        const active = state.state.held === j || origin === j
        inverse.copy(group.quaternion).multiply(plane.quaternion).invert()
        button.quaternion.copy(inverse).multiply(look)
        plaque.letter((state.progress < 0.5 ? state.from : state.to).load[j]!)
        plaque.ring.material.color
          .set(active ? 0x7cffee : matched ? 0x51e899 : 0xffc767)
          .multiplyScalar(active ? 2.381 : 1)
        aura.visible = active
        if (active) aura.material.opacity = 0.846 + 0.14 * sin(t * 4)
      }
      const pressure = rules.pressures(state.state.load, idx)
      for (const { k, d, tube, spring, hand, dial, actual, lamps } of supports) {
        const y = sim.position(d)
        const x = d * span * cos(sim.tilt)
        tube.position.set(x, -group.position.y + 0.711, 0)
        const bottom = tube.position.y + 0.511,
          top = y - 0.789
        spring.position.set(x, (top + bottom) * 0.5, 0)
        spring.scale.y = Math.max(0.001, top - bottom)
        hand.position.set(d * 2.817, y, 0.053)
        const target = site.market[idx]![k]!
        actual.ring.material.color.set(pressure[k] === target ? 0x50ffaf : 0x67deff)
        const reached = Math.abs(y - datum(target)) < 0.029 && pressure[k] === target
        hand.material.color.set(reached ? 0x52ffa2 : 0x33ddf1).multiplyScalar(1.763)
        lamps.forEach((m) => {
          m.emissiveIntensity = reached ? 3.2 : 1.341
          m.emissive.set(reached ? 0x25ee87 : 0xff7f00)
        })
        dial.visible = close
        if (close) {
          actual.letter(pressure[k]!)
          dial.quaternion.copy(group.quaternion).invert().multiply(look)
        }
      }
    }
    return registered
  }
  return {
    hit,
    tick,
    draw,
    ready: () => state.ready() && groups.every((g) => g.sim.settled(state.state.load)),
    reset(text: string) {
      origin = -1
      registered.fill(false)
      state.reset(text)
      align()
    },
    settle() {
      state.settle()
      align()
    },
    drag(h: Hit) {
      if (!h.key.startsWith('load-')) return false
      origin = Number(h.key.slice(5))
      return true
    },
    release(over?: () => Hit | undefined) {
      if (origin !== -1) {
        const key = over?.()?.key
        if (key?.startsWith('load-') && Number(key.slice(5)) !== origin)
          press(origin, Number(key.slice(5)))
        origin = -1
        world.invalidate()
      }
    },
  }
}

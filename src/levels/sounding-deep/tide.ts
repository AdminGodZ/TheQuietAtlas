import * as T from 'three'
import { action, Craft, cos, PI, sin, tau, v } from '../../world/craft'
import { clamp } from '../../world/motion'
import { lamp, tint, touch } from '../../world/isles/shapes'
import { glide, journey, phase } from '../../world/isles/travel'
import type { Hit } from '../../world/view'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import * as rules from './rules'
import { basins, channels, height, reach, trough } from './basins'
import { moonrise } from './moon'
import { poolSurface } from './reef'
import site from './layout.json' with { type: 'json' }

const { colors, homes } = site.reef
// Seconds for one step of the tide, and for a float to cross one gate.
const turn = 0.8,
  hop = 0.34,
  overlap = 0.18
const draught = 0.25
const note = (n: number) => 261.63 * 2 ** (n / 12)
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]

// Pale over the sand at the rim and dark in the middle.
function sheet(place: number) {
  const n = 96,
    rings = [0, 0.45, 0.72, 0.9, 1]
  const pos: number[] = [],
    tone: number[] = [],
    index: number[] = []
  rings.forEach((share, k) => {
    for (let i = 0; i <= n; i++) {
      const a = (tau * i) / n,
        d = reach(place, a) * share
      pos.push(d * cos(a), 0, d * sin(a))
      const f = 0.62 + 1.5 * share ** 5
      tone.push(0.75 * f, f, 0.92 * f)
      if (!k || !i) continue
      const p = k * (n + 1) + i,
        q = p - n - 1
      index.push(q - 1, q, p, q - 1, p, p - 1)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(Array((pos.length / 3) * 2).fill(0), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function tides(visit: Visit, sound: Song) {
  const { world, parts } = visit,
    { root, lake } = world,
    { piece } = parts
  action(piece('Reef'), 'reef', 'Tide pools')

  const water = new T.MeshStandardMaterial({
    color: 0x0f5a68,
    roughness: 0.16,
    metalness: 0.05,
    transparent: true,
    vertexColors: true,
    emissive: 0x06303a,
    emissiveIntensity: 0.5,
  })
  poolSurface(water)
  water.opacity = 0.93
  const pools = basins.map((b, place) => {
    const o = action(new T.Mesh(sheet(place), water), 'pool-' + place, rules.title(place))
    o.name = 'Rock pool'
    o.position.set(b.x, b.rest, b.z)
    root.add(o)
    return o
  })

  // One pearl for every mark a gate asks for. Those of the same mark light up together,
  // on the posts out here and on the mast of the moon.
  const lights = Array.from(
    { length: rules.marks },
    () => new T.MeshStandardMaterial({ roughness: 0.18, metalness: 0.1 }),
  )
  const brass = new T.MeshStandardMaterial({ color: 0xd9a657, metalness: 0.78, roughness: 0.3 })
  const fittings = new Craft(root, 'Tide marks')
  const strings = lights.map((_, i) => new Craft(root, 'Pearls of mark ' + (i + 1)))
  rules.gates.forEach(({ rim }, i) => {
    const { way, x, z } = channels[i]!
    // The post nearer to the open sea carries the pearls.
    const side = way[0] > 0 ? 1 : -1
    const px = x - way[1] * side * (trough + 0.13),
      pz = z + way[0] * side * (trough + 0.13)
    const foot = 1.16
    fittings.rod([px, foot, pz], [px, foot + 0.2 + 0.23 * rim, pz], 0.022, 0xffffff, brass, undefined, 8)
    for (let k = 0; k <= rim; k++) {
      const y = foot + 0.13 + 0.23 * k,
        r = k === rim ? 0.115 : 0.088
      strings[k]!.ball([px, y, pz], [r, r, r], 0xffffff, lights[k]!)
      fittings.ring([px, y - r * 0.82, pz], 0.062, 0.018, 0xffffff, brass, [PI / 2, 0, 0])
    }
  })
  for (let k = 0; k < rules.marks; k++) {
    const y = site.moon.low + site.moon.step * (k + 1)
    for (const side of [-1, 1])
      strings[k]!.ball(
        [site.moon.at[0]! + side * 0.7, y, site.moon.at[2]!],
        [0.085, 0.085, 0.085],
        0xffffff,
        lights[k]!,
      )
  }
  fittings.build()
  strings.forEach((s) => action(s.build(), 'reef', 'Tide marks'))
  const dark = new T.Color(0x24384a),
    lit = new T.Color(0x86ffe9)
  const shine = lights.map(() => 0)

  const floats = rules.names.map((name, i) => {
    const o = action(piece('Float'), 'float-' + i, name + ' float')
    const [glass] = tint(o, 'Pearl') as [T.MeshStandardMaterial]
    glass.color.set(colors[i]!)
    glass.emissive.set(colors[i]!)
    glass.roughness = 0.12
    const beam = lamp(o, [0, 0.55, 0.25], colors[i]!, 2.6, 3.2)
    return { o, glass, beam, roll: new T.Quaternion(), glow: 0 }
  })
  const shells = rules.names.map((name, i) => {
    const id = 'pool-' + homes[i]!,
      label = name + ' shell'
    const dish = action(piece('Scallop' + i), id, label)
    const fan = action(piece('Fan' + i), id, label)
    fan.position.copy(v(0, 0.2, -0.66).applyQuaternion(dish.quaternion).add(dish.position))
    fan.quaternion.copy(dish.quaternion)
    const beam = lamp(root, [0, 0, 0], colors[i]!, 0, 3.4)
    beam.position.copy(v(0, 0.75, 0.1).applyQuaternion(dish.quaternion).add(dish.position))
    touch(dish, new T.CylinderGeometry(0.66, 0.66, 0.5, 12), id, label, [0, 0.1, 0])
    return { fan, face: dish.quaternion.clone(), beam, wide: 0 }
  })
  const moon = moonrise(visit)

  // What the sea does between one mark and the next.
  const plans = new WeakMap<rules.Sea, rules.Hop[]>()
  function hops(from: rules.Sea, to: rules.Sea) {
    if (from === to || from.tide === to.tide) return []
    let plan = plans.get(to)
    if (!plan) plans.set(to, (plan = rules.drift(from.floats, to.tide, to.tide > from.tide ? 1 : -1)))
    return plan
  }
  const span = (from: rules.Sea, to: rules.Sea) => {
    const n = hops(from, to).length
    return turn + (n ? n * hop + overlap : 0)
  }
  const flow = journey(visit, rules, span, (_, to) => {
    homes.forEach((_, i) => {
      if (rules.home(to, i) && !settled[i]) sound.play('chime', note([12, 16, 19][i]!))
      settled[i] = rules.home(to, i)
    })
  })
  const settled = homes.map(() => false)
  let told = 0,
    listening: rules.Sea | undefined
  const p = v(),
    q = v(),
    axis = v(),
    roll = new T.Quaternion()

  function level() {
    const { from, to } = flow
    if (from === to) return height(to.tide)
    const u = glide(clamp((flow.progress * span(from, to)) / turn, 0, 1))
    return height(from.tide) + (height(to.tide) - height(from.tide)) * u
  }
  // The water under a float at one spot. It lies on the sea, or in a pool above it.
  function ride(place: number, sea: number) {
    return Math.max(basins[place]!.rest, sea)
  }
  function whereabouts(i: number, sea: number, out: T.Vector3) {
    const { from, to } = flow
    const trips = hops(from, to)
    const time = flow.progress * span(from, to)
    let place = from.floats[i]!
    out.set(basins[place]!.x, ride(place, sea), basins[place]!.z)
    if (flow.ready()) {
      place = to.floats[i]!
      return out.set(basins[place]!.x, ride(place, sea), basins[place]!.z)
    }
    trips.forEach(({ float, from: a, to: b }, k) => {
      if (float !== i) return
      const start = turn * 0.82 + k * hop
      if (time < start) return
      const u = phase(time, start, start + hop + overlap)
      const m = basins[a]!,
        n = basins[b]!
      out.set(m.x + (n.x - m.x) * u, ride(b, sea) + 0.05 * sin(PI * u), m.z + (n.z - m.z) * u)
    })
    return out
  }
  function pull(way: 1 | -1) {
    const next = rules.pull(flow.state, way)
    if (next === flow.state) {
      sound.play('foot')
      return false
    }
    if (!flow.change(next)) return false
    sound.play('water')
    return true
  }
  return {
    moon,
    get level() {
      return level()
    },
    // From nought at low water to one at high water. The bellows breathe with it.
    get share() {
      return (level() - height(0)) / (height(rules.marks) - height(0))
    },
    ready: flow.ready,
    hit(key: string, at: T.Vector3) {
      if (key === 'moon' || key === 'luna' || key === 'moon-up' || key === 'moon-down') {
        const up = key === 'moon-up' || (key === 'moon' && at.y > moon.y)
        if (key !== 'luna' && !visit.ending) pull(up ? 1 : -1)
        return true
      }
      if (key === 'reef') {
        // A finger that misses the moon must not walk away from the pools.
        visit.move('tide')
        return true
      }
      const [kind, raw] = key.split('-')
      if (kind !== 'pool' && kind !== 'float') return false
      const place = kind === 'pool' ? Number(raw) : flow.state.floats[Number(raw)]
      const b = basins[place!]
      if (!b) return false
      visit.move('tide')
      world.ripple(b.x, b.z)
      sound.play('glass', note(scale[place!]! + 12))
      const guest = flow.state.floats.indexOf(place!)
      if (floats[guest]) floats[guest].glow = 1
      return true
    },
    drag(h: Hit) {
      if (h.key !== 'moon' && h.key !== 'luna') return false
      if (visit.ending || !h.target) return true
      const goal = moon.pull(h, flow.state.tide)
      while (flow.state.tide !== goal) if (!pull(goal > flow.state.tide ? 1 : -1)) break
      return true
    },
    release: moon.release,
    reset(text: string) {
      flow.reset(text)
      moon.reset(flow.state.tide)
      lake.level = level()
      shine.forEach((_, i) => (shine[i] = flow.state.tide > i ? 1 : 0))
      floats.forEach((f) => {
        f.glow = 0
        f.roll.identity()
      })
      shells.forEach((s, i) => (s.wide = rules.home(flow.state, i) ? 1 : 0))
      settled.forEach((_, i) => (settled[i] = rules.home(flow.state, i)))
      listening = undefined
      told = 0
    },
    settle() {
      flow.settle()
      if (!moon.held) moon.reset(flow.state.tide)
      lake.level = level()
      shine.forEach((_, i) => (shine[i] = flow.state.tide > i ? 1 : 0))
      shells.forEach((s, i) => (s.wide = rules.home(flow.state, i) ? 1 : 0))
    },
    tick(dt: number) {
      // Somebody who pulls the moon all the way does not want to wait for every mark.
      flow.tick(flow.to === flow.state ? dt : dt * 1.9)
      lake.level = level()
      moon.tick(dt, flow.state.tide)
      const trips = hops(flow.from, flow.to)
      if (listening !== flow.to) {
        listening = flow.to
        told = 0
      }
      const next = trips[told]
      if (next && flow.progress * span(flow.from, flow.to) > turn * 0.82 + told * hop) {
        told++
        sound.play('glass', note(scale[next.to]!))
        world.ripple(basins[next.from]!.x, basins[next.from]!.z)
      }
      shine.forEach((_, i) => {
        const on = lake.level > height(i + 0.75) ? 1 : 0
        shine[i]! += (on - shine[i]!) * Math.min(1, dt * 7)
      })
      shells.forEach((s, i) => {
        const on = rules.home(flow.from, i) && rules.home(flow.to, i) ? 1 : 0
        s.wide += (on - s.wide) * Math.min(1, dt * 4.2)
      })
      floats.forEach((f) => (f.glow *= Math.exp(-2.1 * dt)))
    },
    draw(t: number, ending: number) {
      const sea = level()
      if (world.still) lake.level = sea
      const calm = world.still ? 0 : 1
      pools.forEach((o, i) => (o.visible = sea < basins[i]!.rest + 0.012))
      floats.forEach((f, i) => {
        q.copy(f.o.position)
        whereabouts(i, sea, p)
        const place = flow.to.floats[i]!
        const afloat = sea > basins[place]!.rest ? 1 : 0.35
        const bob = calm * afloat * 0.03 * sin(1.9 * t + 2.1 * i)
        f.o.position.set(p.x, p.y + draught + bob, p.z)
        // Glass rolls a little as it drifts, and rocks where it rests.
        const dx = p.x - q.x,
          dz = p.z - q.z,
          far = Math.hypot(dx, dz)
        if (far > 1e-5 && far < 0.6) {
          roll.setFromAxisAngle(axis.set(dz / far, 0, -dx / far), far * 0.35)
          f.roll.premultiply(roll)
        } else f.roll.slerp(roll.identity(), 0.03 * calm + (1 - calm))
        f.o.quaternion.copy(f.roll)
        f.o.quaternion.premultiply(
          roll.setFromAxisAngle(axis.set(1, 0, 0.6).normalize(), calm * afloat * 0.09 * cos(1.4 * t + i)),
        )
        const home = shells[i]!.wide
        f.glass.emissiveIntensity = 0.72 + 0.08 * cos(2.3 * t + i) + 0.6 * f.glow + 0.5 * home + 0.6 * ending
        f.beam.intensity = 2.4 + 3 * f.glow + 2.2 * home
      })
      shells.forEach((s, i) => {
        const song = ending * calm * 0.12 * sin(5.2 * t + 1.9 * i)
        const open = -1.42 - 0.42 * s.wide - 0.03 * calm * sin(0.9 * t + i) - song
        s.fan.quaternion.copy(s.face).multiply(roll.setFromAxisAngle(axis.set(1, 0, 0), open))
        s.beam.intensity = 1.2 + 6 * s.wide + 4 * ending
      })
      lights.forEach((m, i) => {
        m.color.lerpColors(dark, lit, shine[i]!)
        m.emissive.setHex(0x2ff5d0)
        m.emissiveIntensity = 0.04 + 1.5 * shine[i]!
      })
      moon.draw(t, ending)
    },
  }
}

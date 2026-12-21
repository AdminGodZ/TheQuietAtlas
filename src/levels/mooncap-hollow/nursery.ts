import * as T from 'three'
import { action, Craft, PI, tau, cos, sin } from '../../world/craft'
import { lamp, touch } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import { Pivot } from '../../world/motion'
import site from './layout.json' with { type: 'json' }
import { adjust, rotatable, rotate, initial, nodes, center, pack, unpack, trace } from './rules'

export function nursery(v: Visit, audio: Song) {
  const { world, parts } = v
  const rack = action(new T.Group(), 'nursery', 'Moss nursery')
  world.root.add(rack)
  rack.name = 'Nursery gallery'
  rack.position.fromArray(site.field.at)
  rack.rotation.y = PI
  parts.piece('Nursery', rack)
  const glow = lamp(rack, [0, 1.329, 2.513], 0xffca87, 5.999, 7.67)
  const brass = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.569, roughness: 0.273 })
  const colors = [0x614230, 0xff8708, 0x14d8dc, 0x931948].map((c) => new T.Color(c))
  const milk = new T.Color(0xf3cd85)
  const gesture = new T.CylinderGeometry(0.559, 0.559, 0.131, 28).rotateX(PI / 2)
  const beds = nodes.map((n, i) => {
    const label = 'Rosette ' + (i + 1),
      id = 'bed-' + i
    const root = action(parts.piece('Root', rack), id, label)
    root.position.set(...center(i))
    root.position.z = 0.231
    touch(root, gesture, id, label, [0, 0, 0.024])
    const inset = new T.MeshStandardMaterial({
      color: 0xdfcf9e,
      roughness: 0.281,
      vertexColors: true,
    })
    const veins = new Craft(root, 'Sap channels')
    for (let k = 0; k < 6; k++) {
      if (!(n.ports & (1 << k))) continue
      const a = (k * tau) / 6
      const p = (r: number, d: number, z: number): [number, number, number] => [
        cos(a) * r - sin(a) * d,
        r * sin(a) + cos(a) * d,
        z,
      ]
      const track = (z: number) => [
        p(0.014, 0, z),
        p(0.171, 0.011, z),
        p(0.293, 0.032, z),
        p(0.391, 0, z),
        p(0.522, 0, z),
      ]
      veins.line(track(0.054), 0.081, 0xbc8748, brass, 12)
      veins.line(track(0.116), 0.049, 0xffffff, inset, 12)
      veins.rod(p(0.417, 0, 0.098), p(0.445, 0, 0.098), 0.071, 0xc48343, brass)
    }
    veins.rod([0, 0, 0.042], [0, 0, 0.119], 0.119, 0xb78a4a, brass, undefined, 18)
    veins.ball([0, 0, 0.127], [0.072, 0.072, 0.059], 0xffffff, inset)
    const seed = n.source ?? n.goal
    const cap = seed ? parts.piece(seed === 1 ? 'Seed3' : 'Seed5', root) : undefined
    if (cap) {
      cap.position.z = 0.173
      cap.scale.setScalar(n.source ? 1.294 : 0.91)
      if (n.source) veins.ring([0, 0, 0.088], 0.337, 0.026, 0xf1c760, brass)
    }
    const rings: T.Mesh[] = []
    if (n.goal) {
      const gold = new T.MeshStandardMaterial({
        emissive: n.goal === 1 ? 0xff6b12 : 0x19cbdc,
        color: n.goal === 1 ? 0xffc466 : 0x78fbf7,
        roughness: 0.371,
      })
      for (let j = 0; j < (n.goal === 1 ? 6 : 10); j++) {
        const a = (tau * j) / (n.goal === 1 ? 6 : 10)
        const leaf = new T.Mesh(new T.SphereGeometry(1, 10, 6), gold)
        leaf.rotation.z = a
        leaf.position.set(0.263 * cos(a), 0.263 * sin(a), 0.136)
        root.add(leaf)
        rings.push(leaf)
      }
    }
    veins.build()
    return {
      root,
      inset,
      cap,
      rings,
      spin: new Pivot(0, 18.34, 144, 1e8, -1e8),
      bloom: new Pivot(0, 11, 64, 1, 0),
    }
  })
  let current = initial(),
    flow = trace(current),
    pull = 0,
    selected = -1
  function save() {
    flow = trace(current)
    v.save(pack(current), flow.complete ? pack(current, true) : '')
  }
  function turn(i: number, d: number) {
    if (!rotatable(i) || v.ending) return
    current = adjust(current, i, d)
    const p = beds[i]!.spin
    p.target += (d * PI) / 3
    if (world.still) p.stop(p.target)
    audio.play('turn')
    save()
  }
  function resting() {
    return beds.every((b) => Math.abs(b.spin.angle - b.spin.target) < 0.016)
  }
  return {
    reset(state: string) {
      current = unpack(state)
      flow = trace(current)
      beds.forEach(({ spin, bloom }, i) => {
        const k = [0, 1, -1, 2, -2, 3].find((d) => rotate(nodes[i]!.ports, d) === current[i])!
        spin.stop((k * PI) / 3)
        bloom.stop(flow.fed[i] ? 1 : 0)
      })
      pull = 0
      selected = -1
      if (flow.complete) save()
    },
    after: resting,
    hit(id: string) {
      if (!id.startsWith('bed-')) return false
      v.move('nursery')
      const i = Number(id.slice(4))
      if (rotatable(i)) turn(i, -1)
      else audio.play('chime', nodes[i]?.source === 1 ? 659 : 880)
      return true
    },
    drag(hit: Hit, dx: number, dy: number) {
      if (!hit.key.startsWith('bed-')) return false
      const i = Number(hit.key.slice(4))
      if (!rotatable(i)) return false
      if (selected !== i) {
        pull = 0
        selected = i
      }
      pull += dx - dy
      if (Math.abs(pull) >= 19) {
        turn(i, pull > 0 ? -1 : 1)
        pull = 0
      }
      return true
    },
    release() {
      pull = 0
      selected = -1
    },
    settle() {
      beds.forEach(({ spin, bloom }, i) => {
        spin.stop(spin.target)
        bloom.stop(flow.fed[i] ? 1 : 0)
      })
    },
    tick(dt: number) {
      for (const b of beds) b.spin.advance(dt)
      const settled = resting()
      for (const [i, b] of beds.entries()) {
        if (settled) b.bloom.target = flow.fed[i] ? 1 : 0
        b.bloom.advance(dt)
      }
    },
    draw(t: number) {
      for (const [i, b] of beds.entries()) {
        b.root.rotation.z = b.spin.angle
        const moving = Math.abs(b.spin.angle - b.spin.target) > 0.016
        const power = moving ? 0 : flow.power[i]!
        const level =
          power === 0 ? 0 : 0.997 + 0.351 * Math.sin(4.366 * t - flow.distance[i]! * 0.812)
        b.inset.color.copy(power ? colors[power]! : milk)
        b.inset.emissive.copy(colors[power]!).multiplyScalar(level)
        if (b.cap) b.cap.rotation.z = -b.spin.angle
        for (const leaf of b.rings)
          leaf.scale.set(0.115, 0.047, 0.041).multiplyScalar(0.001 + 1.08 * b.bloom.angle)
      }
      glow.intensity = 6.233 + Math.min(1, v.celebration) * 4.62
    },
  }
}

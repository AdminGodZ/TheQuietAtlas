import * as T from 'three'
import { action, sin } from '../../world/craft'
import { g } from '../../world/motion'
import { tint, touch } from '../../world/isles/shapes'
import { journey, glide } from '../../world/isles/travel'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import * as rule from './rules'
import map from './layout.json' with { type: 'json' }
const unit = map.unit,
  origin = new T.Vector3().fromArray(map.base)
const along = new T.Vector3(1, 0, 0),
  up = new T.Vector3(0, 1, 0)
const twirl = new T.Quaternion().setFromAxisAngle(up, Math.PI / 2),
  roll = new T.Quaternion().setFromAxisAngle(along, -Math.PI / 2)
const poses = rule.faces.map((faces) => {
  const result = [new T.Quaternion()]
  for (let j = 0; j < faces.length; j++) {
    const f = faces[j]!,
      q = result[j]!
    result[f.turn] ??= twirl.clone().multiply(q)
    result[f.tip] ??= roll.clone().multiply(q)
  }
  return result
})
function offset(p: rule.Cast) {
  const f = rule.form(p)
  return new T.Vector3(p.x + f.width / 2 - 1.5, p.y + f.height / 2, p.z + f.depth / 2 - 1.5)
    .multiplyScalar(unit)
    .add(origin)
}
const air = (p: rule.Cast) => (4.826 - p.y) * unit
const fall = (p: rule.Cast) => Math.sqrt((2 * air(p)) / g)
function time(a: rule.Court, b: rule.Court) {
  if (a.stack.length < b.stack.length) return fall(b.stack.at(-1)!)
  if (a.stack.length > b.stack.length) return 0.716
  return 0
}
export function court(v: Visit, audio: Song) {
  const {
      world,
      parts: { piece },
    } = v,
    { root } = world
  let impact = 0,
    shake = 0
  const trip = journey(
    v,
    rule,
    time,
    (a, b) => {
      if (a.stack.length < b.stack.length) {
        impact = 1
        audio.play('strike', 192 + b.stack.length * 40)
      }
    },
    true,
  )
  action(piece('Foundation'), 'court', 'The crossing')
  action(piece('Terrace'), 'court', 'The crossing')
  action(piece('Talons'), 'claws', 'Raven court')
  const seals = map.altars.map((p, i) => {
    const key = 'seal-' + i,
      label = rule.names[i] + ' sigil'
    const base = action(piece('Seal' + i), key, label)
    base.position.fromArray(p)
    const stone = action(piece('Shard' + i), key, label)
    const glow = tint(base, 'Spell')
    const cap = touch(
      base,
      new T.CylinderGeometry(1.277, 1.239, 0.237, 14),
      key,
      label,
      [0, -0.086, 0],
    )
    const focus = touch(base, new T.SphereGeometry(1.046, 10, 7), key, label, [0, 1.293, 0])
    return { stone, glow, base, focus, cap, key, label }
  })
  const keys = Object.entries(map.controls).map(([name, p]) => {
    const label = rule.ornaments[name as keyof typeof rule.ornaments]
    const node = action(piece('Key' + name), name, label)
    node.position.fromArray(p)
    const eye = name === 'turn' || name === 'tip'
    touch(node, new T.SphereGeometry(eye ? 1.058 : 0.696, 13, 8), name, label, [0, 0.024, 0])
    const lights = [...tint(node, 'Lantern'), ...tint(node, 'Verdigris')]
    return { node, lights, name }
  })
  const spirit = action(new T.Group(), 'bind', rule.ornaments.bind)
  root.add(spirit)
  const tile = new T.BoxGeometry(1.151, 1.151, 1.151)
  const haze = new T.MeshBasicMaterial({
    color: 0x2ff59e,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  })
  const cut = new T.EdgesGeometry(tile)
  const shimmer = new T.LineBasicMaterial({ color: 0xc1ffbb, transparent: true, opacity: 0.954 })
  const ghost = Array.from({ length: 5 }, () => {
    const m = new T.Mesh(tile, haze)
    const line = new T.LineSegments(cut, shimmer)
    line.renderOrder = 6
    m.add(line)
    m.renderOrder = 5
    spirit.add(m)
    return m
  })
  let grab: rule.Fragment | undefined
  function invoke(k: string) {
    if (k === 'court') {
      if (v.view !== 'vortex') v.move('vortex')
      return
    }
    const s = trip.state
    const next = rule.invoke(s, k)
    if (next === s) {
      if (k in rule.ornaments || k.startsWith('seal-')) {
        if (!s.wisp && v.view !== 'vortex') v.move('vortex')
        shake = 0.38
        audio.play('tap', 103)
      }
      return
    }
    if (!trip.change(next)) return
    if (k.startsWith('seal-') && v.view !== 'vortex') v.move('vortex')
    if (k === 'rewind') audio.play('voice', 246)
    else if (k === 'bind') audio.play('brass', 198)
    else if (k === 'turn' || k === 'tip') audio.play('turn', 354)
    else if (k.startsWith('seal-') && next.wisp) audio.play('spark', 256 + next.wisp.stone * 46)
    else audio.play('glass', 352)
  }
  function drag(h: Hit) {
    if (h.key !== 'bind' || !trip.state.wisp) return false
    if (!h.target) return true
    grab ??= trip.state.wisp
    const p = rule.translate(grab, (h.target.x - h.point.x) / unit, (h.target.z - h.point.z) / unit)
    if (p.x !== trip.state.wisp.x || p.z !== trip.state.wisp.z) {
      trip.change({ ...trip.state, wisp: p })
      audio.play('tap', 272)
    }
    return true
  }
  return {
    hit: invoke,
    drag,
    release() {
      grab = undefined
    },
    reset(text: string) {
      grab = undefined
      shake = impact = 0
      trip.reset(text)
    },
    ready: trip.ready,
    settle() {
      trip.settle()
      shake = impact = 0
    },
    tick(dt: number) {
      trip.tick(dt)
      impact = Math.max(0, impact - dt * 1.31)
      shake = Math.max(0, shake - dt)
    },
    draw(t: number) {
      const a = trip.from,
        b = trip.to,
        p = b.wisp,
        stack = b.stack
      const rising = stack.length < a.stack.length,
        down = stack.length > a.stack.length
      const last = (rising ? a.stack : stack).at(-1)
      for (let i = 0; i < seals.length; i++) {
        const { stone, base, glow, cap, focus, key, label } = seals[i]!
        const held = p?.stone === i
        const item = (rising ? a.stack : stack).find((q) => q.stone === i)
        const lit = held ? 2.187 : item ? 0.653 : 1.113
        glow.forEach((m) => (m.emissiveIntensity = lit))
        focus.visible = !held && !item
        cap.visible = !item
        if (item) {
          const newest = last === item
          action(
            stone,
            newest && !p ? 'rewind' : 'court',
            newest && !p ? 'Hourglass' : 'The crossing',
          )
          stone.quaternion.copy(poses[i]![item.pose]!)
          stone.scale.setScalar(1)
          stone.position.copy(offset(item))
          if (newest && down)
            stone.position.y += Math.max(0, air(item) - 0.5 * g * (trip.progress * fall(item)) ** 2)
          if (newest && rising) {
            stone.position.y += air(item) * glide(trip.progress)
            stone.scale.setScalar(1 - glide(Math.max(0, 2 * trip.progress - 1)) * 0.999)
          }
        } else {
          action(stone, key, label)
          const f = rule.faces[i]![0]!
          const k = held ? 0.324 : 0.626
          stone.scale.setScalar(k)
          stone.position.copy(base.position)
          stone.position.y += 0.371 + 0.5 * k * unit * f.height + 0.082 * sin(t * 1.41 + i)
          stone.rotation.set(
            0.036 * sin(t + 0.571 * i),
            0.269 * sin(t * 0.69 + i * 2.464),
            0.039 * sin(t * 1.116 + i),
          )
        }
      }
      for (const { name, lights } of keys) {
        const active = name === 'rewind' ? stack.length > 0 : !!p
        lights.forEach((m) => (m.emissiveIntensity = active ? 1.327 : 0.257))
      }
      spirit.visible = !!p && !rising && !down
      if (p && spirit.visible) {
        const { y, fits } = rule.landing(rule.skyline(stack), p)
        const cells = rule.form(p).cells
        spirit.position.copy(origin)
        haze.color.setHex(fits ? 0x39ffa1 : 0xff4522)
        shimmer.color.setHex(fits ? 0xcbffda : 0xff9471)
        haze.opacity = 0.353 + 0.039 * sin(t * 3.473) + shake * 0.357
        ghost.forEach((item, i) => {
          const q = cells[i]
          item.visible = !!q
          if (q)
            item.position.set(
              (q[0] + p.x - 1) * unit,
              (q[1] + y + 0.5) * unit,
              (q[2] + p.z - 1) * unit,
            )
        })
      }
      return { impact, count: stack.length }
    },
  }
}

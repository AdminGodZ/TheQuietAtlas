import * as T from 'three'
import layout from './layout.json' with { type: 'json' }
import { action, Craft, mat, PI, radiance } from '../../world/craft'
import type { Models } from '../../world/models'
import { clamp, Pivot } from '../../world/motion'
import type { Hit } from '../../world/view'

const spec = layout.salon
const chromatic = [0, 2, 4, 5, 7, 9, 11]

export function musicRoom(parts: Models, play: (frequency: number) => void) {
  const room = action(parts.piece('Salon'), 'salon', 'Pianist’s cabin')
  const wall = action(parts.piece('SideCabin'), 'salon', 'Music room doors')
  const drawer = action(room.getObjectByName('Drawer')!, 'drawer', 'Prop drawer')
  const bureau = action(room.getObjectByName('Bureau')!, 'drawer', 'Dresser')
  action(bureau.parent!, 'salon', 'Pianist’s cabin')
  const cabinet = action(room.getObjectByName('Pianoforte')!, 'keys', 'Upright piano')
  const slide = new Pivot(0, 12, 61, spec.slide, 0)
  const fan = new Pivot(0, 9, 41, 1, 0)
  const handle = new Craft(room, 'Silk fan', spec.fan as [number, number, number])
  handle.rod([0, 0, -0.096], [0, 0, 0.359], 0.024, 0xa67734)
  handle.ball([0, 0, 0.371], [0.059, 0.059, 0.044], 0xfcc774, mat.gold)
  const ribs = Array.from({ length: 13 }, (_, i) => {
    const o = parts.piece('Ribbon', handle.root)
    o.position.z = 0.021 * i + 0.041
    o.scale.setScalar(0.73)
    return o
  })
  action(handle.build(), 'fan', 'Folding fan')
  const bulb = new T.PointLight(0xffb660, 0, 4.3)
  bulb.position.set(-0.286, 1.965, 0.721)
  room.add(bulb)
  const halo = radiance(room, [1.211, 1.378, -0.128], 1.396, 0xffa135, 0.536)
  function key(i: number, black = false) {
    const pitch = 12 * Math.floor(i / 7) + chromatic[i % 7]! + Number(black)
    const model = action(
      parts.piece(black ? 'PianoSharp' : 'PianoKey', cabinet),
      'note-' + pitch,
      'Piano key',
    )
    const angle = black ? 0.043 : 0.108
    model.position.x = (i - (spec.whiteKeys - 1) / 2 + (black ? 0.5 : 0)) * spec.keyWidth
    const spring = new Pivot(0, 18, 239, angle, 0)
    return { model, spring, pitch, angle }
  }
  const keys = Array.from({ length: spec.whiteKeys }, (_, i) =>
    i % 7 === 2 || i % 7 === 6 ? [key(i)] : [key(i), key(i, true)],
  ).flat()
  let last = -1
  function sound(i: number, still: boolean) {
    const k = keys[i]
    if (!k) return
    last = i
    for (const other of keys) {
      if (still) other.spring.stop(other === k ? k.angle : 0)
    }
    if (!still) k.spring.push(2.94)
    play(261.62557 * 2 ** (k.pitch / 12))
  }
  const local = new T.Vector3()
  return {
    wall,
    slide,
    fan,
    reset() {
      last = -1
      slide.stop()
      fan.stop(0.87)
      keys.forEach((k) => k.spring.stop())
    },
    step(dt: number) {
      keys.forEach((k) => k.spring.advance(dt))
      fan.advance(dt)
      slide.advance(dt)
    },
    hit(id: string, still: boolean) {
      if (id === 'drawer') slide.target = slide.target > 0.002 ? 0 : spec.slide
      if (id === 'fan') fan.target = fan.target > 0.5 ? 0 : 1
      if (id === 'keys') sound((last + 1) % keys.length, still)
      if (id.startsWith('note-')) sound(Number(id.slice(5)), still)
    },
    drag(hit: Hit, dx: number, dy: number, still: boolean) {
      if (hit.key === 'drawer') {
        slide.target = clamp(slide.target + 0.006 * dx + 0.011 * dy, 0, spec.slide)
      } else if (hit.key === 'fan') fan.target = clamp(fan.target + dx * 0.012, 0, 1)
      else if (hit.key.startsWith('note-')) {
        if (hit.target) {
          cabinet.worldToLocal(local.copy(hit.target))
          let distance = 0.135,
            chosen = last
          keys.forEach((k) => {
            const d =
              Math.abs(k.model.position.x - local.x) + (local.z > 0.253 && k.angle < 0.05 ? 0.137 : 0)
            if (d < distance) {
              distance = d
              chosen = k.pitch
            }
          })
          if (chosen !== last) sound(chosen, still)
        }
      } else return false
      return true
    },
    draw(t: number, open: boolean, still: boolean) {
      if (still) {
        fan.stop(fan.target)
        slide.stop(slide.target)
      }
      drawer.position.z = slide.angle
      ribs.forEach((part, i) => (part.rotation.z = (i - 6) * (0.024 + fan.angle * 0.176) - 0.023))
      keys.forEach((k) => (k.model.rotation.x = k.spring.angle))
      bulb.intensity = (open ? 3.941 : 1.234) * (0.974 + 0.035 * Math.cos(2 * PI * 0.582 * t))
      halo.visible = open
    },
  }
}

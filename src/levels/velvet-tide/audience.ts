import * as T from 'three'
import { action, cos, sin } from '../../world/craft'
import { lids } from '../../world/lids'
import type { Models } from '../../world/models'
import { clamp } from '../../world/motion'
import { grow } from '../../world/pelt'
import { tailor, type Tailor } from '../../world/tailor'
import layout from './layout.json' with { type: 'json' }

const { lerp } = T.MathUtils

function* patron(parts: Models, { dress, lining }: Tailor, index: number) {
  const kit = index === 1
  const { size, yaw } = layout.animals[index]!
  const name = kit ? 'Kit' : 'Otter'
  const root = action(parts.piece(name), 'otter', kit ? 'Otter pup' : 'River otter')
  const item = (suffix: string) => root.getObjectByName(name + suffix)!
  const torso = item('Torso'),
    head = item('Head'),
    paws = item('Paws'),
    tail = item('Tail')
  const fur = (hairs: number, locks: number) => (skin: T.BufferGeometry) =>
    grow(skin, { hairs, locks, seed: hairs + index })
  dress(head, fur(kit ? 45000 : 49000, 0.018))
  yield
  dress(torso, fur(kit ? 22000 : 25000, 0.028))
  dress(paws, fur(11000, 0.015))
  dress(tail, fur(6200, 0.025))
  yield
  const eyes = [-1, 1].map((side) =>
    lids(item(side < 0 ? 'EyeL' : 'EyeR'), {
      side,
      lining,
      above: kit ? 0x804428 : 0x542e21,
      below: 0x48271c,
      slant: -0.049,
      converge: 0.23,
      width: 0.034,
      gape: kit ? [0.029, 0.025] : [0.026, 0.022],
      face: [0.019, -0.004, 0.001],
      sink: 0.005,
    }),
  )
  root.scale.setScalar(size)
  const rest = head.position.clone()
  const shoulder = paws.position.y
  const cravat = root.getObjectByName('OtterCravat')
  const knot = cravat?.position.y ?? 0
  let focus = 0,
    watching = 0
  return {
    reset() {
      focus = watching = 0
    },
    animate(time: number, dt: number, eye: T.Vector3, still: boolean, playing: boolean, follow: number) {
      // The pup notices a visitor first. Both turn back as the curtain rises.
      const phase = kit ? 5.23 : 1.38
      const t = still ? phase : time * (kit ? 1.17 : 1) + phase
      const interest = Math.min(1, follow)
      focus = lerp(focus, interest, still ? 1 : 1 - Math.exp(-(kit ? 7 : 4) * dt))
      watching = lerp(watching, +playing, still ? 1 : 1 - Math.exp(-3.7 * dt))
      const breath = 0.012 * sin(t * 3.308)
      torso.scale.set(1 - breath * 0.24, 1 + breath, 1 + breath * 0.45)
      if (cravat) cravat.position.y = knot + breath * 0.59
      const glance = Math.atan2(eye.x - root.position.x, eye.z - root.position.z) - yaw
      const turn = Math.atan2(sin(glance), cos(glance))
      const look = 0.158 * sin(t * 0.87) + 0.119 * Math.tanh(3 * cos(t * 0.683))
      const restYaw = lerp(kit ? look - 0.21 : look + 0.135, kit ? -0.72 : 0.91, watching)
      head.position.y = rest.y + breath * 0.54 + (kit ? 0.042 : 0.023) * focus
      head.position.z = rest.z + 0.019 * focus
      head.rotation.set(
        -0.09 + 0.066 * cos(t * 0.87) - 0.117 * focus - 0.214 * watching,
        lerp(restYaw, clamp(turn, -0.75, 0.75), focus),
        0.047 * sin(t * 1.33) + (kit ? -0.18 : 0.084) * focus,
        'YXZ',
      )
      const blink = still ? 0 : Math.max(0, cos(t * 1.764)) ** 99
      for (const open of eyes) open(1 - blink)
      paws.position.y = shoulder + breath * 0.45
      paws.rotation.x = 0.031 * sin(t * 2.69) - (kit ? 0.208 : 0.125) * focus - 0.061 * watching
      paws.rotation.z = (kit ? 0.064 : 0.021) * sin(t * 1.842)
      tail.rotation.y = (kit ? 0.127 : 0.063) * sin(2.183 * t)
    },
  }
}

export function* audience(parts: Models) {
  const coats = tailor()
  const patrons = [yield* patron(parts, coats, 0), yield* patron(parts, coats, 1)]
  const landing = new T.Vector3().fromArray(layout.animals[0]!.at)
  let follow = 0
  return {
    reset() {
      follow = 0
      for (const otter of patrons) otter.reset()
    },
    notice(still: boolean) {
      follow = still && follow ? 0 : 3.187
    },
    animate(t: number, dt: number, eye: T.Vector3, still: boolean, playing: boolean) {
      if (!still) follow = Math.max(0, follow - dt)
      // At island scale the individual hairs are subpixel. The painted skin
      // keeps the markings, picking and shadows without drawing every strand.
      coats.hair.visible = eye.distanceToSquared(landing) < 22 ** 2
      for (const otter of patrons) otter.animate(t, dt, eye, still, playing, follow)
    },
  }
}

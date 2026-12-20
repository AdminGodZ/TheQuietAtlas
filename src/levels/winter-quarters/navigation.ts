import * as T from 'three'
import { action, Craft, mat, radiance, sin, cos, tau, type Point } from '../../world/craft'
import { symbol, coin, brass, bronze, ink, ivory } from './atelier'
import { detents, observations } from './rules'

const glass = 0x123442
const tick = tau / detents
const brassGlow = new T.Color(0xffaf47).multiplyScalar(2.174)
// Face towards +Z. The datum and the engraved badge stay fixed under the
// rotating pointer. The same proportions carry over to the two logbooks.
export function compass(
  parent: T.Object3D,
  center: Point,
  radius: number,
  key: number,
  driven = false,
) {
  const dial = new Craft(parent, 'Sight ring', center)
  dial.root.scale.setScalar(radius)
  coin(dial, [0, 0, 0], 1, bronze, mat.gold, 0.184)
  coin(dial, [0, 0, 0.044], 0.963, ink, mat.gold, 0.064)
  coin(dial, [0, 0, 0.066], 0.872, glass, mat.paint, 0.043)
  dial.ring([0, 0, 0.071], 0.926, 0.039, 0xe4ad61)
  dial.ring([0, 0, 0.084], 0.781, 0.012, 0xa48359)
  dial.ring([0, 0, 0.083], 0.416, 0.017, brass)
  for (let i = 0; i < detents * 8; i++) {
    const a = (tau * i) / (detents * 8)
    const s = sin(a),
      c = cos(a)
    if (i % 8) {
      dial.rod(
        [s * 0.783, c * 0.783, 0.089],
        [s * (i % 4 ? 0.826 : 0.857), c * (i % 4 ? 0.826 : 0.857), 0.089],
        0.0098,
        ivory,
        mat.gold,
      )
    } else {
      dial.rod([s * 0.431, c * 0.431, 0.087], [s * 0.753, c * 0.753, 0.087], 0.011, bronze)
      dial.ring([s * 0.67, c * 0.67, 0.089], 0.081, 0.016, 0xf6d492, mat.glow)
      coin(dial, [s * 0.67, c * 0.67, 0.089], 0.064, ink, mat.paint, 0.008)
    }
  }
  dial.ball([0, 0.937, 0.104], [0.081, 0.058, 0.031], 0xe84929, mat.glow)
  const needle = new Craft(dial.root, 'Sighting needle', [0, 0, 0.167])
  needle.rod([0, 0.124, 0], [0, 0.664, 0], 0.046, 0xf4ad49, mat.gold, 0.037)
  needle.rod([0, 0.216, 0.035], [0, 0.659, 0.031], 0.019, 0xffcf73, mat.glow, 0.022)
  needle.ball([0, 0.67, 0.023], [0.106, 0.107, 0.041], 0xffcf6f, mat.glow)
  needle.ring([0, 0.67, 0.038], 0.127, 0.024, 0xf9ca64, mat.gold)
  needle.build()
  const core = new Craft(dial.root, 'Enamel sign')
  coin(core, [0, 0, 0.274], 0.332, 0x0c222b, mat.paint, 0.044)
  core.ring([0, 0, 0.268], 0.337, 0.021, brass)
  symbol(core, key, [0.012, 0, 0.289], 0.257, 0xffebbd, mat.glow)
  core.build()
  const glassRing = mat.glow.clone()
  const outline = new Craft(dial.root, 'Clutch ferrule')
  outline.ring([0, 0, 0.098], 0.979, 0.015, 0xffffff, glassRing)
  outline.build()
  const halo = radiance(needle.root, [0, 0.675, 0.12], 0.959, 0xff8421, 0.91)
  if (driven) action(dial.root, 'key-' + key, 'Dial')
  dial.build()
  return {
    root: dial.root,
    set(value: number, pulse = 0) {
      needle.root.rotation.z = -value * tick
      glassRing.color.set(0x6c4830).lerp(brassGlow, pulse)
      halo.material.opacity = 0.71 + 0.52 * pulse
    },
  }
}

// The expeditions recorded positions against a common meridian. Each chart
// is a piece of scenery with a single sky, distinct from the moving dials.
export function logbook(
  parent: T.Object3D,
  center: Point,
  radius: number,
  where: keyof typeof observations,
) {
  const record = new Craft(parent, 'Survey record', center)
  const r = radius
  coin(record, [0, 0, 0], r * 1.06, bronze, mat.gold, r * 0.122)
  coin(record, [0, 0, 0.014 * r], r * 1.006, 0x0b2738, mat.paint, r * 0.061)
  for (const size of [0.39, 0.671, 0.907, 1.014])
    record.ring(
      [0, 0, 0.037 * r],
      r * size,
      r * (size > 1 ? 0.031 : 0.009),
      size > 1 ? brass : 0x826e46,
    )
  for (let j = 0; j < 50; j++) {
    const a = (j * tau) / 50
    const point = (s: number): Point => [r * s * sin(a), r * s * cos(a), 0.052 * r]
    record.rod(point(0.902), point(j % 5 ? 0.94 : 0.987), 0.009 * r, ivory, mat.gold, 0.006 * r, 5)
    if (j % 10 === 0) {
      record.rod(point(0.121), point(0.831), 0.009 * r, brass)
      record.ring(point(0.669), 0.061 * r, 0.014 * r, 0xe8c690, mat.glow)
    }
    const t = a * 0.711 + 9 * j
    const z = r * (0.201 + 0.637 * (0.5 + 0.5 * sin(35 * j)))
    const k = r * (j % 4 ? 0.008 : 0.015)
    record.ball([z * sin(t), z * cos(t), r * 0.03], [k, k, 0.004], ivory, mat.glow)
  }
  record.ball([0, 0.999 * r, 0.078 * r], [r * 0.096, r * 0.061, r * 0.028], 0xe53e22, mat.glow)
  record.ring([0, 0, 0.064 * r], 0.094 * r, 0.018 * r, brass)
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4,
      l = i % 2 ? 0.158 : 0.254
    record.rod(
      [0, 0, 0.069 * r],
      [r * l * sin(a), r * l * cos(a), 0.069 * r],
      r * 0.042,
      brass,
      mat.gold,
      r * 0.002,
      6,
    )
  }
  record.ball([0, 0, 0.087 * r], [0.053 * r, 0.053 * r, 0.035 * r], 0xffcb78, mat.glow)
  const stars = observations[where].map(({ key, bearing }) => {
    const a = tick * bearing
    const badge = new Craft(record.root, 'Catalogue star', [
      r * 0.669 * sin(a),
      r * 0.669 * cos(a),
      0.084 * r,
    ])
    coin(badge, [0, 0, r * 0.015], r * 0.227, 0x0c2131, mat.paint, r * 0.031)
    badge.ring([0, 0, 0.018 * r], r * 0.226, r * 0.013, 0xeabc61, mat.glow)
    const lamp = mat.glow.clone()
    lamp.color.set(0xffdf99)
    symbol(badge, key, [0.005 * r, 0, 0.036 * r], r * 0.171, 0xffffff, lamp)
    const halo = radiance(badge.root, [0, 0, 0.079 * r], r * 0.835, 0xff8129, 0.351)
    badge.build()
    return { lamp, halo }
  })
  return {
    frame: record.build(),
    set(i: number, amount: number) {
      const { halo, lamp } = stars[i]!
      lamp.color.set(0xffdf99).multiplyScalar(1 + 1.62 * amount)
      halo.material.opacity = 0.352 + amount * 0.72
    },
  }
}

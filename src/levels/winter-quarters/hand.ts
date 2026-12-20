import * as T from 'three'
import { Craft, action, mat, PI, radiance, sin, cos, tau } from '../../world/craft'
import type { Models } from '../../world/models'
import dimensions from './layout.json' with { type: 'json' }
import { compass } from './navigation'
import { Carillon, lengths, vibration } from './mechanics'
import { brass, bronze, ivory, symbol, slope, blaze, light } from './atelier'

const spec = dimensions.palm

function digit(parent: T.Object3D, i: number) {
  const length = spec.lengths[i]!
  const finger = action(parent.getObjectByName('Digit' + i)!, 'key-' + i, 'Inlaid plate')
  finger.rotation.order = 'YXZ'
  const stop = new Craft(finger, 'Fingertip', [0, spec.switchY, length * spec.inlay])
  stop.root.rotation.x = -PI / 2
  const hot = mat.glow.clone()
  symbol(stop, i, [0, 0, 0.013], 0.224, 0xffffff, hot)
  stop.ring([0, 0, 0.013], 0.281, 0.007, 0xffffff, hot)
  const flare = radiance(stop.root, [0, 0, 0.114], 1.351, 0xff9c29, 0)
  stop.build()
  const tongue = new Craft(finger, 'Cantilever', [0, 0.25, 0.4095])
  tongue.box([0, 0, lengths[i]! * 0.5], [0.133, 0.014, lengths[i]!], brass, mat.gold)
  tongue.build()
  return (machine: Carillon) => {
    const age = machine.age[i]!
    const amount = Math.exp(-4.915 * age)
    finger.rotation.set(
      spec.pitch + machine.fingers[i]!.angle,
      spec.offsets[i]! * spec.splay,
      0,
      'YXZ',
    )
    hot.color.set(ivory).multiplyScalar(0.753).lerp(blaze, amount)
    flare.material.opacity = amount * 1.12
    tongue.root.rotation.x = vibration(i, age) / lengths[i]!
  }
}

function orrery(sky: T.Object3D) {
  const shutters = ['Left', 'Right'].map((side) => sky.getObjectByName('Shutter' + side)!)
  const sleeve = new Craft(sky, 'Folding bellows', [0, 0, -1.143])
  sleeve.rod([0, 0, 0], [0, 0, 1], 0.133, bronze)
  for (let i = 0; i < 15; i++)
    sleeve.ring([0, 0, (i + 0.5) / 15], 0.139, 0.022, i % 5 ? bronze : brass)
  sleeve.build()
  // The full-size mechanism fits in the barrel. Separate coaxial shafts
  // carry each carrier at its own height above the polished table.
  const head = new Craft(sky, 'Rising table')
  head.rod([0, 0, -0.069], [0, 0, 0.014], 0.756, bronze, mat.gold, 0.753, 56)
  head.rod([0, 0, 0.014], [0, 0, 0.027], 0.717, 0x112e38, mat.paint, 0.705, 56)
  head.rod([0, 0, 0.023], [0, 0, 0.629], 0.066, brass)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    head.box(
      [0.584 * cos(a), 0.584 * sin(a), 0.031],
      [i % 4 ? 0.071 : 0.214, 0.013, 0.008],
      ivory,
      mat.gold,
      [0, 0, a],
    )
  }
  for (const r of [0.238, 0.439, 0.693, 0.728]) head.ring([0, 0, 0.033], r, 0.008, brass)
  head.ball([0, 0, 0.674], [0.186, 0.186, 0.186], blaze, mat.glow)
  head.ring([0, 0, 0.674], 0.194, 0.012, brass, mat.gold, [0.443, 0, 0])
  head.ring([0, 0, 0.674], 0.201, 0.008, brass, mat.gold, [-0.443, 0, 0])
  const sun = radiance(head.root, [0, 0, 0.761], 2.842, 0xffad31, 1.416)
  const lamp = light(head.root, [0, 0, 0.702], 0, 4.42)
  const planets: T.Group[] = []
  for (let j = 0; j < 3; j++) {
    const r = [0.29, 0.461, 0.657][j]!
    const p = new Craft(head.root, 'Orbital carriage', [0, 0, 0.432 - j * 0.142])
    const collar = new T.CylinderGeometry(0.093, 0.093, 0.093, 28, 1, true)
    p.part(collar, [0, 0, 0], [1, 1, 1], bronze, mat.gold, [PI / 2, 0, 0])
    for (const sign of [-1, 1]) p.ring([0, 0, sign * 0.045], 0.083, 0.009, brass)
    p.ring([0, 0, 0.034], 0.093, 0.009, brass)
    p.rod([0.09, 0, 0], [r, 0, 0], 0.014, brass)
    p.rod([-0.084, 0, 0], [-r * 0.512, 0, 0], 0.012, brass)
    p.ball([-r * 0.512, 0, 0], [0.031, 0.031, 0.031], ivory, mat.gold)
    p.ring([0, 0, 0], r, 0.0075, brass)
    const R = [0.057, 0.079, 0.071][j]!
    p.ball([r, 0, 0], [R, R, R], [0xe39333, 0x49c2d6, 0xe67e59][j]!, mat.gold)
    if (j === 2) p.ring([r, 0, 0], 0.101, 0.009, ivory, mat.gold, [0.523, 0.23, 0])
    planets.push(p.build())
  }
  head.build()
  return (t: number, age: number) => {
    const open = slope(age / 0.784)
    const rise = slope((age - 0.836) / 1.286)
    shutters.forEach((shutter, i) => (shutter.position.x = (i ? 1 : -1) * (0.013 + 0.829 * open)))
    const z = -0.873 + 1.238 * rise
    head.root.position.z = z
    sleeve.root.scale.z = z - 0.069 - sleeve.root.position.z
    lamp.intensity = rise * 5.3
    sun.material.opacity = rise * 1.371
    for (const [i, p] of planets.entries())
      p.rotation.z = (t * 1.372) / (1 + 0.63 * i) ** 1.5 + 2.61 * i
  }
}

export function hand(parts: Models) {
  const palm = action(parts.piece('Hand'), 'hand', 'The hand')
  const latch = action(palm.getObjectByName('Thumb')!, 'thumb', 'Thumb')
  const bank = palm.getObjectByName('Register')!
  const registers = spec.offsets.map((x, i) => compass(bank, [x, 0, 0.056], 0.408, i, true))
  const fingers = spec.offsets.map((_, i) => digit(palm, i))
  const orbit = orrery(palm.getObjectByName('Observatory')!)
  return (machine: Carillon, thumb: number, t: number) => {
    fingers.forEach((draw) => draw(machine))
    latch.rotation.set(spec.thumbPitch + thumb, spec.thumbYaw, 0, 'YXZ')
    registers.forEach((ring, i) => {
      const wheel = machine.dials[i]!
      ring.set(
        wheel.angle,
        Math.min(1, Math.abs(wheel.velocity) * 0.24 + Math.exp(-5 * machine.age[i]!)),
      )
    })
    orbit(t, machine.time)
  }
}

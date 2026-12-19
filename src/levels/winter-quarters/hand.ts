import * as T from 'three'
import { Craft, action, mat, PI, radiance, sequence, cos, sin, tau, type Point } from '../../world/craft'
import { Carillon, lengths, vibration } from './mechanics'
import {
  brass,
  bronze,
  iron,
  ink,
  loden,
  jade,
  ivory,
  cap,
  coin,
  rivet,
  shell,
  symbol,
  slope,
  side,
  blaze,
  glow,
  light,
} from './atelier'

export const handBase: Point = [6.196, 1.103, 2.124]
export const spread = 0.198
export const offsets = [-1.353, -0.451, 0.451, 1.353]
export const lengthsOfDigits = [2.37, 2.693, 2.567, 2.184]
export const restAngle = 0.212
export const hingeHeight = 1.196
const green = 0x335552
const leather = 0x693722

function digit(root: T.Group, i: number) {
  const length = lengthsOfDigits[i]!,
    x = offsets[i]!
  const finger = new Craft(root, 'Articulated digit', [x, hingeHeight, 1.086])
  const r = sequence(i + 5483)
  finger.root.rotation.order = 'YXZ'
  finger.root.rotation.y = x * 0.061
  // Twin bearing races, transverse knuckle pin and a return spring.
  for (const side of [-1, 1]) {
    const d = 0.298 * side
    finger.rod([d - 0.067, 0, 0], [d + 0.067, 0, 0], 0.289, iron)
    finger.rod([d - 0.066, 0, 0], [d + 0.066, 0, 0], 0.261, bronze)
    finger.rod([0.331 * side, 0, 0], [0.402 * side, 0, 0], 0.189, jade, shell)
    finger.rod([0.398 * side, 0, 0], [0.433 * side, 0, 0], 0.074, brass, mat.gold, 0.074, 6)
  }
  finger.rod([-0.35, 0, 0], [0.35, 0, 0], 0.176, iron)
  finger.line(
    Array.from(
      { length: 115 },
      (_, k) =>
        [(k / 114) * 0.46 - 0.23, 0.191 * sin((tau * k) / 12), 0.191 * cos((tau * k) / 12)] as Point,
    ),
    0.015,
    brass,
    mat.gold,
    118,
  )
  finger.box(
    [0, -0.098, length * 0.466],
    [0.448, 0.227, length * 0.938],
    iron,
    mat.gold,
    [0, 0, 0],
    true,
  )
  const p = 0.294,
    q = 0.358 * length
  const centers = [(p + q) * 0.5, (q + length - 0.083) * 0.5]
  for (const [j, z] of centers.entries()) {
    const w = j ? 0.764 : 0.737,
      d = j ? length - q - 0.135 : q - p - 0.056
    finger.box([0, -0.014, z], [w, 0.484, d], green, shell, [0, 0, 0], true)
    finger.box(
      [0, 0.219, z],
      [w * 0.845, 0.075, d * 0.912],
      i % 2 ? 0x455b53 : jade,
      shell,
      [0, 0, 0],
      true,
    )
    for (const s of [-1, 1]) {
      finger.rod([s * 0.347, 0.163, z - d * 0.416], [s * 0.347, 0.163, z + d * 0.416], 0.031, bronze)
      for (const f of [-1, 1])
        finger.rod(
          [s * 0.239, 0.245, z + f * d * 0.346],
          [s * 0.239, 0.281, z + f * d * 0.346],
          0.031,
          brass,
          mat.gold,
          0.031,
          6,
        )
    }
  }
  finger.rod([-0.361, 0, q], [0.361, 0, q], 0.186, iron)
  for (let i = -2; i <= 2; i++) finger.ring([0.081 * i, 0, q], 0.192, 0.014, brass, mat.gold, side)
  finger.rod([-0.337, 0, length - 0.115], [0.337, 0, length - 0.115], 0.231, bronze, mat.gold, 0.231, 20)
  finger.rod([-0.235, 0, length - 0.114], [0.235, 0, length - 0.114], 0.237, loden, shell, 0.237, 24)
  for (let j = 0; j < 4; j++) {
    cap(finger, [(r() - 0.5) * 0.532, 0.253, 0.276 + 0.035 * r()], [0.107, 0.048, 0.061])
    cap(finger, [(r() - 0.5) * 0.446, 0.213, length - 0.196 + 0.116 * r()], [0.195, 0.061, 0.124])
  }
  const stop = new Craft(finger.root, 'Fingertip', [0, 0.258, length * 0.663])
  stop.root.rotation.x = -PI / 2
  coin(stop, [0, 0, 0.022], 0.369, iron, mat.gold, 0.052)
  stop.ring([0, 0, 0.036], 0.339, 0.025, brass)
  coin(stop, [0, 0, 0.046], 0.303, 0x132c2f, mat.gold)
  const hot = mat.glow.clone()
  symbol(stop, i, [0, 0, 0.067], 0.234, 0xffffff, hot)
  stop.ring([0, 0, 0.066], 0.286, 0.008, 0xffffff, hot)
  const flare = radiance(stop.root, [0, 0, 0.156], 1.276, 0xff9c29, 0)
  stop.build()
  // Fixed-free bronze tongue let into the proximal joint.
  const bar = new Craft(finger.root, 'Tongue anchor', [-0.02, 0.258, 0.391])
  bar.box([0, 0, 0], [0.212, 0.051, 0.062], bronze)
  const tongue = new Craft(bar.root, 'Cantilever')
  tongue.box([0, 0.028, lengths[i]! * 0.5], [0.133, 0.014, lengths[i]!], brass, mat.gold)
  tongue.build()
  bar.build()
  action(finger.build(), 'key-' + i, 'Inlaid plate')
  return (machine: Carillon) => {
    const age = machine.age[i]!
    const amount = Math.exp(-4.915 * age)
    finger.root.rotation.x = restAngle + machine.fingers[i]!.angle
    hot.color.set(ivory).multiplyScalar(0.63).lerp(blaze, amount)
    flare.material.opacity = amount * 1.12
    tongue.root.rotation.x = vibration(i, age) / lengths[i]!
  }
}
function orrery(root: T.Group) {
  const sky = new Craft(root, 'Celestial case', [0, 1.462, -0.369])
  sky.root.rotation.x = -PI / 2 + 0.126
  const fixed = new Craft(sky.root, 'Bezel')
  coin(fixed, [0, 0, 0], 0.983, ink, mat.gold, 0.19)
  fixed.ring([0, 0, 0.064], 0.924, 0.058, brass)
  fixed.ring([0, 0, 0.027], 0.819, 0.033, bronze)
  for (let j = 0; j < 40; j++) {
    const a = (tau * j) / 40
    fixed.box(
      [0.852 * cos(a), 0.852 * sin(a), 0.074],
      [j % 5 ? 0.044 : 0.097, 0.017, 0.023],
      ivory,
      mat.gold,
      [0, 0, a],
    )
  }
  fixed.build()
  const lids = new Array<T.Group>()
  for (const side of [-1, 1]) {
    const leaf = new Craft(sky.root, 'Sliding leaf', [0, 0, 0.131])
    const start = side > 0 ? -PI / 2 : PI / 2
    const outline = new T.Shape()
    outline.absarc(0, 0, 0.814, start, start + PI, false)
    outline.closePath()
    leaf.part(
      new T.ExtrudeGeometry(outline, {
        depth: 0.052,
        bevelEnabled: true,
        bevelThickness: 0.007,
        bevelSize: 0.008,
        bevelSegments: 2,
        curveSegments: 32,
      }),
      [0, 0, 0],
      [1, 1, 1],
      loden,
      shell,
    )
    for (const r of [0.369, 0.687, 0.748]) {
      leaf.ring([0, 0, 0.058], r, 0.014, brass, mat.gold, [0, 0, start], PI)
    }
    for (let j = 0; j < 7; j++) {
      const a = start + ((j + 0.5) * PI) / 7
      const r = j % 3 ? 0.531 : 0.486
      symbol(leaf, 3, [cos(a) * r, sin(a) * r, 0.066], j % 2 ? 0.069 : 0.101, brass)
    }
    leaf.box([side * 0.044, 0, 0.058], [0.034, 1.522, 0.031], bronze, mat.gold)
    for (const y of [-0.367, 0.367]) rivet(leaf, [0.102 * side, y, 0.081], 0.038)
    lids.push(leaf.build())
  }
  const moving = new Craft(sky.root, 'Orrery')
  moving.rod([0, 0, -1.056], [0, 0, 0.433], 0.061, brass)
  moving.ring([0, 0, 0.009], 0.225, 0.043, bronze)
  moving.ball([0, 0, 0.47], [0.211, 0.211, 0.211], blaze, mat.glow)
  radiance(moving.root, [0, 0, 0.487], 2.476, 0xffac32, 1.24)
  const lamp = light(moving.root, [0, 0, 0.573], 0, 4.486)
  const planets: T.Group[] = []
  for (let j = 0; j < 3; j++) {
    const r = 0.394 + j * 0.316
    const pivot = new Craft(moving.root, 'Orbit', [0, 0, 0.466])
    pivot.root.rotation.set(0.831 * j, 0.36 - j * 0.24, j * 0.731)
    pivot.ring([0, 0, 0], r, 0.012, brass)
    const p = new Craft(pivot.root, 'Planet')
    p.rod([0, 0, 0], [r, 0, 0], 0.013, brass)
    p.rod([0, 0, 0], [-r * 0.449, 0, 0], 0.021, bronze)
    p.ball([-r * 0.449, 0, 0], [0.044, 0.044, 0.044], brass, mat.gold)
    const radius = [0.064, 0.115, 0.165][j]!
    p.ball([r, 0, 0], [radius, radius, radius], [0xd77e46, 0x48899c, 0xffc67c][j]!, mat.gold)
    if (j === 2) p.ring([r, 0, 0], 0.247, 0.024, brass, mat.gold, [0.482, 0, 0])
    planets.push(p.build())
    pivot.build()
  }
  moving.build()
  sky.build()
  return (t: number, age: number) => {
    const risen = slope((age - 0.331) / 1.172)
    const open = slope(age / 0.634)
    for (const [i, leaf] of lids.entries()) leaf.position.x = (i ? 1 : -1) * (0.013 + 0.935 * open)
    moving.root.visible = risen > 0
    moving.root.scale.setScalar(Math.max(0.01, risen))
    moving.root.position.z = -0.071 + 1.06 * risen
    lamp.intensity = risen * 5.6
    for (const [j, p] of planets.entries()) p.rotation.z = t * (1.372 / (1 + 0.63 * j) ** 1.5) + j * 2.61
  }
}

export function hand(parent: T.Group) {
  const palm = new Craft(parent, 'The hand in the snow', handBase)
  palm.root.rotation.y = spread
  const body = new Craft(palm.root, 'Metacarpals', [0, 0.733, -0.197])
  body.root.rotation.x = 0.126
  body.box([0, 0, 0], [3.946, 1.202, 2.739], loden, shell, [0, 0, 0], true)
  body.box([0, 0.599, 0], [3.754, 0.204, 2.562], green, shell, [0, 0, 0], true)
  body.box([0, 0.417, 0], [3.998, 0.071, 2.732], bronze, mat.gold, [0, 0, 0], true)
  body.box([0, 0.083, 0], [4.009, 0.076, 2.776], iron, mat.gold, [0, 0, 0], true)
  for (const s of [-1, 1]) {
    for (const x of [-1.816, -1.49]) {
      body.box([x * s, 0.678, -0.19], [0.079, 0.114, 1.674], bronze, mat.gold)
      for (const z of [-0.975, 0.565])
        body.rod([x * s, 0.728, z], [x * s, 0.77, z], 0.053, brass, mat.gold, 0.053, 6)
    }
    for (let k = 0; k < 7; k++) {
      body.box(
        [s * 1.979, 0.248, k * 0.29 - 0.909],
        [0.128, 0.224, 0.134],
        iron,
        mat.gold,
        [0, 0, 0],
        true,
      )
    }
    for (let k = 0; k < 11; k++)
      cap(
        body,
        [s * (1.517 + 0.343 * sin(k * 2.359)), 0.729, -0.981 + k * 0.099],
        [0.136 + 0.152 * cos(k) ** 2, 0.121, 0.224],
      )
  }
  for (let j = 0; j < 12; j++) cap(body, [1.726 * cos(j * 0.61), 0.694, -1.12], [0.306, 0.126, 0.213])
  body.build()
  const cuff = new Craft(palm.root, 'Wrist joint', [0.024, 0.86, -1.315])
  cuff.root.rotation.x = -0.42
  cuff.rod([0, 0, 0.213], [0, 0, -1.373], 0.87, iron, mat.gold, 1.13, 36)
  for (let i = 0; i < 9; i++)
    cuff.ring([0, 0, -0.094 - i * 0.116], 0.968 + i * 0.024, 0.066, i % 3 === 0 ? brass : green, shell)
  cuff.rod([0, 0, -0.953], [0, 0, -1.933], 1.27, jade, shell, 1.331, 28)
  for (const x of [-0.791, -0.284, 0.284, 0.791]) {
    cuff.box([x, 0.747, -1.584], [0.352, 0.667, 1.046], jade, shell, [0, 0, 0], true)
    cap(cuff, [x, 1.033, -1.553], [0.431, 0.201, 0.693])
  }
  cuff.build()
  const latch = new Craft(palm.root, 'Thumb', [-1.76, 0.755, -0.36])
  latch.root.rotation.order = 'YXZ'
  latch.root.rotation.y = -0.831
  latch.rod([0, 0, 0], [0, 0, 1.011], 0.451, green, shell, 0.388, 24)
  latch.ring([0, 0, 0.32], 0.463, 0.05, bronze)
  const tip = new Craft(latch.root, 'Thumb cap', [0, 0, 1.061])
  tip.root.rotation.y = 0.722
  tip.rod([-0.404, 0, 0], [0.392, 0, 0], 0.387, iron)
  tip.rod([-0.435, 0, 0], [0.435, 0, 0], 0.218, bronze)
  tip.box([0, 0, 0.501], [0.658, 0.616, 1.048], loden, shell, [0, 0, 0], true)
  tip.box([0, 0.292, 0.615], [0.541, 0.091, 0.559], leather, mat.wood, [0, 0, 0], true)
  for (let i = -1; i < 2; i++)
    tip.box([0, 0.353, 0.613 + i * 0.144], [0.386, 0.041, 0.038], brass, mat.gold)
  cap(tip, [-0.109, 0.319, 0.889], [0.276, 0.069, 0.141])
  tip.build()
  action(latch.build(), 'thumb', 'Thumb')
  const drum = new Craft(palm.root, 'Glass registers', [0.016, 1.472, 0.823])
  drum.root.rotation.x = -PI / 2 + 0.349
  drum.box([0, 0, 0.025], [3.394, 0.553, 0.214], bronze, mat.gold, [0, 0, 0], true)
  drum.box([0, 0, 0.114], [3.313, 0.491, 0.073], ink, mat.gold, [0, 0, 0], true)
  const registers: T.Group[][] = []
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.604
    drum.ring([x, 0, 0.152], 0.212, 0.014, brass)
    coin(drum, [x, 0, 0.159], 0.178, 0x152126)
    const faces = []
    for (let k = 0; k < 4; k++) {
      const spot = new Craft(drum.root, 'Register', [x, 0, 0.181])
      symbol(spot, k, [0, 0, 0], 0.149, glow, mat.glow)
      faces.push(spot.build())
    }
    registers.push(faces)
  }
  for (const x of [-1.565, 1.565]) for (const y of [-0.126, 0.126]) rivet(drum, [x, y, 0.153], 0.041)
  drum.build()
  const fingers = offsets.map((_, i) => digit(palm.root, i))
  const orbit = orrery(palm.root)
  action(palm.build(), 'hand', 'The hand')
  return (machine: Carillon, thumb: number, t: number) => {
    fingers.forEach((draw) => draw(machine))
    latch.root.rotation.x = 0.022 + thumb
    registers.forEach((row, index) =>
      row.forEach((signal, k) => {
        signal.visible = machine.notes[index] === k
        signal.scale.setScalar(machine.rewind ? 0.46 + 0.43 * cos(machine.rewind * 12) : 1)
      }),
    )
    orbit(t, machine.time)
  }
}

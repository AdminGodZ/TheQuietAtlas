import * as T from 'three'
import { Craft, action, mat, PI, cos, sin, tau, sequence, type Point } from '../../world/craft'
import {
  wood,
  ivory,
  brass,
  bronze,
  iron,
  walnut,
  loden,
  oxblood,
  pine,
  cloth,
  ink,
  shell,
  symbol,
  rivet,
  coin,
  light,
  blaze,
  up,
} from './atelier'
import { heading, origin } from './giant'
import { lantern } from './lantern'
import { brood } from './owls'

function collection(parent: T.Group) {
  const rack = new Craft(parent, 'A makeshift library', [-0.536, 0, -1.938])
  const tones = [0x7b3024, 0x997037, 0x285352, 0x354a66, 0x986338]
  const r = sequence(287)
  for (let i = 0; i < 4; i++) {
    rack.box([0, 0.194 + i * 0.432, 0], [2.297, 0.086, 0.497], walnut, wood)
    if (i === 3) break
    let x = -1.041
    for (let j = 0; j < 15; j++) {
      const h = 0.231 + r() * 0.098,
        w = 0.061 + r() * 0.117
      if (x + w > 1.08) break
      const y = 0.239 + i * 0.432
      const col = tones[Math.floor(r() * tones.length)]!
      rack.box([x + w * 0.5, y + h * 0.5, 0.052], [w - 0.009, h, 0.296], col, cloth, [0, 0, 0], true)
      for (const k of [0.045, h - 0.043])
        rack.box([x + w * 0.5, y + k, 0.201], [w * 0.814, 0.018, 0.008], brass, mat.gold)
      rack.box(
        [x + w * 0.5, y + h * 0.516, 0.201],
        [w * 0.537, 0.067, 0.009],
        i % 2 ? ivory : loden,
        mat.paint,
      )
      x += w
    }
  }
  for (const s of [-1, 1]) rack.box([s * 1.12, 0.766, 0], [0.076, 1.549, 0.528], pine, wood)
  for (let i = 0; i < 6; i++) {
    const x = 0.589 + r() * 0.488,
      h = 0.17 + 0.174 * r()
    rack.rod([x, 1.532, 0.081], [x, 1.526 + h, 0.081], 0.036, 0xb99d72)
    rack.ball([x, 1.542 + h, 0.081], [0.031, 0.055, 0.031], blaze, mat.glow)
  }
  // A framed chart of the northern stars, drawn with metal wire.
  rack.box([0, 2.449, -0.39], [2.469, 1.683, 0.117], walnut, wood)
  rack.box([0, 2.449, -0.323], [2.358, 1.576, 0.027], brass, mat.gold)
  rack.box([0, 2.449, -0.297], [2.304, 1.522, 0.028], 0x0c2732, cloth)
  for (let j = 0; j < 4; j++) rack.ring([0, 2.449, -0.256], 0.152 * (j + 1), 0.008, brass)
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    rack.rod(
      [0.086 * sin(a), 2.449 + 0.086 * cos(a), -0.261],
      [0.664 * sin(a), 2.449 + 0.664 * cos(a), -0.261],
      0.006,
      bronze,
    )
  }
  let previous: Point | undefined
  for (let j = 0; j < 111; j++) {
    const p: Point = [r() * 2.054 - 1.027, 2.461 + 0.681 * (r() * 2 - 1), -0.248]
    const radius = 0.008 + 0.019 * r() ** 3
    rack.ball(p, [radius, radius, 0.009], ivory, mat.glow)
    if (j < 22 && previous && Math.hypot(previous[1] - p[1], previous[0] - p[0]) < 0.653)
      rack.rod(previous, p, 0.008, brass)
    previous = p
  }
  symbol(rack, 3, [0, 2.449, -0.234], 0.09, ivory)
  for (const x of [-0.901, 0.905]) rack.rod([x, 1.32, -0.185], [x, 2.609, -0.471], 0.032, iron)
  rack.build()
}
function scope(parent: T.Group) {
  const base = new Craft(parent, 'Survey telescope', [1.716, 0, -0.407])
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3
    base.rod([0, 1.228, 0], [0.462 * cos(a), 0, 0.462 * sin(a)], 0.05, walnut, wood, 0.037)
    base.rod([0, 0.966, 0], [0.21 * cos(a), 0.682, 0.21 * sin(a)], 0.014, brass)
  }
  base.rod([0, 0.947, 0], [0, 1.264, 0], 0.101, brass)
  const fork = new Craft(base.root, 'Altitude bearing', [0, 1.224, 0])
  for (const s of [-1, 1]) {
    fork.rod([s * 0.145, 0, 0], [s * 0.145, 0.304, 0], 0.031, bronze)
    fork.rod([s * 0.227, 0.298, 0], [s * 0.072, 0.298, 0], 0.047, brass)
  }
  const tube = new Craft(fork.root, 'Refractor', [0, 0.313, 0])
  for (let i = 0; i < 4; i++) {
    const z = -0.71 + 0.326 * i,
      r = 0.062 + 0.026 * i
    tube.rod([0, 0, z], [0, 0, z + 0.338], r, i === 3 ? loden : bronze, mat.gold, r, 20)
    tube.ring([0, 0, z], r + 0.002, 0.016, brass)
  }
  coin(tube, [0, 0, 0.694], 0.171, brass, mat.gold, 0.137)
  coin(tube, [0, 0, 0.715], 0.139, 0x143644, mat.gold)
  tube.ring([0, 0, 0.724], 0.124, 0.012, brass)
  tube.root.rotation.x = -0.314
  tube.build()
  fork.build()
  action(base.build(), 'lens', 'Telescope')
  return fork.root
}

export function shelter(root: T.Group) {
  const cabin = new Craft(root, 'Winter quarters', [origin[0], 2.108, origin[2]])
  cabin.root.rotation.y = heading
  const r = sequence(5891)
  // An independent timber platform wedged between the tilted ribs.
  for (let j = -15; j <= 15; j++) {
    const z = j * 0.195
    const w = 2 * Math.sqrt(3.186 ** 2 - z * z)
    cabin.box([0, -0.076, z], [w, 0.149, 0.191], j % 3 ? 0x845235 : pine, wood, [0, 0, 0], true)
    for (const s of [-1, 1])
      cabin.rod([s * (w * 0.5 - 0.149), -0.012, z], [s * (w * 0.5 - 0.149), 0.003, z], 0.017, ink)
  }
  for (const x of [-1.98, -0.719, 0.719, 1.981]) {
    cabin.box([x, -0.196, 0], [0.171, 0.224, 2 * Math.sqrt(3.146 ** 2 - x * x)], walnut)
    cabin.rod([x, -1.66, 1.75], [x, -0.193, 1.75], 0.093, iron)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = PI * 0.5 + (PI * 0.731 * i) / 4
      const z = 2.741 * cos(a),
        x = s * 2.82 * sin(a)
      cabin.rod([x, -0.15, z], [x * 1.261, 1.18, z * 1.21], 0.113, 0x5b4232, wood, 0.08)
      cabin.rod([x * 1.26, 1.14, z * 1.21], [x * 1.331, 2.14, z * 1.243], 0.085, bronze)
    }
  }
  // Lapped boards line the lower half of the shell. Curved stays carry
  // the lip of the canopy behind the cutaway.
  for (let i = -19; i <= 19; i++) {
    const t = i * 0.084,
      x = 3.061 * sin(t),
      z = -3.061 * cos(t)
    const H = 2.113 + 0.841 * cos(t)
    cabin.box([x, H * 0.5, z], [0.275, H, 0.103], i % 3 ? 0x794431 : 0x7d502d, wood, [0, -t, 0])
    for (const y of [0.346, 1.707])
      cabin.rod([x * 0.979, y, z * 0.979], [x * 0.955, y, z * 0.955], 0.037, brass)
  }
  for (const y of [0.374, 1.703, 2.124]) {
    cabin.line(
      Array.from(
        { length: 33 },
        (_, i) => [2.997 * sin(((i - 16) * PI) / 32), y, -2.997 * cos(((i - 16) * PI) / 32)] as Point,
      ),
      0.067,
      y > 2 ? pine : bronze,
      mat.gold,
      48,
    )
  }
  collection(cabin.root)
  const instrument = scope(cabin.root)
  cabin.box([0.133, 0.016, 0.027], [2.864, 0.034, 1.736], oxblood, cloth)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      const x = 0.133 + 0.209 * (j - 6)
      cabin.box([x, 0.037, 0.716 * s], [0.106, 0.004, 0.106], 0xe4b97c, cloth, [0, PI / 4, 0])
      cabin.box([x, 0.04, 0.712 * s], [0.041, 0.005, 0.041], loden, cloth, [0, PI / 4, 0])
    }
    for (let j = 0; j < 21; j++) {
      const z = (j - 10) * 0.078
      cabin.rod([0.133 + s * 1.39, 0.026, z], [0.133 + s * 1.539, 0.031, z + 0.006], 0.011, ivory, cloth)
    }
  }
  for (let i = 0; i < 4; i++)
    cabin.ring([0.089, 0.042, 0], 0.154 + i * 0.118, 0.017, i % 2 ? brass : ivory, cloth, up)
  const heater = new Craft(cabin.root, 'Tile stove', [-2.121, 0, 0.177])
  heater.rod([0, 0.083, 0], [0, 1.043, 0], 0.396, 0x2d4242, shell, 0.37, 20)
  for (let j = 0; j < 3; j++) heater.ring([0, 0.097 + j * 0.478, 0], 0.387, 0.028, brass, mat.gold, up)
  heater.rod([0, 0.996, 0], [0, 1.079, 0], 0.442, iron)
  heater.rod([0, 1.057, 0], [0, 1.847, 0], 0.109, iron)
  heater.line(
    [
      [0, 1.811, 0],
      [0, 2.11, 0],
      [-0.274, 2.241, -0.356],
      [-1.468, 2.279, -0.724],
    ],
    0.123,
    iron,
    mat.gold,
  )
  heater.box([0, 0.551, 0.361], [0.472, 0.546, 0.109], iron, mat.gold, [0, 0, 0], true)
  heater.box([0, 0.575, 0.428], [0.395, 0.38, 0.022], glowTint, mat.glow)
  for (let i = -2; i <= 2; i++)
    heater.rod([i * 0.075, 0.371, 0.448], [i * 0.075, 0.786, 0.448], 0.013, iron)
  heater.ball([0.239, 0.601, 0.441], [0.051, 0.057, 0.053], brass)
  action(heater.build(), 'nest', 'Stove')
  // Hanging brass mobile under the crown.
  const hook = new Craft(cabin.root, 'Clock pendant', [0.313, 3.323, -0.364])
  cabin.rod([-0.606, 3.367, -2.431], [0.313, 3.367, -0.364], 0.04, iron)
  cabin.ring([0.313, 3.313, -0.364], 0.076, 0.012, brass)
  hook.rod([0, 0, 0], [0, -0.57, 0], 0.014, brass)
  hook.ring([0, -0.964, 0], 0.391, 0.026, brass)
  hook.ring([0, -0.964, 0], 0.327, 0.009, bronze)
  symbol(hook, 3, [0, -0.964, 0], 0.221, blaze, mat.glow)
  for (const s of [-1, 1]) {
    hook.rod([0, -0.443, 0], [0.63 * s, -0.416, 0], 0.015, brass)
    hook.rod([0.623 * s, -0.416, 0], [0.623 * s, -0.87, 0], 0.009, brass)
    symbol(hook, s < 0 ? 0 : 1, [0.624 * s, -0.922, 0], 0.107, ivory)
  }
  action(hook.build(), 'pendulum', 'Mobile')
  const lamp = lantern(cabin.root, [-1.736, 1.298, 1.84], 0.99, 'nest', 4.891)
  cabin.rod([-1.752, 0.022, 1.602], [-1.752, 1.389, 1.602], 0.028, iron)
  cabin.rod([-1.754, 1.281, 1.602], [-1.736, 1.302, 1.875], 0.031, bronze)
  const chest = new Craft(cabin.root, 'Personal effects', [1.668, 0.019, -1.638])
  chest.box([0, 0.289, 0], [1.014, 0.578, 0.719], walnut, wood, [0, 0, 0], true)
  chest.box([0, 0.629, 0], [1.052, 0.137, 0.752], pine)
  for (const x of [-0.37, 0.37]) chest.box([x, 0.352, 0], [0.076, 0.714, 0.769], bronze, mat.gold)
  for (const y of [0.138, 0.552]) for (const x of [-0.373, 0.373]) rivet(chest, [x, y, 0.401], 0.036)
  chest.build()
  for (let j = 0; j < 3; j++) {
    const x = 0.152 + (j - 1) * 0.921,
      z = 1.987 + 0.098 * sin(j * 3.621)
    for (let i = 0; i < 61; i++) {
      const a = (i * tau) / 17,
        b = a + 0.61 + r() * 0.41,
        d = 0.481 + r() * 0.167,
        h = 0.044 + 0.082 * r()
      const c = randColorForTwig(r)
      cabin.rod(
        [x + d * 1.11 * cos(a), h, z + d * 0.792 * sin(a)],
        [x + d * 1.126 * cos(b), h + 0.031, z + d * 0.771 * sin(b)],
        0.009 + 0.019 * r(),
        c,
        wood,
        0.01,
        4,
      )
    }
    cabin.ball([x, 0.031, z], [0.623, 0.077, 0.433], 0x955823, cloth)
  }
  // A worn lip formed from the original vestibule.
  for (let i = 0; i < 9; i++) {
    const a = -0.611 + 0.15 * i
    cabin.box(
      [3.093 * sin(a), -0.105, 3.069 * cos(a)],
      [0.483, 0.226, 0.164],
      i % 2 ? loden : bronze,
      mat.gold,
      [0, a, 0],
    )
  }
  const flock = brood(cabin.root)
  const hearth = light(cabin.root, [0.86, 1.294, 2.883], 3.891, 3.965, 0xffac5e)
  const interior = light(cabin.root, [-1.161, 1.761, -0.544], 3.812, 4.31)
  action(cabin.build(), 'refuge', 'Nest')
  return {
    root: cabin.root,
    flock,
    lamp,
    mobile: hook.root,
    scope: instrument,
    animate(t: number, warm: boolean) {
      lamp.set(t, warm)
      hearth.intensity = (warm ? 3.961 : 1.143) * (1 + 0.046 * cos(3.891 * t))
      interior.intensity = warm ? 3.834 : 1.432
    },
  }
}
const glowTint = new T.Color(0xff771a).multiplyScalar(3.63)
const randColorForTwig = (r: () => number) => (r() > 0.51 ? 0xbf8a43 : 0x81502b)

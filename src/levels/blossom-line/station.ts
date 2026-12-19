import { officeTools } from './keepsakes'
import * as T from 'three'
import { Craft, mat, action, radiance, PI, sequence, type Point } from '../../world/craft'
import {
  eastWing,
  ink,
  rail,
  gold,
  burgundy,
  cream,
  forest,
  clockFace,
  clockHand,
  paperLantern,
  flowerSeal,
  darkWood,
  chestnut,
} from './design'

const ivory = 0xffedc1,
  teal = 0x366357,
  red = 0x974432
const vert: Point = [0, 0, PI / 2]
export const origin: Point = [4.93 + eastWing * 0.69, 3.69, -3.13]

function canopy(h: Craft) {
  const r = new Craft(h.root, 'Ridge and eaves')
  const rand = sequence(5050)
  const fall = (x: number) => 3.519 - 0.631 * Math.abs(x) + 0.041 * x * x
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.259,
        b = (i + 1) * 0.259,
        theta = Math.atan2(fall(a) - fall(b), b - a)
      for (let j = 0; j < 15; j++) {
        const z = (j - 7) * 0.265
        const tint = [0x225457, 0x436262, 0x345554, 0x42565b][Math.floor(rand() * 4)]!
        r.box([(s * (a + b)) / 2, (fall(a) + fall(b)) / 2, z], [0.329, 0.069, 0.266], tint, mat.slate, [
          0,
          0,
          -s * theta,
        ])
        r.box(
          [(s * (a + b)) / 2, (fall(a) + fall(b)) / 2 + 0.045, z - 0.119],
          [0.317, 0.041, 0.029],
          teal,
          mat.copper,
          [0, 0, -s * theta],
        )
      }
    }
    for (const z of [-1.991, 1.991]) {
      r.line(
        [
          [s * 2.35, fall(2.35) - 0.05, z],
          [s * 1.1, fall(1.1) - 0.07, z],
          [0, 3.461, z],
        ],
        0.086,
        darkWood,
        mat.wood,
      )
      r.line(
        [
          [s * 2.34, fall(2.34) + 0.029, z],
          [s * 1.1, fall(1.1) + 0.042, z],
          [0, 3.556, z],
        ],
        0.023,
        gold,
        mat.gold,
      )
    }
    r.box([s * 2.317, fall(2.317) - 0.058, 0], [0.138, 0.168, 4], teal, mat.copper)
    for (let k = 0; k < 9; k++)
      r.box([s * 1.968, fall(2) - 0.216, (k - 4) * 0.437], [0.61, 0.102, 0.109], chestnut, mat.wood, [
        0,
        0,
        -s * 0.33,
      ])
  }
  r.rod([0, 3.61, -2.12], [0, 3.61, 2.12], 0.104, teal, mat.copper)
  for (let i = 0; i < 19; i++) r.ring([0, 3.61, -2 + i * 0.225], 0.101, 0.013, gold)
  for (let i = -1; i <= 1; i += 2) {
    r.ball([0, 3.741, i * 2.03], [0.082, 0.137, 0.082], gold, mat.gold)
    r.rod([0, 3.837, i * 2.03], [0, 4.076, i * 2.03], 0.044, gold, mat.gold, 0.002)
  }
  // Pitched canvas shades and scalloped valance above the ticket windows.
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.217,
      c = i % 2 ? 0xffe5b2 : 0xb54834
    r.box([x, 2.288, 1.547], [0.218, 0.061, 1.225], c, mat.paint, [0.232, 0, 0])
    r.box([x, 2.092, 2.157], [0.216, 0.164, 0.037], c, mat.paint)
    r.ball([x, 2.017, 2.157], [0.109, 0.092, 0.022], c, mat.paint)
  }
  for (const x of [-1.727, 1.727]) {
    r.rod([x, 0.022, 2.016], [x, 2.167, 2.016], 0.042, teal)
    r.rod([x, 1.68, 2.016], [x - Math.sign(x) * 0.43, 2.124, 2.016], 0.023, gold)
  }
  return action(r.build(), 'station', 'Station roof')
}

export function station(parent: T.Group) {
  const h = new Craft(parent, 'Booking office', origin)
  const sides: T.Group[] = []
  const face = new Craft(h.root, 'Counter front')
  const rear = new Craft(h.root, 'Timetable')
  const rand = sequence(778)
  const window = new T.MeshBasicMaterial({ color: new T.Color(0xff9b25).multiplyScalar(1.64) })
  // The sheltered terrace is structurally independent of the tracks.
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 0.19
    h.box([x, -0.136, -0.147], [3.53, 0.208, 0.187], 0x82543b, mat.wood, [0, PI / 2, 0])
  }
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.671
    h.box([x, -1.95, -1.773], [0.225, 3.67, 0.25], darkWood)
    h.box([x, -1.286, -0.86], [0.238, 0.165, 2.614], chestnut, mat.wood, [-0.74, 0, 0])
  }
  for (const z of [-1.72, 1.47]) h.box([0, -0.28, z], [5.073, 0.226, 0.171], rail)
  for (let j = 0; j < 15; j++) {
    const x = (j - 7) * 0.244
    const length = 3.462 - Math.abs(x) * 0.582
    rear.box(
      [x, length * 0.5, -1.343],
      [length, 0.24, 0.085],
      j % 2 ? 0x81432e : 0x744635,
      mat.wood,
      vert,
    )
    face.box([x, (length + 2.19) * 0.5, 1.108], [length - 2.19, 0.24, 0.092], chestnut, mat.wood, vert)
    if (Math.abs(x) < 1.024) {
      face.box([x, 0.436, 1.108], [0.87, 0.237, 0.092], darkWood, mat.wood, vert)
    } else {
      face.box([x, 1.165, 1.11], [2.102, 0.242, 0.108], red, mat.wood, vert)
    }
  }
  for (const x of [-1.841, 1.841]) {
    const office = new Craft(h.root, 'Timber walls')
    for (let i = 0; i < 10; i++) {
      const z = -1.213 + i * 0.247
      office.box([x, 0.531, z], [0.108, 1.116, 0.241], i % 2 ? 0x673824 : 0x76442b)
      office.box([x, 2.219, z], [0.125, 0.433, 0.238], red)
      office.box([x, 1.511, z], [0.082, 0.997, 0.034], ivory)
      office.box([x, 1.518, z], [0.019, 0.991, 0.232], ivory, window)
    }
    for (const y of [1.033, 1.56, 2.006, 2.331]) {
      office.box([x, y, -0.041], [0.173, 0.071, 2.66], chestnut)
    }
    for (const z of [-1.334, 1.126]) {
      office.box([x, 1.168, z], [2.43, 0.16, 0.167], darkWood, mat.wood, vert)
      for (const y of [0.112, 2.195]) office.box([x, y, z], [0.191, 0.12, 0.194], gold, mat.gold)
    }
    sides.push(action(office.build(), 'station', 'Side windows'))
  }
  for (const x of [-1.059, 0, 1.059]) {
    face.box([x, 1.58, 1.145], [1.432, 0.094, 0.121], cream, mat.wood, vert)
  }
  for (const y of [0.137, 0.91, 2.077, 2.43]) {
    face.box([0, y, 1.155], [3.8, 0.1, 0.125], darkWood)
    rear.box([0, y, -1.424], [3.8, 0.1, 0.148], darkWood)
  }
  for (const x of [-1.38, 1.38]) {
    face.box([x, 1.518, 1.181], [0.475, 0.781, 0.039], 0x37271f)
    face.box([x, 1.511, 1.221], [0.401, 0.69, 0.018], 0xead0a1, mat.paint)
    for (let k = 0; k < 9; k++)
      face.box(
        [x, 1.74 - k * 0.064, 1.24],
        [0.18 + rand() * 0.157, 0.017, 0.009],
        k === 0 ? burgundy : ink,
        mat.paint,
      )
    paperLantern(face, [x, 1.887, 1.716], 1.04)
    face.rod([x, 2.115, 1.718], [x, 2.27, 1.718], 0.014, rail)
    radiance(face.root, [x, 1.868, 1.898], 1.38, 0xff8528, 0.97)
  }
  // Shelving with pigeonholes, tickets and envelopes.
  for (let j = 0; j <= 5; j++) {
    rear.box([0, 0.87 + 0.238 * j, -1.025], [2.562, 0.034, 0.354], chestnut)
    for (let i = 0; i < 9 && j < 5; i++) {
      const x = -1.124 + i * 0.277
      if (rand() < 0.81) {
        const h1 = 0.056 + rand() * 0.132
        rear.box(
          [x, 0.893 + 0.237 * j + h1 / 2, -1.037],
          [0.225, h1, 0.25],
          rand() > 0.37 ? 0xede0b2 : 0x934129,
        )
        rear.box(
          [x, 0.902 + 0.237 * j + h1 / 2, -0.908],
          [0.032, h1, 0.011],
          rand() > 0.5 ? 0xa84c33 : 0x30625e,
        )
      }
    }
  }
  for (let i = 0; i <= 9; i++)
    rear.box([-1.265 + 0.277 * i, 1.463, -1.025], [0.024, 1.219, 0.34], darkWood)
  h.box([0, 0.891, 0.691], [2.164, 0.096, 0.703], chestnut)
  for (const s of [-1, 1]) h.box([s * 0.937, 0.418, 0.766], [0.104, 0.878, 0.52], darkWood)

  h.rod([0.215, 0.941, 0.69], [0.215, 1.12, 0.69], 0.051, ink)
  h.rod([0.215, 1.113, 0.69], [0.258, 1.287, 0.731], 0.009, gold)
  h.box([-1.212, 0.862, -0.626], [0.661, 0.092, 0.554], chestnut)
  for (const x of [-1.456, -0.986])
    for (const z of [-0.848, -0.41]) h.box([x, 0.425, z], [0.061, 0.887, 0.061], darkWood)
  for (let i = 0; i < 4; i++) {
    h.box([-1.212, 0.934 + i * 0.071, -0.626], [0.397, 0.066, 0.297], i % 2 ? burgundy : forest)
  }
  for (const s of [-1, 1]) {
    h.rod([s * 0.62, 0.032, -0.037], [s * 0.62, 0.495, -0.037], 0.059, darkWood)
    h.rod([s * 0.62, 0.49, -0.037], [s * 0.62, 0.592, -0.037], 0.238, 0x89432d, mat.wood, 0.238, 24)
  }
  const drawer = new Craft(h.root, 'Ticket drawer', [0.687, 0.74, 0.855])
  drawer.box([0, -0.059, 0], [0.638, 0.076, 0.76], chestnut)
  for (const s of [-1, 1]) drawer.box([s * 0.298, 0, 0], [0.046, 0.137, 0.749], chestnut)
  drawer.box([0, 0, 0.371], [0.681, 0.185, 0.063], forest)
  drawer.ball([0, 0, 0.443], [0.055, 0.045, 0.038], gold, mat.gold)
  for (let i = 0; i < 3; i++) {
    drawer.box(
      [0.167 * (i - 1), -0.007, 0.129],
      [0.132, 0.067, 0.278],
      i === 0 ? 0xe3cb99 : i === 1 ? 0x6eaa95 : 0xffb59a,
      mat.paint,
    )
  }
  const dial = new Craft(h.root, 'Platform clock', [0, 2.857, 1.94])
  clockFace(dial, [0, 0, 0], 0.511)
  dial.rod([0, 0, -0.11], [0, 0, -0.88], 0.12, rail)
  const minute = clockHand(dial.root, [0, 0, 0.071], 0.337)
  const hour = clockHand(dial.root, [0, 0, 0.116], 0.244)
  const light = new T.PointLight(0xffbc68, 3.62, 4)
  light.position.set(-0.14, 1.92, 0.07)
  h.root.add(light)
  const desk = officeTools(h, rear.root)
  const roof = canopy(h)
  action(rear.build(), 'station', 'Station wall')
  action(face.build(), 'station', 'Ticket window')
  action(h.build(), 'station', 'Booking hall')
  action(drawer.build(), 'drawer', 'Cash drawer')
  action(dial.build(), 'time', 'Station clock')
  return {
    ...desk,
    sides,
    roof,
    front: face.root,
    back: rear.root,
    dial: dial.root,
    minute,
    hour,
    drawer: drawer.root,
    root: h.root,
    light,
  }
}

export function furniture(parent: T.Group) {
  const h = new Craft(parent, 'Railway furniture')
  // Railings and the wooden bench near the eastern buffers.
  for (const x of [5.7, 7.48]) {
    for (const z of [1.426, 1.817]) h.rod([x, 3.692, z], [x, 4.124, z], 0.037, rail)
    h.rod([x, 3.708, 1.411], [x, 4.529, 1.346], 0.033, rail)
  }
  for (let i = 0; i < 4; i++) h.box([6.579, 4.123, 1.419 + 0.13 * i], [2.101, 0.064, 0.113], chestnut)
  for (let i = 0; i < 3; i++) h.box([6.579, 4.238 + i * 0.121, 1.366], [2.101, 0.1, 0.052], chestnut)
  const post: Point = [8.232, 3.7, 1.694]
  const semaphore = new Craft(h.root, 'Signal', post)
  semaphore.rod([0, -0.071, 0], [0, 2.111, 0], 0.066, cream, mat.wood)
  for (let i = 0; i < 4; i++)
    semaphore.rod([0, 0.013 + i * 0.331, 0], [0, 0.171 + i * 0.331, 0], 0.073, ink)
  semaphore.rod([0, -0.042, 0], [0, 0.246, 0], 0.179, forest, enamel, 0.103)
  semaphore.box([0, 2.13, 0], [0.373, 0.496, 0.264], rail, enamel, [0, 0, 0], true)
  const lamp = new T.MeshBasicMaterial({ color: 0xff3c16 })
  semaphore.rod([0, 2.13, 0.136], [0, 2.13, 0.182], 0.136, cream, lamp, 0.136, 32)
  semaphore.ring([0, 2.13, 0.186], 0.14, 0.018, gold)
  const arm = new Craft(semaphore.root, 'Semaphore', [0, 1.815, 0.188])
  arm.box([-0.528, 0, 0], [1.076, 0.162, 0.076], burgundy)
  arm.box([-0.788, 0, 0.052], [0.151, 0.163, 0.026], cream, mat.paint)
  arm.ball([0, 0, 0.051], [0.105, 0.105, 0.055], gold, enamel)
  arm.build()
  action(semaphore.build(), 'signal', 'Semaphore')
  const bell = new Craft(h.root, 'Platform bell', [-0.1, 3.673, 2.649])
  bell.rod([0, 0, 0], [0, 1.87, 0], 0.047, forest)
  bell.rod([0, 1.865, 0], [-0.646, 1.865, 0], 0.041, forest)
  bell.rod([0, 1.43, 0], [-0.412, 1.86, 0], 0.022, gold)
  const chime = new Craft(bell.root, 'Departure bell', [-0.491, 1.865, 0])
  chime.rod([0, 0, 0], [0, -0.178, 0], 0.029, rail)
  chime.rod([0, -0.154, 0], [0, -0.337, 0], 0.081, gold, enamel, 0.143, 24)
  chime.ring([0, -0.338, 0], 0.149, 0.028, gold, enamel, [PI / 2, 0, 0])
  chime.rod([0, -0.307, 0], [0, -0.815, 0], 0.01, cream, mat.wood)
  chime.ball([0, -0.866, 0], [0.033, 0.075, 0.033], burgundy)
  chime.build()
  action(bell.build(), 'bell', 'Departure bell')
  const rod = new Craft(h.root, 'Garden windbell', [-5.639, 3.631, 1.724])
  rod.rod([0, -0.369, 0], [0, 1.424, 0], 0.038, darkWood, mat.wood)
  rod.rod([0, 1.423, 0], [0.53, 1.423, 0], 0.034, darkWood, mat.wood)
  const pendulum = new Craft(rod.root, 'Return chime', [0.475, 1.413, 0])
  pendulum.rod([0, 0, 0], [0, -0.208, 0], 0.01, cream)
  pendulum.ball([0, -0.317, 0], [0.127, 0.13, 0.127], 0x81c6a7, mat.gold)
  pendulum.rod([0, -0.41, 0], [0, -0.683, 0], 0.008, gold)
  pendulum.box([0, -0.774, 0], [0.084, 0.237, 0.015], burgundy)
  pendulum.build()
  action(rod.build(), 'chime', 'Glass wind bell')
  // A second lighted shelter outside the office, beside the track.
  for (const x of [3.96, 7.61]) {
    const post = new Craft(h.root, 'Lamp bracket', [x, 3.682, -1.67])
    post.rod([0, 0, 0], [0, 1.701, 0], 0.029, rail)
    paperLantern(post, [0, 1.861, 0], 1.164)
    post.build()
  }
  flowerSeal(h, [6.54, 4.389, 1.399], 0.083, gold)
  h.build()
  return { chime: chime.root, pendulum: pendulum.root, arm: arm.root, lamp }
}
const enamel = mat.gold

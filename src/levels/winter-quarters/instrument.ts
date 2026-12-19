import * as T from 'three'
import { action, Craft, mat, radiance, PI, tau, cos, sin, type Point } from '../../world/craft'
import { Pivot } from '../../world/motion'
import {
  bronze,
  brass,
  iron,
  walnut,
  loden,
  ivory,
  oxblood,
  wood,
  cloth,
  coin,
  symbol,
  rivet,
  blaze,
  up,
  slope,
} from './atelier'
import { score } from './rules'
import { interval } from './mechanics'

// A rolled brass bell with a flared lip, throat and separate inner wall.
function horn(h: Craft) {
  const bent = new Craft(h.root, 'Acoustic horn', [0.504, 0.642, -0.297])
  bent.root.rotation.z = -0.477
  bent.root.rotation.x = 0.338
  bent.root.rotation.y = 0.193
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0.504, 0.236, -0.361),
    new T.Vector3(0.416, 0.483, -0.436),
    new T.Vector3(0.503, 0.652, -0.324),
  ])
  h.part(new T.TubeGeometry(path, 14, 0.067, 12), [0, 0, 0], [1, 1, 1], bronze, mat.gold)
  const profile: number[][] = [
    [0.076, -0.033],
    [0.093, 0.056],
    [0.118, 0.209],
    [0.139, 0.292],
    [0.198, 0.421],
    [0.292, 0.544],
    [0.459, 0.619],
    [0.484, 0.636],
    [0.483, 0.659],
    [0.451, 0.646],
    [0.271, 0.572],
    [0.177, 0.438],
    [0.104, 0.293],
    [0.066, 0.119],
  ]
  const geo = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(p[0], p[1])),
    36,
  )
  bent.part(geo, [0, 0, 0], [1, 1, 1], 0xc58639, mat.gold)
  bent.ring([0, 0.641, 0], 0.489, 0.018, brass, mat.gold, up)
  bent.ring([0, 0.031, 0], 0.083, 0.016, brass, mat.gold, up)
  bent.rod([0, 0.242, 0], [0, 0.257, 0], 0.113, iron, mat.gold, 0.114, 26)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    bent.line(
      profile.slice(1, 8).map(([r, y]) => [r! * cos(a), y!, r! * sin(a)] as Point),
      0.007,
      brass,
      mat.gold,
      12,
    )
  }
  bent.build()
}
export const tablePosition: Point = [1.386, 0.928, 1.412]

export function fieldInstrument(parent: T.Group) {
  const h = new Craft(parent, 'Expedition instrument', tablePosition)
  h.box([0, 0.143, 0], [2.114, 0.26, 0.899], walnut, wood, [0, 0, 0], true)
  for (const y of [0.044, 0.259]) {
    h.box([0, y, 0], [2.154, 0.041, 0.931], brass, mat.gold, [0, 0, 0], true)
  }
  for (const x of [-0.982, 0.982])
    for (const z of [-0.389, 0.389]) {
      h.ball([x, 0.018, z], [0.074, 0.039, 0.062], bronze, mat.gold)
    }
  for (let i = 0; i < 27; i++) {
    const x = 0.061 * (i - 13)
    h.box([x, 0.146, 0.451], [0.028, 0.138, 0.032], iron, mat.gold)
  }
  h.box([0, 0.286, 0.016], [1.963, 0.026, 0.809], loden, mat.gold)
  for (const x of [-0.984, 0.984]) {
    h.box([x, 0.352, 0], [0.084, 0.189, 0.817], bronze, mat.gold)
    h.rod([x, 0.284, -0.13], [x, 0.482, -0.13], 0.058, brass)
  }
  const cylinder = new Craft(h.root, 'Pinned roll', [0, 0.394, -0.132])
  cylinder.rod([-0.995, 0, 0], [0.995, 0, 0], 0.119, bronze, mat.gold, 0.119, 28)
  for (let i = 0; i < 28; i++) {
    const x = (i - 13.5) * 0.068
    cylinder.ring([x, 0, 0], 0.116, 0.004, brass, mat.gold, [0, PI / 2, 0])
    const theta = PI * i * 2.331
    cylinder.rod(
      [x, 0.108 * cos(theta), 0.108 * sin(theta)],
      [x, 0.141 * cos(theta), 0.141 * sin(theta)],
      0.013,
      brass,
    )
  }
  cylinder.build()
  const handle = new Craft(h.root, 'Winding handle', [1.062, 0.184, 0])
  handle.rod([0, 0, 0], [0.081, 0, 0], 0.054, bronze)
  handle.rod([0.072, 0, 0], [0.072, 0.017, 0.241], 0.018, brass)
  handle.rod([0.062, 0.017, 0.241], [0.258, 0.017, 0.241], 0.041, oxblood, wood, 0.051, 16)
  handle.build()
  const keys: T.Group[] = [],
    faces: T.MeshBasicMaterial[] = [],
    flares: T.Sprite[] = []
  for (const [i, note] of score.entries()) {
    const key = new Craft(h.root, 'Hammer', [(i - 2) * 0.364, 0.363, -0.018])
    key.box([0, -0.021, 0.236], [0.336, 0.059, 0.437], ivory, cloth, [0, 0, 0], true)
    key.box([0, 0.006, 0.239], [0.311, 0.019, 0.394], brass, mat.gold)
    const badge = new Craft(key.root, 'Stamped tablet', [0, 0.023, 0.237])
    badge.root.rotation.x = -PI / 2
    coin(badge, [0, 0, 0.004], 0.144, 0x15272b, mat.gold)
    const face = mat.glow.clone()
    symbol(badge, note, [0, 0, 0.019], 0.114, 0xffffff, face)
    faces.push(face)
    flares.push(radiance(badge.root, [0, 0, 0.061], 0.753, 0xffb43c, 0))
    badge.build()
    keys.push(key.build())
  }
  const lid = new Craft(h.root, 'Marquetry cover', [0, 0.46, -0.266])
  lid.box([0, 0.052, 0.381], [2.083, 0.111, 0.781], walnut, wood, [0, 0, 0], true)
  lid.box([0, 0.115, 0.382], [1.991, 0.029, 0.681], oxblood, wood)
  for (const side of [-1, 1]) {
    lid.box([0, 0.132, 0.381 + side * 0.296], [1.917, 0.02, 0.016], brass, mat.gold)
    lid.box([side * 0.956, 0.132, 0.381], [0.018, 0.02, 0.608], brass, mat.gold)
    for (const z of [0.077, 0.684])
      lid.rod([side * 0.946, 0.132, z], [side * 0.946, 0.153, z], 0.028, brass)
    for (let j = 0; j < 3; j++) {
      const x = side * (0.31 + 0.229 * j)
      lid.rod([x, 0.124, 0.372], [x, 0.154, 0.372], 0.026 + j * 0.004, ivory)
    }
  }
  const mark = new Craft(lid.root, 'Star medallion', [0, 0.147, 0.381])
  mark.root.rotation.x = -PI / 2
  coin(mark, [0, 0, 0], 0.225, bronze)
  mark.ring([0, 0, 0.017], 0.206, 0.012, brass)
  symbol(mark, 3, [0, 0, 0.028], 0.173, ivory)
  mark.build()
  lid.box([0, -0.056, 0.746], [2.081, 0.218, 0.074], walnut, wood)
  lid.box([0, -0.137, 0.772], [2.052, 0.022, 0.051], brass, mat.gold)
  lid.rod([-1.04, 0.051, 0.766], [1.04, 0.051, 0.766], 0.026, brass)
  for (const s of [-1, 1]) {
    lid.rod([s * 0.953, 0.016, 0.112], [s * 0.953, 0.016, 0.659], 0.033, bronze)
    lid.box([s * 0.948, 0.009, 0.373], [0.039, 0.246, 0.761], pineFinish, wood)
  }
  // The lid's lining carries a continuous brass rail with five strikers.
  for (let i = -2; i <= 2; i++) {
    const x = 0.364 * i
    lid.rod([x, -0.015, 0.226], [x, -0.015, 0.618], 0.019, brass)
    lid.ball([x, -0.031, 0.572], [0.043, 0.031, 0.051], bronze, mat.gold)
  }
  action(lid.build(), 'box', 'Carved lid')
  // The lid clears the horn on the outboard bearing.
  h.rod([0.648, 0.156, -0.386], [1.111, 0.181, -0.571], 0.068, bronze)
  h.rod([1.111, 0.164, -0.571], [1.111, 0.496, -0.571], 0.083, brass)
  const elbow = new Craft(h.root, 'Horn bracket', [0.606, 0, -0.203])
  horn(elbow)
  elbow.build()
  for (const x of [-0.91, 0.91]) rivet(h, [x, 0.146, 0.46], 0.049)
  action(h.build(), 'box', 'Field instrument')
  const cover = new Pivot(0, 11, 43, 1.779, 0)
  let played = -1,
    time = -1
  const finish = interval * score.length + 0.63
  return {
    cover,
    set(open: boolean) {
      cover.stop(open ? cover.limit : 0)
      time = -1
      played = -1
    },
    start(still: boolean) {
      cover.target = cover.limit
      time = still ? -1 : 0
      played = -1
    },

    step(dt: number, note: (i: number) => void) {
      if (time < 0) return
      time += dt
      const n = Math.floor((time - 0.522) / interval)
      if (n >= 0 && n < score.length && n !== played) {
        played = n
        note(score[n]!)
      }
      if (time > finish) time = -1
    },
    draw(still: boolean) {
      if (still) time = -1
      lid.root.rotation.x = -cover.angle
      const spin = time >= 0 ? time : 0
      cylinder.root.rotation.x = spin * 4.823
      handle.root.rotation.x = -spin * 5.783
      keys.forEach((key, i) => {
        const age = time - 0.522 - interval * i
        const f = age < 0 ? 0 : Math.exp(-3.47 * age)
        key.rotation.x = 0.123 - 0.289 * f
        faces[i]!.color.set(ivory).multiplyScalar(0.794).lerp(blaze, f)
        flares[i]!.material.opacity = 0.834 * f
      })
      handle.root.rotation.y = 0.016 * slope(spin)
    },
  }
}
const pineFinish = 0x80533b

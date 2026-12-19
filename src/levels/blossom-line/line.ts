import * as T from 'three'
import { Craft, mat, PI } from '../../world/craft'
import { gold, ink, forest, cream, beam, track, flowerSeal, rail, burgundy } from './design'

// A short span of messenger cable between the two terminal masts, with
// vertical droppers. The contact wire rests on the bow of the parked car.
export function overhead(parent: T.Group) {
  const h = new Craft(parent, 'Catenary')
  const start = -7.247,
    end = 8.337
  const bow = track.x + 0.01
  const height = track.y + 4.564
  const suspended = (x: number) => height + 0.193 + 42 * (Math.cosh((x - (start + end) / 2) / 42) - 1)
  for (const x of [start, end]) {
    const left = x < 0,
      z = left ? -1.79 : 1.36
    const foot = left ? 2.84 : 3.67
    const head = suspended(x)
    h.rod([x, foot, z], [x, head + 0.29, z], 0.077, forest, mat.gold, 0.043)
    h.rod([x, foot, z], [x, foot + 0.441, z], 0.136, ink, mat.gold, 0.098)
    h.rod([x, head, z], [x, head, track.z + (left ? 0.384 : -0.384)], 0.047, forest)
    h.rod([x, head - 1.07, z], [x, head, track.z], 0.027, rail)
    h.rod([x, head - 0.06, track.z], [x, height, track.z], 0.019, ink)
    h.ball([x, head + 0.31, z], [0.076, 0.103, 0.076], gold, mat.gold)
    for (let j = 0; j < 4; j++) {
      h.rod([x, head - 0.038 - j * 0.067, track.z], [x, head - 0.061 - j * 0.067, track.z], 0.063, cream)
      h.ring([x, foot + 0.326 + 0.61 * j, z], 0.081, 0.013, gold, mat.gold, [PI / 2, 0, 0])
    }
  }
  h.line(
    Array.from({ length: 17 }, (_, i) => {
      const x = start + ((end - start) * i) / 16
      return [x, suspended(x), track.z]
    }),
    0.014,
    0x362d24,
    mat.gold,
    44,
  )
  for (const [x1, x2] of [
    [start, bow],
    [bow, end],
  ] as [number, number][]) {
    h.rod([x1, height, track.z], [x2, height, track.z], 0.017, 0x614326, mat.gold)
  }
  for (let j = 1; j <= 6; j++) {
    const x = start + ((end - start) * j) / 7
    h.rod([x, height, track.z], [x, suspended(x), track.z], 0.009, ink)
    h.rod([x - 0.066, height, track.z], [x + 0.066, height, track.z], 0.029, gold)
  }
  // Rear safety barrier, timber crossing and retaining frame.
  for (let i = 0; i < 11; i++) {
    const x = -6.97 + i * 0.932
    h.box([x, 3.834, -1.693], [0.069, 0.97, 0.077], forest, mat.gold)
    h.ball([x, 4.319, -1.693], [0.051, 0.046, 0.051], gold)
  }
  for (const i of [3.56, 3.87, 4.279]) h.rod([-6.989, i, -1.693], [2.347, i, -1.693], 0.021, forest)
  for (let j = 0; j < 7; j++) {
    const x = 3.34 + 0.182 * j
    for (const [z, w] of [
      [-0.207, 1.09],
      [-1.24, 0.489],
      [0.809, 0.608],
    ] as [number, number][]) {
      h.box([x, 3.483, z], [0.172, 0.093, w], 0x945d3d, mat.wood)
    }
  }
  for (const x of [3.255, 4.536]) {
    beam(h, [x, 3.521, -1.412], [x, 3.512, 1.042], 0.017, 0.048, cream)
  }
  const post = new Craft(h.root, 'Platform enamel', [-6.222, 3.462, 1.38])
  for (const x of [-0.564, 0.564]) post.rod([x, -0.15, 0], [x, 1.416, 0], 0.031, ink)
  post.box([0, 1.184, 0], [1.491, 0.512, 0.054], cream)
  post.box([0, 1.184, 0.039], [1.429, 0.451, 0.016], forest)
  post.box([0, 1.03, 0.061], [1.377, 0.038, 0.015], burgundy)
  flowerSeal(post, [0, 1.227, 0.091], 0.147)
  for (const s of [-1, 1]) {
    post.box([s * 0.404, 1.22, 0.057], [0.313, 0.019, 0.022], gold)
    post.ball([s * 0.586, 1.22, 0.057], [0.042, 0.042, 0.02], gold)
  }
  post.build()
  const railRoot = h.build()
  railRoot.traverse((o) => (o.raycast = () => {}))
  return railRoot
}

import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { sky } from '../../world/isles/sky'
import { light, dark } from './tour'
export function twilight(v: Visit) {
  const dome = sky(v.world.root, {
    seed: 381,
    shore: 15.16,
    sky: [0x2d1266, 0x833871, 0xffae61],
    land: [0x624881, 0xbb627b],
    disk: [-1.141, 0.627, -1, 0.013],
    sun: [1.461, 0.782, 0.467],
    stars: 0.027,
    clouds: 0.547,
    hills: 0,
    night: {
      sky: [0x080e34, 0x283174, 0x8748aa],
      land: [0x171e4f, 0x324c83],
      sun: [0.391, 0.511, 1.461],
      stars: 0.161,
      clouds: 0.194,
    },
  })
  const c = new T.Color(),
    d = new T.Color()
  let current = -1
  return (f: number) => {
    if (f === current) return
    current = f
    const col = (a: number, b: number) => c.set(a).lerp(d.set(b), f).getHex()
    const amount = (a: number, b: number) => T.MathUtils.lerp(a, b, f)
    const { key, edge, fill, sky, sea, shafts, shadows, saturation } = light
    dome(1, f)
    v.world.setLight?.({
      ...light,
      key: [key[0], key[1], key[2], amount(key[3], dark.key[3]), col(key[4], dark.key[4])],
      edge: [edge[0], edge[1], edge[2], amount(edge[3], dark.edge[3]), col(edge[4], dark.edge[4])],
      fill: [amount(fill[0], dark.fill[0]), col(fill[1], dark.fill[1])],
      sky: [col(sky[0], dark.sky[0]), col(sky[1], dark.sky[1]), amount(sky[2], dark.sky[2])],
      fog: [col(light.fog[0], dark.fog[0]), amount(light.fog[1], dark.fog[1])],
      sea: [col(sea[0], dark.sea[0]), col(sea[1], dark.sea[1]), col(sea[2], dark.sea[2])],
      shafts: col(shafts, dark.shafts),
      shadows: col(shadows, dark.shadows),
      saturation: amount(saturation, dark.saturation),
    })
    v.world.invalidate(true)
  }
}

import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { finish, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { keep, loadModels } from '../../world/models'
import { ready } from '../../physics/world'
import { opening, views, light, orbit, tour } from './tour'
import { loadPlate, makePlate, type Plate } from './plate'
import { instrument } from './instrument'
import { performance as concert } from './concert'
import { evening, shimmer } from './evening'
import { inward, origin, turn } from './frame'
import { duration, last } from './melody'
import asset from '../../assets/silent-violin/violin.glb?url'

export const load = keep(async () => {
  const [library, plate] = await Promise.all([loadModels(asset, finish), loadPlate(), ready()])
  return makeIsland(library, plate)
})

export function makeIsland(create: Library, plate: Plate = makePlate()) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([0, 2, 0])
    const towards = new T.Vector3().fromArray(light.key).normalize()
    const sky = evening(root, towards)
    const violin = new T.Group()
    violin.name = 'Violin'
    violin.position.set(...origin)
    violin.rotation.y = turn
    root.add(violin)
    violin.updateMatrixWorld(true)
    yield
    const wood = yield* instrument(v, violin, plate, towards)
    shimmer(violin, plate, wood.voice, sky)
    yield
    const show = concert(v, violin, plate, wood, audio, (k) => {
      sky.set(k)
      wood.voice.sunward.value.copy(inward(towards))
    })
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        duration,
        // The last chord belongs to the whole island.
        reveal: last - 0.9,
        probe: [1, 7, 6],
        ownHorizon: true,
        clearAir: true,
        optics: { bloom: 0.9, defocus: 0.22, haze: 0.35 },
      },
      { ...show, dispose: plate.dispose },
    ]
  })
}

import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import type { Library } from '../../world/isles/finishes'
import { keep, loadModels } from '../../world/models'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { named } from '../../world/isles/shapes'
import { ready } from '../../physics/world'
import { surface } from './finishes'
import { music } from '../../world/isles/sound'
import { opening, views, light, orbit, tour } from './tour'
import { heavens, uniforms } from './dusk'
import { glass } from './glass'
import { gardens } from './plants'
import { garden } from './garden'
import { cast } from './cast'
import { air } from './air'
import { memory } from './memory'
import { finale, span } from './finale'
import { duel } from './duel'
import { simplifier } from './plainer'
import { single } from './spare'
import asset from '../../assets/mantis-court/mantis.glb?url'

export const load = keep(async () => {
  const [library] = await Promise.all([loadModels(asset, surface), ready(), simplifier])
  return makeIsland(library)
})
// The shapes of a part in its own coordinates, for whatever is copied many times.
function meshes(models: Models, name: string) {
  const host = models.piece(name, new T.Group())
  host.updateMatrixWorld(true)
  const found: { shape: T.BufferGeometry; material: T.Material }[] = []
  host.traverse((o) => {
    if (o instanceof T.Mesh) {
      const shape = skinOf(o, host)
      // The way the picture lies on a surface is kept as fractions as well.
      const uv = shape.getAttribute('uv')
      if (uv) {
        const to = new T.BufferAttribute(new Float32Array(uv.count * 2), 2)
        for (let i = 0; i < uv.count; i++) to.setXY(i, uv.getX(i), uv.getY(i))
        shape.setAttribute('uv', to)
      }
      found.push({ shape, material: o.material })
    }
  })
  return found
}
const pieces = [
  'FirstIron',
  'SecondIron',
  'DomeIron',
  'RuinIron',
  'Hooks',
  'Hoop',
  'Stair',
  'Gallery',
  'Plinth',
  'Piers',
  'Terrace',
  'Workbench',
]
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const { piece } = v.parts
    const audio = music([-4, 3, 4])
    heavens(root)
    yield
    for (const name of pieces) {
      piece(name).traverse((o) => {
        if (o instanceof T.Mesh && o.geometry.index!.count > 6000) single(o, 8, 26, [0.32, 0.1])
      })
      yield
    }
    const bench = named(root, 'Workbench')
    for (const name of ['BellJar', 'BellGlass']) {
      const jar = piece(name, bench)
      jar.position.set(-0.36, 0.823, 0.02)
      if (name === 'BellGlass') jar.traverse((o) => (o.castShadow = false))
    }
    yield
    const heal = glass(root)
    yield
    const beds = gardens(v)
    yield
    garden(root, beds.sown, (places, beds) => {
      const [soil] = meshes(v.parts, 'Bank')
      const heap = new T.InstancedMesh(soil!.shape, soil!.material, places.length)
      places.forEach((m, i) => heap.setMatrixAt(i, m))
      heap.castShadow = heap.receiveShadow = true
      heap.raycast = () => {}
      const ground = new T.Mesh(beds, soil!.material)
      ground.castShadow = ground.receiveShadow = true
      ground.raycast = () => {}
      ground.name = 'Beds'
      root.add(heap, ground)
    })
    yield
    const actors = cast(v, beds.copies, beds.flying, () => audio.play('land'))
    // What reaches the water in the same moment is one splash. After a cut the first
    // one is heard, and whatever drips behind it only patters.
    let wet = -1,
      calm = -1
    beds.listen((speed) => {
      const now = v.world.lake.time
      if (now >= wet && now < wet + 0.19) return
      const first = now < wet || now >= calm
      wet = now
      calm = now + 0.9
      audio.play('plunge', first ? speed : speed * 0.2)
    })
    yield
    const past = memory(root, beds)
    air(root)
    yield
    const end = finale(v, beds.copies, actors, heal, audio)
    const play = duel(v, beds, actors, past, end, audio)
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        probe: [-3, 3.4, 5.5],
        ownHorizon: true,
        optics: { bloom: 0.8, defocus: 0.3, haze: 0.45 },
        duration: span,
        reveal: 0.5,
      },
      {
        ...play,
        tick(dt) {
          uniforms.tide.value = v.world.lake.time
          play.tick(dt)
        },
        draw(time, dt) {
          uniforms.tide.value = v.world.lake.time
          play.draw(time, dt)
        },
      },
    ]
  })
}

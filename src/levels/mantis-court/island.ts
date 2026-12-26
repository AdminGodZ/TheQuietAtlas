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
import { opening, views, light, orbit, tour, enter } from './tour'
import { heavens, uniforms } from './dusk'
import { glass } from './glass'
import { gardens } from './plants'
import { garden } from './garden'
import { cast } from './cast'
import { air } from './air'
import { unpack } from './rules'
import { simplifier } from './plainer'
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
    for (const name of pieces) piece(name)
    const bench = named(root, 'Workbench')
    for (const name of ['BellJar', 'BellGlass']) {
      const jar = piece(name, bench)
      jar.position.set(-0.36, 0.823, 0.02)
      if (name === 'BellGlass') jar.traverse((o) => (o.castShadow = false))
    }
    yield
    glass(root)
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
    const actors = cast(v, beds.copies)
    air(root)
    yield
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
      },
      {
        reset(text) {
          const s = unpack(text)
          enter(s.court)
          beds.show(s)
          actors.enter(s.court)
        },
        settle() {},
        tick() {},
        draw(time) {
          uniforms.tide.value = v.world.lake.time
          actors.draw(time, uniforms.tide.value)
        },
        hit() {},
      },
    ]
  })
}

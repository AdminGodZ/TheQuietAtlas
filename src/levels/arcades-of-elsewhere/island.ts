import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { seaLevel } from '../../world/materials'
import { light, opening, orbit, tour, views } from './tour'
import { elsewhere } from './elsewhere'
import { shades } from './shade'
import { painter } from './paint'
import { horizon } from './horizon'
import { town } from './town'
import { peacock } from './peacock'
import { lights } from './lights'
import { weather } from './weather'
import { litter } from './litter'
import { play } from './play'
import { touch } from './touch'
import { toys } from './toys'
import { guard } from './guard'
import site from './layout.json' with { type: 'json' }
import asset from '../../assets/arcades-of-elsewhere/arcades.glb?url'

export const load = prepare(asset, makeIsland)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([0, 3, 0])
    const places = elsewhere()
    const small = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    const shade = shades(v.world.software ? 512 : small ? 1280 : 2048)
    const brush = painter(places, shade)
    yield
    const { bolt } = horizon(root, brush)
    yield
    const streets = town(v, brush, shade)
    yield
    const bird = peacock(v, brush, shade, small)
    const gems = lights(v, brush)
    site.lanterns.forEach(([x, y, z], i) => brush.shared.lamps.value[i]!.set(x!, y! + 2.26, z!, 1))
    yield
    // The sheet of shadows has to be ready before anything else is drawn, so
    // the very first thing in the picture asks for it.
    const first = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial())
    first.geometry.setAttribute('position', new T.Float32BufferAttribute(9, 3))
    first.name = 'Shadows first'
    first.renderOrder = -99
    first.frustumCulled = false
    first.raycast = () => {}
    first.onBeforeRender = (renderer) => shade.draw(renderer)
    root.add(first)
    const skies = weather(root, brush, bolt.value)
    const view = new T.Vector3()
    const lost = litter(root, brush, bird.quill!)
    const show = play(v, { places, brush, shade, bird, gems, litter: lost, audio })
    const fingers = touch(root, bird, () => show.state)
    const extras = toys(v, brush, streets.train, audio, () => show.state.world)
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        ownHorizon: true,
        submerged: true,
        clearAir: true,
        optics: { bloom: 0.2, defocus: 0.3, haze: 0, vignette: 0.35 },
        duration: 8.6,
        reveal: 2.2,
      },
      {
        reset(text) {
          show.reset(text)
          extras.reset()
          fingers.follow()
        },
        tick(dt) {
          show.tick(dt)
          extras.tick(dt)
          const storm = show.state.world === 2
          skies.tick(
            dt,
            (places.seen() & 4) > 0,
            view.subVectors(v.world.target, v.world.camera),
            () => storm && audio.play('thunder'),
          )
        },
        settle: show.settle,
        guard: guard(),
        draw(t) {
          // This island has a sea of its own, and it lies at zero.
          seaLevel.value = 0
          show.draw(t)
          extras.draw()
          fingers.follow()
          places.draw(v.world.camera)
          const seen = places.seen()
          streets.show(seen)
          skies.show(seen)
        },
        after: () => show.calm,
        finale() {
          audio.play('voice', 700)
        },
        hit(id) {
          if (/^(arch-|pedestal|bird)/.test(id)) show.hit(id)
          else extras.hit(id)
        },
        dispose() {
          shade.dispose()
          brush.dispose()
          bird.dispose()
          fingers.dispose()
        },
      },
    ]
  })
}

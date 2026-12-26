import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { journey } from '../../world/isles/travel'
import { music } from '../../world/isles/sound'
import { action } from '../../world/craft'
import { seaLevel } from '../../world/materials'
import { light, opening, orbit, tour, views } from './tour'
import { elsewhere, gates } from './elsewhere'
import { shades } from './shade'
import { painter } from './paint'
import { horizon } from './horizon'
import { town } from './town'
import { peacock } from './peacock'
import { lights } from './lights'
import { weather } from './weather'
import site from './layout.json' with { type: 'json' }
import * as rules from './rules'
import asset from '../../assets/arcades-of-elsewhere/arcades.glb?url'

export const load = prepare(asset, makeIsland)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([0, 3, 0])
    const places = elsewhere()
    const small = matchMedia('(pointer: coarse)').matches
    const shade = shades(v.world.software ? 512 : small ? 1280 : 2048)
    const brush = painter(places, shade)
    yield
    horizon(root, brush)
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
    // Every arch can be tapped where it stands, in its opening and on its wall.
    const unseen = new T.MeshBasicMaterial({ visible: false })
    gates.forEach((g, i) => {
      const { a, b } = rules.arches[i]!
      const h = action(
        new T.Mesh(new T.BoxGeometry(g.bays * g.pitch + 0.3, g.top, 0.7), unseen),
        'arch-' + i,
        `Arch between plaza ${a + 1} and plaza ${b + 1}`,
      )
      h.name = 'Pick volume'
      h.position.set(g.at[0], g.at[1] + g.top / 2, g.at[2])
      if (g.axis === 'x') h.rotation.y = Math.PI / 2
      root.add(h)
    })
    const skies = weather(root, brush)
    const trip = journey<rules.Walk>(v, rules, () => 0)
    function show(s: rules.Walk) {
      places.show(s)
      const { y, stand, turn, box } = site.squares[s.at]!
      brush.shared.room.value[0]!.fromArray(box)
      bird.stand(s.world, stand[0]!, y, stand[1]!, turn, rules.load(s) >= 0)
      gems.show(s, bird.body.matrixWorld)
    }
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
        optics: { bloom: 0.2, defocus: 0.3, haze: 0, vignette: 0.35, motes: false },
        duration: 7,
      },
      {
        reset(text) {
          trip.reset(text)
          show(trip.state)
        },
        tick: trip.tick,
        settle: trip.settle,
        draw() {
          // This island has a sea of its own, and it lies at zero.
          seaLevel.value = 0
          places.draw(v.world.camera)
          const seen = places.seen()
          streets.show(seen)
          skies.show(seen)
        },
        hit(id) {
          const next = id.startsWith('arch-')
            ? rules.pass(trip.state, +id.slice(5))
            : id === 'pedestal'
              ? rules.lift(trip.state)
              : trip.state
          if (trip.change(next)) show(next)
        },
        dispose() {
          shade.dispose()
          brush.dispose()
          bird.dispose()
          unseen.dispose()
        },
      },
    ]
  })
}

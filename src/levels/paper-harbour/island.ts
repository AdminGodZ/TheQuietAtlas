import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { journey } from '../../world/isles/travel'
import { music } from '../../world/isles/sound'
import { action } from '../../world/craft'
import { light, opening, orbit, tour, views } from './tour'
import { finish } from './paper'
import { binding } from './book'
import { mouse } from './mouse'
import { sea } from './sea'
import { morning } from './sky'
import { open, spot, still } from './folding'
import * as rules from './rules'
import asset from '../../assets/paper-harbour/paper.glb?url'

export const load = prepare(asset, makeIsland, finish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const audio = music([0, 2, -2])
    const day = morning(root)
    yield
    const book = binding(v)
    yield
    const hero = mouse(v, book.pages)
    const prints = v.parts.piece('Prints')
    yield
    const water = sea(v)
    yield
    // Every place of a path can be tapped, on whichever page it lies.
    const target = new T.CylinderGeometry(0.72, 0.72, 0.2, 12)
    const unseen = new T.MeshBasicMaterial({ visible: false })
    rules.printed.forEach((there, i) => {
      if (!there) return
      const h = action(new T.Mesh(target, unseen), 'spot-' + i, 'Path on the ' + rules.where(i))
      h.name = 'Pick volume'
      h.position.set(...spot(i))
      ;(rules.page(i) ? book.right : book.pages).add(h)
    })
    const trip = journey<rules.Tale>(v, rules, () => 0)
    // Shows the book lying open, with the mouse where the story has got to.
    function show(s: rules.Tale) {
      book.fold(open, { ...still, flame: s.lamp ? 0.0001 : 1 })
      const [x, y, z] = spot(s.at)
      hero.figure.position.set(x, y + 0.028, z)
      hero.stand(x < 0 ? 0.42 : -0.28, s.lamp)
      // Whoever has been over there left wet feet at the same place here.
      const seen = s.at !== rules.start || s.lamp
      prints.visible = seen
      const over = rules.facing(s.at)
      ;(rules.page(over) ? book.right : book.pages).add(prints)
      prints.position.set(...spot(over)).setY(0.03)
      prints.rotation.y = x < 0 ? -0.42 : 0.28
    }
    if (import.meta.env.DEV)
      (globalThis as { fold?: unknown }).fold = (half: number) => (book.fold(half), v.world.invalidate(true))
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        ownHorizon: true,
        probe: [0.4, 3.4, 3.2],
        optics: { bloom: 0.5, defocus: 0.35, haze: 0.15, vignette: 0.3 },
        duration: 7,
      },
      {
        reset(text) {
          trip.reset(text)
          show(trip.state)
          day(1, 0)
        },
        tick: trip.tick,
        settle: trip.settle,
        draw() {
          water.drift()
        },
        hit(id) {
          const next = id.startsWith('spot-')
            ? rules.walk(trip.state, +id.slice(5))
            : id === 'book' || id === 'cover'
              ? rules.close(trip.state)
              : trip.state
          if (trip.change(next)) show(next)
        },
        dispose() {
          target.dispose()
          unseen.dispose()
        },
      },
    ]
  })
}

import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { journey } from '../../world/isles/travel'
import { action } from '../../world/craft'
import { opening, views, light, orbit, tour } from './tour'
import { finish } from './finishes'
import { horizon, sea } from './sea'
import { herd } from './herd'
import { grove } from './plants'
import { perch } from './perch'
import { gulls } from './gulls'
import { wind } from './wind'
import { turtle } from './turtle'
import { after, calls, complete, home, inhale, initial, pack, unpack, whistle, type Breath } from './rules'
import asset from '../../assets/whistling-cliffs/cliffs.glb?url'

export const load = prepare(asset, makeIsland, finish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { piece } = v.parts
    const audio = music([1.4, 1.6, 6.6])
    const dome = horizon(v.world)
    yield
    action(piece('Cliff'), 'cliff', 'White cliff')
    action(piece('Dripstone'), 'cave', 'Sea cave')
    piece('Beach')
    piece('Shingle')
    const stones = calls.map((_, i) => action(piece('Stone' + i), 'stone-' + i, `Whistle stone ${i + 1}`))
    stones.forEach((stone, i) => {
      stone.rotation.y = [0.3, 0.1, 0.12, 0, -0.15, -0.2][i]!
    })
    yield
    grove(v)
    yield
    for (const name of ['Hut', 'Thatch', 'Ropes', 'Yard']) action(piece(name), 'top', 'Hut of the goatherd')
    for (let i = 0; i < 4; i++) piece('Washing' + i)
    piece('Ladder')
    const boat = action(piece('Boat'), 'cove', 'Reed boat')
    piece('Sail', boat)
    boat.position.set(9.75, 0.06, 7.75)
    boat.rotation.y = 2.05
    home.forEach((_, i) => {
      for (const name of ['Salt', 'Token', 'Tuft', 'Pennant'])
        action(piece(name + i), 'salt-' + i, 'Salt lick')
    })
    const old = turtle(v)
    piece('Tideline')
    for (const [x, z, size, turn, kind] of [
      [-54, -38, 1.45, 0.5, 1],
      [-55, -51, 0.95, 0.2, 1],
      [27, -70, 1.2, 2.2, 0],
    ]) {
      const stack = piece('Stack' + kind)
      stack.position.set(x!, 0, z!)
      stack.scale.setScalar(size!)
      stack.rotation.y = turn!
      stack.traverse((n) => (n.castShadow = false))
    }
    yield
    const goats = herd(v)
    yield
    const flock = gulls(v)
    const branch = perch(v),
      air = wind(v)
    const surface = sea(v, [dome, air.root, old.body, piece('GrainTile'), piece('RipplesTile')])

    const trip = journey<Breath>(v, { initial, pack, unpack, complete }, () => (v.world.still ? 0 : 0.8))
    const stage = () => {
      const { to } = trip
      branch.set(to)
      const now = after(to),
        last = to.at(-1)
      const waits = !complete(to) && (now.back || now.all)
      air.hold(waits && last ? calls.indexOf(last as (typeof calls)[number]) : null, now.back)
    }
    return [
      {
        opening,
        views,
        light,
        orbit,
        tour,
        audio,
        probe: [0.5, 5.5, 9.5],
        submerged: true,
        ownHorizon: true,
        optics: { bloom: 0.3, defocus: 0.34, haze: 0.3 },
      },
      {
        reset(text) {
          trip.reset(text)
          stage()
        },
        tick(dt) {
          const before = trip.to
          trip.tick(dt)
          if (before !== trip.to) stage()
        },
        settle() {
          trip.settle()
          stage()
        },
        draw(t) {
          goats.draw(after(trip.from), after(trip.to), trip.progress)
          branch.draw(t)
          air.draw(t)
          old.draw(t)
          flock.draw(t)
          surface.draw(t)
          dome.position.set(v.world.camera.x, 0, v.world.camera.z)
        },
        hit(key) {
          const [kind, n] = key.split('-')
          if (kind === 'stone' && trip.change(whistle(trip.state, Number(n)))) stage()
          if (kind === 'breath' && trip.change(inhale(trip.state))) stage()
        },
        dispose: surface.dispose,
      },
    ]
  })
}

import { MathUtils, type Object3D } from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { journey } from '../../world/isles/travel'
import { action } from '../../world/craft'
import { opening, views, light, orbit, tour } from './tour'
import { finish } from './finishes'
import { horizon, sea } from './sea'
import { herd, shelf } from './herd'
import { grotto } from './grotto'
import { grove } from './plants'
import { perch } from './perch'
import { gulls } from './gulls'
import { wind } from './wind'
import { turtle } from './turtle'
import { off, down, stamps } from './leap'
import { scree } from './scree'
import { finale, span } from './finale'
import { pad } from './pads'
import { beats, duration, homeward, type Beat } from './phrase'
import {
  after,
  calls,
  complete,
  goatNames,
  home,
  inhale,
  initial,
  pack,
  unpack,
  whistle,
  type Breath,
  type Herd,
} from './rules'
import asset from '../../assets/whistling-cliffs/cliffs.glb?url'

const { smoothstep } = MathUtils
export const load = prepare(asset, makeIsland, finish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { piece } = v.parts
    const audio = music([1.4, 1.6, 6.6])
    const dome = horizon(v.world)
    yield
    action(piece('Cliff'), 'cliff', 'White cliff')
    action(piece('Dripstone'), 'cave', 'Sea cave')
    const cave = grotto(v)
    piece('Beach')
    piece('Knives')
    piece('Shingle')
    const stones = calls.map((_, i) => action(piece('Stone' + i), 'stone-' + i, `Whistle stone ${i + 1}`))
    stones.forEach((stone, i) => {
      stone.rotation.y = lean[i]!
      const [height, wide] = bulk[i]!
      pad(stone, [0, height / 2, 0], [wide, height / 2 + 0.15, 0.7], 'stone-' + i, `Whistle stone ${i + 1}`)
    })
    yield
    const trees = grove(v)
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
      const { x, y, z } = piece('Salt' + i).position
      pad(v.world.root, [x, y + 0.3, z], [0.42, 0.45, 0.42], 'salt-' + i, 'Salt lick')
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
    goats.goats.forEach(({ root }, i) => {
      root.traverse((n) => (n.raycast = () => {}))
      pad(root, [0, 0.55, 0.06], [0.32, 0.56, 0.56], 'goat-' + i, goatNames[i]!)
    })
    yield
    const flock = gulls(v)
    const branch = perch(v),
      air = wind(v),
      loose = scree(v),
      party = finale(v, goats.cut)
    // These two only carry the grain of the rock into the materials.
    for (const name of ['GrainTile', 'RipplesTile']) piece(name).visible = false
    // Too small to be made out in moving water.
    const trifles: Object3D[] = []
    v.world.root.traverse((n) => {
      if (trifle.test(n.name)) trifles.push(n)
      // Nor would anyone miss the shadow of a bell or of an eye.
      if (faint.test(n.name)) n.traverse((m) => (m.castShadow = false))
    })
    const surface = sea(v, [...trifles, dome, air.root, loose.root, party.root, old.body, cave])

    const trip = journey<Breath>(v, { initial, pack, unpack, complete }, duration)
    // Seconds since the last goat came home, 0 before that.
    const joy = () => (v.ending || v.completed ? Math.max(0.001, v.celebration) : 0)
    let glad = 0
    let plan: Beat[] = [],
      seen = 0,
      quiet = 0
    const seconds = () => trip.progress * (trip.from === trip.to ? 0 : duration(trip.from, trip.to))
    const waits = (h: Herd) => (h.back || h.all ? h : null)
    // A new move has begun, or the world has been put down somewhere else.
    const begin = () => {
      plan = trip.ready() ? [] : beats(trip.from, trip.to)
      seen = 0
      // Whatever waits is carried into the echo, and can be heard in it.
      if (plan[0]?.echo) quiet = Math.min(quiet, 0.25)
    }
    const show = () => {
      branch.set(trip.state, true)
      air.hold(complete(trip.state) ? null : waits(after(trip.state)), true)
      loose.clear()
      begin()
    }
    // What can be heard and what breaks loose on the way.
    function notice(t: number) {
      const passed = (at: number) => seen < at && t >= at
      for (const beat of plan) {
        if (passed(beat.voice + 0.001)) {
          audio.play('whistle', beat.stone + (beat.echo ? 6 : 0))
          for (const stone of [3, 4]) if (beat.stone === stone) quiet = 0
        }
        // What was held back is only used up when the last one has gone.
        if (passed(beat.steps.at(-1)?.begin ?? beat.act)) air.hold(waits(beat.after), false)
        for (const step of beat.steps) {
          const { begin: start, done } = step
          const span = done - start,
            from = shelf(beat.before.at[step.goat]!)
          if ('balks' in step) {
            if (passed(start + 0.26 * span)) loose.puff(from, 0.35)
            if (passed(start + 0.5 * span)) audio.play('voice', voices[step.goat]!)
            for (const at of stamps)
              if (passed(start + at * span)) {
                loose.puff(from, 0.2)
                audio.play('strike', step.goat)
              }
          } else {
            if (passed(start + off * span)) audio.play('foot', step.goat + 1)
            if (passed(start + down * span)) {
              loose.puff(shelf(step.to), 1)
              audio.play('foot', step.goat + 1)
            }
          }
        }
      }
      if (!trip.to && trip.from) {
        const ways = homeward(after(trip.from).at)
        ways.forEach(({ path, hop }, goat) => {
          for (let i = 1; i < path.length; i++)
            if (passed((i - 0.32) * hop)) {
              loose.puff(shelf(path[i]!), 0.3)
              audio.play('foot', goat + 1)
            }
        })
      }
      seen = t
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
        duration: span,
        // First what happens on the beach, then the whole cliff in flower.
        reveal: 5.4,
        submerged: true,
        ownHorizon: true,
        optics: { bloom: 0.3, defocus: 0.34, haze: 0.3 },
      },
      {
        reset(text) {
          trip.reset(text)
          show()
        },
        tick(dt) {
          const { to } = trip,
            busy = !trip.ready()
          // Calls can be made faster than goats can jump. Then they hurry.
          const late = trip.state ? trip.state.length - to.length : to ? 2 : 0
          trip.tick(dt * (1 + 0.8 * Math.max(0, late)))
          if (busy) {
            if (trip.ready() || trip.to !== to) {
              notice(1e6)
              begin()
              if (trip.ready()) air.hold(complete(to) ? null : waits(after(to)), false)
            }
            notice(seconds())
          }
          // Small hooves, and the old ones have something to say about them.
          const c = trip.ready() ? joy() : 0
          if (c) {
            const passed = (at: number) => glad < at && c >= at
            for (const { time, at } of party.steps)
              if (passed(time)) {
                loose.puff(at, 0.16)
                audio.play('foot', 3)
              }
            for (const [at, pitch] of bleats) if (passed(at)) audio.play('voice', pitch)
          }
          glad = c
          // A call that nobody has used yet can still be heard.
          if (air.held.length) {
            quiet -= dt
            if (quiet < 0) {
              quiet = trip.ready() ? 2.6 : 1.4
              for (const stone of air.held) audio.play('whistle', stone + 12)
            }
          }
        },
        settle() {
          trip.settle()
          show()
        },
        draw(t) {
          const s = seconds()
          if (plan.length || !trip.ready()) v.world.invalidate(true)
          const c = trip.ready() ? joy() : 0
          goats.draw(trip.from, trip.to, s, t, c)
          air.blow(plan, s)
          if (c && !v.world.still) air.hymn(c)
          trees.open(smoothstep(c, 4.4, 9), t)
          party.draw(c, t)
          branch.celebrate(smoothstep(c, 1.5, 6))
          if (c && c < span) v.world.invalidate(true)
          branch.draw(t)
          air.draw(t)
          // A stone with a call in it cannot stand still.
          stones.forEach((stone, i) => {
            const hum = v.world.still ? 0 : air.hum(i)
            stone.rotation.set(
              0.011 * hum * Math.sin(t * 31),
              lean[i]! + 0.016 * hum * Math.sin(t * 23),
              0.013 * hum * Math.sin(t * 27 + 1),
            )
          })
          loose.draw(t)
          old.draw(t)
          flock.draw(t)
          surface.draw(t)
          dome.position.set(v.world.camera.x, 0, v.world.camera.z)
        },
        hit(key) {
          const [kind, n] = key.split('-')
          const idle = trip.ready()
          // A goat that is touched has something to say, and it knows its salt.
          if (kind === 'goat' || kind === 'salt') {
            const who = Number(n)
            if (idle && !v.ending) goats.nudge(who, kind === 'salt' ? shelf(home[who]!) : null)
            audio.play('voice', voices[who]!)
          }
          const next =
            kind === 'stone'
              ? whistle(trip.state, Number(n))
              : kind === 'breath'
                ? inhale(trip.state)
                : trip.state
          if (!trip.change(next)) return
          // The birds answer the hand, the goats answer the wind.
          branch.set(next, false)
          audio.play(kind === 'breath' ? 'flap' : 'cloth')
          if (v.world.still) show()
          else if (idle) begin()
        },
        after: () => trip.ready(),
        dispose: surface.dispose,
      },
    ]
  })
}
const trifle =
  /^(Goat\d(Eye|Hoof|Ear[LR]|Tail|Beard|Bell|Collar|Ribbon)|Dripstone|Knives|Shingle|Tideline|Herbs|Roses|RoseLeaves|Gardens|Blossom|Token\d|Tuft\d|Salt\d|Ropes|Yard|Washing\d)$/
const faint =
  /^(Goat\d(Eye|Ear[LR]|Hoof|Tail|Beard|Bell|Collar|Ribbon)|Gull.*|Dripstone|Tideline|Token\d|Tuft\d|Ropes|Yard|Washing\d|RoseLeaves|Gardens|BirdHead|BirdFold)$/
// Height and half the width of each stone, for the finger.
const bulk = [
  [2.7, 1.25],
  [3.1, 0.82],
  [1.7, 1.35],
  [2.4, 1.05],
  [2.2, 1.05],
  [2.2, 1.15],
] as const
// How far each stone is turned towards the beach.
const lean = [0.3, 0.1, 0.12, 0, -0.15, -0.2]
// The pitch of each goat's voice.
const voices = [262, 196, 392]
// Who calls in the finale, and when: the kids first, then the three on the cliff.
const bleats = [
  [1.4, 610],
  [2.1, 690],
  [2.95, 262],
  [3.65, 196],
  [4.35, 392],
  [6.6, 640],
] as const

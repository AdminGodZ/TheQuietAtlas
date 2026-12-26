import * as T from 'three'
import { action } from '../../world/craft'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import type { Lighting } from '../../game/types'
import { bowls, copies } from './bowls'
import { choir } from './choir'
import { burn, late as hour, rose, weathered, west } from './dusk'
import { evening } from './evening'
import { flames } from './flames'
import { folk } from './folk'
import { heaven, peaks, sea, wisps } from './heaven'
import { places } from './plan'
import { peal } from './ring'
import { snowfall } from './snowfall'
import { sparks } from './sparks'
import { hang } from './strings'
import { alight, thousand } from './thousand'
import site from './layout.json' with { type: 'json' }
import { complete } from './rules.ts'
import { dark, dusk, glowing, opening, orbit, tour, views } from './tour'
import asset from '../../assets/thousand-lamps/monastery.glb?url'

export const load = prepare(asset, makeIsland, weathered)

const a = new T.Color(),
  b = new T.Color()
const mix = (x: number, y: number, f: number) => a.set(x).lerp(b.set(y), f).getHex()
// The light of the hour: from the last sun over its afterglow into the night.
// Behind the mountain the sun stands further round, so that it grazes the long stairs.
function at(hour: number, round: number): Lighting {
  const [x, y, f] =
    hour < 0.42
      ? [dusk, glowing, hour / 0.42]
      : [glowing, dark, T.MathUtils.clamp((hour - 0.42) / 0.44, 0, 1)]
  const n = T.MathUtils.lerp
  const lamp = (p: Lighting['key'], q: Lighting['key']): Lighting['key'] => [
    n(p[0], q[0], f),
    n(p[1], q[1], f),
    n(p[2], q[2], f),
    n(p[3], q[3], f),
    mix(p[4], q[4], f),
  ]
  const key = lamp(x.key, y.key)
  key[2] = n(key[2], -9, round)
  return {
    ...dusk,
    key,
    edge: lamp(x.edge, y.edge),
    fill: [n(x.fill[0], y.fill[0], f), mix(x.fill[1], y.fill[1], f)],
    sky: [mix(x.sky[0], y.sky[0], f), mix(x.sky[1], y.sky[1], f), n(x.sky[2], y.sky[2], f)],
    fog: [mix(x.fog[0], y.fog[0], f), n(x.fog[1], y.fog[1], f)],
    shadows: mix(x.shadows, y.shadows, f),
    shafts: mix(x.shafts, y.shafts, f),
    saturation: n(x.saturation, y.saturation, f),
  }
}

// The height of each voice, in vibrations a second.
const voices: Record<string, number> = { abbot: 520, novice: 1650, yak: 96, leopard: 230 }
// What sounds during the last night, and when.
const calls = [
  [0.7, 'horn'],
  [alight + 0.6, 'horn'],
  [alight + 1.8, 'lantern'],
] as const

export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const { piece } = v.parts
    const audio = music([-2, 2.6, 5.4])
    const open = heaven(root)
    yield
    peaks(root)
    yield
    sea(root)
    wisps(root)
    yield
    for (const [part, id, label] of [
      ['Mountain', 'rock', 'Mountain'],
      ['Monastery', 'walls', 'Monastery'],
      ['Hermitages', 'walls', 'Hermitages'],
      ['Ridge', 'stair', 'Long stairs'],
      ['Bastions', 'rock', 'Bastions'],
      ['GongFrame', 'gong', 'Great gong'],
      ['WheelHouse', 'wheel', 'Great prayer wheel'],
      ['Horns', 'horns', 'Long horns'],
      ['Kitchen', 'stove', 'Tea kitchen'],
    ] as const)
      action(piece(part), id, label)
    // The room behind the closed doors is only there while somebody is inside.
    const room = action(piece('Hall'), 'altar', 'Great butter lamp')
    choir(room, v.parts, site.novices.tending.at)
    room.visible = false
    const front = ['Facade', 'Gable'].map((name) => action(piece(name), 'hall', 'Prayer hall'))
    yield
    const flags = hang(root)
    yield
    const fire = flames(root)
    const lamp = bowls(root, v.parts, fire)
    const dusky = evening(v, lamp, fire, sparks(root), audio.play)
    const ringing = peal(root)
    const snow = snowfall(root)
    const night = thousand(root, v.parts)
    yield
    // The disc hangs from the beam, a little turned towards the visitor.
    const { at: spot, radius, height } = site.gong
    const frame = new T.Group()
    frame.position.fromArray(spot)
    frame.rotation.y = 0.1
    root.add(frame)
    const gong = action(piece('Gong', frame), 'gong', 'Great gong')
    gong.position.y = height + radius + 0.22
    const bells = copies(v.parts, 'Counter', 5, frame)
    const drum = action(piece('Drum'), 'wheel', 'Great prayer wheel')
    drum.position.fromArray(site.wheel)
    drum.position.y += 0.2
    yield
    const people = folk(root, v.parts, lamp.carry)
    yield
    const pose = new T.Matrix4(),
      hidden = new T.Matrix4().makeScale(0, 0, 0)
    let turned = 0,
      spin = 0,
      horns = 99,
      heard = -1,
      hourShown = -1
    const target = () => (complete(dusky.state) ? 1 : [0, 0.42, 0.95][dusky.state.evening]!)
    let now = 0,
      behind = 0,
      round = 0,
      roundShown = -1
    function light() {
      if (Math.abs(now - hourShown) < 0.004 && Math.abs(round - roundShown) < 0.004) return
      hourShown = now
      roundShown = round
      hour.value = now
      rose.value = 1 - T.MathUtils.smoothstep(now, 0.1, 0.8)
      west.set(-20, 8, T.MathUtils.lerp(6.5, -9, round)).normalize()
      v.world.setLight?.(at(now, round))
    }
    return [
      {
        opening,
        views,
        light: dusk,
        orbit,
        tour,
        audio,
        probe: [0, 9, 9],
        indoor: ['hall'],
        submerged: true,
        duration: 9.5,
        ownHorizon: true,
        optics: { bloom: 0.62, defocus: 0.22, haze: 0.16 },
      },
      {
        place(id) {
          room.visible = id === 'hall'
          burn(room.visible)
          front.forEach((part) => (part.visible = id !== 'hall'))
          flags.group.visible = id !== 'hall'
          behind = id === 'stairs' ? 1 : 0
          if (v.world.still) round = behind
        },
        reset(text) {
          dusky.reset(text)
          now = target()
          ;((heard = -1), (hourShown = -1))
          turned = spin = 0
          horns = 99
          heard = -1
        },
        settle() {
          dusky.settle()
          now = target()
        },
        tick(dt) {
          dusky.tick(dt)
          now += Math.max(-dt * 0.12, Math.min(dt * 0.12, target() - now))
          round += Math.max(-dt * 0.8, Math.min(dt * 0.8, behind - round))
          spin *= Math.exp(-dt * 1.6)
          turned += dt * (0.12 + spin)
          horns += dt
        },
        draw(t, dt) {
          light()
          const won = complete(dusky.state)
          const joy = won ? (v.world.still ? 99 : v.celebration) : 0
          open(T.MathUtils.smoothstep(joy, 2.2, 6))
          night.draw(joy)
          snow(won ? 1 - 0.75 * T.MathUtils.smoothstep(joy, 1, 4) : 0.8)
          flags.wind.value = 0.35 + v.wind
          const blow = dusky.since
          ringing(v.world.still ? 99 : blow)
          gong.rotation.x =
            (blow < 9 && blow > 0 ? -0.13 * Math.exp(-blow * 0.7) * Math.cos(blow * 3.6) : 0) + people.shiver
          // Its edge trembles so fast that the eye only sees it blur.
          gong.rotation.z = blow > 0 && blow < 2 ? 0.006 * Math.exp(-blow * 2) * Math.sin(blow * 90) : 0
          drum.rotation.y = turned
          const { gongs, struck } = dusky
          for (let i = 0; i < 5; i++) {
            const x = (i - (gongs - 1) / 2) * 0.33
            // A bell that has rung hangs lower, so the rounds can be counted.
            const low = i < struck ? 0.2 : 0
            bells.set(i, i < gongs ? pose.makeTranslation(x, height + radius + 0.235 - low, 0.17) : hidden)
          }
          dusky.draw(t, flags.wind.value, hour.value)
          people.draw(t, dt, {
            still: v.world.still,
            swing: dusky.swing,
            since: blow,
            busy: dusky.stage === 'round' || (won && joy < 12),
            clock: dusky.clock,
            errands: dusky.errands,
            blowing: T.MathUtils.clamp(Math.min(horns * 5, 2.4 - horns), 0, 1),
          })
        },
        hit(key, point) {
          if (key.startsWith('lamp-')) {
            dusky.tap(Number(key.slice(5)))
            people.glance(places[Number(key.slice(5))]!)
          }
          if (key === 'gong') dusky.strike()
          if (key === 'wheel') {
            dusky.turn(-1)
            spin = 3
          }
          const who = voices[key]
          if (who) {
            people.poke(key, point)
            audio.play('voice', who)
          }
          if (key === 'horns') {
            horns = 0
            people.poke(key)
            audio.play('horn')
          }
          if (key === 'stove') audio.play('steam')
          if (key === 'altar') audio.play('chime')
          if (['rock', 'walls', 'stair', 'hall'].includes(key)) {
            v.gust(0.8)
            audio.play('leaf')
          }
        },
        // Heads turn to whatever the pointer rests on.
        notice(key, point) {
          if (key.startsWith('lamp-') || key === 'gong') people.glance(point)
        },
        // The horns of the summit answer the end, and then the bells do.
        after() {
          const t = v.celebration
          for (const [at, cue] of calls) if (heard < at && t >= at) audio.play(cue)
          heard = t
          if (t >= 0.8 && horns > 3 && t < alight + 3) horns = 0
          return true
        },
        dispose: flags.dispose,
      },
    ]
  })
}

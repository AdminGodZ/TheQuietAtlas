import * as T from 'three'
import { action } from '../../world/craft'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import type { Lighting } from '../../game/types'
import { bowls, copies } from './bowls'
import { late as hour, rose, weathered } from './dusk'
import { evening } from './evening'
import { flames } from './flames'
import { folk } from './folk'
import { heaven, peaks, sea, wisps } from './heaven'
import { hang } from './strings'
import site from './layout.json' with { type: 'json' }
import { complete } from './rules.ts'
import { dark, dusk, opening, orbit, tour, views } from './tour'
import asset from '../../assets/thousand-lamps/monastery.glb?url'

export const load = prepare(asset, makeIsland, weathered)

const a = new T.Color(),
  b = new T.Color()
const mix = (x: number, y: number, f: number) => a.set(x).lerp(b.set(y), f).getHex()
// The light of the hour, between the last of the day and the night.
function at(f: number): Lighting {
  const n = T.MathUtils.lerp
  const lamp = (x: Lighting['key'], y: Lighting['key']): Lighting['key'] => [
    x[0],
    x[1],
    x[2],
    n(x[3], y[3], f),
    mix(x[4], y[4], f),
  ]
  return {
    ...dusk,
    key: lamp(dusk.key, dark.key),
    edge: lamp(dusk.edge, dark.edge),
    fill: [n(dusk.fill[0], dark.fill[0], f), mix(dusk.fill[1], dark.fill[1], f)],
    sky: [mix(dusk.sky[0], dark.sky[0], f), mix(dusk.sky[1], dark.sky[1], f), n(dusk.sky[2], dark.sky[2], f)],
    fog: [mix(dusk.fog[0], dark.fog[0], f), dusk.fog[1]],
    shadows: mix(dusk.shadows, dark.shadows, f),
  }
}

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
    const room = action(piece('Hall'), 'altar', 'Altar')
    room.visible = false
    const front = ['Facade', 'Gable'].map((name) => action(piece(name), 'hall', 'Prayer hall'))
    yield
    const flags = hang(root)
    yield
    const fire = flames(root)
    const lamp = bowls(root, v.parts, fire)
    const dusky = evening(v, lamp, fire)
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
    const people = folk(root, v.parts)
    yield
    const pose = new T.Matrix4(),
      hidden = new T.Matrix4().makeScale(0, 0, 0)
    let turned = 0,
      hourShown = -1
    const target = () => (complete(dusky.state) ? 1 : [0, 0.42, 0.86][dusky.state.evening]!)
    let now = 0
    function light() {
      if (Math.abs(now - hourShown) < 0.004) return
      hourShown = now
      hour.value = now
      rose.value = 1 - T.MathUtils.smoothstep(now, 0.1, 0.8)
      v.world.setLight?.(at(now))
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
        ownHorizon: true,
        optics: { bloom: 0.62, defocus: 0.22, haze: 0.16 },
      },
      {
        place(id) {
          room.visible = id === 'hall'
          front.forEach((part) => (part.visible = id !== 'hall'))
          flags.group.visible = id !== 'hall'
        },
        reset(text) {
          dusky.reset(text)
          now = target()
          hourShown = -1
          turned = 0
        },
        settle() {
          dusky.run.settle()
          now = target()
        },
        tick(dt) {
          dusky.tick(dt)
          now += Math.max(-dt * 0.12, Math.min(dt * 0.12, target() - now))
          turned += dt * 0.12
        },
        draw(t) {
          light()
          open(complete(dusky.state) ? Math.min(1, v.celebration / 3) : 0)
          flags.wind.value = 0.35 + v.wind
          const blow = dusky.since
          gong.rotation.x = blow < 9 && blow > 0 ? 0.13 * Math.exp(-blow * 0.7) * Math.cos(blow * 3.6) : 0
          drum.rotation.y = turned
          const { gongs, struck } = dusky
          for (let i = 0; i < 5; i++) {
            const x = (i - (gongs - 1) / 2) * 0.33
            // A bell that has rung hangs lower, so the rounds can be counted.
            const low = i < struck ? 0.2 : 0
            bells.set(i, i < gongs ? pose.makeTranslation(x, height + radius + 0.235 - low, 0.17) : hidden)
          }
          dusky.draw(t, flags.wind.value, hour.value)
          people.draw(t)
        },
        hit(key) {
          if (key.startsWith('lamp-')) dusky.tap(Number(key.slice(5)))
          if (key === 'gong') dusky.strike()
          if (key === 'wheel') dusky.turn(-1)
          if (['rock', 'walls', 'stair'].includes(key)) v.gust(0.8)
        },
        dispose: flags.dispose,
      },
    ]
  })
}

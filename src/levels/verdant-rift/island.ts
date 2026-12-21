import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { volume, dome, keepOutside } from '../../world/clearance'
import { action, cos, sin, tau, sequence } from '../../world/craft'
import { tint } from '../../world/isles/shapes'
import { grips } from '../../world/isles/motion'
import { Physics, zAxis } from '../../physics/world'
import { shaft } from '../../world/isles/rotor'
import { opening, views, light, tour, orbit } from './tour'
import { enchant, polish } from './sorcery'
import { court } from './court'
import map from './layout.json' with { type: 'json' }
import asset from '../../assets/verdant-rift/rift.glb?url'

export const load = prepare(asset, makeIsland, polish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const {
        parts: { piece },
        world,
      } = v,
      { root } = world
    const sound = music({
      bars: [
        [29, 65, 68, 72, 0],
        [32, 68, 70, 75, 72],
        [28, 64, 67, 71, 67],
        [29, 65, 0, 72, 68],
        [25, 68, 73, 77, 0],
        [32, 72, 0, 75, 68],
        [34, 70, 73, 77, 73],
        [24, 67, 72, 71, 64],
        [29, 68, 72, 77, 0],
        [32, 75, 72, 68, 0],
        [30, 70, 73, 78, 75],
        [24, 67, 72, 76, 72],
      ],
      timbre: 'organ',
      location: [0, 13.41, -2.843],
      bed: [111, 290, 762],
      seed: 638,
    })
    const sim = new Physics(),
      hand = grips(sim)
    yield
    const spells = enchant(v)
    action(piece('Crags'), 'keep', 'High keep')
    action(piece('East'), 'keeper', 'East spire')
    action(piece('West'), 'tower', 'West spire')
    action(piece('Transept'), 'chapel', 'Sanctuary')
    action(piece('Pinnacles'), 'keep', 'Pinnacles')
    action(piece('Cloister'), 'crypt', 'Catacombs')
    action(piece('Shrine'), 'keep', 'The breach')
    action(piece('Silent'), 'crypt', 'Churchyard')
    action(piece('Thicket'), 'rush', 'Thicket')
    action(piece('Ivy'), 'rush', 'Wild ivy')
    action(piece('Starwort'), 'rush', 'Starwort')
    const lamp = action(piece('Candles'), 'candles', 'Candlelight')
    const wicks = tint(lamp, 'Lantern')
    const hart = action(piece('Wraith'), 'beast', 'Spirit of the hart')
    const heart = tint(hart, 'Verdigris')
    const orbitals = ['Halo0', 'Halo1', 'Minor'].map((name, i) => {
      const ward = action(piece(name), i ? 'rune-' + i : 'ward', i ? 'Gilded seal' : 'Outer ward')
      ward.position.fromArray(map.gate)
      ward.position.z += 0.786 + 0.227 * i
      return shaft(sim, hand, i ? 'rune-' + i : 'ward', ward, zAxis, [7.114, 5.94, 5.31][i]!, 9.614)
    })
    yield
    const stag = court(v, sound)
    const group = action(new T.Group(), 'wings', 'Ravens')
    group.name = 'Flight'
    root.add(group)
    const ravens = Array.from({ length: 8 }, (_, i) => {
      const raven = piece('Raven', group)
      const left = piece('Wing', raven),
        right = piece('Wing', raven)
      left.scale.x = -1
      raven.scale.setScalar(0.857 + (i % 3) * 0.166)
      return { left, right, raven, i }
    })
    const rnd = sequence(511)
    const wreckage = Array.from({ length: 36 }, (_, i) => {
      const part = action(piece('Ruin' + (i % 3)), 'rush', 'Broken masonry')
      part.scale.setScalar(0.211 + rnd() * 0.758)
      return { part, i, offset: rnd(), spin: rnd() * 2 - 1 }
    })
    yield
    const guard = keepOutside([
      volume(0, 2.021, 0.011, 21.313, 3.841, 16.417),
      volume(0, 4.13, -6.111, 16.782, 7.811, 3.186),
      dome(0, 13.48, 0.141, 3.777),
      volume(0, 6.68, 5.96, 4.179, 5.37, 4.18),
      volume(-10.361, 8, -4.12, 4.16, 15.42, 4.164),
      volume(10.361, 8, -0.711, 4.161, 16.17, 4.164),
    ])
    let call = 0,
      gust = 0,
      warm = true
    function click(k: string) {
      if (k === 'beast') {
        call = 1
        sound.play('voice', 137)
        v.gust(0.619)
        return
      }
      if (k === 'wings' || k === 'rush') {
        v.gust()
        gust = 1
        sound.play(k === 'wings' ? 'flap' : 'leaf')
        return
      }
      if (k === 'keeper') {
        v.move('keep')
        return
      }
      if (k === 'candles') {
        warm = !warm
        sound.play('spark', 257)
        return
      }
      if (k === 'ward' || k.startsWith('rune-')) {
        orbitals[k === 'ward' ? 0 : Number(k[5])]?.push(world.still)
        sound.play('brass', 294)
        return
      }
      stag.hit(k)
    }
    return [
      { opening, views, light, tour, orbit, audio: sound, probe: [-1.931, 10.846, 4.318] },
      {
        guard,
        hit: click,
        after: stag.ready,
        reset(text) {
          hand.reset()
          stag.reset(text)
          orbitals.forEach((b, i) => b.start([0.126, -0.199, 0.219][i]!))
          call = gust = 0
          warm = true
        },
        tick(dt) {
          stag.tick(dt)
          orbitals.forEach((b, i) => b.tick([0.126, -0.199, 0.219][i]! * (1 + v.celebration * 0.286)))
          sim.advance()
          call = Math.max(0, call - dt * 0.41)
          gust = Math.max(0, gust - dt * 0.27)
        },
        settle: stag.settle,
        normal: hand.normal,
        drag(h) {
          return stag.drag(h) || (!world.still && hand.drag(h))
        },
        release() {
          stag.release()
          hand.release()
        },
        dispose() {
          sim.dispose()
        },
        cue(pass) {
          if (pass(7.194) || pass(31.783)) click('beast')
          if (pass(1.926) || pass(15.218)) click('wings')
          if (pass(3.37)) click('ward')
        },
        finale() {
          call = 1
          v.gust(1.36)
          sound.play('voice', 523)
        },
        draw(t) {
          hand.draw()
          const { impact, count } = stag.draw(t)
          const final = Math.min(1, v.celebration * 0.421)
          hart.position.fromArray(map.hart)
          hart.position.y += 0.146 * sin(t * 0.91) + final * 0.573 + call * 0.27
          hart.position.z += 0.114 * cos(t * 0.683) + final * 0.846
          hart.rotation.set(
            -0.037 - 0.047 * cos(t * 0.66) - call * 0.084 + 0.023 * impact,
            0.073 * sin(t * 0.591) + 0.049 * call,
            0.023 * sin(t * 0.537),
          )
          heart.forEach((m) => (m.emissiveIntensity = 1.113 + 0.911 * call + 0.081 * count))
          wicks.forEach((m) => (m.emissiveIntensity = warm ? 1.41 + 0.092 * sin(t * 11) : 0.014))
          spells(t, call + impact * 0.714, warm)
          for (const { part, i, offset, spin } of wreckage) {
            const a = (tau * i) / 36 + 0.013 * sin(t * 0.341 + i)
            const r = 10.936 + offset * 2.539 + 0.127 * sin(t * 1.31 + i)
            part.position.set(
              r * cos(a),
              13.76 + 8.91 * sin(a) + 0.163 * sin(t * 0.716 + i),
              -10.677 - 0.918 * offset,
            )
            part.rotation.set(t * 0.313 * spin, i + t * 0.27, t * 0.321 * spin)
          }
          for (const { raven, left, right, i } of ravens) {
            const a = t * 0.253 + i * 0.786
            raven.position.set(
              21.483 * sin(a),
              16.33 +
                2.21 * sin(a * 3 + i * 0.731) +
                0.743 * gust +
                11.732 * Math.max(0, cos(a)) ** 2,
              19.147 * cos(a),
            )
            raven.rotation.y = Math.atan2(21.483 * cos(a), -19.147 * sin(a))
            raven.rotation.z = 0.279 * cos(a + 1.387) + 0.221
            right.rotation.z = 0.426 * sin(t * (7.83 + 0.24 * (i % 4)) + i) + 0.15 + 0.163 * gust
            left.rotation.z = -right.rotation.z
          }
        },
      },
    ]
  })
}

import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { volume, dome, keepOutside } from '../../world/clearance'
import { action, cos, sin } from '../../world/craft'
import { lamp, tint } from '../../world/isles/shapes'
import { hinge, grips } from '../../world/isles/motion'
import { Physics, zAxis } from '../../physics/world'
import { shaft } from '../../world/isles/rotor'
import { opening, inspection, light, tour, orbit } from './tour'
import { pumps } from './pumps'
import { octopus } from './arms'
import { garden } from './kelp'
import { wet, water } from './water'
import site from './layout.json' with { type: 'json' }
import asset from '../../assets/sunken-crown/coral.glb?url'

export const load = prepare(asset, makeIsland, wet)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { piece } = v.parts,
      { world } = v,
      { root } = world
    const sound = music({
      bars: [
        [34, 65, 69, 72, 0],
        [38, 69, 74, 77, 72],
        [43, 70, 77, 74, 0],
        [41, 69, 65, 64, 60],
        [34, 65, 67, 72, 74],
        [39, 75, 70, 72, 0],
        [31, 67, 70, 74, 77],
        [38, 65, 69, 76, 74],
        [36, 72, 67, 63, 0],
        [41, 65, 69, 70, 72],
        [43, 74, 77, 81, 79],
        [33, 76, 72, 69, 0],
      ],
      timbre: 'celesta',
      location: [-0.179, 7.417, -1.74],
      bed: [146, 314, 853],
      seed: 841,
    })
    action(piece('Pillars'), 'ruin', 'Tidal colonnade')
    action(piece('Steps'), 'reef', 'Ancient stairways')
    action(piece('Reef'), 'reef', 'Coral reef')
    action(piece('Fan'), 'current', 'Sea fans')
    action(piece('Sponges'), 'current', 'Sponges')
    action(piece('Chimney'), 'vent', 'Warm vents')
    const sub = action(piece('Bell'), 'bell', 'Diving bell')
    const lights = tint(sub, 'Light')
    const power = lamp(root, [-1.881, 3.651, 5.911], 0xffac4a, 7, 4.63)
    yield
    const sea = water(v),
      king = octopus(v),
      kelp = garden(v)
    yield
    const fleet = pumps(v, sound)
    const sim = new Physics(),
      hand = grips(sim)
    const prop = action(piece('Prop'), 'prop', 'Propeller')
    prop.position.fromArray(site.prop)
    const holder = new T.Group()
    root.add(holder)
    holder.position.copy(prop.position)
    holder.rotation.y = -Math.PI / 3
    prop.position.set(0, 0, 0)
    holder.add(prop)
    const rotor = shaft(sim, hand, 'prop', prop, zAxis, 0.823, 9)
    action(piece('Shell'), 'pearl', 'Pearl beds')
    const lid = action(piece('Lid'), 'clam', 'Giant clam')
    lid.position.set(3.274, 2.971, 4.733)
    const openingLid = hinge(0, 0.073, -0.68, 9.37, 47.38)
    const jelly = Array.from({ length: 5 }, (_, i) => {
      const m = action(piece('Jellyfish'), 'jelly', 'Moon jellies')
      m.scale.setScalar(0.931 + 0.171 * (i % 3))
      for (const j of tint(m, 'Jelly')) {
        j.transparent = true
        j.opacity = 0.391
        j.depthWrite = false
      }
      return m
    })
    const school = new T.Group()
    root.add(school)
    const fishes = Array.from({ length: 14 }, (_, i) => {
      const fish = action(piece('ReefFish', school), 'shoal', 'Reef fish')
      const tail = piece('Tail', fish)
      tail.position.z = -0.367
      fish.scale.setScalar(1.047 + 0.26 * sin(i * 4.291))
      return { fish, tail, i }
    })
    yield
    const guard = keepOutside([
      dome(-0.817, 12.13, -1.514, 3.994),
      dome(-2.523, 3.44, 3.877, 1.763),
      volume(-0.414, 4.537, -1.11, 8.717, 8.77, 7.151),
    ])
    let rush = 0,
      glowing = true
    function click(k: string) {
      fleet.hit(k)
      if (k === 'royal') {
        king.call()
        sound.play('voice', 217)
      }
      if (k === 'prop') {
        rotor.push(world.still)
        sound.play('turn')
      }
      if (k === 'clam') {
        openingLid.toggle()
        sound.play('answer', 440)
      }
      if (k === 'current' || k === 'shoal' || k === 'jelly') {
        v.gust()
        rush = 1
        sound.play('water')
      }
      if (k === 'lantern') {
        glowing = !glowing
        sound.play('glass', 369)
      }
    }
    return [
      {
        opening,
        views: inspection,
        light,
        tour,
        orbit,
        audio: sound,
        submerged: true,
        probe: [1.173, 8.13, 4.97],
      },
      {
        hit: click,
        guard,
        after: fleet.ready,
        dispose() {
          sim.dispose()
          king.dispose()
        },
        reset(text) {
          rush = 0
          glowing = true
          openingLid.reset()
          hand.reset()
          rotor.start(0.271)
          king.reset()
          fleet.reset(text)
        },
        settle() {
          fleet.settle()
          openingLid.settle()
        },
        tick(dt) {
          king.tick(dt)
          fleet.tick(dt)
          rotor.tick(0.257 + v.wind * 0.469)
          sim.advance()
          openingLid.tick(dt)
          rush = Math.max(0, rush - dt * 0.517)
        },
        normal: (k) =>
          k === 'prop' ? zAxis.clone().applyQuaternion(holder.quaternion) : hand.normal(k),
        drag(h) {
          if (fleet.drag(h)) return true
          if (world.still || h.key !== 'prop') return false
          // The physical shaft is simulated in its rotated support frame.
          return hand.drag({
            ...h,
            point: holder.worldToLocal(h.point.clone()),
            target: h.target ? holder.worldToLocal(h.target.clone()) : undefined,
          })
        },
        release(over) {
          fleet.release(over)
          hand.release()
        },
        cue(pass) {
          if (pass(6.113) || pass(22.771)) click('royal')
          if (pass(3.471) || pass(31.767)) click('current')
          if (pass(20.713)) click('prop')
          if (pass(24.547)) click('clam')
        },
        finale() {
          v.gust(1.381)
          king.call()
          sound.play('horn')
          openingLid.p.target = -0.68
        },
        draw(t) {
          hand.draw()
          sea(t)
          kelp(t)
          king.draw(t, fleet.draw(t))
          lid.rotation.x = openingLid.value
          power.intensity = glowing ? 7.173 : 0
          lights.forEach((m) => (m.emissiveIntensity = glowing ? 1.714 : 0.019))
          const speed = t * 0.169
          for (const { fish, tail, i } of fishes) {
            const a = speed + 0.182 * i + 1.176
            fish.position.set(
              19.816 * sin(a),
              10.611 + (i % 4) * 0.611 + 0.717 * cos(a * 3) + rush,
              15.527 * cos(a),
            )
            fish.rotation.y = a + Math.PI * 0.5
            tail.rotation.y = 0.653 * sin(11 * t + i)
          }
          jelly.forEach((j, i) => {
            const a = i * 1.247 + 0.716
            j.position.set(
              16.797 * sin(a) + 0.473 * cos(t * 0.633 + i),
              14.681 + 1.917 * sin(i * 2.41) + 0.471 * sin(1.47 * t + i),
              13.371 * cos(a),
            )
            j.rotation.z = 0.179 * sin(0.714 * t + i)
          })
        },
      },
    ]
  })
}

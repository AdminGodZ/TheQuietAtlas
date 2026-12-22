import { coats } from '../../world/coats'
import { lids } from '../../world/lids'
import * as T from 'three'
import { Physics, yAxis } from '../../physics/world'
import { grips } from '../../world/isles/motion'
import { shaft } from '../../world/isles/rotor'
import { Pivot } from '../../world/motion'
import { sin, cos, action, radiance } from '../../world/craft'
import { lamp, tint, touch } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import city from './layout.json' with { type: 'json' }

export function guild(visit: Visit, song: Song) {
  const { world } = visit,
    { root } = world,
    { piece } = visit.parts
  action(piece('Orchard'), 'tree', 'Flowering sky trees')
  const main = action(piece('Academy'), 'sun', 'High city')
  const towers = action(piece('CrownPillars'), 'rings', 'Ivory spires')
  action(piece('Isles'), 'cloud', 'Sky stones')
  const span = action(piece('Skybridge'), 'garden', 'Walkways')
  const garden = action(piece('Garden'), 'garden', 'Hanging cloister')
  const district = action(piece('District'), 'sun', 'Guild houses')
  const forge = action(piece('Forge'), 'lights', 'Workshop lamps')
  const roost = action(piece('Roost'), 'moon', 'Keepers’ roost')
  const gate = action(piece('Gate'), 'gate', 'Eastern gate')
  const all = [main, towers, span, garden, district, roost, gate].flatMap((p) => [
    ...tint(p, 'Light'),
    ...tint(p, 'Pearl'),
  ])
  const bronze = tint(forge, 'Light')
  const hammer = action(piece('Hammer'), 'brass', 'Hammer')
  hammer.position.fromArray(city.forge).add(new T.Vector3(1.386, 2.026, 1.717))
  touch(hammer, new T.BoxGeometry(2.196, 0.767, 0.466), 'brass', 'Hammer', [-0.994, 0, 0])
  const anvil = lamp(root, [-16.429, 5.993, 11.076], 0xff7939, 5.61, 4.91)
  const bellows = new Pivot(0, 6.24, 61, 0.086, -0.921)
  bellows.stop(-0.637)
  bellows.target = -0.637
  const physics = new Physics(),
    hand = grips(physics)
  const scope = action(piece('Scope'), 'telescope', 'Telescope')
  scope.position.fromArray(city.scope)
  const turn = shaft(physics, hand, 'telescope', scope, yAxis, 1.33, 46)
  const glass = action(piece('Glass'), 'undo', 'Hourglass')
  glass.position.fromArray(city.glass)
  touch(glass, new T.BoxGeometry(1.749, 2.46, 1.239), 'undo', 'Hourglass', [0, 0, 0])
  const frame = action(piece('Pier'), 'nadir', 'Undercroft')
  const sand = lamp(glass, [0, 0, 0.536], 0xff8223, 1.18, 3.326)
  const grains = new T.MeshStandardMaterial({
    color: 0xffb936,
    emissive: 0xff711c,
    emissiveIntensity: 0.941,
    roughness: 0.51,
  })
  const bulbs = [-1, 1].map((d) => {
    const pile = new T.Mesh(new T.SphereGeometry(1, 25, 12), grains)
    pile.name = 'Gold dust'
    glass.add(pile)
    return { d, pile }
  })
  const ray = new T.Mesh(new T.CylinderGeometry(0.019, 0.031, 1.279, 9), grains)
  glass.add(ray)
  const halo = radiance(
    frame,
    [city.glass[0]!, city.glass[1]!, city.glass[2]!],
    4.314,
    0xffa32b,
    0.18,
  )
  const coat = coats(visit.parts)
  const lining = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  const keepers = city.wings.map((p, i) => {
    const body = action(piece('Owl' + i), 'owl', 'Clock owl')
    body.position.fromArray(p)
    body.scale.setScalar(1.183)
    const head = piece('Mask' + i, body)
    coat.feathers(body, 384 + i, 0.38)
    coat.fur(head, 35800)
    const wings = [-1, 1].map((d) => {
      const wing = piece('Wing' + i, body)
      wing.position.set(0.387 * d, 0.906, 0)
      wing.scale.x = d
      const eye = piece('Pupil', head)
      eye.position.set(0.411 * d, 0.074, 0.671)
      eye.scale.setScalar(6.83)
      eye.rotation.y = d * 0.239
      const blink = lids(eye, {
        side: d,
        lining,
        above: i ? 0x676783 : 0x743121,
        below: i ? 0xacbcd8 : 0xbf6135,
        converge: 0.143,
        gape: [0.03, 0.029],
        face: [0.006, 0, 0],
        slant: 0,
      })
      return { d, wing, blink }
    })
    return { head, body, wings, i }
  })
  let strike = 0,
    wake = 0,
    on = true,
    pressed = false
  function hit(k: string) {
    if (k === 'telescope') {
      turn.push(world.still, 0.626)
      song.play('turn')
      visit.gust()
    }
    if (k === 'brass') {
      strike = 1
      if (world.still) bellows.stop(bellows.angle < -0.391 ? 0.057 : -0.774)
      else bellows.push(11)
      song.play('strike')
    }
    if (k === 'lights') {
      on = !on
      song.play('tap')
    }
    if (k === 'owl') {
      wake = 1
      song.play('voice', 440)
    }
  }
  return {
    hand,
    hit,
    reset() {
      strike = wake = 0
      pressed = false
      on = true
      hand.reset()
      turn.start(0.147)
      bellows.stop(-0.631)
      bellows.target = -0.631
    },
    tick(dt: number) {
      bellows.advance(dt)
      turn.tick(0.116 + visit.wind * 0.276)
      physics.advance()
      strike *= Math.exp(-dt * 3.441)
      wake = Math.max(0, wake - dt * 0.651)
    },
    dispose() {
      physics.dispose()
    },
    squeeze(dy: number) {
      if (!pressed && Math.abs(dy) > 0) {
        hit('brass')
        pressed = true
      }
    },
    release() {
      pressed = false
      hand.release()
    },
    draw(t: number, dusk: number, hours: number, rewind: number, blocked: number) {
      hand.draw()
      const finish = Math.min(1, visit.celebration * 0.391)
      const n = 0.876 + dusk * 1.316 + finish
      all.forEach((m) => (m.emissiveIntensity = n))
      bronze.forEach((m) => (m.emissiveIntensity = on ? n : 0.023))
      hammer.rotation.z = bellows.angle
      anvil.intensity = 2.89 + strike * 16.634
      glass.rotation.x = rewind
      const f = hours / city.turns
      for (const { pile, d } of bulbs) {
        const y = d > 0 ? 1 - f : f
        const s = Math.cbrt(0.02 + 0.963 * y)
        pile.scale.set(0.564 * s, 0.294 * s, 0.564 * s)
        pile.position.y = d * (0.883 - 0.149 * s)
      }
      ray.visible = hours > 0 && hours < city.turns
      halo.material.opacity = 0.18 + 0.379 * f + blocked * 0.384
      sand.intensity = 1.21 + 0.791 * cos(t * 3.731) + 5.74 * blocked
      for (const { body, head, wings, i } of keepers) {
        const active = i ? dusk : 1 - dusk
        const a = t * (0.871 + 0.177 * i) + 2.183 * i
        const rise = world.still ? wake : sin(wake * Math.PI)
        body.rotation.y = i ? -0.23 : 0.217
        head.position.set(0, 1.513 + 0.034 * sin(2.19 * a) + 0.103 * rise, 0.073)
        head.rotation.set(
          -0.137 + 0.157 * cos(1.83 * a) - 0.279 * rise + 0.141 * (1 - active),
          0.277 * sin(a),
          0.093 * cos(1.39 * a),
        )
        for (const { d, wing, blink } of wings) {
          const open = Math.min(1, 0.38 + active + rise * 2.7)
          blink(open * (world.still ? 1 : 1 - Math.max(0, cos(a * 1.71 - 1.347)) ** 121))
          wing.rotation.z =
            d * (0.013 + 0.043 * sin(2.117 * a) + rise * (0.627 + 0.429 * sin(19 * t)))
        }
      }
    },
  }
}

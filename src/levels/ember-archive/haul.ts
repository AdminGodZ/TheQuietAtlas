import * as T from 'three'
import { action, PI } from '../../world/craft'
import { zAxis } from '../../physics/world'
import { lamp } from '../../world/isles/shapes'
import { tram } from './rail'
import type { foundry } from './foundry'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }
export function haul(v: Visit, audio: Song, w: ReturnType<typeof foundry>) {
  const s = site.lift,
    { piece } = v.parts
  const lift = tram(w.p)
  const guide = new T.Group()
  v.world.root.add(guide)
  const frame = new T.Group()
  guide.add(frame)
  frame.rotation.z = s.angle
  const cab = action(piece('Cart', frame), 'cart', 'Ore cart')
  const motor = action(piece('Winch'), 'cart', 'Winch')
  action(piece('Tracks'), 'ledge', 'Trestle')
  w.hand.bind('cart', lift.body, guide, zAxis, 6.546)
  const rollers = [-1, 1].flatMap((d) =>
    [-1, 1].map((e) => {
      const wheel = piece('Wheel', cab)
      wheel.position.set(s.axle * d, 0, s.half * e)
      wheel.scale.z = e
      return wheel
    }),
  )
  const rope = action(
    new T.Mesh(
      new T.CylinderGeometry(0.019, 0.019, 1, 8),
      new T.MeshStandardMaterial({ color: 0xb17e4f, roughness: 0.711 }),
    ),
    'cart',
    'Tow line',
  )
  rope.rotation.z = PI / 2
  rope.name = 'Tow line'
  frame.add(rope)
  const glow = lamp(cab, [0, 1.33, 0.271], 0xff7b35, 1.216, 2.37)
  let old = 0
  return {
    reset() {
      lift.reset()
      old = 0
    },
    lift,
    hit(k: string) {
      if (k !== 'cart') return
      lift.toggle(v.world.still)
      audio.play('turn')
    },
    draw() {
      const d = lift.distance()
      rollers.forEach((o) => (o.rotation.z = -d / s.radius))
      motor.rotation.z = d / (s.drum + 0.019)
      const len = s.drive - d - 1.037
      rope.scale.y = len
      rope.position.set(1.037 + len / 2, 0.111 - s.drum - 0.019, 0)
      glow.intensity = 1.306 + Math.min(1, v.celebration)
      if (Math.abs(d - old) > 0.416) {
        if (!v.world.still) audio.play('wood')
        old = d
      }
    },
  }
}

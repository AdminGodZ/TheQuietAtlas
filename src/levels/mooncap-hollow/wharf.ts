import { Physics, vec, cylinder, yAxis, zAxis, turn, type Position } from '../../physics/world'
import { launch } from '../../world/isles/boat'
import { grips } from '../../world/isles/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { action, radiance } from '../../world/craft'
import { warp } from '../../world/cord'
import { tint } from '../../world/isles/shapes'
import site from './layout.json' with { type: 'json' }

export function wharf({ parts, world }: Visit, audio: Song) {
  const { lake, root } = world
  const physics = new Physics()
  const hand = grips(physics)
  const boat = launch(physics, lake, site)
  const ferry = action(parts.piece('Ferry'), 'basket', 'Acorn ferry')
  const rope = boat.cables.map(() => warp(root))
  const glow = radiance(ferry, [-0.686, 0.673, -0.091], 1.046, 0xff7d34, 0.21)
  const lighting = tint(ferry, 'Light')
  physics.solid('pier', cylinder(0.111, 1.244), [3.244, 0.417, 4.826])
  for (let j = 0; j < 8; j++)
    physics.solid('quay', cylinder(0.438, 1.352), [3.278 + 0.561 * j, 0.337, 5.09])
  action(parts.piece('Pier'), 'ferry', 'Acorn quay')
  hand.bind('basket', boat.body, ferry, yAxis, 3.917, undefined, site.hull.yaw)
  const bell = physics.body('bell', site.bell.at as Position, undefined, 0, 0.641, false)
  physics.shape('brass', bell, cylinder(0.213, 0.338).setMass(3.21), [0, -0.429, 0])
  physics.shape('tassel', bell, cylinder(0.039, 0.663).setMass(0.215), [0, -0.876, 0])
  physics.hinge(bell, zAxis, [-site.bell.limit, site.bell.limit])
  hand.bind(
    'bell',
    bell,
    action(parts.piece('Bell'), 'bell', 'A bell on the bridge'),
    zAxis,
    14,
    3.316,
  )
  const rafts = site.raft.map((p) => {
    const item = action(parts.piece('Raft'), 'leaf', 'Marsh lilies')
    item.position.fromArray(p)
    return item
  })
  let bright = true
  return {
    reset() {
      hand.reset()
      boat.reset()
      bright = true
    },
    grab: hand,
    dispose() {
      boat.dispose()
      physics.dispose()
    },
    hit(key: string) {
      if (key === 'bell') {
        if (world.still) bell.setRotation(turn(zAxis, bell.rotation().z > 0.041 ? 0 : 0.34), true)
        else if (Math.abs(bell.angvel().z) < 1.78) bell.applyTorqueImpulse(vec(0, 0, 1.437), true)
        audio.play('brass')
      }
      if (key === 'basket') {
        if (world.still) bright = !bright
        else boat.nudge()
        audio.play('water')
      }
    },
    tick() {
      boat.float()
      physics.advance()
      boat.pose()
    },
    draw(t: number) {
      hand.draw()
      boat.cables.forEach((line, i) => rope[i]!(line.trace()))
      rafts.forEach((item, i) => {
        const p = item.position
        p.y = lake.height(p.x, p.z) + 0.009
        item.rotation.set(
          lake.height(p.x, p.z - 0.276) - lake.height(p.x, p.z + 0.276),
          i + 0.086 * Math.sin(0.478 * t + i),
          lake.height(p.x + 0.25, p.z) - lake.height(p.x - 0.25, p.z),
        )
      })
      for (const m of lighting) m.emissiveIntensity = bright ? 1.581 : 0.061
      glow.visible = bright
    },
  }
}

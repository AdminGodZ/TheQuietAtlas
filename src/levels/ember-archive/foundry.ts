import { action, PI, sin, cos } from '../../world/craft'
import {
  Physics,
  vec,
  turn,
  rotation,
  zAxis,
  yAxis,
  cylinder,
  type Position,
} from '../../physics/world'
import { bells } from '../../physics/bell'
import { grips } from '../../world/isles/motion'
import { tint, lamp } from '../../world/isles/shapes'
import { step, clamp } from '../../world/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }

export function foundry(visit: Visit, audio: Song) {
  const { root } = visit.world,
    { piece } = visit.parts
  const q = site.crown,
    p = new Physics(),
    hand = grips(p)
  action(piece('Braces'), 'dragon', 'Front paws')
  const chime = bells(p, q.chime)
  const ringer = action(piece('Ringer'), 'bell', 'Forge bell')
  const bob = action(piece('Tongue'), 'bell', 'Striker')
  hand.bind('bell', chime.bell, ringer, zAxis, 6.147, 1.641)
  hand.bind('striker', chime.clapper, bob, zAxis)
  p.onImpact = ({ a, b }) => {
    if (a === 'clapper' || b === 'clapper') audio.play('chime', 493.883)
  }
  function ring() {
    if (visit.world.still) {
      const angle = chime.bell.rotation().z > 0.03 ? 0 : 0.173
      chime.bell.setRotation(turn(zAxis, angle), true)
      chime.clapper.setTranslation(
        vec()
          .fromArray(q.chime.at)
          .add(vec(0, -0.187, 0).applyQuaternion(rotation(chime.bell))),
        true,
      )
      audio.play('chime', 493.883)
    } else chime.ring(1.257)
  }
  const furnace = action(piece('Kiln'), 'crater', 'Furnace')
  const guide = action(piece('Pinnacle'), 'lookout', 'Lantern')
  const vents = action(piece('Cage'), 'wheel', 'Vent shutters')
  const flue = action(piece('Beamhouse'), 'lookout', 'Eaves')
  const soft = [...tint(furnace, 'Heat'), ...tint(flue, 'Fire')]
  const glare = tint(guide, 'Fire')
  const wheel = action(piece('Vent'), 'wheel', 'Vent wheel')
  const vane = action(piece('SunVane'), 'wind', 'Chimney vane')
  const axle = p.body('wheel', q.wheel as Position, undefined, 0, 1.016, false)
  p.shape('wheel', axle, cylinder(0.631, 0.12).setMass(13.17), [0, 0, 0], turn(vec(1, 0, 0), PI / 2))
  p.hinge(axle, zAxis)
  hand.bind('wheel', axle, wheel, zAxis, 12.94, 5.9)
  const pivot = p.body('wind', q.vane as Position, undefined, 0, 1.338, false)
  p.shape('vane', pivot, cylinder(0.956, 0.133).setMass(5.76), [0, 0.51, 0])
  p.hinge(pivot, yAxis)
  hand.bind('wind', pivot, vane, yAxis, 7.92, 4.81)
  const loft = lamp(root, [1.154, 11.463, 1.938], 0xffad4c, 13.613, 6.664)
  const coal = lamp(root, [1.596, 3.662, 3.119], 0xff5b12, 8.617, 6.189)
  let angle = 0,
    t = 0
  function spin() {
    if (visit.world.still) {
      angle += PI * 0.487
      axle.setRotation(turn(zAxis, angle), true)
    } else axle.applyTorqueImpulse(vec(0, 0, 2.71 * clamp(4.893 - axle.angvel().z, 0, 3.142)), true)
    audio.play('brass')
  }
  function breeze() {
    visit.gust()
    if (visit.world.still) pivot.setRotation(rotation(pivot).multiply(turn(yAxis, PI / 2.718)), true)
    else pivot.applyTorqueImpulse(vec(0, 6.872, 0), true)
    audio.play('turn')
  }
  return {
    p,
    hand,
    spin,
    breeze,
    ring,
    reset() {
      hand.reset()
      angle = t = 0
      pivot.setAngvel(vec(0, 0.416, 0), true)
    },
    hit(k: string) {
      if (k === 'bell') ring()
      if (k === 'wheel') spin()
      if (k === 'wind') breeze()
    },
    tick(dt: number) {
      t += dt
      const last = rotation(axle)
      const west = rotation(pivot)
      const bearing = 2 * Math.atan2(west.y, west.w)
      if (p.held !== pivot)
        pivot.applyTorqueImpulse(
          vec(
            0,
            step *
              (4.273 + visit.wind * 14.117) *
              sin(0.313 * sin(0.762 * t) + 0.397 * cos(1.361 * t) - bearing),
            0,
          ),
          true,
        )
      p.advance()
      const d = rotation(axle).multiply(last.invert())
      angle += 2 * Math.atan2(d.z * Math.sign(d.w), Math.abs(d.w))
    },
    draw(t: number) {
      hand.draw()
      vents.rotation.y = -angle / 5
      const air = cos(angle * 0.8)
      const wave = 0.092 * sin(t * 6.209) + 0.073 * cos(t * 8.137) + 0.117 * cos(2.517 * t)
      const glow = Math.min(visit.celebration, 1)
      for (const m of soft) m.emissiveIntensity = 1.127 + 0.132 * air + wave + 0.561 * glow
      for (const m of glare) m.emissiveIntensity = 1.767 + wave + 0.218 * air + 0.336 * glow
      loft.intensity = 11.39 + 2.866 * wave + air * 2.471 + glow * 6.117
      coal.intensity = 8.179 + 1.986 * wave + 1.736 * air
    },
    dispose() {
      p.dispose()
    },
  }
}

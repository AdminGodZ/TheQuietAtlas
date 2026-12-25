import { BoxGeometry, Group, Mesh, CylinderGeometry, MeshStandardMaterial, Vector3 } from 'three'
import { action, Craft, mat } from '../../world/craft'
import { grips } from '../../world/isles/motion'
import { xAxis, yAxis } from '../../physics/world'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import { touch } from '../../world/isles/shapes'
import { works, pose } from './sewing'
import site from './layout.json' with { type: 'json' }

// The needle comes down once in every turn of the wheel.
export function drive(v: Visit, sound: Song, pierce: () => void) {
  const { world, parts } = v
  const m = site.machine,
    sim = works()
  const hand = grips(sim.p)
  const group = new Group()
  world.root.add(group)
  group.position.fromArray(m.at)
  const wheel = action(parts.piece('Flywheel'), 'wheel', 'Handwheel')
  const reel = action(parts.piece('Bobbin'), 'thread', 'Thread reel')
  const bearing = parts.piece('Bearing', group)
  bearing.position.fromArray(m.wheel)
  const crank = action(parts.piece('Pinion', group), 'wheel', 'Crank pin')
  crank.position.set(m.pinionX, m.wheel[1]!, 0)
  const rod = action(parts.piece('Rod', group), 'wheel', 'Connecting rod')
  const needle = action(parts.piece('Needle', group), 'sew', 'Needle')
  action(parts.piece('Thread'), 'thread', 'Guide thread')
  action(parts.piece('Cabinet'), 'needle', 'Sewing table')
  action(parts.piece('Frame'), 'needle', 'Enamel arch')
  action(parts.piece('Filigree'), 'roof', 'Gilded clock')
  const foot = new Craft(group, 'Sewing treadle', [4.93, 0.221, 2.02])
  foot.box([0, 0, 0], [0.561, 0.081, 0.756], 0x184234, mat.gold, [0, 0, 0], true)
  for (let j = -3; j <= 3; j++)
    foot.box([0, 0.054, j * 0.081], [0.393, 0.018, 0.031], 0xebc46c, mat.gold)
  const pedal = action(foot.build(), 'pedal', 'Sewing treadle')
  const fibre = new MeshStandardMaterial({ color: 0xb12417, roughness: 0.71 })
  const thread = action(
    new Mesh(new CylinderGeometry(0.013, 0.013, 1, 8), fibre),
    'thread',
    'Needle thread',
  )
  thread.name = 'Needle thread'
  group.add(thread)
  const feed = new Vector3(-4.203, 3.147, 1.234),
    span = new Vector3()
  touch(needle, new BoxGeometry(0.62, 1.7, 0.62), 'sew', 'Needle', [-4.186, -0.72, 0.343])
  hand.bind('wheel', sim.wheel, wheel, xAxis, 15.174, 4.013)
  hand.bind('thread', sim.axle, reel, yAxis, 6.1, 2.76)
  let bites = 0,
    armed = false
  function turn(wanted = true) {
    armed = wanted
    if (world.still) {
      if (armed) pierce()
    } else sim.spin()
  }
  return {
    sim,
    hand,
    turn,
    fibre,
    reset() {
      bites = 0
      armed = false
      hand.reset()
      sim.reset()
    },
    hit(key: string) {
      if (key === 'wheel' || key === 'thread' || key === 'pedal' || key === 'sew') {
        turn()
        sound.play(key === 'pedal' ? 'brass' : 'turn')
      }
    },
    drag(hit: Hit) {
      if (hit.key === 'wheel' || hit.key === 'thread') armed = true
      return hand.drag(hit)
    },
    tick() {
      sim.tick()
      const n = Math.floor((sim.angle + Math.PI) / (2 * Math.PI))
      if (n === bites) return
      bites = n
      sound.play('foot')
      if (armed) pierce()
      armed = false
    },
    draw() {
      hand.draw()
      const { needle: y, tilt } = pose(sim.angle)
      crank.rotation.x = sim.angle
      rod.position.set(m.pinionX - 0.151, y, m.guide[2]!)
      rod.rotation.x = tilt
      needle.position.y = y
      span.set(-4.177, y - 1.367, 0.386).sub(feed)
      thread.position.copy(feed).addScaledVector(span, 0.5)
      thread.scale.y = span.length()
      thread.quaternion.setFromUnitVectors(yAxis, span.normalize())
      pedal.rotation.x = 0.071 * Math.cos(sim.angle)
    },
    dispose() {
      sim.p.dispose()
    },
  }
}

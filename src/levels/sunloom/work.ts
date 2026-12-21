import { Group, Mesh, CylinderGeometry, MeshStandardMaterial, Vector3 } from 'three'
import { action, Craft, mat } from '../../world/craft'
import { grips } from '../../world/isles/motion'
import { xAxis, yAxis } from '../../physics/world'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { works, pose } from './sewing'
import { banner } from './silk'
import site from './layout.json' with { type: 'json' }

export function drive(v: Visit, sound: Song) {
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
  const needle = action(parts.piece('Needle', group), 'needle', 'Needle bar')
  action(parts.piece('Thread'), 'thread', 'Guide thread')
  action(parts.piece('Cabinet'), 'needle', 'Sewing table')
  action(parts.piece('Frame'), 'needle', 'Enamel arch')
  action(parts.piece('Filigree'), 'roof', 'Gilded clock')
  const foot = new Craft(group, 'Sewing treadle', [1.124, 0.221, 1.746])
  foot.box([0, 0, 0], [0.561, 0.081, 0.756], 0x184234, mat.gold, [0, 0, 0], true)
  for (let j = -3; j <= 3; j++)
    foot.box([0, 0.054, j * 0.081], [0.393, 0.018, 0.031], 0xebc46c, mat.gold)
  const pedal = action(foot.build(), 'pedal', 'Sewing treadle')
  const thread = action(
    new Mesh(
      new CylinderGeometry(0.013, 0.013, 1, 8),
      new MeshStandardMaterial({ color: 0xb12417, roughness: 0.71 }),
    ),
    'thread',
    'Needle thread',
  )
  thread.name = 'Needle thread'
  group.add(thread)
  const feed = new Vector3(-4.203, 3.147, 1.234),
    span = new Vector3()
  const cloth = banner(world.root)
  hand.bind('wheel', sim.wheel, wheel, xAxis, 15.174, 4.013)
  hand.bind('thread', sim.axle, reel, yAxis, 6.1, 2.76)
  let time = 0,
    previous = 0
  return {
    sim,
    cloth,
    hand,
    reset() {
      time = previous = 0
      hand.reset()
      sim.reset()
      cloth.reset()
    },
    hit(key: string) {
      if (key === 'wheel' || key === 'thread') {
        if (world.still) sim.manual()
        else sim.spin()
        sound.play('turn')
      }
      if (key === 'pedal') {
        sim.pedal()
        sound.play('brass')
      }
      if (key === 'flag') {
        v.gust()
        sound.play('cloth')
      }
    },
    tick(dt: number) {
      sim.tick()
      time += dt
      cloth.advance(time, v.wind)
      const h = pose(sim.angle).needle
      if (previous > 1.666 && h <= 1.666 && world.camera.distanceTo(group.position) < 17)
        sound.play('foot')
      previous = h
    },
    draw() {
      hand.draw()
      cloth.draw()
      const { needle: y, tilt } = pose(sim.angle)
      crank.rotation.x = sim.angle
      rod.position.set(m.pinionX - 0.151, y, m.guide[2]!)
      rod.rotation.x = tilt
      needle.position.y = y
      span.set(-4.177, y - 1.367, 0.386).sub(feed)
      thread.position.copy(feed).addScaledVector(span, 0.5)
      thread.scale.y = span.length()
      thread.quaternion.setFromUnitVectors(yAxis, span.normalize())
      pedal.rotation.x = sim.paused ? -0.093 : 0.071 * Math.cos(sim.angle)
    },
    dispose() {
      sim.p.dispose()
    },
  }
}

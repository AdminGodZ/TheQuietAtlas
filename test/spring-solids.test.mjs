import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { withIsland } from '../art/porcelain-spring/assembly.mjs'
import { clearance } from './solids.mjs'
import { ready } from '../src/physics/world.ts'
import { Apparatus } from '../src/levels/porcelain-spring/mechanism.ts'
import { pack, level } from '../src/levels/porcelain-spring/rules.ts'
import { finish } from './spring-search.mjs'
import site from '../src/levels/porcelain-spring/layout.json' with { type: 'json' }

const include = (o) => o.userData.authored
test('Compressed tea room, drive and chimes clear their neighbours throughout their throws', async () => {
  await withIsland((root) => {
    const one = (n) => root.getObjectByName(n)
    const joints = [
      'Float0',
      'Float1',
      'Float2',
      'Float3',
      'Gong',
      'Stop',
      'Ball',
      'Lever0',
      'Lever1',
      'Lever2',
      'Lever3',
      'Lever4',
      'Lever5',
      'MillReturn',
      'MillFan0',
      'MillFan1',
      'MillFan2',
      'ShutterLInner',
      'ShutterRInner',
      'Drawer',
      'Cover',
      'Scroll',
      'Bell',
      'Capybara',
      'Chime0',
      'Chime1',
      'Chime2',
      'Chime3',
      'Chime4',
    ]
    const clear = clearance(root, joints, { include })
    for (let k = 0; k <= 24; k++) {
      const t = k / 24
      for (let i = 0; i < 4; i++) {
        one('Float' + i).position.y = level(i, site.mill.capacity[i] * (i % 2 ? t : 1 - t))
      }
      for (let i = 0; i < 6; i++) one('Lever' + i).position.z = site.mill.faceZ - 0.029 * t
      for (let i = 0; i < 3; i++) one('MillFan' + i).rotation.z = t * Math.PI
      for (let i = 0; i < 5; i++)
        one('Chime' + i).rotation.set(0.22 * (t * 2 - 1), 0, 0.034 * (i % 2 ? -1 : 1))
      one('MillReturn').rotation.z = t * Math.PI * 2
      one('Gong').rotation.z = 0.174 * t
      one('Stop').position.z = site.mill.trackZ - 0.582 * t
      for (const d of [-1, 1])
        one('Shutter' + (d > 0 ? 'R' : 'L') + 'Inner').position.x =
          d * (0.582 + site.suites.doors * t)
      one('Drawer').position.z = -1.115 + site.suites.drawer * t
      one('Scroll').scale.y = 1 - 0.87 * t
      one('Cover').position.y = 4.092 + 1.433 * 0.298 + t * 0.179
      one('Bell').rotation.z = -0.384 + 0.768 * t
      clear()
    }
  })
})
test('The rendered ball clears every joint and mount during its actual run', async () => {
  await ready()
  await withIsland((root) => {
    const one = (n) => root.getObjectByName(n)
    const rig = new Apparatus()
    try {
      const { v } = finish()
      rig.open(pack(v))
      for (let i = 0; i < 4; i++) one('Float' + i).position.y = level(i, v[i])
      const check = clearance(root, ['Ball', 'Gong', 'Stop'], { include })
      for (let j = 0; j < 1120; j++) {
        rig.tick()
        one('Ball').position.copy(rig.position)
        one('Ball').quaternion.copy(rig.chime.ball.rotation())
        one('Gong').rotation.z = rig.chime.angle
        one('Stop').position.z = site.mill.trackZ - rig.gate
        if (j % 3 === 0 || (rig.impact > 0 && rig.impact < 0.12)) check()
      }
      assert.ok(rig.completed)
    } finally {
      rig.dispose()
    }
  })
})
test('The floating family, citrus, fountain and bucket stay separate under repeated drags', async () => {
  await withIsland((root, island) => {
    const check = clearance(root, ['Bucket', 'Rocker', 'Capybara', 'Yuzu'], { include })
    const bucket = root.getObjectByName('Bucket')
    for (let i = 0; i <= 133; i++) {
      if (i % 15 === 7) island.hit('rocker', new Vector3())
      if (i % 17 === 0) island.hit('bucket', new Vector3())
      if (i % 19 === 2) island.hit('capybara', new Vector3())
      if (i % 21 === 0 || i % 21 === 10) {
        island.release()
        island.drag(
          {
            point: bucket.position.clone(),
            target: new Vector3(i % 21 === 0 ? 20 : -4, 1.875, i % 2 === 0 ? -11 : 22),
            key: 'bucket',
          },
          1,
          1,
        )
      }
      island.animate(i * 0.18, 0.18)
      check()
    }
  }, false)
})

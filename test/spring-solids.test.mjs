import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { withIsland } from '../art/porcelain-spring/assembly.mjs'
import { clearance } from './solids.mjs'
import { slots, steps } from '../src/levels/porcelain-spring/rules.ts'
import site from '../src/levels/porcelain-spring/layout.json' with { type: 'json' }

const include = (o) => o.userData.authored
test('Paper screens, lanterns, tea room and chimes clear their neighbours throughout their throws', async () => {
  await withIsland((root) => {
    const one = (n) => root.getObjectByName(n)
    const all = (n) => root.getObjectsByProperty('name', n)
    const joints = ['Byobu', 'Globe', 'ShutterLInner', 'ShutterRInner', 'Drawer', 'Cover', 'Scroll']
    joints.push('Bell', 'Capybara', 'Chime0', 'Chime1', 'Chime2', 'Chime3', 'Chime4')
    const screens = all('Byobu'),
      globes = all('Globe')
    assert.equal(screens.length, site.screens.rails.length)
    assert.equal(globes.length, site.lanterns.places.length)
    const clear = clearance(root, joints, { include })
    for (let k = 0; k <= 32; k++) {
      const t = k / 32
      for (let i = 0; i < 5; i++)
        one('Chime' + i).rotation.set(0.22 * (t * 2 - 1), 0, 0.034 * (i % 2 ? -1 : 1))
      // The two panels run past each other over the whole length of the rails.
      screens.forEach((panel, i) => {
        panel.position.x = ((i ? 1 - t : t) - 0.5) * (slots - 1) * site.screens.pitch
      })
      globes.forEach((globe, i) => (globe.rotation.y = (t + i / steps) * Math.PI * 2))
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

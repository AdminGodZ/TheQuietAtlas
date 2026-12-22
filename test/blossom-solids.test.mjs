import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { withIsland } from '../art/blossom-line/assembly.mjs'
import { clearance } from './solids.mjs'
import { Carriers, step } from '../src/levels/blossom-line/mechanics.ts'
import site from '../src/levels/blossom-line/layout.json' with { type: 'json' }

// Include the procedural fixtures that border the imported moving parts.
// Leaves, spray, soft shadows and the water surface are not solid.
const surroundings = [
  'Station landing',
  'Masonry viaduct',
  'Wooded banks',
  'Cab controls',
  'Worktop and stationery',
  'Baggage racks',
  'Catenary',
  'Service passage',
]
const solid = {
  include: (m) => m.userData.authored || surroundings.includes(m.parent?.name),
  // The pandas bend, so measure the pose they are in.
  deform: true,
}

test('Sliding doors, bells, desk, clock, bow and sign clear their guides and neighbours', async () => {
  await withIsland((root, island) => {
    const clear = clearance(
      root,
      [
        'Bell',
        'Chime',
        'SignalArm',
        'Bow',
        'SliderR',
        'SliderL',
        'Dial',
        'Rollsign',
        'Whistle',
        'Strap',
        'CashBox',
        'MinuteHand',
        'HourHand',
        'Napping',
        'Walking',
      ],
      solid,
    )
    clear()
    for (let j = 0; j < 3; j++) {
      for (const key of [
        'doors',
        'blind',
        'dial',
        'whistle',
        'drawer',
        'collector',
        'handle',
        'signal',
        'chime',
        'bell',
        'time',
        'phone',
        'ledger',
        'panda',
      ])
        island.hit(key, new Vector3())
      for (let i = 0; i < 67; i++) {
        island.animate((j * 67 + i) / 30, 1 / 30)
        clear()
      }
    }
  }, false)
})

test('The actual trays, hooks, wheels and cases stay separate at every load and in both directions', async () => {
  let progress
  await withIsland(
    (root, island) => {
      const clear = clearance(
        root,
        ['Wheel', 'Hoist', 'Hook', 'Carrier', 'Gangplank', 'LiftTray', 'Case0', 'Case1', 'Case2'],
        solid,
      )
      for (let start = 0; start < 8; start++) {
        for (let key = 0; key < 3; key++) {
          progress = undefined
          island.open('b' + start)
          island.hit('case-' + key, new Vector3())
          assert.equal(progress, start ^ (1 << key) || 0)
          // Sample from approach through travel, touchdown and withdrawal.
          for (let j = 0; j < 59; j++) {
            island.animate(j * 0.119, 0.119)
            clear()
          }
        }
      }
    },
    false,
    (state) => {
      if (progress === undefined) progress = Number(state[1] || 0)
    },
  )
})

test('The cub clears the carriage and landing throughout its walk', async () => {
  let complete = false
  await withIsland(
    (root, island) => {
      const clear = clearance(root, ['Walking', 'Gangplank', 'Carrier'], solid)
      for (let i = 0; i < 8; i++) {
        const model = new Carriers()
        model.reset(i)
        for (let j = 0; j < 120; j++) model.advance(step)
        if (!model.locked) continue
        island.open('b' + i)
        for (let j = 0; j < 244; j++) {
          island.animate(j / 60, 1 / 60)
          clear()
        }
      }
      assert.ok(complete)
    },
    false,
    (_, won) => (complete ||= won),
  )
})

test('Boat, posts and mill blades clear the compressed pier and banks even under large drag input', async () => {
  await withIsland((root, island) => {
    const clear = clearance(root, ['Ferry', 'Waterwheel'], solid)
    const hull = root.getObjectByName('Ferry')
    const axle = new Vector3().fromArray(site.axle.at)
    const pick = (key, point, target) => island.drag({ key, point, target, label: key }, 1, 1)
    for (let i = 0; i < 361; i++) {
      if (i % 24 === 0) {
        island.release()
        const which = i % 96
        if (which === 72)
          pick(
            'rotor',
            axle.clone().add(new Vector3(1.12, 0, 0)),
            axle.clone().add(new Vector3(0, 200, 0)),
          )
        else
          pick(
            'boat',
            hull.position.clone().add(new Vector3(0.764, 0.19, 0.193)),
            new Vector3(which === 24 ? -70 : 90, 0, which === 48 ? 90 : -42),
          )
      }
      island.animate(i / 12, 1 / 12)
      clear()
    }
    island.release()
  }, false)
})

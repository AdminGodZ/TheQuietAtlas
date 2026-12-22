import { coats } from '../../world/coats'
import { action } from '../../world/craft'
import type { Models } from '../../world/models'
import { Pivot } from '../../world/motion'
import site from './layout.json' with { type: 'json' }

export function bathers(parts: Models) {
  const coat = coats(parts)
  const guests = site.family.map(({ at, yaw, size }, i) => {
    const guest = action(parts.piece('Capybara'), 'capybara', 'Capybara')
    guest.position.fromArray(at)
    guest.rotation.y = yaw
    guest.scale.setScalar(size)
    const head = guest.getObjectByName('CapyHead')!
    coat.fur(guest, 22900, 0.031)
    coat.fur(head, 38600, 0.026)
    const pairs = ['L', 'R'].map((s, j) => {
      const ear = guest.getObjectByName('Ear' + s)!
      coat.fur(ear, 3100, 0.016)
      return {
        open: coat.eye(guest.getObjectByName('Iris' + s)!, j ? 1 : -1, 0.082, 0x8d4d2c, 0xab673c),
        ear,
        paw: guest.getObjectByName('Paw' + s)!,
      }
    })
    if (i !== 1) {
      const fruit = action(parts.piece('Yuzu', head), 'yuzu', 'Yuzu')
      fruit.position.set(0, 0.618, -0.053)
      fruit.rotation.y = i - 0.42
    }
    return {
      guest,
      head,
      pairs,
      size,
      yaw,
      phase: i * 2.33,
      joy: new Pivot(0, 4, 67, 0.151, -0.153),
    }
  })
  let awake = false
  return {
    notice(still: boolean) {
      awake = !awake
      for (const { joy } of guests) still ? joy.stop(awake ? -0.077 : 0) : joy.push(-1.991)
    },
    step(dt: number) {
      for (const { joy } of guests) joy.advance(dt)
    },
    reset() {
      awake = false
      guests.forEach((g) => g.joy.stop())
    },
    draw(t: number, still: boolean) {
      for (const { guest, size, head, phase, pairs, joy } of guests) {
        const blink = (t * 0.311 + phase * 0.713) % 1
        const breathe = 0.009 * Math.sin(2.44 * t + phase)
        guest.scale.y = size * (1 + breathe)
        head.position.y = 0.704 + breathe
        head.rotation.set(
          joy.angle + 0.034 * Math.sin(1.117 * t + phase),
          0.132 * Math.sin(0.616 * t + phase),
          0.037 * Math.sin(0.793 * t + phase),
        )
        pairs.forEach(({ open, ear, paw }, j) => {
          const slumber = !awake && phase === 0
          open(slumber ? 0 : still ? 1 : Math.max(0.042, Math.min(1, Math.abs(blink - 0.673) * 32)))
          const wave = Math.sin(2 * t + phase + 1.39 * j)
          ear.rotation.x = joy.angle * 2.367 + 0.142 * wave + 0.21 * wave ** 17
          paw.rotation.x = 1.137 * joy.angle + 0.045 * wave
        })
      }
    },
  }
}

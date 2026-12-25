import { Group } from 'three'
import { action, PI } from '../../world/craft'
import { lamp } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import site from './layout.json' with { type: 'json' }

const { sin } = Math
// The organ has no pump. Its lungs fill as the sea rises behind it.
export function bellows(visit: Visit, sound: Song) {
  const { parts, world } = visit
  const room = action(new Group(), 'bellows', 'Bellows room')
  room.position.fromArray(site.bellows.at)
  room.rotation.y = PI
  world.root.add(room)
  parts.piece('Blower', room)
  const lungs = [-1, 0, 1].map((i) => {
    const skin = action(parts.piece('LungSkin', room), 'lung', 'Bellows')
    const lid = action(parts.piece('LungLid', room), 'lung', 'Bellows')
    skin.position.set(3.55 * i, 0.45, 0.02)
    lid.position.set(3.55 * i, 0.45, 0.02)
    return { skin, lid }
  })
  const light = lamp(room, [0, 2.9, 3.2], 0xffbf7a, 15, 8.5)
  let squeeze = 0,
    speed = 0
  return {
    hit(key: string) {
      if (key !== 'lung') return false
      visit.move('bellows')
      speed -= 3.1
      if (world.still) squeeze = squeeze < -0.1 ? 0 : -0.3
      sound.play('horn')
      return true
    },
    puff() {
      speed -= 0.9
    },
    reset() {
      squeeze = speed = 0
    },
    tick(dt: number) {
      speed += (-34 * squeeze - 5.4 * speed) * dt
      squeeze += speed * dt
    },
    draw(t: number, share: number) {
      lungs.forEach(({ skin, lid }, i) => {
        const breath = world.still ? 0 : 0.035 * sin(1.15 * t + 1.9 * i)
        const high = Math.max(
          0.3,
          Math.min(1.36, 0.45 + 0.8 * share + breath + 0.55 * squeeze * (1 - 0.2 * i)),
        )
        skin.scale.y = high
        lid.position.y = 0.45 + high
      })
      light.intensity = visit.view === 'bellows' ? 17 : 12
    },
  }
}

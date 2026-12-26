import type * as T from 'three'
import type { Song } from '../../world/isles/sound'
import { clamp } from '../../world/motion'
import { sliders, still, type Extras, type Slider } from './folding'
import { press } from './paper'
import { soft, Spring } from './spring'
import { things, type Thing } from './rules'
import site from './layout.json'

const { sin, abs, PI, exp } = Math
export const isSlider = (id: string): id is Slider => id in site.sliders
// What a finger on a piece of card means.
const where: [start: string, id: Thing][] = [
  ['Gate', 'gate'],
  ['Door', 'gate'],
  ['Rows', 'houses'],
  ['Crown', 'houses'],
  ['Wheel', 'sun'],
  ['Mill', 'mill'],
  ['Awning', 'awnings'],
  ['Tower', 'tower'],
  ['Lantern', 'tower'],
  ['Roof', 'tower'],
  ['Gallery', 'tower'],
  ['Rail', 'tower'],
  ['Finial', 'tower'],
  ['Rock', 'tower'],
  ['Hull', 'ship'],
  ['Masts', 'ship'],
  ['Quay', 'ship'],
  ['Beacon', 'flame'],
  ['Flame', 'flame'],
  ['Crane', 'crane'],
  ['Wing', 'crane'],
  ['Tip', 'crane'],
  ['Pull', 'crane'],
  ['Cottage', 'cottage'],
  ['Tree', 'trees'],
]
export function touch(name: string): [id: Thing, label: string] | undefined {
  const id = isSlider(name) ? name : where.find(([start]) => name.startsWith(start))?.[1]
  return id && [id, things[id]]
}

export function workshop(audio: Song) {
  const extra: Extras = { ...still }
  const doors = new Spring(0, 26, 7),
    wheel = new Spring(0, 11, 3.6),
    awnings = new Spring(0, 90, 4.5),
    rock = new Spring(0, 16, 1.1),
    leaves = new Spring(0, 150, 5),
    pull = new Spring(0, 60, 12),
    glint = new Spring(0, 7, 3.2)
  const ships = Object.fromEntries(sliders.map((id) => [id, new Spring(0, 9, 5.4)])) as Record<Slider, Spring>
  let shut = 0,
    day = 0,
    spin = 0.28,
    beats = 0,
    flare = 0,
    clock = 0,
    ruffle = 0,
    grip = '',
    held = 0
  const back = new Map<Slider, number>()
  return {
    extra,
    // Turns the sky to its night half, for good.
    night(yes: boolean) {
      wheel.goal = yes ? PI : 0
      day = 0
    },
    flare() {
      flare = 1
    },
    // The little ships go home when the page starts to move.
    tidy() {
      for (const id of sliders) ships[id].goal = 0
      back.clear()
      doors.goal = pull.goal = beats = 0
      grip = ''
    },
    shiver(force: number) {
      awnings.v += 3.2 * force
      rock.v += 0.16 * force
      leaves.v += 14 * force
    },
    play(id: string): boolean {
      if (isSlider(id)) {
        const [near, far] = site.sliders[id] as [number, number]
        const s = ships[id]
        s.goal = abs(s.goal - far) < 0.05 ? near : far
        back.set(id, clock + 3.6)
        audio.play('boat')
      } else if (id === 'gate') {
        doors.goal = 1
        shut = clock + 3.2
        audio.play('wood')
      } else if (id === 'sun') {
        wheel.goal = wheel.goal > 1 ? 0 : PI
        day = wheel.goal ? clock + 4.6 : 0
        audio.play('gear')
      } else if (id === 'mill') {
        spin += 7.5
        audio.play('flap')
      } else if (id === 'awnings' || id === 'houses') {
        awnings.v += 5
        audio.play('cloth')
      } else if (id === 'ship') {
        rock.v += rock.x > 0 ? -0.42 : 0.42
        audio.play('boat')
      } else if (id === 'crane') {
        pull.goal = 0.32
        beats = 1.9
        audio.play('page')
        audio.play('flap')
      } else if (id === 'trees' || id === 'cottage') {
        leaves.v += 24
        audio.play(id === 'trees' ? 'leaf' : 'tap')
      } else if (id === 'tower') {
        glint.v += 9.5
        audio.play('glass', 330)
      } else if (id === 'ribbon') {
        ruffle = 1
        audio.play('cloth')
      } else return false
      return true
    },
    // Ships in their slits, the crane's tab, the wheel and the mill follow a finger.
    drag(id: string, from: T.Vector3, to: T.Vector3 | undefined, dx: number) {
      if (isSlider(id) || id === 'crane') {
        if (!to) return true
        const s = isSlider(id) ? ships[id] : pull
        const [near, far] = isSlider(id) ? (site.sliders[id] as [number, number]) : [0, 0.36]
        if (grip !== id) {
          grip = id
          held = s.x
          audio.play(isSlider(id) ? 'boat' : 'page')
        }
        s.goal = clamp(held + to.z - from.z, near, far)
        if (isSlider(id)) back.set(id, clock + 5)
        return true
      }
      if (id === 'sun') {
        wheel.x += dx * 0.008
        wheel.goal = wheel.x > PI / 2 ? PI : 0
        day = wheel.goal ? clock + 4.6 : 0
        return true
      }
      if (id === 'mill') {
        spin = clamp(spin + dx * 0.12, -14, 14)
        return true
      }
      return false
    },
    release() {
      if (grip === 'crane') pull.goal = 0
      grip = ''
    },
    rest(evening: boolean) {
      for (const s of [doors, awnings, rock, leaves, pull, glint, ...Object.values(ships)]) s.rest(0)
      wheel.rest(evening ? PI : 0)
      beats = flare = ruffle = shut = day = 0
      spin = 0.28
      grip = ''
      back.clear()
      press.ruffle.value = 0
      Object.assign(extra, still, { flame: extra.flame, wheel: wheel.x })
    },
    tick(dt: number) {
      clock += dt
      if (shut && clock > shut) {
        shut = 0
        doors.goal = 0
        audio.play('wood')
      }
      if (day && clock > day) {
        day = 0
        wheel.goal = 0
      }
      for (const [id, t] of back)
        if (clock > t) {
          ships[id].goal = 0
          back.delete(id)
        }
      for (const s of [doors, wheel, awnings, rock, leaves, pull, glint, ...Object.values(ships)]) s.step(dt)
      spin += (0.28 - spin) * (1 - exp(-0.7 * dt))
      flare *= exp(-1.6 * dt)
      ruffle = ruffle < 0.02 ? 0 : ruffle * exp(-0.9 * dt)
      press.ruffle.value = ruffle
      if (beats > 0) {
        beats -= dt
        // Each beat draws the tab a little.
        pull.goal = beats > 0.25 ? 0.17 + 0.17 * sin(clock * 13) : 0
      } else if (grip !== 'crane') pull.goal = 0
      const open = pull.x / 0.34
      // The outer half of a wing lags behind.
      extra.tip = 0.12 * open - clamp(0.3 * pull.v, -0.6, 0.6) + 0.02 * sin(1.4 * clock)
      extra.wing = 0.88 * open + 0.015 * sin(1.4 * clock + 0.6)
      extra.pull = pull.x
      extra.doors = clamp(doors.x, -0.2, 1.05)
      extra.wheel = wheel.x
      extra.mill += spin * dt
      extra.awnings = awnings.x + 0.03 * sin(1.7 * clock)
      extra.rock = clamp(rock.x + 0.012 * sin(0.9 * clock), -0.11, 0.11)
      extra.leaves = leaves.x + 0.1 * sin(1.2 * clock)
      for (const id of sliders) extra[id] = ships[id].x
      press.ember.value = 1 + 1.6 * flare + 0.12 * sin(11 * clock) + 0.08 * sin(23 * clock)
      return glint.x
    },
    // How the flame in its bowl stands, from nothing to its full size.
    burn(size: number) {
      extra.flame = Math.max(
        0.0001,
        size * (1 + 0.32 * soft(flare) + 0.03 * sin(9 * clock) + 0.02 * sin(23 * clock)),
      )
    },
  }
}

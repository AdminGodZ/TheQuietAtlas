import { PointLight } from 'three'
import type { Builder } from '../../game/types'
import { PI, sin, cos } from '../../world/craft'
import { firelight } from '../../world/materials'
import { garden, maple } from '../../world/garden'
import { bamboo, understory } from '../../world/understory'
import { fox } from './fox'
import { harbor, mooring } from './harbor'
import { house } from './house'
import { shoreline } from '../../world/weather'
import { pattern, posts, solved } from './rules'

const notes = [293.66, 369.99, 440, 493.88, 587.33, 739.99]

export const build: Builder = (world) => {
  const { root, sound, invalidate, ripple } = world
  const hut = house(root),
    dock = harbor(root)
  garden(root)
  const tree = maple(root),
    sleeper = fox(root),
    tie = mooring(root)
  shoreline(root)
  understory(root, false)
  bamboo(root, false)
  const windows = hut.shutters.map(() => false)
  const warm = new PointLight(0xff9d39, 1.5, 6)
  warm.position.set(0, 1.65, 2.6)
  root.add(warm)
  let bell = 0,
    knock = 0,
    wind = 0,
    spin = 0,
    wheel = 0,
    boat = 0,
    angle = 0,
    targetAngle = 0,
    offset = 0
  let lit = posts.map(() => false)
  let complete = false

  function setLanterns() {
    const state = lit.map(Number).join('')
    complete = solved(state)
    dock.lamps.forEach(({ pane }, i) => pane.emissive.set(lit[i] ? 0xff8717 : 0))
    return state
  }

  return {
    reflections: posts.filter((_, i) => pattern[i]) as [number, number, number],
    open(state) {
      sleeper.reset()
      windows.fill(false)
      spin = wheel = boat = offset = angle = targetAngle = wind = bell = knock = 0
      lit = posts.map((_, i) => state[i] === '1')
      setLanterns()
      hut.door.rotation.y = 0
      for (const lamp of dock.lamps) lamp.focus.visible = false
      for (const pair of hut.shutters)
        for (const shutter of pair) shutter.rotation.y = shutter.userData.side * 2.94
    },
    focus(key, visible) {
      if (key.startsWith('lamp-')) dock.lamps[Number(key.slice(5))]!.focus.visible = visible
    },
    hit(key, point) {
      if (key.startsWith('lamp-')) {
        if (complete) return
        const i = Number(key.slice(5))
        lit[i] = !lit[i]
        sound.note(notes[i]! * (lit[i] ? 1 : 0.5))
        const state = setLanterns()
        if (complete) {
          const chord = [293.66, 440, 587.33, 739.99]
          chord.forEach((hz, n) => sound.note(hz, 0.32 + n * 0.22))
        }
        world.checkpoint(state, complete)
        return
      }
      if (key.startsWith('shutter-')) {
        const i = Number(key.slice(8))
        windows[i] = !windows[i]
        sound.note(windows[i] ? 164.81 : 220)
        invalidate(true)
      }
      switch (key) {
        case 'boat':
          boat = world.still && boat ? 0 : 1
          ripple(point.x, point.z)
          sound.note(146.83)
          break
        case 'fox':
          sleeper.wake(world.still)
          invalidate(true)
          break
        case 'door':
          knock = world.still && knock ? 0 : 1
          sound.note(82.41)
          sound.note(110, 0.132)
          break
        case 'bell':
          bell = world.still && bell ? 0 : 1
          sound.note(880)
          sound.note(1318.51, 0.27)
          break
        case 'maple':
          world.shake()
          wind = 1
          sound.note(493.88)
          sound.note(659.25, 0.17)
          break
        case 'vane':
          targetAngle += PI * 0.67
          wind = 0.74
          sound.note(392)
          break
        case 'wheel':
          if (world.still) wheel += PI / 6
          spin += 2.4
          ripple(4.4, -0.4)
          sound.note(110)
          break
      }
    },
    drag({ key }, dx, dy) {
      if (key === 'boat') {
        offset = Math.min(2.24, Math.max(0, offset + dx * 0.012))
        boat = 0.56
      } else if (key === 'wheel') {
        wheel += (dx + dy) * 0.014
        spin = (dx + dy) * 0.12
      } else if (key === 'vane') {
        targetAngle += dx * 0.024
        wind = 0.65
      } else return false
      return true
    },
    animate(t, dt) {
      const { still } = world
      const ease = still ? 1 : 1 - Math.exp(-dt * 6.8)
      const move = (a: number, b: number) => a + (b - a) * ease
      angle = move(angle, targetAngle)
      dock.vane.rotation.y = angle
      dock.bell.rotation.z = still ? bell * 0.41 : (0.035 + bell * 0.91) * sin(t * 8.1)
      hut.knocker.rotation.x = -knock * (still ? 0.88 : Math.abs(sin(t * 14)) * 1.44)
      sleeper.step(t, dt, still)
      tree.rotation.z = 0.013 * wind * sin(t * 12)
      spin *= Math.exp(-dt * 1.19)
      const previousWheel = wheel
      wheel += spin * dt
      if (Math.floor(previousWheel * 4) !== Math.floor(wheel * 4)) ripple(4.36, -0.61)
      dock.wheel.rotation.x = wheel
      dock.gear(wheel)
      dock.skiff.position.set(
        6.28 + offset + 0.13 * sin(t * 0.78) + boat * 0.33,
        0.019 * sin(t * 1.94),
        1.82 + 0.064 * cos(t),
      )
      dock.skiff.rotation.set(
        0.024 * cos(1.96 * t),
        0.43 + 0.044 * sin(t * 0.65),
        (0.039 + boat * 0.19) * sin(2.61 * t),
      )
      tie(dock.skiff)
      bell *= Math.exp(-1.32 * dt)
      knock *= Math.exp(-2.76 * dt)
      wind *= Math.exp(-1.02 * dt)
      boat *= Math.exp(-0.93 * dt)
      const opening = complete ? -2.28 : 0
      if (Math.abs(opening - hut.door.rotation.y) > 0.003) invalidate(true)
      hut.door.rotation.y = move(hut.door.rotation.y, opening)
      warm.intensity = complete ? 9 : 1.28 + 0.146 * cos(t * 3.5)
      hut.shutters.forEach((pair, i) => {
        for (const shutter of pair) {
          const goal = shutter.userData.side * (windows[i] ? 0.02 : 2.94)
          if (Math.abs(shutter.rotation.y - goal) > 0.002) invalidate(true)
          shutter.rotation.y = move(shutter.rotation.y, goal)
        }
        hut.windows[i]!.flare.visible = !windows[i]
        hut.windows[i]!.flare.material.opacity = 0.78 + 0.098 * sin(i + t * 1.81)
      })
      for (const [i, l] of dock.lamps.entries()) {
        const flame = still ? 1 : 1 + 0.058 * sin(t * 7.6 + i * 9) + 0.072 * sin(t * 2.7 + i)
        firelight.value[i]!.set(posts[i]!, 0.93, 3.29, lit[i] ? flame : 0)
        l.pane.emissiveIntensity = lit[i] ? flame * 3.55 : 0
        l.aura.material.opacity = lit[i] ? flame * 1.08 : 0
        l.footlight.material.opacity = lit[i] ? 0.61 : 0
      }
    },
  }
}

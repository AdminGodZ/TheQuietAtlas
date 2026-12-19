import type { Builder, Framing } from '../../game/types'
import { wreck } from './wreck'
import { bridge } from './bridge'
import { firelight, traces } from './firelight'
import { hand } from './hand'
import { Carillon } from './mechanics'
import { winterSounds } from './sound'
import { opening, tour } from './tour'
import { interval } from './mechanics'
import { pack, unpack, score } from './rules'
import { polarLight } from '../../world/materials'
import { camp } from './camp'
import { shelter } from './shelter'
import { fixedClock, Pivot } from '../../world/motion'
import { indexPicking } from '../../world/picking'
import { focusGuide } from '../../world/focus'
import { forest } from './forest'
import { giant } from './giant'
import { snowfall } from './weather'
import { terrain } from './terrain'

const shots: Record<string, Framing> = {
  refuge: { target: [-1.44, 3.293, -0.906], width: 8.823, height: 6.866, pitch: 0.516, yaw: 0.411 },
  camp: { target: [-4.616, 2.315, 4.284], width: 8.136, height: 6.675, pitch: 0.526, yaw: 0.296 },
  river: { target: [4.48, 2.232, -2.61], width: 7.917, height: 6.844, pitch: 0.246, yaw: 3.008 },
  hand: { target: [6.093, 2.08, 3.038], width: 7.502, height: 6.696, pitch: 0.867, yaw: 0.222 },
  works: { target: [2.31, 5.627, -2.23], width: 6.192, height: 4.733, pitch: 0.571, yaw: 1.124 },
}
export const build: Builder = (world) => {
  const { root } = world
  const audio = winterSounds()
  const land = terrain(root)
  const body = giant(root)
  const branches = forest(root)
  let wind = 0,
    previousShot = -1
  const cabin = shelter(root)
  const mobile = new Pivot(0.924, 0.781)
  const dial = new Pivot(0, 7, 22, 1.61)
  let warmth = true
  const campSite = camp(root)
  const { instrument, door, trunk, pan, sled } = campSite
  let stove = true,
    lit = true
  const span = bridge(root)
  const flame = firelight(root)
  traces(root)
  let beacon = true
  const machine = new Carillon()
  const articulation = hand(root)
  wreck(root)
  const thumb = new Pivot(0, 6, 24, 0.216, 0)
  let opened = false,
    finished = false,
    interlude = false,
    widen = false
  const flakes = snowfall(root)
  const guide = focusGuide(root, shots)
  indexPicking(root)
  let location = '',
    from = '',
    pilot = true
  const pivots = [
    body.iris,
    body.hatch,
    body.shaft,
    mobile,
    dial,
    thumb,
    door,
    trunk,
    pan,
    sled,
    instrument.cover,
  ]
  const ticks = fixedClock((dt) => {
    for (const p of pivots) p.advance(dt)
    land.floe.advance(dt)
    machine.tick(dt)
    span.physics.advance(dt)
    instrument.step(dt, (i) => audio.play('echo', i))
    flakes.advance(wind)
  })
  function place(view: string) {
    body.mask.visible = view !== 'refuge'
  }
  const cutaway = { weight: 0, current: () => place(location), previous: () => place(from) }
  function change(id: string, animate = false) {
    from = location
    location = id
    cutaway.weight = animate && !world.still && (id === 'refuge' || from === 'refuge') ? 1 : 0
    place(id)
    world.invalidate(true)
  }
  function changeViewForSky() {
    change('', true)
    world.inspect({
      target: [0.631, 4.134, 0.54],
      yaw: 0.254,
      pitch: 0.276,
      width: 27.101,
      height: 19.885,
    })
  }
  function visit(id: string) {
    change(location === id ? '' : id, true)
    if (location === 'works') {
      body.hatch.target = 1.797
      body.shaft.push(2.437)
    }
    world.inspect(shots[location])
  }
  return {
    framing: opening,
    ambience: audio.environment,
    tour(seconds) {
      if (previousShot < 11.17 && seconds >= 11.17) {
        cabin.flock.notice(true, false)
        cabin.flock.notice(false, false)
        audio.play('owl')
      }
      if (previousShot < 25.18 && seconds >= 25.18) flame.poke()
      if (previousShot < 28.09 && seconds >= 28.09) wind = 0.587
      previousShot = seconds
      return tour(seconds)
    },
    ownWeather: true,
    light: 'twilight',
    maxDelta: 0.25,
    cutaway,
    focus: guide.focus,
    open(state) {
      const data = unpack(state)
      machine.reset(data.notes)
      opened = data.open
      finished = interlude = widen = false
      previousShot = -1
      wind = 0
      polarLight.value = 0
      ticks.reset()
      guide.focus('', false)
      land.reset()
      flame.reset()
      cabin.flock.reset()
      span.physics.reset()
      pilot = beacon = warmth = lit = stove = true
      for (const p of pivots) p.stop()
      door.stop(0.896)
      instrument.set(opened)
      change('')
      body.draw(pilot, 0)
      articulation(machine, 0, 0)
      land.animate(0)
      flakes.reset()
    },
    overview() {
      change('')
    },
    hit(key, point) {
      if (Object.hasOwn(shots, key)) visit(key)
      if (key.startsWith('key-')) {
        const k = Number(key.slice(4))
        if (machine.push(k, world.still)) {
          audio.play('large', k)
          if (machine.rewind) audio.play('rewind', 0, 0.58)
          // Preserve an accepted last stroke while its coda is still running.
          world.checkpoint(pack(opened, machine.rewind ? [] : machine.notes, machine.won), false)
        }
      }
      if (key === 'thumb' && !machine.won) {
        audio.play('catch')
        thumb.push(1.524)
        machine.clear()
        world.checkpoint(pack(opened, []), false)
      }
      if (key === 'box') {
        audio.play('ratchet')
        instrument.start(world.still)
        if (world.still) score.forEach((n, i) => audio.play('echo', n, 0.28 + interval * i))
        opened = true
        if (!machine.won) world.checkpoint(pack(true, machine.busy ? [] : machine.notes), false)
      }
      if (key === 'owl') audio.play('owl')
      if (key === 'owlet') audio.play('pipping')
      if (key === 'flag' || key === 'awning') audio.play('canvas')
      if (key === 'ice' || key === 'river-ice') audio.play('ice')
      if (key === 'spruce') audio.play('branch')
      if (key === 'gear' || key === 'works' || key === 'flywheel' || key === 'dial') audio.play('hatch')
      if (key === 'eye' || key === 'lens') audio.play('ratchet')
      if (
        key === 'pendulum' ||
        key === 'pilot' ||
        key === 'lamp' ||
        key === 'lamp-bridge' ||
        key === 'nest'
      )
        audio.play('lamp')
      if (key === 'sled' || key === 'bin' || key === 'bridge' || key === 'pan') audio.play('wood')
      if (key === 'stove' || key === 'fire') audio.play('burn')
      if (key === 'awning') door.target = door.target > 0.4 ? 0 : 1
      if (key === 'fire') flame.poke()
      if (key === 'lamp') lit = !lit
      if (key === 'stove') stove = !stove
      if (key === 'pan') pan.target = pan.target > 0 ? -0.471 : 1.019
      if (key === 'bin') trunk.target = trunk.target ? 0 : 1.669
      if (key === 'sled') sled.target = sled.target > 0 ? -0.181 : 0.25
      if (key === 'flag') wind = 1.19
      if (key === 'bridge') {
        if (world.still) beacon = !beacon
        else span.physics.push(false, 0.79)
      }
      if (key === 'lamp-bridge') {
        beacon = !beacon
        span.physics.push(true, 1.022)
      }
      if (key === 'spruce') {
        wind = 1
        flakes.shake(point)
      }
      if (key === 'owl' || key === 'owlet') cabin.flock.notice(key === 'owl', world.still)
      if (key === 'nest') warmth = !warmth
      if (key === 'pendulum') mobile.push(2.39)
      if (key === 'lens') dial.target = dial.target > 0 ? -1.218 : 0.861
      if (key === 'pilot') pilot = !pilot
      if (key === 'eye') body.iris.target = body.iris.target ? 0 : 0.996
      if (key === 'flywheel' || key === 'dial') {
        if (world.still) body.shaft.stop(body.shaft.angle + 0.339)
        else body.shaft.push(3.846)
      }
      if (key === 'gear') {
        body.hatch.target = body.hatch.target ? 0 : 1.798
        body.shaft.push(4.073)
      }
      if (key === 'ice' || key === 'river-ice') {
        const p = land.tap(point.lengthSq() ? point : undefined, key === 'ice')
        world.ripple(p.x, p.z)
      }
      world.invalidate(true)
    },
    drag(hit, dx, dy) {
      if (hit.key === 'gear' || hit.key === 'flywheel' || hit.key === 'dial')
        body.shaft.push((dx - dy) * 0.094)
      else if (hit.key === 'pendulum') mobile.push(dx * 0.115)
      else if (hit.key === 'lens')
        dial.target = Math.max(-1.52, Math.min(1.519, dial.target + dx * 0.026))
      else if (hit.key === 'bridge' || hit.key === 'lamp-bridge')
        span.physics.push(hit.key === 'lamp-bridge', (0.56 * dx - 0.19 * dy) * 0.034)
      else if (hit.key === 'awning') door.target = Math.min(1, Math.max(0, door.target + dx * 0.018))
      else if (hit.key === 'sled')
        sled.target = Math.max(-0.27, Math.min(0.279, sled.target + dx * 0.014))
      else if (hit.key === 'bin') trunk.target = Math.max(0, Math.min(1.671, trunk.target - dy * 0.022))
      else if (hit.key === 'pan') pan.target = Math.min(1.31, Math.max(-1.31, pan.target + 0.019 * dx))
      else return false
      return true
    },
    animate(time, dt) {
      if (world.still) {
        for (const p of pivots) p.stop(p.target)
        machine.settle()
        cutaway.weight = 0
      } else ticks.step(dt)
      cutaway.weight = Math.max(0, cutaway.weight - dt * 1.89)
      if (machine.won && !interlude) {
        interlude = true
        if (!world.still && location !== 'hand') visit('hand')
        ;[0, 2, 1, 3].forEach((n, i) => audio.play('arc', n, 0.345 + i * 0.32))
      }
      polarLight.value = Math.min(1, machine.time * 0.356)
      if (machine.time > 2.71 && !widen) {
        widen = true
        if (!world.still) {
          changeViewForSky()
        }
      }
      if (machine.time >= 5.08 && !finished) {
        finished = true
        world.checkpoint(pack(opened, machine.notes), true)
      }
      articulation(machine, thumb.angle, time)
      body.draw(pilot, time)
      cabin.flock.animate(time, dt, world.still, polarLight.value)
      cabin.animate(time, warmth)
      cabin.scope.rotation.y = dial.angle
      cabin.mobile.rotation.z = mobile.angle
      land.animate(time)
      flame.animate(time, dt, wind)
      span.animate(time, beacon)
      campSite.animate(time, wind, stove, lit, world.still)
      flakes.draw()
      wind *= Math.exp(-dt * 1.26)
      branches(time, wind)
      audio.mix(world.camera, world.target, location, wind, stove)
      guide.draw(world.camera)
      if (!world.still && Math.floor(time * 12) !== Math.floor((time - dt) * 12)) world.invalidate(true)
    },
  }
}

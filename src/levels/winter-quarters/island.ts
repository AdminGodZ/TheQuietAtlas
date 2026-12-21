import { fjord } from './night'
import { fetchModels } from './assets'
import dims from './layout.json' with { type: 'json' }
import { ready, position, vec } from '../../physics/world'
import { winterWorld, type Workings } from './workings'
import type { Builder, Framing } from '../../game/types'
import { wreck } from './wreck'
import { bridge, crossing } from './bridge'
import { firelight, traces } from './firelight'
import { hand } from './hand'
import { Carillon } from './mechanics'
import { winterSounds } from './sound'
import { opening, orbit, tour } from './tour'
import { interval } from './mechanics'
import { pack, unpack, observations } from './rules'
import { polarLight } from '../../world/materials'
import { camp } from './camp'
import { shelter } from './shelter'
import { fixedClock, Pivot } from '../../world/motion'
import { indexPicking } from '../../world/picking'
import { focusGuide } from '../../world/focus'
import { forest } from './forest'
import { giant } from './giant'
import { snowfall } from './weather'
import { height, terrain } from './terrain'
import { cameraClearance } from './camera'

const shots: Record<string, Framing> = {
  refuge: { target: [-1.44, 3.293, -0.906], width: 8.823, height: 6.866, pitch: 0.516, yaw: 0.411 },
  camp: { target: [-4.616, 2.315, 4.284], width: 8.136, height: 6.675, pitch: 0.526, yaw: 0.296 },
  river: { target: [4.48, 2.232, crossing], width: 7.917, height: 6.844, pitch: 0.246, yaw: 3.008 },
  hand: { target: [6.093, 2.08, 3.038], width: 7.502, height: 6.696, pitch: 0.867, yaw: 0.222 },
  record: { target: [-2.929, 2.971, 4.71], width: 4.117, height: 3.416, yaw: 0.311, pitch: 0.383 },
  chart: { target: [-3.077, 4.516, -3.569], width: 3.527, height: 2.659, yaw: 0.396, pitch: 0.119 },
  works: { target: [2.31, 5.627, -2.23], width: 6.192, height: 4.733, pitch: 0.571, yaw: 1.124 },
}
let preparation: Promise<Builder> | undefined
export function load() {
  return (preparation ??= Promise.all([fetchModels(), ready()])
    .then(([create]) => makeIsland(create))
    .catch((e) => {
      preparation = undefined
      throw e
    }))
}
export function makeIsland(create: Awaited<ReturnType<typeof fetchModels>>): Builder {
  return function* (world) {
    const parts = create(world.root)
    const { root } = world
    const audio = winterSounds()
    yield
    fjord(root)
    let sim: Workings
    yield
    const land = terrain(root)
    const guard = cameraClearance(height)
    yield
    const body = giant(parts)
    yield
    const branches = forest(root)
    let wind = 0,
      previousShot = -1
    // A common gust moves the branches, banner, flakes and stove smoke.
    function weather() {
      const t = sim.physics.time
      const ripple = 0.5 + 0.5 * Math.sin(t * 0.417 + 0.316 * Math.sin(t * 0.892))
      return wind + 0.46 * ripple ** 7
    }
    yield
    const cabin = shelter(root, parts)
    const mobile = new Pivot(0.924, 0.781)
    const dial = new Pivot(0, 7, 22, 1.61)
    let warmth = true
    yield
    const campSite = camp(root, parts)
    const { instrument, door, pan } = campSite
    let stove = true,
      lit = true
    yield
    const span = bridge(root)
    yield
    const flame = firelight(root)
    yield
    traces(root)
    let beacon = true
    const machine = new Carillon()
    yield
    const articulation = hand(parts)
    yield
    wreck(root)
    const thumb = new Pivot(0, 6, 24, 0.216, 0)
    let opened = false,
      finished = false,
      interlude = false,
      widen = false
    yield
    const flakes = snowfall(root, [flame.lamp, body.wick, span.bulb, campSite.bulb])
    yield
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
      pan,
      instrument.cover,
    ]
    const ticks = fixedClock((dt) => {
      for (const p of pivots) p.advance(dt)
      sim.advance()
      machine.tick(dt)
      span.physics.advance(dt)
      instrument.step(dt, (i) => audio.play('echo', i))
      flakes.advance(weather(), sim)
    })
    const inside = (id: string) => id === 'refuge' || id === 'chart'
    function place(view: string) {
      body.mask.visible = !inside(view)
    }
    const cutaway = { weight: 0, current: () => place(location), previous: () => place(from) }
    function change(id: string, animate = false) {
      from = location
      location = id
      cutaway.weight = animate && !world.still && inside(id) !== inside(from) ? 1 : 0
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
    let gripping: object | undefined
    let travel = 0
    const pullOrigin = vec()
    function press(i: number, dir: 1 | -1 = 1) {
      if (!machine.push(i, world.still, dir)) return
      audio.play('large', i)
      // Preserve a finished setting while its coda is playing.
      world.checkpoint(pack(opened, machine.settings, machine.won), false)
      world.invalidate(true)
    }
    return {
      framing: opening,
      constrainCamera(eye, pivot) {
        guard(eye, pivot, inside(location))
      },
      probe: [2.137, 3.941, 5.137],
      dispose() {
        sim?.dispose()
        parts.release()
      },
      ambience: audio.environment,
      waterSound() {
        audio.play('ice')
      },
      orbit,
      tour(seconds) {
        if (seconds < previousShot) previousShot = -1
        if (previousShot < 11.17 && seconds >= 11.17) {
          cabin.flock.notice(true, false)
          cabin.flock.notice(false, false)
          audio.play('owl')
        }
        if (previousShot < 25.18 && seconds >= 25.18) {
          flame.poke()
          audio.play('burn')
        }
        if (previousShot < 28.09 && seconds >= 28.09) wind = 0.587
        previousShot = seconds
        return tour(seconds)
      },
      ownWeather: true,
      light: 'twilight',
      maxDelta: 0.25,
      cutaway,
      focus(id, enabled) {
        guide.focus(id === 'ice' ? 'ice-0' : id, enabled)
      },
      open(state) {
        sim?.dispose()
        sim = winterWorld(world.lake)
        sim.physics.onImpact = ({ speed, a, b }) => {
          if (speed > 0.18 && (a.startsWith('ice-') || b.startsWith('ice-'))) audio.play('ice')
        }
        const data = unpack(state)
        machine.reset(data.settings)
        gripping = undefined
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
        instrument.draw(world.still)
        change('')
        body.draw(pilot, 0)
        articulation(machine, 0, 0)
        land.animate(sim)
        flakes.reset()
      },
      overview() {
        change('')
      },
      hit(key, point) {
        if (Object.hasOwn(shots, key)) visit(key)
        if (key === 'map') visit(location === 'chart' ? 'refuge' : 'chart')
        if (key.startsWith('key-')) press(Number(key.slice(4)))
        if (key === 'thumb' && !machine.won) {
          audio.play('catch')
          thumb.push(1.524)
          machine.clear()
          world.checkpoint(pack(opened, machine.settings), false)
        }
        if (key === 'lid' && opened && location === 'record') {
          audio.play('catch')
          opened = false
          instrument.close()
          if (!machine.won) world.checkpoint(pack(false, machine.settings), false)
        } else if (key === 'box' || key === 'lid') {
          audio.play('ratchet')
          instrument.start(world.still)
          if (world.still)
            observations.field.forEach(({ key }, i) => audio.play('echo', key, 0.28 + interval * i))
          if (location !== 'record') visit('record')
          opened = true
          if (!machine.won) world.checkpoint(pack(true, machine.settings), false)
        }
        if (key === 'owl') audio.play('owl')
        if (key === 'owlet') audio.play('pipping')
        if (key === 'flag' || key === 'awning') audio.play('canvas')
        if (key.startsWith('ice') || key === 'river-ice') audio.play('ice')
        if (key === 'spruce') audio.play('branch')
        if (key === 'gear' || key === 'works' || key === 'flywheel' || key === 'dial')
          audio.play('hatch')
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
        if (key === 'bin') sim.freight.open(sim.freight.angle ? 0 : dims.camp.trunkLimit)
        if (key === 'sled')
          sim.freight.slide(sim.freight.target > 0 ? -dims.camp.travel : dims.camp.travel)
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
        if (key.startsWith('ice') || key === 'river-ice') {
          const p = land.tap(
            sim,
            key === 'river-ice' ? -1 : key === 'ice' ? 0 : Number(key.slice(4)),
            point.lengthSq() ? point : undefined,
          )
          if (world.still) for (let j = 0; j < 27; j++) sim.advance()
          world.ripple(p.x, p.z)
        }
        world.invalidate(true)
      },
      release() {
        gripping = undefined
        travel = 0
        sim?.physics.release()
      },
      drag(hit, dx, dy) {
        if (hit.key.startsWith('ice-')) {
          const b = sim.ice.bodies[Number(hit.key.slice(4))]!
          if (gripping !== hit) {
            gripping = hit
            const center = position(b)
            pullOrigin.copy(center).lerp(hit.point, 0.53)
            pullOrigin.y = center.y
            sim.physics.take(b, pullOrigin, 4.313)
          }
          if (hit.target) sim.physics.move(pullOrigin.clone().add(hit.target).sub(hit.point))
          if (world.still) for (let j = 0; j < 13; j++) sim.advance()
          world.invalidate(true)
          return true
        }
        if (hit.key.startsWith('key-')) {
          if (gripping !== hit) {
            gripping = hit
            travel = 0
          }
          travel += Math.max(-96, Math.min(96, dx - 0.48 * dy))
          while (Math.abs(travel) >= 32) {
            const dir = travel > 0 ? 1 : -1
            press(Number(hit.key.slice(4)), dir)
            travel -= dir * 32
          }
          return true
        }
        if (hit.key === 'gear' || hit.key === 'flywheel' || hit.key === 'dial')
          body.shaft.push((dx - dy) * 0.094)
        else if (hit.key === 'pendulum') mobile.push(dx * 0.115)
        else if (hit.key === 'lens')
          dial.target = Math.max(-1.52, Math.min(1.519, dial.target + dx * 0.026))
        else if (hit.key === 'bridge' || hit.key === 'lamp-bridge')
          span.physics.push(hit.key === 'lamp-bridge', (0.56 * dx - 0.19 * dy) * 0.034)
        else if (hit.key === 'awning')
          door.target = Math.min(1, Math.max(0, door.target + dx * 0.018))
        else if (hit.key === 'sled') {
          if (gripping !== hit) {
            gripping = hit
            travel = sim.freight.target
          }
          if (hit.target)
            sim.freight.slide(travel + hit.target.clone().sub(hit.point).dot(sim.freight.axis))
          else sim.freight.slide(sim.freight.target + dx * 0.014)
        } else if (hit.key === 'bin') sim.freight.open(sim.freight.angle - dy * 0.022)
        else if (hit.key === 'pan')
          pan.target = Math.min(1.31, Math.max(-1.31, pan.target + 0.019 * dx))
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
          world.checkpoint(pack(opened, machine.settings), true)
        }
        articulation(machine, thumb.angle, time)
        body.draw(pilot, time)
        cabin.flock.animate(time, dt, world.still, polarLight.value)
        cabin.animate(time, warmth)
        cabin.scope.rotation.y = dial.angle
        cabin.mobile.rotation.z = mobile.angle
        land.animate(sim)
        const gust = weather()
        flame.animate(time, dt, gust)
        span.animate(time, beacon)
        campSite.animate(time, gust, stove, lit, world.still, sim.freight)
        flakes.draw(body.mask.visible, world.camera.distanceTo(world.target))
        wind *= Math.exp(-dt * 1.26)
        branches(time, gust)
        audio.mix(world.camera, world.target, location, gust, stove)
        guide.draw(world.camera)
        if (!world.still && Math.floor(time * 12) !== Math.floor((time - dt) * 12))
          world.invalidate(true)
      },
    }
  }
}

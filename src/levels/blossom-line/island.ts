import type { Vector3 } from 'three'
import type { Builder, Framing } from '../../game/types'
import { firelight } from '../../world/materials'
import { PI, sin, cos } from '../../world/craft'
import { Carriers, Pivot, fixedClock, step } from './mechanics'
import { rigging } from './rigging'
import { orchard, wildflowers } from './orchard'
import { undergrowth } from './undergrowth'
import { overhead } from './line'
import { spring } from './spring'
import { stream } from './stream'
import { indexPicking } from '../../world/picking'
import { focusGuide } from '../../world/focus'
import { soundField } from './sound'
import { spillway } from './spillway'
import { carriage } from './carriage'
import { station, furniture } from './station'
import { viaduct } from './viaduct'
import { eastWing } from './design'
import { butterflies } from './butterflies'
import { family } from './pandas'
import { opening, tour } from './tour'
import { pack, unpack } from './rules'

const shots: Record<string, Framing> = {
  tram: { target: [-2.39, 5.18, -0.22], width: 10.43, height: 6.74, pitch: 0.851, yaw: 0.23 },
  station: { target: [5.78, 4.97, -3.13], width: 6.644, height: 5.28, pitch: 0.908, yaw: 0.302 },
  passage: { target: [-0.76, 1.852, 0.066], width: 6.52, height: 5.013, pitch: 0.029, yaw: 0.061 },
  platform: {
    target: [4.294 + eastWing, 3.359, 3.23],
    width: 8.793,
    height: 8.414,
    pitch: 0.22,
    yaw: 0.037,
  },
}

export const build: Builder = (world) => {
  const { root, sound } = world
  const audio = soundField()
  const bridge = viaduct(root)
  const tram = carriage(root)
  const house = station(root),
    props = furniture(root)
  const water = stream(root),
    lift = rigging(root),
    model = new Carriers()
  const wire = overhead(root)
  const outlet = spillway(root)
  const trees = orchard(root)
  const garden = undergrowth(root)
  wildflowers(root, tram.roof, house.roof)
  const animals = family(root, tram.roof)
  const fauna = butterflies(root)
  const petals = spring(root)
  const guide = focusGuide(root, shots)
  indexPicking(root)
  const hinge = new Pivot(0, 13, 75, 1, 0)
  const board = new Pivot(0, 13, 88, (2 * PI) / 3, 0)
  const dial = new Pivot(0, 5.5, 31, 2.63, 0)
  const leaf = new Pivot(0, 10, 38, PI, 0)
  const collector = new Pivot(0, 11, 52, 0.488, 0)
  const arm = new Pivot(0, 7, 50, 1.08, 0)
  const handle = new Pivot(0.33, 1.03)
  const windbell = new Pivot(0.438, 0.85)
  const departure = new Pivot(0.267, 1.8)
  const desk = new Pivot(0, 7, 44, 1.08)
  const drawer = new Pivot(0, 8, 32, 0.48, 0)
  const flap = new Pivot(0, 9, 35, PI * 0.5, 0)
  const pendulums = [
    dial,
    leaf,
    collector,
    board,
    hinge,
    arm,
    handle,
    windbell,
    departure,
    desk,
    drawer,
    flap,
    outlet.valve,
  ]
  let location = '',
    headlights = true,
    light = true,
    finished = false
  let wind = 0,
    clock = 0,
    elapsed = 0,
    arrival = 0
  let requested = 0
  let buttonTravel = 0
  let wildlifeTime = 0,
    lastShot = -1
  let lastGesture: object | undefined

  let previous = '',
    blend = 0
  function arrange(id: string) {
    garden.visible = id !== 'tram'
    wire.visible = id !== 'tram' && id !== 'station'
    tram.roof.visible = id !== 'tram'
    house.roof.visible = house.dial.visible = id !== 'station'
    const frontOfStation = world.camera.z >= -3.13
    house.front.visible = id !== 'station' || !frontOfStation
    house.back.visible = id !== 'station' || frontOfStation
    const sideView = world.camera.x - 5.78
    const threshold = Math.abs(world.camera.z + 3.13) * 0.865
    house.sides[0]!.visible = id !== 'station' || sideView >= -threshold
    house.sides[1]!.visible = id !== 'station' || sideView <= threshold
    const frontOfTram = world.camera.z > trackZ
    tram.walls[0]!.visible = id !== 'tram' || frontOfTram
    tram.walls[1]!.visible = id !== 'tram' || !frontOfTram
    const relativeX = world.camera.x + 2.39
    for (const [i, cab] of tram.cabs.entries()) {
      cab.root.visible = id !== 'tram' || Math.abs(relativeX) < 4.5 || relativeX * (i === 0 ? -1 : 1) < 0
    }
    trees.east.root.visible = id !== 'station'
    trees.old.root.visible = trees.west.root.visible = id !== 'tram'
  }
  const cutaway = { weight: 0, previous: () => arrange(previous), current: () => arrange(location) }
  function changeView(id: string, animate = false) {
    previous = location
    location = id
    const opened = (s: string) => s === 'station' || s === 'tram'
    blend = animate && !world.still && (opened(previous) || opened(id)) ? 1 : 0
    cutaway.weight = blend
    arrange(location)
    if (!animate || opened(previous) || opened(id)) petals.rebake(!animate)
    world.invalidate(true)
  }
  function visit(id: string) {
    changeView(location === id ? '' : id, true)
    world.inspect(shots[location])
  }
  function flags() {
    for (const { lens, flare } of tram.cabs) {
      lens.color.set(headlights ? 0xffba51 : 0x483427).multiplyScalar(headlights ? 3.38 : 1)
      flare.visible = headlights
    }
    bridge.glow.visible = light
    bridge.paper.color.setScalar(light ? 1 : 0.037)
    bridge.bulb.intensity = light ? 1.98 : 0
    props.lamp.color.set(arm.target > 0 ? 0x6dff85 : 0xff3611).multiplyScalar(1.72)
  }
  function ring(gong = false) {
    if (!gong) departure.push(4.2)
    audio.play(gong ? 'gong' : 'bell')
  }
  function transfer() {
    if (model.locked || model.held || requested === model.mask) return
    const delta = requested ^ model.mask
    model.transfer(Math.log2(delta & -delta))
    audio.play('switch')
  }
  function moveCase(i: number) {
    if (model.locked || finished) return
    requested ^= 1 << i
    transfer()
    world.checkpoint(requested ? pack(requested) : '', false)
  }
  function progress(dt: number) {
    const wasLocked = model.locked
    transfer()
    model.advance(dt)
    if (model.impact) {
      audio.play('contact')
      handle.push(0.24)
    }
    if (!wasLocked && model.locked) {
      flap.target = PI * 0.5
      arm.target = 0.86
      flags()
      audio.play('latch')
      if (!world.still) {
        changeView('arrival', true)
        world.inspect({
          target: [3.974, 4.159, 2.941],
          width: 5.006,
          height: 3.673,
          pitch: 0.362,
          yaw: -0.328,
        })
      }
    }
    if (model.locked && !finished) {
      arrival += dt
      if (arrival >= 3.46) {
        finished = true
        hinge.target = 1
        headlights = true
        flags()
        ring()
        world.shake()
        world.checkpoint(pack(model.mask, true), true)
        ;[392, 493.88, 587.33, 783.99].forEach((note, i) => sound.note(note, 0.16 + 0.19 * i))
      }
    }
    for (const p of pendulums) p.advance(dt)
    outlet.emit()
    if (dial.angle > 2.32) dial.target = 0
    wind *= Math.exp(-dt * 0.986)

    buttonTravel *= Math.exp(-dt * 3)
    clock += dt
    elapsed += dt
  }
  const physics = fixedClock((dt) => {
    progress(dt)
    petals.advance(elapsed, wind)
  })
  function settle() {
    if (!world.still) return
    for (let j = 0; j < 4800; j++) {
      if (requested === model.mask && model.atRest && (!model.locked || finished)) break
      progress(step)
    }
    for (const p of pendulums) p.stop(p.target)
  }
  function interact(id: string, point?: Vector3) {
    if (Object.hasOwn(shots, id)) visit(id)
    else if (id.startsWith('case-')) moveCase(Number(id.slice(5)))
    else
      switch (id) {
        case 'stream':
          if (point) water.splash(point)
          sound.note(587.33)
          break
        case 'light':
          headlights = !headlights
          flags()
          audio.play('switch')
          break
        case 'whistle':
          ring(true)
          handle.push(1.9)
          buttonTravel = 0.91
          break
        case 'blind':
          board.target = board.target ? 0 : board.limit
          audio.play('wood')
          break
        case 'signal':
          arm.target = arm.target > 0 ? 0 : 0.86
          flags()
          sound.note(130.81)
          break
        case 'valve':
          outlet.turn()
          audio.play('switch')
          break
        case 'lamp':
          light = !light
          flags()
          audio.play('switch')
          break
        case 'bell':
          ring()
          animals.guardian.notice(world.still)
          break
        case 'panda':
          animals.adult.notice(world.still)
          animals.guardian.notice(world.still)
          sound.note(987.77)
          break
        case 'cub':
          animals.cub.notice(world.still)
          animals.guardian.notice(world.still)
          sound.note(1046.5)
          sound.note(1244.51, 0.175)
          break
        case 'tree':
          petals.gust()
          wind = 1
          windbell.push(1.74)
          world.shake()
          sound.note(1174.66)
          break
        case 'phone':
          dial.target = dial.target ? 0 : dial.limit
          audio.play('phone')
          break
        case 'collector':
          collector.target = collector.target ? 0 : collector.limit
          audio.play('latch')
          break
        case 'ledger':
          leaf.target = leaf.target ? 0 : leaf.limit
          audio.play('wood')
          break
        case 'time':
          clock += 60 * 5
          sound.note(659.26)
          break
        case 'drawer':
          drawer.target = drawer.target > 0.01 ? 0 : 0.478
          audio.play('wood')
          break
        case 'gate':
        case 'flywheel':
          if (!model.locked && !model.held)
            model.velocity = Math.max(
              -1.1,
              Math.min(1.1, model.velocity + (model.q < 1.43 ? 0.551 : -0.551)),
            )
          sound.note(138.59)
          break
        case 'dial':
          desk.target = desk.target > 0 ? -0.882 : 0.882
          handle.push(1.32)
          sound.note(220)
          break
        case 'doors':
          hinge.target = 1 - hinge.target
          audio.play('latch')
          break
        case 'chime':
          windbell.push(3.73)
          audio.play('chime')
          break
        case 'handle':
          handle.push(4.22)
          sound.note(369.99)
          break
      }
    settle()
    world.invalidate(true)
  }
  return {
    framing: opening,
    cutaway,
    tour(seconds) {
      if (lastShot < 0 || seconds < lastShot) wildlifeTime = seconds
      if (lastShot < 6.2 && seconds >= 6.2) {
        petals.gust()
        wind = 0.586
      }
      lastShot = seconds
      return tour(seconds)
    },
    ambience: audio.environment,
    light: 'afternoon',
    maxDelta: 0.25,
    ownWeather: true,
    open(state) {
      requested = unpack(state)
      model.reset(requested)
      physics.reset()
      for (const p of pendulums) p.stop()
      finished = false
      light = headlights = true
      lastShot = -1
      wildlifeTime = wind = arrival = elapsed = buttonTravel = 0
      clock = 10 * 3600 + 8 * 60
      lastGesture = undefined
      guide.focus('', false)
      animals.clear()
      outlet.reset()
      flags()
      changeView('')
      settle()
    },
    overview() {
      changeView('')
    },
    hit: interact,
    focus: guide.focus,
    drag(hit, dx, dy) {
      const key = hit.key
      if (key.startsWith('case-')) {
        if (lastGesture !== hit) {
          lastGesture = hit
          interact(key)
        }
      } else if (key === 'handle') handle.push((dx + dy) * 0.136)
      else if (key === 'bell') departure.push(dx * 0.134)
      else if (key === 'chime') windbell.push(dx * 0.113)
      else if (key === 'valve') outlet.turn(dx - dy > 0)
      else if (key === 'time') clock += dx * 51
      else if (key === 'doors') hinge.target = Math.max(0, Math.min(1, hinge.target + dx * 0.018))
      else if (key === 'collector')
        collector.target = Math.max(0, Math.min(collector.limit, collector.target + 0.007 * dy))
      else if (key === 'phone') dial.target = Math.max(0, Math.min(dial.limit, dial.target + 0.041 * dx))
      else if (key === 'drawer') drawer.target = Math.max(0, Math.min(0.48, drawer.target + dy * 0.014))
      else if (key === 'dial') desk.target = Math.max(-1, Math.min(1, desk.target + dx * 0.017))
      else if (key === 'signal') {
        arm.target = Math.min(1.06, Math.max(0, arm.target - dy * 0.02))
        flags()
      } else if (key === 'flywheel' && !model.held && !model.locked) {
        model.velocity = Math.max(-1.1, Math.min(1.1, model.velocity + 0.023 * (dx - dy)))
      } else return false
      settle()
      world.invalidate(true)
      return true
    },
    animate(time, dt) {
      if (world.still) settle()
      else physics.step(dt)
      if (blend > 0) {
        blend = world.still ? 0 : Math.max(0, blend - dt / 0.594)
        cutaway.weight = blend * blend * (3 - 2 * blend)
      }
      if (location === 'tram' || location === 'station') arrange(location)
      lift.draw(model, flap.angle, requested)
      wildlifeTime += dt
      const interest = fauna(wildlifeTime, world.still, location === 'tram')
      animals.step(time, dt, world.still, model.carHeight, arrival, interest)
      petals.draw(time)
      water.draw(time)
      outlet.animate(time, world.still)
      audio.listen(
        world.camera,
        world.target,
        location === 'station' || location === 'tram',
        wind,
        outlet.valve.angle,
        model.held ? 0.76 : model.velocity,
      )
      trees.step(time, wind)
      for (const [i, strap] of tram.loops.entries()) {
        strap.rotation.z =
          handle.angle * (0.8 + 0.18 * cos(i * 2)) + 0.015 * wind * sin(time * 5 + i * 0.5)
      }
      for (const { sign } of tram.cabs) sign.rotation.x = board.angle
      for (const panel of tram.doors) {
        panel.position.x =
          panel.userData.sign * (0.261 + 0.464 * Math.max(0, (hinge.angle - 0.135) / 0.865))
        panel.position.z = Math.min(0.153, hinge.angle * 1.14)
      }
      house.leaf.rotation.z = leaf.angle
      house.phone.rotation.y = -dial.angle
      tram.collector.rotation.z = -collector.angle
      tram.gong.position.y = 1.55 - 0.085 * buttonTravel
      house.minute.rotation.z = (-clock * Math.PI) / 1800
      house.hour.rotation.z = (-clock * Math.PI) / 21600
      house.drawer.position.z = 0.855 + drawer.angle
      tram.throttle.rotation.y = desk.angle
      props.pendulum.rotation.z = windbell.angle + 0.024 * sin(time * 1.191)
      props.chime.rotation.z = departure.angle
      props.arm.rotation.z = -arm.angle
      for (const [i, l] of tram.lamps.entries()) {
        l.intensity =
          (headlights ? 2.73 : 0.082) * (1 + 0.065 * sin(time * 4 + i)) * (1 - collector.angle)
      }
      for (const end of tram.cabs) end.flare.material.opacity = 1.09 + 0.13 * sin(time * 3.329)
      firelight.value[0]!.set(1.954, 4.7, -0.22, headlights ? 0.79 : 0)
      firelight.value[1]!.set(-6.773, 4.7, -0.22, headlights ? 0.58 : 0)
      firelight.value[2]!.set(4.39, 5.54, -1.17, 0.759)
      firelight.value[3]!.set(7.15, 5.54, -1.17, 0.759)
      firelight.value[4]!.set(-1.543, 2.26, 0.91, light ? 0.89 : 0)
      firelight.value[5]!.set(4.319, 3.98, 1.421, 0.23)
      const moving =
        model.held ||
        Math.abs(model.velocity) > 0.002 ||
        (model.locked && !finished) ||
        pendulums.some((p) => Math.abs(p.velocity) > 0.025)
      guide.draw(world.camera)
      const cadence = moving ? 24 : 8
      if (!world.still && Math.floor(elapsed * cadence) !== Math.floor((elapsed - dt) * cadence))
        world.invalidate(true)
    },
  }
}
const trackZ = -0.22

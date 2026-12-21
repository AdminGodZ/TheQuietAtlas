import * as T from 'three'
import type { Builder } from '../../game/types'
import { sin, cos } from '../../world/craft'
import { firelight } from '../../world/materials'
import { fixedClock, step, clamp } from '../../world/motion'
import { terrace } from './garden'
import { crown } from './maple'
import { bamboo } from '../../world/understory'
import { SurfaceField } from '../../world/surface'
import { roofGarden } from './eaves'
import { breeze, leafFall } from './leaves'
import { lilies, millSpray, pollen } from './currents'
import { ready, position, rotation, xAxis, yAxis, zAxis } from '../../physics/world'
import { indexPicking } from '../../world/picking'
import { focusGuide } from '../../world/focus'
import { fetchModels } from './assets'
import { lightByVertex } from './finishes'
import { harborWorld, boatPull, angle, type Harbor } from './simulation'
import { workshop } from './workshop'
import { harbor } from './harbor'
import { house } from './house'
import { lakeside } from './sound'
import { fox } from './fox'
import { pattern, posts, solved } from './rules'
import { valley } from './valley'
import { cameraClearance } from './camera'
import { opening, shots, tour, orbit, orbitDuration } from './tour'

const notes = [293.66, 369.99, 440, 493.88, 587.33, 739.99]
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
    const { root, sound, invalidate, ripple } = world
    const shore = lakeside(world)
    const parts = create(root)
    yield
    valley(root)
    yield
    const room = workshop(parts, root)
    let tea = 0
    yield
    const hut = house(parts),
      dock = harbor(root, parts)
    yield
    terrace(root, world.software)
    yield
    const tree = crown(parts, world.software)
    yield
    const sleeper = fox(parts, world.software)
    yield
    bamboo(root, false)
    yield
    roofGarden(hut.roof, dock.pier, world.software)
    yield
    const field = new SurfaceField(512)
    const solids = new Set<T.Material>()
    root.traverse((o) => {
      if (o instanceof T.Mesh && o.material.isMeshStandardMaterial) solids.add(o.material)
    })
    // Moving bodies use live Rapier queries. Never bake the skiff's
    // starting pose into the static field or leaves would land in empty air.
    field.bake(root, [...solids], (mesh) => {
      for (let item: T.Object3D | null = mesh; item; item = item.parent) {
        if (item === tree.twigs) return false
        const key = item.userData.action
        if (key && /^(boat|buoy|wheel|vane|bell|float-|shutter-)/.test(key)) return false
      }
      return true
    })
    yield
    const pads = lilies(root, world.lake, field)
    yield
    const leaves = leafFall(root, tree.sites, field, world.lake)
    yield
    const spray = millSpray(root, world.lake)
    const sparks = pollen(root, field)
    const windows = hut.shutters.map(() => false)
    const warm = new T.PointLight(0xff9d39, 1.5, 6)
    warm.position.set(0, 1.65, 2.6)
    root.add(warm)
    const pools = [-2.282, 2.282].map((x) => {
      const light = new T.PointLight(0xff9c43, 1.51, 3.805)
      light.position.set(x, 1.693, 2.484)
      root.add(light)
      return light
    })
    yield
    const guide = focusGuide(root, shots)
    const guard = cameraClearance()
    if (world.software) lightByVertex(root)
    indexPicking(root)

    let sim: Harbor
    let lit = posts.map(() => false),
      complete = false,
      wind = 0,
      location = ''

    const fixed = fixedClock((dt) => {
      sim.step(wind)
      leaves.advance(sim, wind + breeze(sim.physics.time))
      spray.advance(sim)
      wind *= Math.exp(-1.13 * dt)
    })
    function settle(duration = 0.522) {
      if (!world.still) return
      for (let t = 0; t < duration; t += step) sim.step(wind)
    }
    function setLanterns() {
      const state = lit.map(Number).join('')
      complete = solved(state)

      sim.unlock(complete)
      if (complete) settle(2.15)
      return state
    }
    let filmAt = -1
    let previous = ''
    function show(view: string) {
      const inside = view === 'house'
      const east = world.camera.x > 1.663,
        west = world.camera.x < -1.663
      const front = world.camera.z >= 0
      hut.roof.visible =
        sleeper.root.visible =
        dock.vane.visible =
        dock.mast.visible =
        dock.bracket.visible =
        dock.bell.visible =
        tree.root.visible =
          !inside
      hut.walls[0]!.visible = hut.door.visible = !inside || !front
      hut.walls[1]!.visible = dock.mount.visible = dock.wheel.visible = !inside || !east
      // The paper panes and the closed door occlude the furniture from
      // both the player's eye and the reflection camera. Physics stays live.
      room.contents.visible = inside || complete
      const rear = !inside || front
      hut.walls[2]!.visible = dock.clock.visible = room.alcove.visible = rear
      room.almanac.visible = rear && !complete
      sparks.visible = leaves.mesh.visible = !inside
      hut.walls[3]!.visible = !inside || !west
      hut.shrine.visible = complete
    }
    const cutaway = { weight: 0, previous: () => show(previous), current: () => show(location) }
    function overview() {
      cutaway.weight = 0
      location = ''
      show(location)
    }
    function moveTo(id: string) {
      previous = location
      location = location === id ? '' : id
      cutaway.weight = world.still ? 0 : location === 'house' || previous === 'house' ? 1 : 0
      show(location)
      world.inspect(shots[location])
    }
    let pointer: object | undefined
    const origin = new T.Vector3()
    let stroke = 0
    const bearing = (point: T.Vector3) => Math.atan2(point.x - origin.x, point.z - origin.z)
    const release = () => {
      sim?.physics.release()
      pointer = undefined
    }
    return {
      ambience: shore.ambience,
      backgroundLevel: 0.48,
      waterSound: (point) => shore.cue('water', point),
      ownWeather: true,
      framing: opening,
      probe: [2.86, 2.851, 4.56],
      light: 'autumn',
      maxDelta: world.software ? 0.973 : 0.25,
      orbit(seconds) {
        if (seconds < filmAt) filmAt = -1
        // The fox stirs every third pass. No puzzle or player input is scripted.
        const at = 3.043 + Math.floor(seconds / (3 * orbitDuration)) * 3 * orbitDuration
        if (filmAt < at && seconds >= at) sleeper.wake(false)
        filmAt = seconds
        return orbit(seconds)
      },
      tour(seconds) {
        if (seconds < filmAt) filmAt = -1
        const crossed = (at: number) => filmAt < at && seconds >= at
        if (crossed(4.261)) {
          wind = 0.924
          leaves.release()
          shore.cue('rustle', { x: -5.61, z: 0.4 }, 0.877)
        }
        if (crossed(6.513)) {
          sim.nudge('bell', 0.858)
          shore.cue('bell', sim.bell.translation(), 0.747)
        }
        if (crossed(15.673)) {
          sleeper.wake(false)
          shore.cue('rustle', sleeper.root.position, 0.376)
        }
        if (crossed(20.131)) {
          sim.nudge('vane', 0.631)
          wind = 0.443
        }
        if (crossed(23.731) || crossed(25.336)) {
          sim.nudge('wheel', 0.954)
          shore.cue('creak', sim.rotor.translation(), 0.58)
        }
        if (crossed(29.413)) {
          sim.nudge('boat')
          shore.cue('water', sim.boat.translation(), 0.677)
          ripple(6.811, 2.17)
        }
        if (crossed(31.029)) sim.nudge('buoy')
        filmAt = seconds
        return tour(seconds)
      },
      overview,
      cutaway,
      constrainCamera(eye, pivot) {
        guard(eye, pivot, location === 'house', dock.skiff.position)
      },
      reflections: posts.filter((_, i) => pattern[i]) as [number, number, number],
      open(state) {
        sim?.dispose()
        sim = harborWorld(world.lake)
        sim.physics.onImpact = (hit) => {
          if (sim.physics.time > 0.09) shore.contact(hit)
        }
        release()
        fixed.reset()
        tea = 0
        wind = 0
        filmAt = -1
        location = ''
        guide.focus('', false)
        sleeper.reset()
        windows.fill(false)
        lit = posts.map((_, i) => state[i] === '1')
        setLanterns()
        spray.reset()
        leaves.reset()
        overview()
        for (const lamp of dock.lamps) lamp.focus.visible = false
      },
      dispose() {
        sim?.dispose()
        tree.dispose()
        sleeper.dispose()
        parts.release()
      },
      focus(key, visible) {
        if (key.startsWith('lamp-')) dock.lamps[Number(key.slice(5))]!.focus.visible = visible
        else {
          // Keyboard focus can locate an object before opening the cutaway.
          const wasVisible = room.contents.visible
          room.contents.visible = true
          guide.focus(key, visible)
          room.contents.visible = wasVisible
        }
      },
      hit(key, point) {
        if (Object.hasOwn(shots, key)) {
          moveTo(key)
          return
        }
        if (key.startsWith('lamp-')) {
          if (complete) return
          const i = Number(key.slice(5))
          lit[i] = !lit[i]
          sound.note(notes[i]! * (lit[i] ? 1 : 0.5))
          const state = setLanterns()
          if (complete) [293.66, 440, 587.33, 739.99].forEach((hz, k) => sound.note(hz, 0.32 + k * 0.22))
          world.checkpoint(state, complete)
          return
        }
        if (key.startsWith('shutter-')) {
          const i = Number(key.slice(8))
          windows[i] = !windows[i]
          sim.shutter(i, windows[i]!)
          settle(1.58)
          shore.cue('creak', sim.shutters[i]![0]!.body.translation(), 0.72)
        }
        if (key.startsWith('bob-')) {
          sim.nudge(key)
          settle(0.338)
        }
        if (key === 'tea') {
          tea = tea > 0.5 ? -0.337 : 1.026
          sim.pour(tea)
          settle(1.325)
          shore.cue('tea', sim.kettle.translation())
        }
        if (key.startsWith('drawer-')) {
          const i = Number(key.slice(7))
          const drawer = sim.drawers[i]!
          sim.slide(i, drawer.goal > drawer.travel / 2 ? 0 : drawer.travel)
          settle(1.061)
          shore.cue('wood', drawer.body.translation(), 0.364)
        }
        if (key.startsWith('float-')) {
          sim.nudge(key)
          settle(0.24)
        }
        switch (key) {
          case 'boat':
          case 'buoy': {
            const pt = key === 'boat' ? sim.boat.translation() : sim.buoy.translation()
            sim.nudge(key)
            settle(0.269)
            ripple(point.lengthSq() ? point.x : pt.x, point.lengthSq() ? point.z : pt.z)
            shore.cue('water', pt)
            break
          }
          case 'fox':
            sleeper.wake(world.still)
            shore.cue('rustle', sleeper.root.position, 0.39)
            break
          case 'door':
            sim.nudge('door')
            settle(0.181)
            shore.cue('knocker', sim.door.translation())
            break
          case 'bell':
            sim.nudge('bell')
            settle(0.261)
            shore.cue('bell', sim.bell.translation())
            break
          case 'maple':
            world.shake()
            leaves.release()
            wind = 1
            shore.cue('rustle', { x: -5.141, z: 0 })
            break
          case 'vane':
            sim.nudge('vane')
            wind = 0.984
            settle(0.43)
            shore.cue('chime', sim.fish.translation(), 0.39)
            break
          case 'wheel':
            sim.nudge('wheel')
            settle(0.41)
            ripple(4.4, -0.4)
            shore.cue('creak', sim.rotor.translation())
            break
        }
        invalidate(true)
      },
      dragNormal(key) {
        if (key === 'wheel') return xAxis
        if (key === 'bell' || key.startsWith('bob-')) return zAxis
        return yAxis
      },
      drag(hit) {
        const key = hit.key
        if (key === 'boat' || key === 'buoy' || key.startsWith('float-') || key.startsWith('bob-')) {
          const b = sim.physics.bodies.get(key)!
          if (pointer !== hit) {
            pointer = hit
            origin.copy(key.startsWith('bob-') ? new T.Vector3().copy(b.worldCom()) : position(b))
            if (key.startsWith('bob-')) sim.physics.take(b, origin, 12.71, zAxis, 4.185)
            else
              sim.physics.take(
                b,
                key === 'boat' ? hit.point : origin,
                key === 'boat' ? boatPull : key === 'buoy' ? 4.5 : 9,
              )
          }
          if (hit.target) {
            const to = origin.clone().add(hit.target).sub(hit.point)
            sim.physics.move(key === 'boat' ? hit.target : to)
          }
          settle(0.098)
        } else if (key.startsWith('drawer-')) {
          const i = Number(key.slice(7))
          const d = sim.drawers[i]!
          if (pointer !== hit) {
            pointer = hit
            stroke = d.goal
            shore.cue('wood', d.body.translation(), 0.31)
          }
          if (hit.target) sim.slide(i, stroke + hit.target.z - hit.point.z)
          settle(0.132)
        } else if (key === 'tea') {
          if (pointer !== hit) {
            pointer = hit
            stroke = angle(sim.kettle, yAxis)
            origin.copy(sim.kettle.translation())
            shore.cue('tea', origin, 0.364)
          }
          if (hit.target) {
            const change = bearing(hit.target) - bearing(hit.point)
            tea = clamp(stroke + Math.atan2(sin(change), cos(change)), -0.367, 1.081)
            sim.pour(tea)
          }
          settle(0.136)
        } else if (key.startsWith('shutter-')) {
          const i = Number(key.slice(8))
          const pair = sim.shutters[i]!
          if (pointer !== hit) {
            pointer = hit
            const near = pair.reduce((a, b) =>
              position(a.body).distanceToSquared(hit.point) <
              position(b.body).distanceToSquared(hit.point)
                ? a
                : b,
            )
            origin.copy(near.body.translation())
            stroke = angle(near.body, yAxis)
            shore.cue('creak', origin, 0.43)
          }
          if (hit.target) {
            const change = bearing(hit.target) - bearing(hit.point)
            const opening = clamp(
              Math.abs(stroke + Math.atan2(sin(change), cos(change))) / Math.abs(pair[0]!.open),
              0,
              1,
            )
            windows[i] = opening < 0.5
            sim.shutter(i, 1 - opening)
          }
          settle(0.165)
        } else if (key === 'wheel' || key === 'vane' || key === 'bell') {
          const spinning = key === 'wheel' ? sim.rotor : key === 'bell' ? sim.bell : sim.fish
          if (pointer !== hit) {
            pointer = hit
            if (key === 'wheel') sim.physics.take(spinning, hit.point, 6.98, xAxis, 3.21)
            if (key === 'vane') sim.physics.take(spinning, hit.point, 8.14, yAxis, 5.79)
            if (key === 'bell') {
              sim.physics.take(spinning, hit.point, 5.53, zAxis, 2.58)
              shore.cue('bell', sim.bell.translation(), 0.59)
            }
          }
          if (hit.target) sim.physics.move(hit.target)
          settle(0.087)
        } else return false
        invalidate(true)
        return true
      },
      release,
      animate(t, dt) {
        const { still } = world
        if (!still) fixed.step(dt)
        room.draw(sim, complete, t)
        dock.draw(sim)
        pads()
        leaves.draw()
        spray.draw()
        if (!still && Math.floor(t * 4) !== Math.floor((t - dt) * 4)) {
          const s = sim.boat.linvel()
          const speed = Math.hypot(s.x, s.z)
          if (speed > 0.167) {
            const c = sim.boat.translation()
            world.lake.strike(c.x, c.z + 0.853, Math.min(0.757, speed * 0.33))
          }
        }
        sleeper.step(t, dt, still)
        tree.animate(t, wind + breeze(still ? 0 : sim.physics.time))
        hut.door.quaternion.copy(rotation(sim.door))
        cutaway.weight = still ? 0 : Math.max(0, cutaway.weight - dt * 1.879)
        show(location)
        hut.knocker.quaternion.copy(hut.door.quaternion).invert().multiply(rotation(sim.knocker))
        warm.intensity = complete ? 9 : 2.376 + 0.192 * cos(t * 3.5)

        hut.shutters.forEach((pair, i) => {
          pair.forEach((s, k) => s.quaternion.copy(sim.shutters[i]![k]!.body.rotation()))
          const panel = sim.shutters[i]![0]!
          const opening = clamp(angle(panel.body, yAxis) / panel.open, 0, 1)
          if (pools[i]) pools[i]!.intensity = (0.201 + opening * 1.941) * (1 + 0.043 * cos(4.3 * t + i))
          hut.windows[i]!.flare.material.opacity = opening * (0.769 + 0.078 * sin(i + t * 1.81))
        })
        dock.lamps.forEach((l, i) => {
          const flame = still ? 1 : 1 + 0.058 * sin(t * 7.6 + i * 9) + 0.072 * sin(2.7 * t + i)
          firelight.value[i]!.set(posts[i]!, 0.93, 3.29, lit[i] ? flame : 0)
          l.setBurn(lit[i] ? flame : 0)
          l.aura.material.opacity = lit[i] ? flame * 1.08 : 0
          l.footlight.material.opacity = lit[i] ? flame * 0.61 : 0
        })
        shore.update(sim, wind + (still ? 0 : 0.51 * breeze(sim.physics.time)), location === 'house')
        guide.draw(world.camera)
        const rate = sim.physics.held ? 30 : world.software ? 1 : 24
        if (!still && Math.floor(t * rate) !== Math.floor((t - dt) * rate)) invalidate(true)
      },
    }
  }
}

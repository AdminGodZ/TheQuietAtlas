import * as T from 'three'
import { action } from '../../world/craft'
import { clamp } from '../../world/motion'
import { glide, journey, phase } from '../../world/isles/travel'
import { yAxis, zAxis } from '../../physics/world'
import type { Visit } from '../../world/isles/stage'
import type { Hit } from '../../world/view'
import { close, drift, exact, spots } from './gaze'
import { living } from './living'
import type { Easel } from './painting'
import type { BathSound } from './sound'
import * as rules from './rules'
import type { State } from './rules'
import site from './layout.json' with { type: 'json' }

const { screens: porch, lanterns: hung } = site
const { paintings, screenNames, lanternNames } = rules
const step = (2 * Math.PI) / hung.steps
export const slotX = (slot: number) => (slot - (porch.slots - 1) / 2) * porch.pitch
const shortest = (by: number) => {
  const n = ((by % hung.steps) + hung.steps) % hung.steps
  return n > hung.steps / 2 ? n - hung.steps : n
}
const longAgo = 1000

// The broken paintings, the screens and lanterns that hold some of their
// strokes, and what happens when somebody stands in the right place.
export function mural(v: Visit, easel: Easel | undefined, fixed: T.Object3D[], audio: BathSound) {
  const { parts, world } = v
  const rails = parts.piece('ScreenRails')
  const stands = hung.places.map((_, i) => action(parts.piece('Pole' + i), 'globe-' + i, lanternNames[i]!))
  const panels = porch.rails.map((z, i) => {
    const panel = action(parts.piece('Byobu'), 'screen-' + i, screenNames[i]!)
    panel.position.set(0, porch.y, z)
    return panel
  })
  const globes = hung.places.map(({ at }, i) => {
    const globe = action(parts.piece('Globe'), 'globe-' + i, lanternNames[i]!)
    globe.position.fromArray(at)
    return globe
  })

  const trip = journey<State>(v, rules, (a, b) => {
    const slid = Math.max(...a.screens.map((n, i) => Math.abs(n - b.screens[i]!)))
    const turned = Math.max(...a.lanterns.map((n, i) => Math.abs(shortest(b.lanterns[i]! - n))))
    return slid ? 0.17 + 0.13 * slid : turned ? 0.3 + 0.12 * turned : 0
  })

  // A pose for every movable piece at the moment each picture was painted.
  const movers = [
    ...panels.map((object, i) => ({
      object,
      home(painting: number, m: T.Matrix4) {
        const slot = rules.homes(painting).screens[i]
        return slot == null ? undefined : m.makeTranslation(slotX(slot), porch.y, porch.rails[i]!)
      },
    })),
    ...globes.map((object, i) => ({
      object,
      home(painting: number, m: T.Matrix4) {
        const face = rules.homes(painting).lanterns[i]
        return face == null ? undefined : m.makeRotationY(face * step).setPosition(object.position)
      },
    })),
  ].map((mover) => ({ ...mover, carry: { value: paintings.map(() => new T.Matrix4()) } }))
  const nowhere = new T.Matrix4().makeTranslation(0, -9999, 0)
  const inverse = new T.Matrix4()
  function follow() {
    for (const { object, home, carry } of movers) {
      object.updateMatrix()
      inverse.copy(object.matrix).invert()
      carry.value.forEach((m, i) => (home(i, m) ? m.multiply(inverse) : m.copy(nowhere)))
    }
  }

  const beings = easel && living(world.root, easel.creatures)
  if (easel) {
    for (const { object, carry } of movers) {
      const own = new Map<T.Material, T.Material>()
      object.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        const m = o.material as T.Material
        if (!own.has(m)) {
          const mine = easel.loose(m, carry) as T.MeshStandardMaterial
          // The tea room shines through the screens.
          if (m.name === 'Vellum' && panels.includes(object)) mine.emissiveIntensity = 0.8
          own.set(m, mine)
        }
        o.material = own.get(m)!
      })
    }
    // The first frame that shows the island measures what its painters saw.
    let measured = false
    const first = rails.getObjectsByProperty('isMesh', true)[0] as T.Mesh
    first.frustumCulled = false
    first.onBeforeRender = (renderer) => {
      if (measured) return
      measured = true
      world.root.updateMatrixWorld()
      easel.survey(renderer, (painting) => {
        const scene: [T.BufferGeometry, T.Matrix4][] = []
        const add = (object: T.Object3D, at?: T.Matrix4) => {
          if (at) inverse.copy(object.matrixWorld).invert()
          object.traverse((o) => {
            if (!(o instanceof T.Mesh)) return
            const pose = o.matrixWorld.clone()
            scene.push([o.geometry, at ? pose.premultiply(inverse).premultiply(at) : pose])
          })
        }
        for (const object of [rails, ...stands, ...fixed]) add(object)
        for (const { object, home } of movers) {
          const at = home(painting, new T.Matrix4())
          if (at) add(object, at)
        }
        return scene
      })
    }
  }

  const ages = paintings.map(() => -1)
  const spins = globes.map(() => 0)
  let dwell = 0,
    near = 0,
    held = '',
    pulled = 0
  const revealing = () => {
    const age = ages[trip.state.found - 1]
    return age !== undefined && age < 3.2
  }
  function discover() {
    const n = trip.state.found
    if (!trip.change(rules.find(trip.state))) return
    dwell = 0
    ages[n] = world.still ? longAgo : 0
    // Without motion there is no flight to watch, only the island as it is now.
    world.inspect(world.still && rules.complete(trip.state) ? undefined : spots[n])
    audio.play('reveal', n)
    world.invalidate(true)
  }
  function slide(i: number, slot: number) {
    if (trip.change(rules.slide(trip.state, i, slot))) audio.play('slip')
  }
  function turn(i: number, by: number) {
    if (trip.change(rules.turn(trip.state, i, by))) audio.play('paper', i)
  }
  const which = (key: string) => Number(key.at(-1))

  function pose() {
    const { from, to, progress } = trip
    const k = glide(clamp(progress, 0, 1))
    panels.forEach((panel, i) => {
      panel.position.x = slotX(from.screens[i]! + (to.screens[i]! - from.screens[i]!) * k)
    })
    globes.forEach((globe, i) => {
      const by = shortest(to.lanterns[i]! - from.lanterns[i]!)
      spins[i] = from.lanterns[i]! + by * k
      globe.rotation.y = spins[i]! * step
    })
    follow()
  }

  // A creature lifts off well in front of the island. Hold the lens sharp for it.
  const optics = { bloom: 1, defocus: 1, haze: 1 }

  return {
    optics,
    // The dragon has left the island and the camera may step back.
    ready: () => ages[2]! > 2.2,
    reset(text: string) {
      trip.reset(text)
      beings?.reset()
      paintings.forEach((_, i) => (ages[i] = i < trip.state.found ? longAgo : -1))
      dwell = near = pulled = 0
      held = ''
      pose()
    },
    settle() {
      trip.settle()
      ages.forEach((age, i) => {
        if (age >= 0) ages[i] = longAgo
      })
    },
    tick(dt: number) {
      trip.tick(dt)
      ages.forEach((age, i) => {
        if (age < 0) return
        ages[i] = age + dt
        if (i !== 1) return
        const at = beings?.splash(age + dt, age)
        if (!at) return
        world.ripple(...at)
        audio.play('splash')
      })
    },
    draw(dt: number) {
      pose()
      const { found } = trip.state
      const gap = drift(world.camera, found)
      if (!revealing() && gap < exact && trip.ready() && rules.fits(trip.state)) {
        dwell += dt
        if (world.still || dwell > 0.3) discover()
      } else dwell = 0
      // The strokes catch the light when they are about to meet.
      const want = found < paintings.length ? 1 - T.MathUtils.smoothstep(gap, exact, close) : 0
      near = world.still ? want : T.MathUtils.damp(near, want, 5, dt)
      if (!easel) return
      const { ink, shine } = easel.uniforms
      const now = trip.state.found
      const last = ages[now - 1] ?? longAgo
      const value = paintings.map((_, i) =>
        i === now ? phase(last, 2.4, 4.4) : i === now - 1 ? 1 - phase(last, 0.9, 1.8) : 0,
      )
      ink.value.fromArray(value)
      optics.defocus = 1 - 0.85 * phase(last, 0.2, 0.7) * (1 - phase(last, 3.6, 5.2))
      shine.value = 0.1 * near + 0.75 * phase(last, 0, 0.6) * (1 - phase(last, 1.1, 2.2))
      beings!.draw(ages, world.camera, world.still)
    },
    place(id: string) {
      const outside = id !== 'rooms'
      rails.visible = outside
      for (const panel of panels) panel.visible = outside
    },
    hit(key: string) {
      if (key.startsWith('screen-')) {
        const i = which(key)
        slide(i, (trip.state.screens[i]! + 1) % porch.slots)
      } else if (key.startsWith('globe-')) turn(which(key), 1)
      else return false
      return true
    },
    normal: (key: string) => (key.startsWith('screen-') ? zAxis : yAxis),
    drag(h: Hit, dx: number) {
      const i = which(h.key)
      if (h.key.startsWith('screen-')) {
        if (held !== h.key) {
          held = h.key
          pulled = h.point.x - slotX(trip.state.screens[i]!)
        }
        if (h.target) slide(i, (h.target.x - pulled) / porch.pitch + (porch.slots - 1) / 2)
        return true
      }
      if (!h.key.startsWith('globe-')) return false
      if (held !== h.key) {
        held = h.key
        pulled = 0
      }
      pulled += dx
      while (Math.abs(pulled) > 38) {
        turn(i, Math.sign(pulled))
        pulled -= 38 * Math.sign(pulled)
      }
      return true
    },
    release() {
      held = ''
    },
  }
}

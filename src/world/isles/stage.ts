import { Vector3, Mesh } from 'three'
import type { Framing, Island, Opening, Steps, WorldContext, Builder } from '../../game/types'
import type { Models } from '../models'
import { indexPicking } from '../picking'
import { focusGuide } from '../focus'
import { fixedClock, clamp } from '../motion'
import { hearths } from '../materials'
import type { Library } from './finishes'
import type { Song } from './sound'

interface Settings {
  opening: Opening
  views: Record<string, Framing>
  light: NonNullable<Island['light']>
  // Where reflections are photographed from. An island that paints its own has none.
  probe?: [number, number, number]
  tour: NonNullable<Island['tour']>
  orbit: NonNullable<Island['orbit']>
  audio: Omit<Song, 'mood'>
  indoor?: readonly string[]
  reveal?: number
  duration?: number
  submerged?: boolean
  ownHorizon?: boolean
  clearAir?: boolean
  optics?: Island['optics']
}
export interface Visit {
  readonly world: WorldContext
  readonly parts: Models
  readonly view: string
  readonly ending: boolean
  readonly completed: boolean
  readonly wind: number
  readonly celebration: number
  move: (id: string) => void
  gust: (amount?: number) => void
  save: (pending: string, finished?: string) => void
}
export interface Performance {
  reset(state: string): void
  tick(dt: number): void
  settle(): void
  draw(time: number, dt: number): void
  hit: Island['hit']
  drag?: Island['drag']
  press?: Island['press']
  release?: Island['release']
  key?: Island['key']
  normal?: Island['dragNormal']
  notice?: Island['notice']
  rest?: Island['rest']
  guard?: (eye: Vector3, target: Vector3, view: string) => void
  place?: (id: string) => void
  cue?: (passed: (t: number) => boolean, seconds: number) => void
  after?: () => boolean
  finale?: () => void
  dispose?: () => void
}
// Atlas previews, reduced motion, camera cuts and completion bookkeeping
// share the same lifecycle. Each island owns its actual motion and rules.
type Act = [Settings, Performance]
export function chapter(library: Library, make: (v: Visit) => Act | Steps<Act>): Builder {
  return function* (world) {
    const parts = library(world.root)
    let location = '',
      previous = '',
      elapsed = 0,
      wind = 0,
      won = '',
      done = false,
      cued = false,
      film = -1
    const visit: Visit = {
      world,
      parts,
      get view() {
        return location
      },
      get ending() {
        return !!won
      },
      get completed() {
        return done
      },
      get wind() {
        return wind
      },
      get celebration() {
        return elapsed
      },
      move(id) {
        if (id !== location) go(id)
      },
      gust(n = 1) {
        wind = Math.max(n, wind)
      },
      save(state, finished = '') {
        if (done || won) return
        world.checkpoint(state, false)
        if (finished) {
          won = finished
          // A drag can commit on release after its last motion frame.
          // Reduced motion only renders on demand, including the finale.
          world.invalidate(true)
        }
      },
    }
    const plan = make(visit)
    const [s, play] = 'next' in plan ? yield* plan : plan
    yield
    world.root.traverse((o) => {
      if (o instanceof Mesh && o.material.name === 'Glass') o.castShadow = false
    })
    const guide = focusGuide(world.root, s.views)
    indexPicking(world.root)
    const inside = (id: string) => s.indoor?.includes(id) ?? false
    const cutaway = {
      weight: 0,
      previous: () => play.place?.(previous),
      current: () => play.place?.(location),
    }
    function go(id: string) {
      previous = location
      location = id
      cutaway.weight =
        !world.still && previous !== id && (inside(previous) || inside(location)) ? 1 : 0
      play.place?.(id)
      // Closing a viewpoint returns to play. The finale reveals the whole island.
      world.inspect(id || won ? s.views[id] : s.opening.playView)
      world.invalidate(true)
    }
    const ticks = fixedClock((dt) => {
      world.lake.time += dt
      play.tick(dt)
      wind *= Math.exp(-dt * 0.854)
      if (won && (!play.after || play.after())) elapsed += dt
    })
    function celebrate() {
      if (!cued) {
        cued = true
        play.finale?.()
        s.audio.play('finale')
      }
      if (!done && elapsed >= (s.duration ?? 4.25)) {
        done = true
        world.checkpoint(won, true)
      }
    }
    let lifted = false
    return {
      light: s.light,
      framing: s.opening,
      probe: s.probe,
      ownWeather: true,
      get submerged() {
        return s.submerged
      },
      ownHorizon: s.ownHorizon,
      clearAir: s.clearAir,
      optics: s.optics,
      maxDelta: 0.25,
      cutaway,
      orbit: s.orbit,
      ambience: s.audio.environment,
      waterSound() {
        s.audio.play('water')
      },
      tour(t) {
        if (film > t) film = -1
        play.cue?.((a) => film < a && t >= a, t)
        film = t
        return s.tour(t)
      },
      constrainCamera(eye, target) {
        play.guard?.(eye, target, location)
      },
      focus(id, enabled) {
        const at = guide.focus(id, enabled)
        play.notice?.(at ? id : '', at ?? new Vector3())
      },
      overview() {
        film = -1
        previous = location = ''
        play.place?.('')
        cutaway.weight = 0
      },
      open(state) {
        location = previous = won = ''
        done = cued = lifted = false
        wind = elapsed = cutaway.weight = 0
        film = -1
        for (const h of hearths.value) h.set(0, 0, 0, 0)
        ticks.reset()
        guide.focus('', false)
        world.lake.reset()
        play.reset(state)
        play.place?.('')
      },
      hit(id, point) {
        if (Object.hasOwn(s.views, id)) go(location === id ? '' : id)
        else play.hit(id, point)
        world.invalidate(true)
      },
      dragNormal: play.normal,
      notice: play.notice,
      rest(id, point) {
        world.invalidate(true)
        return play.rest?.(id, point) ?? false
      },
      drag(hit, dx, dy) {
        return play.drag?.(hit, dx, dy) ?? false
      },
      press: play.press,
      release: play.release,
      key: play.key,
      animate(t, dt) {
        cutaway.weight = world.still ? 0 : clamp(cutaway.weight - 1.847 * dt, 0, 1)
        if (world.still) {
          play.settle()
          if (won && !done) elapsed = s.duration ?? 4.25
        } else ticks.step(dt)
        if (won && elapsed > 0) {
          if (!lifted && elapsed > (s.reveal ?? 1.07)) {
            lifted = true
            if (!world.still) {
              wind = 1.32
              go('')
            }
          }
          if (!done) celebrate()
        }
        if (inside(location)) play.place?.(location)
        play.draw(t, dt)
        s.audio.mix(world.camera, world.target, wind, inside(location))
        guide.draw(world.camera)
        if (!world.still && Math.floor(12 * t) !== Math.floor(12 * (t - dt))) world.invalidate(true)
      },
      dispose() {
        play.dispose?.()
        parts.release()
      },
    }
  }
}

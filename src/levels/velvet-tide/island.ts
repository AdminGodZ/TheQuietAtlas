import { fetchModels } from './finishes'
import { ready } from '../../physics/world'
import { Vector3 } from 'three'
import { action } from '../../world/craft'
import { indexPicking } from '../../world/picking'
import { focusGuide } from '../../world/focus'
import { fixedClock, Pivot } from '../../world/motion'
import { opening, views, orbit, tour } from './tour'
import type { Builder } from '../../game/types'
import { sunsetSky } from './lagoon'
import { Reader, ShowClock } from './movement'
import { pack, commands, trace } from './rules'
import { company, readerDesk } from './company'
import { curtains } from './curtains'
import { rig } from './rig'
import { cameraClearance } from './camera'
import { theatreSound } from './sound'
import { banks } from './banks'
import { silk } from './silk'
import { garlands, lilies } from './garlands'
import { petals } from './petals'
import { audience } from './audience'
import { musicRoom } from './salon'
import { illumination } from './lights'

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
    const { root } = world
    const forward = new Vector3(0, 0, -1),
      up = new Vector3(0, 1, 0)
    sunsetSky(root)
    const parts = create(root)
    action(parts.piece('Barge'), 'stage', 'Playhouse')
    const audio = theatreSound()
    yield
    const machine = rig(parts, world, audio.play)
    action(parts.piece('Apron'), 'stage', 'Footlights')
    action(parts.piece('Playhouse'), 'loft', 'Fly gallery')
    action(parts.piece('Crown'), 'loft', 'Curved roof')
    parts.piece('Drive')
    action(parts.piece('Marquee'), 'house', 'Marquee lights')
    action(parts.piece('SunMask'), 'sun', 'Gilded mask')
    action(parts.piece('CupolaL'), 'house', 'Lantern tower')
    action(parts.piece('CupolaR'), 'bell', 'Bell tower')
    action(parts.piece('Landing'), 'quay', 'Landing')
    action(parts.piece('Stalls'), 'quay', 'Auditorium')
    const kiosk = action(parts.piece('Kiosk'), 'press', 'Ticket booth')
    const press = action(parts.piece('Press', kiosk), 'press', 'Ticket press')
    const punch = press.getObjectByName('PressHead')!
    const stamp = new Pivot(0, 12, 84, 0.146, 0)
    yield
    const room = musicRoom(parts, (f) => audio.play('keys', f))
    yield
    const crowd = audience(parts)
    yield
    const garden = banks(root)
    yield
    const flags = silk(root)
    let gust = 0
    action(parts.piece('Rigging'), 'wind', 'Capstan and mast')
    action(parts.piece('Gallery'), 'loft', 'Tackle')
    yield
    const drapes = curtains(root)
    yield
    const cast = company(parts)
    yield
    const desk = readerDesk(parts)
    const reader = new Reader()
    const show = new ShowClock()
    yield
    garlands(root)
    yield
    const pads = lilies(root, world.lake)
    yield
    const paper = petals(root, world.lake)
    yield
    const light = illumination(root)
    yield
    const guide = focusGuide(root, views)
    const guard = cameraClearance()
    indexPicking(root)
    let location = '',
      queued = false,
      returnToDesk = false,
      finished = false,
      applause = false,
      dim = false
    let prior = '',
      filmAt = -1
    function place(id: string) {
      room.wall.visible = id !== 'salon'
    }
    const cutaway = { weight: 0, previous: () => place(prior), current: () => place(location) }
    function visit(key: string, toggle = true) {
      prior = location
      location = toggle && key === location ? '' : key
      if ((prior === 'salon') !== (location === 'salon')) cutaway.weight = world.still ? 0 : 1
      place(location)
      if (location === 'stage') drapes.drive.target = 1
      world.inspect(views[location])
      world.invalidate(true)
    }
    function save() {
      world.checkpoint(pack(reader.order), false)
    }
    function rehearsal() {
      if (!queued || reader.moving) return
      queued = false
      show.begin(reader.order, world.still, returnToDesk ? 0.551 : 0)
      audio.play('call')
    }
    function play(back: boolean) {
      if (finished || queued || show.playing || reader.destination !== -1) return
      drapes.drive.target = 1
      dim = false
      reader.selected = -1
      returnToDesk = back
      queued = true
      if (trace(reader.order).complete) world.checkpoint(pack(reader.order, true), false)
      if (location !== 'stage') visit('stage', false)
      rehearsal()
    }
    function signal(who: 'ring' | 'step' | 'catch' | 'finale', i: number) {
      audio.play(who, i)
    }
    const ticks = fixedClock((dt) => {
      machine.advance()
      flags.advance(gust)
      paper.advance(gust)
      room.step(dt)
      reader.advance(dt)
      rehearsal()
      drapes.drive.advance(dt)
      desk.slider.advance(dt)
      stamp.advance(dt)
      show.tick(dt, signal)
    })
    function select(i: number) {
      if (show.playing || queued || finished) return
      if (location !== 'back') visit('back', false)
      if (reader.select(i, world.still)) {
        show.reset()
        save()
      }
      audio.play('lever')
    }
    const release = () => {
      machine.release()
      if (reader.destination < 0) return
      if (reader.drop(world.still)) {
        show.reset()
        save()
        audio.play('lever')
      }
      world.invalidate(true)
    }
    return {
      light: 'sunset',
      framing: opening,
      probe: [1.13, 4.639, 5.816],
      maxDelta: 0.25,
      ownWeather: true,
      orbit,
      tour(t) {
        if (t < filmAt) filmAt = -1
        const cue = (at: number) => filmAt < at && t >= at
        if (cue(2.1) || cue(28.611)) gust = 0.914
        if (cue(4.833)) machine.turn()
        if (cue(13.683)) {
          crowd.notice(false)
          audio.play('otter')
        }
        if (cue(22.051)) {
          stamp.push(2.883)
          audio.play('lever')
        }
        if (cue(25.693)) machine.ring()
        filmAt = t
        return tour(t)
      },
      ambience: audio.ambience,
      backgroundLevel: 0.33,
      waterSound() {
        audio.play('wake')
      },
      focus: guide.focus,
      cutaway,
      constrainCamera(eye, target) {
        guard(eye, target, location === 'salon')
      },
      overview() {
        location = ''
        place('')
        cutaway.weight = 0
      },
      hit(key, point) {
        machine.hit(key, point)
        if (['fan', 'drawer', 'curtain', 'cabinet'].includes(key)) audio.play('slide')
        if (key === 'house' || key === 'sun') audio.play('wood')
        if (key === 'canopy' || key === 'wind') {
          gust = 1.117
          paper.shake()
          audio.play('wind')
        }
        if (key === 'otter') {
          crowd.notice(world.still)
          if (location !== 'audience') visit('audience', false)
          audio.play('otter')
        }
        if (key === 'keys' || key === 'drawer' || key === 'fan' || key.startsWith('note-')) {
          if (location !== 'salon') visit('salon', false)
          room.hit(key, world.still)
        }
        if (Object.hasOwn(views, key)) visit(key)
        if (key === 'press') {
          if (location !== 'quay') visit('quay', false)
          stamp.push(3.147)
          if (world.still) stamp.stop(stamp.angle ? 0 : 0.146)
          audio.play('lever')
        }
        if (key === 'flats') visit('stage')
        if (key === 'sun' || key === 'house') dim = !dim
        if (key === 'curtain') drapes.drive.target = drapes.drive.target > 0.9 ? 0 : 1
        if (key === 'cabinet') {
          desk.slider.target = desk.slider.target > 0.5 ? 0 : 1
          if (desk.slider.target) visit('drawing', false)
          else if (location === 'drawing') visit('loft', false)
        }
        if (key.startsWith('block-')) select(Number(key.slice(6)))
        if (key === 'reset-rail' && !finished && !show.playing && !queued) {
          reader.rewind(world.still)
          show.reset()
          save()
          audio.play('slide')
        }
        if (key === 'call' || key === 'run') play(key === 'run')
        world.invalidate(true)
      },
      open(state) {
        location = ''
        dim = finished = applause = queued = returnToDesk = false
        filmAt = -1
        machine.reset()
        flags.reset()
        paper.reset()
        room.reset()
        gust = 0
        crowd.reset()
        prior = ''
        place('')
        cutaway.weight = 0
        reader.reset(commands(state))
        show.reset()
        ticks.reset()
        guide.focus('', false)
        drapes.reset()
        if (state) drapes.drive.stop(1)
        desk.slider.stop()
        stamp.stop()
        drapes.animate(0)
        if (state.endsWith('~') || state.endsWith('!'))
          show.begin(reader.order, world.still, returnToDesk ? 0.551 : 0)
      },
      drag(hit, dx, dy) {
        if (machine.drag(hit) || room.drag(hit, dx, dy, world.still)) return true
        if (hit.key.startsWith('block-')) {
          if (queued || show.playing || finished) return true
          const i = Number(hit.key.slice(6))
          if (hit.target) reader.carry(i, hit.target.x - hit.point.x)
          return true
        }
        if (hit.key === 'cabinet') {
          desk.slider.target = Math.max(
            0,
            Math.min(1, desk.slider.target + dx * 0.012 * (hit.point.x > 0 ? -1 : 1)),
          )
          return true
        }
        if (hit.key === 'curtain') {
          drapes.drive.target = Math.max(0, Math.min(1, drapes.drive.target + (dx - dy) * 0.016))
          return true
        }
        return false
      },
      release,
      dragNormal(key) {
        return key.startsWith('block-') || key === 'paddle' || key === 'bell' ? forward : up
      },
      animate(t, dt) {
        if (world.still) {
          reader.settle()
          desk.slider.stop(desk.slider.target)
          drapes.drive.stop(drapes.drive.target)
          rehearsal()
          if (show.playing) show.finish()
        } else ticks.step(dt)
        if (show.completed && !finished) {
          finished = true
          world.checkpoint(pack(reader.order, true, true), true)
        }
        if (show.route && !show.route.complete && !show.playing && returnToDesk) {
          returnToDesk = false
          if (location === 'stage' && !world.still) visit('back', false)
        }
        if (!applause && show.bow > 0.719) {
          applause = true
          machine.celebrate()
          if (!world.still) paper.scatter()
          if (!world.still) visit('', false)
        }
        cutaway.weight = Math.max(0, cutaway.weight - 2.141 * dt)
        room.draw(t, location === 'salon', world.still)
        machine.draw(t)
        const wind = gust + 0.244 * (0.5 + 0.5 * Math.sin(t * 0.671)) ** 4
        garden.draw(wind)
        pads()
        paper.draw()
        flags.draw(wind)
        gust *= Math.exp(-dt * 1.373)
        crowd.animate(t, dt, world.camera, world.still, show.playing)
        punch.position.y = 0.343 - stamp.angle
        drapes.animate(t)
        desk.draw(reader, show, t)
        cast.draw(show, t)
        light(t, dim, show.playing, show.bow)
        audio.mix(world.camera, world.target, wind, show.playing, location === 'salon')
        guide.draw(world.camera)
        if (!world.still && Math.floor(t * 12) !== Math.floor((t - dt) * 12)) world.invalidate(true)
      },
      dispose() {
        garden.dispose()
        machine.dispose()
        parts.release()
      },
    }
  }
}

import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { action } from '../../world/craft'
import type { cast } from './cast'
import type { Night } from './night'
import { hedges } from './gates'
import { ground, spots } from './ground'
import { seatTop } from './stones'
import { around } from './circle'
import { bearing } from './traces'
import { placeAt, stance } from './stride'
import { beat, beats, burrow, choices, complete, hares, name, over, run, stones, trails } from './rules'
import type { Voice } from './voice'

// Wide places to point at, around whatever stands there.
export function places(root: T.Group) {
  const pick = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const ball = new T.SphereGeometry(0.95, 12, 8)
  spots.forEach(([x, z], i) => {
    const o = action(new T.Mesh(ball, pick), 'place-' + i, name(i))
    o.name = 'Pick volume'
    o.scale.y = 0.7
    o.position.set(x, ground(x, z) + (stones.includes(i) ? seatTop : 0) + 0.3, z)
    root.add(o)
  })
}
interface Things {
  hares: ReturnType<typeof cast>
  voice: Voice
  startle: () => void
  ripple: () => void
  rock: () => void
  chime: () => void
}
// What a touch means. Hares stand close together, so whoever is nearest to the finger answers.
export function touch(v: Visit, play: Night, { hares: crowd, voice, startle, ripple, rock, chime }: Things) {
  const ray = new T.Ray(),
    middle = new T.Vector3()
  // A ghost that is held, and goes home when the finger is lifted, unless it slides away.
  let gripped = -1,
    escaped = false

  // The beat that is on the screen. It is another one while somebody looks ahead.
  const seen = () => Math.round(play.watch.now(beat(play.state)).hour)
  // At nightfall the ghosts can be sent home.
  const home = () => beat(play.state) === 0 && seen() === 0
  function hare(place: number, point: T.Vector3) {
    const s = play.state,
      hour = seen()
    ray.origin.copy(v.world.camera)
    ray.direction.copy(point).sub(ray.origin).normalize()
    const here = s.flatMap((r, i) => (placeAt(r, hour) === place ? [i] : []))
    if (!here.length) return -1
    // The hare that is awake has the first word.
    const near = (i: number) => {
      const { x, y, z } = stance(s, i, hour)
      return ray.distanceToPoint(middle.set(x, y + 0.45, z)) - (i === s.length - 1 ? 0.2 : 0)
    }
    return here.reduce((a, b) => (near(b) < near(a) ? b : a))
  }
  const split = (key: string) => [key.replace(/-\d+$/, ''), Number(key.match(/\d+$/)?.[0] ?? -1)] as const
  // The hare that somebody points at, or -1.
  function whom(key: string, point: T.Vector3) {
    const s = play.state,
      [what, number] = split(key)
    if (what === 'nest') return v.view === 'burrow' && number < s.length ? number : -1
    if (what === 'place') return hare(number, point)
    if (what === 'hare' || what === 'ghost') return hare(placeAt(s[number] ?? [burrow], seen()), point)
    return -1
  }
  // Whoever moves on has seen enough of what was shown.
  function go(to: number) {
    play.quiet()
    play.go(to)
  }
  function meet(i: number) {
    const s = play.state
    if (i === s.length - 1) go(run(s).at(-1)!)
    // At nightfall a touch calls it back. Later in the night it shows what lies ahead.
    else if (home()) play.call(i)
    else play.study(i)
  }
  function place(n: number, point: T.Vector3) {
    const s = play.state,
      at = run(s).at(-1)!
    if (n !== at && choices(s).includes(n)) return go(n)
    const who = point.lengthSq() ? hare(n, point) : -1
    if (who >= 0) return meet(who)
    go(n)
    if (n !== at && stones.includes(n)) play.beckon(stones.indexOf(n))
  }
  function tap(key: string, point: T.Vector3) {
    if (v.ending) {
      if (key === 'owl') (startle(), voice.owl())
      return
    }
    const s = play.state,
      [what, number] = split(key)
    // Ghosts and the moon decide for themselves what to end.
    if (!['place', 'hare', 'ghost', 'nest', 'moon', 'earlier', 'later', 'hours'].includes(what)) play.quiet()
    // Nobody has to wait for the next night. Only the last hare asks the moon for another one.
    if (over(s) && s.length < hares && /^(place|hare|gate|wait)/.test(what)) return play.again()
    switch (what) {
      case 'place':
        return place(number, point)
      case 'hare':
        return number === s.length - 1 ? place(run(s).at(-1)!, point) : undefined
      case 'ghost':
        return place(placeAt(s[number] ?? [burrow], beat(s)), point)
      case 'gate': {
        const [a, b] = trails[hedges[number]!.trail]!,
          at = run(s).at(-1)!
        if ((at === a || at === b) && !over(s) && !complete(s)) play.go(at === a ? b : a)
        else play.knock(number)
        return
      }
      case 'nest':
        // From afar the nests are too small to tell apart. The first touch goes closer.
        if (v.view !== 'burrow' && point.lengthSq()) return v.move('burrow')
        if (number < s.length) return play.call(number)
        play.quiet()
        crowd.stir(number)
        return voice.lost()
      case 'sleepers':
        for (let i = s.length; i < hares; i++) crowd.stir(i)
        return voice.lost()
      case 'wait':
        return play.go(run(s).at(-1)!)
      case 'run':
        return play.start()
      case 'back':
        return play.back()
      case 'recall':
        return play.call(number)
      case 'dawn':
        return play.again()
      case 'moon':
        return over(s) ? play.again() : play.watch.pass()
      case 'earlier':
      case 'later':
        return play.ready() ? play.watch.step(what === 'later' ? 1 : -1) : undefined
      case 'hours': {
        // Each white stone stands for an hour.
        let near = 0
        for (let h = 1; h <= beats; h++) if (from(point, h) < from(point, near)) near = h
        if (point.lengthSq()) play.watch.visit(near)
        return chime()
      }
      case 'needle':
        voice.stone()
        return chime()
      case 'ring':
        v.gust()
        return voice.wind()
      case 'dew':
        ripple()
        return voice.water()
      case 'owl':
        startle()
        return voice.owl()
      case 'boat':
        rock()
        return voice.boat()
    }
  }
  return {
    tap,
    // A finger rests on something. On the hare that is awake, or on a place that it can reach,
    // it lets the night run on. On a ghost it shows what lifting it will do.
    rest(key: string, point: T.Vector3) {
      const s = play.state,
        at = run(s).at(-1)!,
        [what, number] = split(key)
      if (v.ending || over(s) || complete(s)) return false
      if (what === 'place' && number !== at && choices(s).includes(number)) {
        go(number)
        play.start()
        return true
      }
      const who = whom(key, point)
      if (who === s.length - 1 && what !== 'nest') {
        play.quiet()
        play.start()
        return true
      }
      if (who < 0 || (what !== 'nest' && !home())) return false
      play.quiet()
      play.warn((gripped = who))
      voice.mark()
      return true
    },
    // A finger that slides away takes nobody with it.
    slide() {
      if (play.running) return true
      if (gripped < 0) return escaped
      gripped = -1
      play.warn(-1)
      return (escaped = true)
    },
    lift(over: boolean) {
      play.stop()
      if (gripped >= 0 && over) play.call(gripped)
      else if (gripped >= 0) play.warn(-1)
      gripped = -1
      escaped = false
    },
    // A mouse shows the night of a ghost, and at nightfall who would go home with it.
    notice(key: string, point: T.Vector3) {
      if (v.ending || !play.ready() || gripped >= 0) return
      const lit = play.watch.hover(['moon', 'earlier', 'later'].includes(key))
      const s = play.state,
        who = whom(key, point),
        ghost = who < s.length - 1 ? who : -1
      const goes = home() || key.startsWith('nest')
      const warned = play.warn(goes ? ghost : -1),
        drawn = play.over(goes ? -1 : ghost)
      if (warned || drawn || lit) v.world.invalidate(true)
    },
  }
}
function from(point: T.Vector3, hour: number) {
  const [x, z] = around((bearing(hour) * 180) / Math.PI, 3.1)
  return Math.hypot(point.x - x, point.z - z)
}

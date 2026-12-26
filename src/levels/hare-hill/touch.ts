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
import { placeAt } from './stride'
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
  chime: () => void
}
// What a touch means. Hares stand close together, so whoever is nearest to the finger answers.
export function touch(v: Visit, play: Night, { hares: crowd, voice, startle, ripple, chime }: Things) {
  const ray = new T.Ray(),
    middle = new T.Vector3()
  const away = (o: T.Object3D) => ray.distanceToPoint(middle.copy(o.position).setY(o.position.y + 0.45))

  function hare(place: number, point: T.Vector3) {
    const s = play.state,
      last = s.length - 1
    ray.origin.copy(v.world.camera)
    ray.direction.copy(point).sub(ray.origin).normalize()
    const here = s.flatMap((r, i) => (placeAt(r, beat(s)) === place ? [i] : []))
    if (!here.length) return -1
    // The hare that is awake has the first word.
    const near = (i: number) => (i === last ? away(crowd.live[i]!.root) - 0.16 : away(crowd.ghosts[i]!.root))
    return here.reduce((a, b) => (near(b) < near(a) ? b : a))
  }
  // Whoever moves on has seen enough of what was shown.
  function go(to: number) {
    play.quiet()
    play.go(to)
  }
  function meet(i: number) {
    const s = play.state
    if (i === s.length - 1) go(run(s).at(-1)!)
    // At nightfall a touch calls hares back. Later in the night it shows what lies ahead.
    else if (beat(s) === 0) play.call(i)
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
  return (key: string, point: T.Vector3) => {
    if (v.ending) {
      if (key === 'owl') (startle(), voice.owl())
      return
    }
    const s = play.state
    const [what, number] = [key.replace(/-\d+$/, ''), Number(key.match(/\d+$/)?.[0] ?? -1)]
    // A second touch on a hare must still find what the first one has marked.
    if (!['place', 'hare', 'ghost', 'nest', 'moon'].includes(what)) play.quiet()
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
      case 'back':
        return play.back()
      case 'recall':
        return play.recall(number)
      case 'dawn':
        return play.again()
      case 'moon':
        return over(s) ? play.again() : play.watch.pass()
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
    }
  }
}
function from(point: T.Vector3, hour: number) {
  const [x, z] = around((bearing(hour) * 180) / Math.PI, 3.1)
  return Math.hypot(point.x - x, point.z - z)
}

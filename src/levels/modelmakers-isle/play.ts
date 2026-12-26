import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import { action } from '../../world/craft'
import { picture } from '../../world/detail'
import { acts, type Act } from './acts'
import { above, hand as hands, height, outside, seat, sky, up } from './hand'
import { deeper } from './heart'
import { around } from './poses'
import type { Props } from './props'
import { dust } from './puffs'
import * as rules from './rules'
import { calm, rings, stir, stirring, thump } from './stir'

const { bench, candle, glass, giant, shut, spent } = rules
const { min, max, exp, abs, sin } = Math
type Desk = rules.Desk

// How near to a thing or a place a finger has to come, in pixels of the page.
const reach = 44
const flying = 0.34 // how high a thing hangs below the hand

export function play(v: Visit, p: Props, audio: Song) {
  const { root } = v.world
  const hand = hands(p)
  const show = acts(v, p, hand, audio)
  const { seen } = hand
  let state = rules.initial()
  // What there is still to show, one after the other.
  let queue: Act[] = []
  // The thing in the hand. It hangs over its place after a tap, or follows a finger.
  let held = -1,
    // The hand has only closed around it once everything before has been shown.
    grip = -1,
    dragged = false,
    since = 0,
    aim = -1
  const wish = new T.Vector3(),
    ray = new T.Ray(),
    ndc = new T.Vector3(),
    q = new T.Quaternion()
  let flew = false,
    ping = 9,
    tries = 0,
    time = 0

  // Everything that can be touched. A ray finds one of these first, and what
  // was meant is then looked up in the picture.
  const unseen = new T.MeshBasicMaterial({ visible: false })
  const boxes: T.BufferGeometry[] = []
  const box = (id: string, label: string, [w, h, d]: readonly number[], [x, y, z]: readonly number[]) => {
    const g = new T.BoxGeometry(w, h, d)
    boxes.push(g)
    const mesh = action(new T.Mesh(g, unseen), id, label)
    mesh.name = 'Pick volume'
    mesh.position.set(x!, y!, z!)
    root.add(mesh)
    return mesh
  }
  const wide = [0.6, 0.76, 0.72, 0.36, 0.42, 0.84],
    deep = [0.6, 0.42, 0.46, 0.36, 0.42, 0.34]
  const small = rules.thingNames.map((name, i) =>
    box('thing-' + i, name, [wide[i]!, max(0.24, height[i]! + 0.08), deep[i]!], [0, 0, 0]),
  )
  const large = rules.thingNames.map((name, i) =>
    box(
      'giant-' + i,
      'Giant ' + name.toLowerCase(),
      [wide[i]! * 6.4, height[i]! * 7, deep[i]! * 6.4],
      [0, 0, 0],
    ),
  )
  const spots = rules.placeNames.map((name, i) => {
    if (i === bench) return box('place-0', name, [4.9, 0.3, 1.0], [-0.9, 2.86, 5.48])
    const [x, y, z] = around(candle, i)
    if (giant(i)) return box('place-' + i, name, [0.3, 0.16, 0.3], deeper(new T.Vector3(x, y, z)).toArray())
    if (i === rules.lock) return box('place-1', name, [1.55, 1.45, 0.3], [-3.02, 3.56, -1.06])
    return box('place-' + i, name, [0.7, 0.6, 0.62], [x, y + 0.16, z])
  })
  // The air over the model, so that every touch there is one.
  const model = box('model', 'Model of the island', [4.75, 0.78, 3.15], [-0.9, 3.78, 3.02])

  // Everybody on the island can be touched as well.
  const folk = [
    [box('gull', 'Gull', [0.8, 0.8, 1], [0, 0, 0]), p.bird.root, 0.4],
    [box('skipper', 'Skipper', [0.7, 1, 0.7], [0, 0, 0]), p.crew.skipper, 0.45],
    [box('keeper', 'Lighthouse keeper', [0.8, 1.1, 0.8], [0, 0, 0]), p.crew.keeper, 0.5],
    [box('tortoise', 'Modelmaker', [0.9, 1, 0.9], [-1.52, 4.75, 1.3]), null, 0],
  ] as const
  function greet(who: string) {
    if (who === 'gull') {
      p.bird.scold()
      audio.play('voice', 1080)
    } else if (who === 'tortoise') {
      p.him.look(v.world.camera, 2.6)
      p.him.smile()
      audio.play('leaf')
    } else {
      p.crew.hop(who === 'skipper' ? 0 : 1)
      audio.play(who === 'skipper' ? 'whistle' : 'lamp')
    }
  }

  /** Where a place is on the table or in the workshop. */
  function middle(place: number, thing = 0) {
    const [x, y, z] = around(max(0, thing), place)
    const at = new T.Vector3(x, y, z)
    return giant(place) ? deeper(at) : at
  }
  const centre = (i: number) => ndc.copy(seen[i]!.at).addScaledVector(up, height[i]! * 0.5)

  // Distances in the picture, in pixels of the page.
  function scale() {
    const lens = picture.eye?.projectionMatrix.elements[5] ?? 4
    return (globalThis.innerHeight ?? 800) * lens * 0.5
  }
  function away(point: T.Vector3) {
    const d = ndc.copy(point).sub(ray.origin)
    const along = d.dot(ray.direction)
    if (along <= 0.1) return 1e6
    return (d.addScaledVector(ray.direction, -along).length() / along) * scale()
  }
  function look(point: T.Vector3) {
    ray.origin.copy(v.world.camera)
    ray.direction.copy(point).sub(ray.origin).normalize()
  }
  const movable = (i: number) => state.at[i] !== shut && state.at[i] !== spent
  /** The thing a finger means. A glass over a candle is one thing with it. */
  function thingAt(but = -1) {
    let best = -1,
      near = reach
    seen.forEach((_, i) => {
      if (i === but || !movable(i) || (i === glass && hand.pair)) return
      const size = (max(wide[i]!, height[i]!) * 0.36 * scale()) / centre(i).distanceTo(ray.origin)
      const d = max(0, away(centre(i).clone()) - size)
      if (d < near) [best, near] = [i, d]
    })
    return best
  }
  function placeAt(limit = reach) {
    let best = -1,
      near = limit
    rules.places.forEach((_, i) => {
      if (i === bench) return
      const d = away(middle(i, held))
      if (d < near) [best, near] = [i, d]
    })
    return best
  }
  /** Whether the model is too small on this screen to hit a place with a thumb. */
  function cramped() {
    if (v.view) return false
    const seenFrom = rules.places.flatMap((_, i) =>
      giant(i) ? [middle(i).sub(v.world.camera).normalize()] : [],
    )
    return seenFrom.some((a, i) => seenFrom.some((b, j) => j < i && a.distanceTo(b) * scale() < 28))
  }

  function commit(next: Desk) {
    state = next
    tries = 0
    v.save(rules.pack(state), rules.complete(state) ? rules.pack(state, true) : '')
  }
  function start(act: Act) {
    queue.push(act)
  }
  const drop = () => {
    held = -1
    dragged = false
    aim = -1
  }
  /** Everything as it is, at once. */
  function settle() {
    queue = []
    drop()
    calm()
    p.dust.clear()
    show.rest(state)
    p.him.reset()
  }

  /** Take a thing in the hand. */
  function take(i: number, drag = false) {
    held = i
    grip = -1
    dragged = drag
    since = 0
    aim = -1
    const s = seen[i]!
    wish.copy(s.at).addScaledVector(up, seat(state, i).giant ? 0.3 : 0.2)
    if (v.world.still) {
      // Without motion the thing simply stands a little higher and is lit.
      s.at.copy(wish)
      audio.play('tap')
    } else start(lift(i, state))
  }
  function* lift(i: number, from: Desk): Act {
    grip = i
    if (seen[i]!.rise < sky) yield* show.tug(i)
    else audio.play(i === glass ? 'glass' : i === rules.ruler ? 'wood' : 'cloth', i === glass ? 1108 : 0)
    show.leave(i, from)
  }
  /** Put the thing in the hand down where it was. */
  function giveBack() {
    const i = held
    drop()
    if (i < 0) return
    if (v.world.still) show.rest(state)
    else start(show.back(i, state))
  }
  /** Try to put it somewhere. */
  function put(place: number) {
    const i = held
    drop()
    if (i < 0) return
    const lifted = !v.world.still
    const next = rules.put(state, i, place)
    if (next !== state) {
      const before = state
      commit(next)
      if (v.world.still) settle()
      else start(show.move(i, place, before, next, lifted))
      // On a small screen the camera came close to the model. The giant lands outside.
      if (flew) {
        flew = false
        if (v.view === 'table') v.move('')
      }
    } else if (state.at[i] === place) {
      if (lifted) start(show.back(i, state))
      else show.rest(state)
    } else if (v.world.still) {
      show.rest(state)
      why(i, place)
    } else start(show.refuse(i, place, state, lifted))
  }
  /** Without motion a picture has to say what is in the way. */
  function why(i: number, place: number) {
    audio.play('tap')
    const other = state.at.findIndex((at, j) => j !== i && at === place && place !== bench)
    if (other >= 0) hand.shiver(other)
    mark(place, i, 1)
    ping = 0
  }
  function cover() {
    const next = rules.cover(state)
    if (next === state) {
      hand.shiver(glass)
      hand.shiver(candle)
      audio.play('tap')
      return
    }
    commit(next)
    if (v.world.still) settle()
    else start(show.cover(next))
  }
  const coverable = (a: number, b: number) =>
    !hand.pair &&
    ((a === glass && b === candle) || (a === candle && b === glass)) &&
    state.at[glass] === bench &&
    state.at[candle] === bench

  /** A tap on a thing. */
  function touch(i: number) {
    if (held < 0) {
      if (cramped() && giant(state.at[i]!)) return close()
      take(i)
    } else if (i === held) {
      // A second tap on the pair lifts the glass off the candle.
      if (i === candle && state.covered && !giant(state.at[candle]!)) {
        drop()
        if (!v.world.still) {
          start(show.back(i, state))
          start(show.wait(0.05))
        }
        cover()
      } else giveBack()
    } else if (coverable(held, i)) {
      const mine = held
      drop()
      if (v.world.still) show.rest(state)
      else if (mine !== glass) start(show.back(mine, state))
      cover()
    } else if (state.at[i] === bench || state.at[i] === spent) {
      giveBack()
      take(i)
    } else put(state.at[i]!)
  }
  function close() {
    flew = true
    v.move('table')
  }

  // Rings of light on the ground: small ones for every free place, and a bright
  // one where the thing in the hand would stand.
  function mark(place: number, thing: number, amount: number) {
    const [x, y, z, r] = around(thing, place)
    stir.ring.value[place]!.set(x, y, z, r)
    stir.shine.value[place] = amount
  }
  function light() {
    const shine = stir.shine.value
    rules.places.forEach((_, i) => {
      const taken = state.at.some((at, j) => j !== held && at === i && i !== bench)
      let goal = 0
      if (held >= 0 && !(taken && i !== aim)) {
        const hint = since < 0.3 ? 0 : 0.34 + 0.4 * exp(-1.1 * (since - 0.3))
        goal = i === aim ? 1.15 : i === rules.lock && state.at[rules.key] === spent ? 0 : hint
      }
      const now = shine[i]! + (goal - shine[i]!) * 0.16
      if (now > 0.012 || goal > 0) mark(i, max(0, held), now)
      else shine[i] = 0
    })
  }
  /** A ring that runs out from a touched spot, on the island and in the model alike. */
  function touchGround(at: T.Vector3) {
    stir.ring.value[rings - 1]!.set(at.x, at.y, at.z, 0.1)
    ping = 0
    audio.play('chime', 622)
    p.him.look(at, 1.6)
  }

  /** The boat has run into its chain. What stands on the chain feels it, and so does everybody else. */
  function stopped() {
    const at = seen[rules.teapot]!.at
    const { x, y, z } = outside(at)
    hand.rock(rules.teapot, 1.7)
    thump(x, z + 1.6, 0.24)
    p.dust.burst(dust, { x, y, z: z + 0.5 }, 0xe0d6c0, 0.38, 1.1, 1.1)
    if (held < 0 && !queue.length) p.him.look(at, 2.2)
    // Everybody has heard it after a few times.
    audio.play('haul', tries++ < 3 ? 1 : 0.4)
  }

  function follow(dt: number) {
    since += dt
    if (held < 0 || grip !== held) return
    const s = seen[held]!
    if (!dragged) {
      const home = seat(state, held)
      wish.copy(home.at).addScaledVector(up, (home.giant ? 0.3 : 0.2) + 0.012 * sin(time * 2.1))
      hand.loom(held, +home.giant, undefined, home.giant ? 0.45 : 0)
    }
    const d = hand.drift[held]!
    // A spring that does not overshoot. Heavy things take their time.
    const k = dragged ? 15 : s.rise < sky ? 4.6 : 8
    const push = ndc
      .copy(wish)
      .sub(s.at)
      .multiplyScalar(k * k)
    d.addScaledVector(push.addScaledVector(d, -2 * k), min(dt, 0.02))
    s.at.addScaledVector(d, min(dt, 0.02))
    if (dragged) {
      const inside = above(s.at)
      s.rise += (sky * (1 - inside) - s.rise) * (1 - exp(-dt * 5))
      if (inside < 0.02 && s.rise > sky - 1.4) s.rise = sky
      if (inside > 0) hand.loom(held, inside, undefined, 0.75 * inside)
      s.turn.slerp(aim >= 0 ? seat(over(aim), held).turn : q.identity(), 1 - exp(-dt * 7))
    }
    p.him.look(s.rise < 3 && since % 5 > 2.6 ? outside(s.at).addScaledVector(up, s.rise + 1) : s.at, 0.7)
  }
  const over = (place: number): Desk => ({
    ...state,
    at: state.at.map((at, i) => (i === held ? (place === rules.lock ? spent : place) : at)),
  })

  /** Where a dragged thing hangs: on the ray of the finger, as deep as the places around it. */
  function reachFor(target: T.Vector3) {
    look(target)
    aim = placeAt(56)
    if (aim >= 0) {
      const [x, y, z] = seat(over(aim), held).at.toArray()
      wish.set(x, y, z)
      if (aim === rules.lock) wish.z += 0.3
      wish.y += giant(aim) ? flying : 0.24
      return
    }
    let deep = 0,
      sum = 0
    for (let i = 0; i < rules.places.length; i++) {
      const at = i === bench ? seat(over(bench), held).at : middle(i, held)
      const w = 1 / (away(at) + 25) ** 2
      sum += w
      deep += w * at.distanceTo(ray.origin)
    }
    ray.at(deep / sum, wish)
    // Above the finger, so that one sees what one carries.
    wish.addScaledVector(up, (48 / scale()) * (deep / sum))
  }

  return {
    get state() {
      return state
    },
    get held() {
      return held
    },
    get idle() {
      return !queue.length && held < 0 && !p.bird.flying
    },
    middle,
    hand,
    show,
    settle,
    hit(id: string, point: T.Vector3) {
      // From the keyboard comes only a name.
      const seenAt = point.lengthSq() > 0
      const [kind, n] = id.split('-') as [string, string]
      if (v.ending) return
      if (id === 'cover') {
        if (held >= 0) giveBack()
        return cover()
      }
      if (!seenAt) {
        if (folk.some(([mesh]) => mesh.userData.action === id)) greet(id)
        else if (kind === 'thing') touch(+n)
        else if (kind === 'place') {
          if (held >= 0) put(+n)
          else touchGround(new T.Vector3(...around(candle, +n).slice(0, 3)))
        }
        return
      }
      if (kind === 'giant') {
        // Far too heavy. But the small one on the table trembles.
        const i = hand.pair && +n === glass ? candle : +n
        if (held === i) return giveBack()
        hand.shiver(i, 1.5)
        audio.play('strike', 220)
        p.him.look(seen[i]!.at, 2)
        return
      }
      look(point)
      const thing = thingAt()
      if (held < 0) {
        if (n === undefined && kind !== 'model' && thing < 0) return greet(id)
        if (kind === 'model' && cramped()) return close()
        if (thing >= 0) return touch(thing)
        if (id === 'place-1' && state.at[rules.key] !== spent) {
          if (!queue.length) start(show.rattle())
          return
        }
        if (kind === 'model') audio.play('tap')
        return
      }
      if (kind === 'model' && cramped()) return close()
      const place = placeAt()
      if (thing === held || (thing >= 0 && coverable(held, thing))) return touch(thing)
      // Everything has its own spot on the bench, drawn on the paper, close to that of others.
      const own = away(middle(bench, held))
      if (state.at[held] !== bench && own < reach && (thing < 0 || own < away(centre(thing).clone())))
        return put(bench)
      if (place >= 0 && (kind !== 'thing' || thing < 0 || state.at[thing] !== bench)) return put(place)
      if (thing >= 0) return touch(thing)
      if (id === 'place-0') return put(bench)
      giveBack()
    },
    touchGround,
    giveBack,
    /** A finger pulls. Returns whether it has got hold of something. */
    drag(hit: Hit) {
      const [kind] = hit.key.split('-')
      if (!['thing', 'model', 'place'].includes(kind!)) return false
      if (v.ending) return true
      if (!dragged) {
        look(hit.point)
        const i = thingAt()
        if (i < 0 || queue.length) return i >= 0
        if (held !== i) {
          if (held >= 0) giveBack()
          take(i, true)
        }
        dragged = true
      }
      if (!hit.target) return true
      reachFor(hit.target)
      if (v.world.still) {
        seen[held]!.at.copy(wish)
        seen[held]!.rise = above(wish) > 0.5 ? 0 : sky
      }
      return true
    },
    release(over?: () => Hit | undefined) {
      if (!dragged) return
      const place = aim
      const i = held
      if (!over || i < 0) return giveBack()
      const other = thingAt(i)
      if (other >= 0 && coverable(i, other) && place < 0) {
        drop()
        if (v.world.still) show.rest(state)
        else if (i !== glass) start(show.back(i, state))
        return cover()
      }
      if (place >= 0) return put(place)
      // Anywhere near the bench means the bench.
      if (away(middle(bench, i)) < 130 || abs(wish.z - 5.5) < 0.9) return put(bench)
      giveBack()
    },
    normal() {
      return ndc.copy(v.world.camera).sub(v.world.target).normalize().clone()
    },
    reset(text: string) {
      state = rules.unpack(text)
      flew = false
      settle()
      if (rules.complete(state)) v.save(rules.pack(state), rules.pack(state, true))
    },
    tick(dt: number) {
      time += dt
      // A long list of wishes is worked off a little faster.
      const step = dt * (1 + 0.8 * max(0, queue.length - 1))
      for (const act of queue.slice(0, 1)) if (act.next(step).done) queue.splice(queue.indexOf(act), 1)
      follow(dt)
      light()
      ping += dt
      hand.tick(dt)
      p.him.tick(dt)
      p.bird.tick(dt)
      if (p.crew.tick(dt)) stopped()
      p.dust.tick(dt)
      p.spout.tick(dt)
      p.trickle.tick(dt)
    },
    draw(now: number, dt: number) {
      const still = v.world.still
      if (still) {
        light()
        if (held >= 0) for (let i = 0; i < 12; i++) light()
      }
      const age = still ? (ping < 9 ? 0.3 : 9) : ping
      stir.ring.value[rings - 1]!.w = 0.15 + 2.1 * (1 - exp(-2.4 * age))
      stir.shine.value[rings - 1] = age < 2 ? 1.1 * exp(-2.1 * age) : 0
      stirring(dt, still)
      hand.draw(still ? 0 : now)
      small.forEach((mesh, i) => {
        mesh.position.copy(seen[i]!.at).addScaledVector(up, height[i]! * 0.5)
        mesh.visible = movable(i) && !(i === glass && hand.pair)
      })
      large.forEach((mesh, i) => {
        const s = seen[i === glass && hand.pair ? candle : i]!
        mesh.visible = s.rise < 2
        mesh.position.copy(outside(s.at)).addScaledVector(up, height[i]! * 3.5)
        mesh.quaternion.copy(s.turn)
      })
      for (const [mesh, body, high] of folk)
        if (body) mesh.position.copy(body.getWorldPosition(ndc)).addScaledVector(up, high)
      model.visible = true
      return queue.length > 0 || held >= 0
    },
    dispose() {
      for (const g of boxes) g.dispose()
      unseen.dispose()
    },
    spots,
  }
}

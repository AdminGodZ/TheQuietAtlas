import * as T from 'three'
import { chapter } from '../../world/isles/stage'
import { prepare, type Library } from '../../world/isles/finishes'
import { music } from '../../world/isles/sound'
import { action } from '../../world/craft'
import { light, opening, orbit, tour, views } from './tour'
import { finish, press } from './paper'
import { binding } from './book'
import { mouse } from './mouse'
import { sea } from './sea'
import { cueing, span, theatre } from './theatre'
import { touch, workshop } from './toys'
import { nearest, play } from './play'
import { book as size, spot } from './folding'
import * as rules from './rules'
import site from './layout.json'
import asset from '../../assets/paper-harbour/paper.glb?url'

export const load = prepare(asset, makeIsland, finish)
export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const audio = music([0, 2, -2])
    const [towerX, towerZ] = site.light.at as [number, number]
    const floor = size.level + size.board + size.block
    const lens = new T.Vector3(towerX, floor + 4.84, towerZ)
    const show = theatre(v, lens)
    yield
    const book = binding(v, touch)
    yield
    const hero = mouse(v, book.pages)
    // The same pair of feet on both pages, as they were pressed on each other.
    const prints = [0, 1].map((i) => {
      const print = v.parts.piece('Prints')
      print.rotation.y = Math.PI
      print.scale.x = i ? -1 : 1
      print.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        o.castShadow = false
        o.raycast = () => {}
      })
      return print
    })
    yield
    const water = sea(v)
    const desk = workshop(audio)
    yield
    // Every place of a path can be tapped, on whichever page it lies.
    const target = new T.CylinderGeometry(0.76, 0.76, 0.16, 14),
      edge = new T.BoxGeometry(1.7, 1.1, size.deep + 1.2),
      tab = new T.BoxGeometry(2.4, 1.1, 1.3)
    const unseen = new T.MeshBasicMaterial({ visible: false })
    rules.printed.forEach((there, i) => {
      if (!there) return
      const h = action(new T.Mesh(target, unseen), 'spot-' + i, 'Path on the ' + rules.where(i))
      h.name = 'Pick volume'
      h.position.set(...spot(i))
      ;(rules.page(i) ? book.right : book.pages).add(h)
    })
    // The outer edge of the right half and the tab on it, wide enough for a thumb.
    for (const [box, x, z] of [
      [edge, size.wide + 0.65, 0],
      [tab, size.wide + 0.3, site.handle],
    ] as const) {
      const rim = action(new T.Mesh(box, unseen), 'book-edge', 'Close the book')
      rim.name = 'Pick volume'
      rim.position.set(x, -0.32, z)
      // The keyboard marks the first piece of a kind, which should be the tab.
      book.right.add(rim)
      book.right.children.unshift(book.right.children.pop()!)
    }

    // From where the camera meets the mouse, wherever it stands. Close to the
    // town it would be in the way of the page and steps back in time.
    const frames = { ...views, mouse: { ...views.mouse! } },
      turns: Record<string, number> = site.portraits
    let met: number = rules.start
    function meet(at: number) {
      met = at
      const [x, , z] = spot(at)
      frames.mouse.target = [x + 0.1, 1.6, z]
      frames.mouse.yaw = turns[at] ?? 0.5
    }
    // The place that somebody aims at behind the mouse, which hides a bit of the page.
    function beyond(point: T.Vector3) {
      const eye = v.world.camera,
        far = (eye.y - floor) / Math.max(0.01, eye.y - point.y)
      const x = eye.x + (point.x - eye.x) * far,
        z = eye.z + (point.z - eye.z) * far
      const at = nearest(x, z)
      if (at < 0 || at === game.state.at) return -1
      const [a, , c] = spot(at)
      return Math.hypot(a - x, c - z) < 0.5 ? at : -1
    }
    function follow() {
      if (v.view !== 'mouse' || met === game.state.at || !game.open) return
      meet(game.state.at)
      v.world.inspect(frames.mouse)
    }
    const clear = () => {
      const { x, y, z } = v.world.camera
      if (v.view && Math.abs(z) < size.deep / 2 + 1 && Math.hypot(x, y) < size.wide + 2) v.move('')
    }
    const game = play(v, { book, hero, water, desk, prints, audio, clear })
    // The flame on its last way, from the paw to the lamp.
    const spark = v.parts.piece('Flame')
    spark.raycast = () => {}
    spark.visible = false
    const paw = new T.Vector3(),
      door = new T.Vector3(towerX + 0.1, floor + 0.55, towerZ + 0.9)
    let last = 0
    const passed = (t: number, now: number) => last < t && now >= t
    function ending(now: number) {
      if (passed(cueing.leave, now)) {
        hero.carry(false)
        hero.look(towerX, 4.5, towerZ, 9)
        audio.play('spark')
      }
      if (passed(cueing.climb, now)) audio.play('lantern', 392)
      if (passed(cueing.lens, now)) {
        audio.play('lamp')
        audio.play('chime', 784)
        hero.feel('joy')
        water.gust(false, 0.35)
      }
      if (passed(cueing.dusk, now)) {
        desk.night(true)
        audio.play('gear')
      }
      if (passed(cueing.moon, now)) audio.play('glass', 587)
      if (passed(cueing.bow, now)) {
        hero.look(1, 6, 26, 6)
        hero.feel('bow')
      }
      if (passed(7.4, now)) hero.feel('hello')
      last = now
    }
    let tease = 0
    function step(dt: number) {
      tease = desk.tick(dt)
      water.tick(dt)
      game.tick(dt)
      follow()
      if (v.ending) ending(v.celebration)
    }
    // For pictures of a single moment: stop the clock, then move it by hand.
    const hand = { stopped: false }
    if (import.meta.env.DEV)
      Object.assign(globalThis, {
        paper: {
          game,
          hero,
          desk,
          press,
          world: v.world,
          run(seconds: number) {
            hand.stopped = true
            for (let i = 0; i < Math.round(seconds * 120); i++) step(1 / 120)
            v.world.invalidate(true)
          },
          go: () => (hand.stopped = false),
        },
      })
    return [
      {
        opening,
        views: frames,
        light,
        orbit,
        tour,
        audio,
        ownHorizon: true,
        probe: [0.4, 3.4, 3.2],
        optics: { bloom: 0.5, defocus: 0.35, haze: 0.15, vignette: 0.3 },
        duration: span,
        reveal: 1.6,
      },
      {
        reset(text) {
          last = tease = 0
          show.reset()
          game.reset(text)
          spark.visible = false
        },
        tick(dt) {
          if (!hand.stopped) step(dt)
        },
        settle() {
          game.settle()
          follow()
          if (!v.ending) return
          hero.stand(game.state.at, false)
          desk.rest(true)
        },
        draw() {
          game.draw()
          water.draw(v.world.camera)
          const now = v.world.still && v.ending ? span : v.celebration
          show.draw(now, v.ending, tease)
          const u = (now - cueing.leave) / (cueing.climb + 0.12 - cueing.leave)
          spark.visible = v.ending && u > 0 && u < 1
          if (spark.visible) {
            const [x, , z] = spot(rules.goal)
            paw.set(x + 0.3, floor + 1.3, z + 0.2).lerp(door, u)
            spark.position.copy(paw)
            spark.position.y += 1.5 * Math.sin(Math.PI * u)
            spark.scale.setScalar(0.72 - 0.3 * u)
            spark.rotation.y = 5 * u
          }
        },
        after: () => game.idle,
        place(id) {
          if (id === 'mouse') meet(game.state.at)
        },
        normal: (key) => (key === 'book-edge' ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0)),
        hit(id, point) {
          // From the keyboard comes only a name.
          const seen = point.lengthSq() > 0
          if (id.startsWith('spot-')) game.walk(+id.slice(5))
          else if (id === 'book-edge' || id === 'cover') game.fold()
          else if (id === 'left' || id === 'right') {
            // Next to a place still means the place.
            const at = nearest(point.x, point.z)
            if (at >= 0) game.walk(at)
            else audio.play('tap')
          } else if (id === 'hero' && seen && beyond(point) >= 0) game.walk(beyond(point))
          else if (id === 'hero') {
            hero.feel('hello')
            audio.play('voice', 1980)
          } else if (id === 'flame' || id === 'tower') {
            // The brazier and the lighthouse mean the places in front of them.
            const at = id === 'flame' ? rules.lamp : rules.goal
            if (rules.route(game.state.at, at).length > 1) game.walk(at)
            else if (id === 'flame') {
              desk.flare()
              audio.play('spark')
            } else desk.play(id)
          } else if (id === 'skiff') {
            water.nudge(point.x, seen ? point.z : 9)
            audio.play('boat')
          } else desk.play(id)
          if (seen) hero.look(point.x, Math.max(0, point.y - floor), point.z, 1.3)
        },
        notice(id, point) {
          if (id && id !== 'lake') hero.look(point.x, Math.max(0, point.y - floor), point.z, 0.7)
        },
        drag(hit, dx) {
          if (hit.key === 'book-edge') {
            game.drag(hit.point, hit.target)
            return true
          }
          return desk.drag(hit.key, hit.point, hit.target, dx)
        },
        release() {
          game.release()
          desk.release()
        },
        dispose() {
          for (const g of [target, edge, tab, unseen]) g.dispose()
          water.dispose()
          show.dispose()
        },
      },
    ]
  })
}

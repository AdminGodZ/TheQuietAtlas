import * as T from 'three'
import { prepare } from '../../world/isles/finishes'
import { chapter } from '../../world/isles/stage'
import { music } from '../../world/isles/sound'
import type { Library } from '../../world/isles/finishes'
import model from '../../assets/modelmakers-isle/isle.glb?url'
import layout from './layout.json'
import { picture } from '../../world/detail'
import { horizon, sky } from './air'
import { crowd, maker, seagull } from './crew'
import { lawn } from './lawn'
import { giantShadow, heart } from './nest'
import { ajar, perch, placed } from './poses'
import {
  biscuit,
  candle,
  garden,
  glass,
  gull,
  initial,
  key,
  opened,
  pier,
  tower,
  unpack,
  well,
  type Desk,
} from './rules'
import { bay } from './sea'
import { dress } from './surfaces'
import { noon, opening, orbit, tour, views } from './tour'
import { flame, tumbler } from './tumbler'
import { waiting } from './waiting'

export const load = prepare(model, makeIsland, dress)
const near = [0, 1] as const
const small = [0, 1, 2] as const

export function makeIsland(create: Library) {
  return chapter(create, function* (v) {
    const { root } = v.world
    const { piece } = v.parts
    sky(root)
    const ground = piece('Island')
    const water = bay(root, ground, horizon)
    const grass = lawn(root, ground, v.world.software ? 4000 : 9000)
    yield
    const fine = crowd(ground, near),
      plain = crowd(piece('Coarse'), [2], false),
      crumb = crowd(piece('Crumb'), [3, 4], false)
    crowd(piece('Clouds'), near, false)
    const old = piece('Maker')
    const him = maker(old)
    crowd(old, near)
    yield
    const doors = [crowd(piece('DoorLeft'), small), crowd(piece('DoorRight'), small)] as const
    const gates = [crowd(piece('GateWest'), small), crowd(piece('GateEast'), small)] as const
    const crew = waiting(root, v.parts, small)
    const hose = [crowd(piece('HoseFlat'), small), crowd(piece('HoseFull'), small)] as const
    const bird = seagull(v.parts)
    const nest = crowd(piece('GullNest'), small)
    yield
    const [cup, bit, pot, wax, bun, stick] = ['Glass', 'Key', 'Teapot', 'Candle', 'Biscuit', 'Ruler'].map(
      (name) => piece(name),
    ) as [T.Object3D, T.Object3D, T.Object3D, T.Object3D, T.Object3D, T.Object3D]
    const home = piece('KeyNest', bit),
      swallows = piece('Swallows', bit),
      crumbs = piece('Crumbs', bun)
    const lid = piece('TeapotLid', pot)
    const fire = flame(wax)
    fire.mesh.position.set(0.016, layout.things.candle.height + 0.03, 0.006)
    const things = [
      { root: cup, ...tumbler(cup, giantShadow) },
      crowd(bit, near),
      crowd(pot, near),
      crowd(wax, near),
      crowd(bun, near),
      crowd(stick, near),
    ]
    const audio = music([-0.9, 3.6, 3])
    let state: Desk = initial()
    /** Every level is as fine as its size on the screen deserves. */
    function detail() {
      const lens = picture.eye?.projectionMatrix.elements[5] ?? 4
      const unit = (picture.height * lens) / (2 * v.world.camera.distanceTo(heart))
      const model = unit > 55
      const n = unit > 230 ? 3 : model ? 2 : 1
      fine.levels([0, 1, 2].slice(0, n))
      plain.levels([n], 0)
      crumb.levels([n + 1, n + 2], 0)
      grass.model(model)
    }

    function show(s: Desk) {
      state = s
      things.forEach((thing, i) => {
        const p = placed(s, i)
        thing.root.position.copy(p.at)
        thing.root.quaternion.copy(p.turn)
        thing.levels(p.levels)
        if (i === candle) fire.levels(p.levels)
      })
      fire.mesh.visible = s.lit
      home.visible = swallows.visible = s.at[key] === garden
      crumbs.visible = s.at[biscuit] === pier
      lid.rotation.z = 0
      hose[0].root.visible = s.at[glass] === well
      hose[1].root.visible = !hose[0].root.visible
      const swing = opened(s) ? ajar : 0
      doors[0].root.rotation.y = -swing * 0.94
      doors[1].root.rotation.y = swing
      gates[0].root.rotation.y = s.sea ? -1.35 : 0
      gates[1].root.rotation.y = s.sea ? 1.35 : 0
      crew.show(s)
      water.fill(s.sea ? 1 : 0)
      const at = perch(s)
      bird.root.position.copy(at.at)
      bird.root.quaternion.copy(at.turn)
      nest.root.visible = gull(s) && s.at.every((place) => place !== tower)
      v.world.invalidate(true)
    }
    return [
      {
        opening,
        views,
        light: noon,
        probe: [1.5, 5.5, 0.5],
        tour,
        orbit,
        audio,
        submerged: true,
        ownHorizon: true,
        optics: { bloom: 0.5, defocus: 0.35, haze: 0.1 },
      },
      {
        reset(text) {
          show(unpack(text))
        },
        tick() {},
        settle() {},
        draw(time) {
          him(time)
          bird.animate(time, state.at[biscuit] === pier)
          crew.animate(time)
          detail()
        },
        hit() {},
        place() {},
        dispose() {
          water.dispose()
          crew.dispose()
          things[0]!.root.removeFromParent()
        },
      },
    ]
  })
}

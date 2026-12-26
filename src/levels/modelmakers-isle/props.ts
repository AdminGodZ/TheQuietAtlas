import * as T from 'three'
import { noiseMap } from '../../world/materials'
import { picture } from '../../world/detail'
import type { Visit } from '../../world/isles/stage'
import { horizon, sky } from './air'
import { actor, maker, seagull, type Actor } from './crew'
import { lawn } from './lawn'
import layout from './layout.json'
import { heart, times } from './heart'
import { nested, nesting, shadowing } from './nest'
import { puffs, stream } from './puffs'
import { bay } from './sea'
import { stir } from './stir'
import { flame, tumbler } from './tumbler'
import { waiting } from './waiting'

const small = [0, 1, 2] as const,
  alone = [0] as const

/** Everything that stands on the island, at all of its sizes. */
export function* props(v: Visit) {
  const { root, software } = v.world
  const { parts } = v
  sky(root)
  const land = parts.piece('Island', new T.Group())
  const water = bay(root, land, horizon)
  yield
  const grass = lawn(root, land, software ? 3000 : 9000)
  yield
  const ground = actor(parts, 'Island', [0, 1]),
    coarse = actor(parts, 'Coarse', [2], { casts: false, plain: false }),
    crumb = actor(parts, 'Crumb', [3, 4], { casts: false, plain: false }),
    clouds = actor(parts, 'Clouds', [0, 1], { casts: false })
  yield
  const old = actor(parts, 'Maker', small),
    him = maker(old.root)
  yield
  const make = (name: string, host?: T.Object3D) => actor(parts, name, small, { host })
  const doors = [make('DoorLeft'), make('DoorRight')] as const,
    gates = [make('GateWest'), make('GateEast')] as const,
    hose = [make('HoseFlat'), make('HoseFull')] as const,
    handle = make('PumpHandle'),
    nest = make('GullNest')
  const crew = waiting(root, parts, small),
    bird = seagull(parts, small)
  yield
  // The six things that can be taken in the hand.
  const cup = parts.piece('Glass'),
    clear = tumbler(cup, shadowing)
  const [bit, pot, wax, bun, stick] = ['Key', 'Teapot', 'Candle', 'Biscuit', 'Ruler'].map((n) => make(n)) as [
    Actor,
    Actor,
    Actor,
    Actor,
    Actor,
  ]
  const home = make('KeyNest', bit.root),
    swallows = make('Swallows', bit.root),
    crumbs = make('Crumbs', bun.root),
    lid = make('TeapotLid', pot.root)
  const fire = flame(wax.root)
  fire.mesh.position.set(0.016, layout.things.candle.height + 0.03, 0.006)
  const brim = pool(pot.root)
  const things = [
    { root: cup, list: clear.list },
    { root: bit.root, list: [...bit.list, ...home.list, ...swallows.list] },
    { root: pot.root, list: [...pot.list, ...lid.list, brim] },
    { root: wax.root, list: [...wax.list, fire] },
    { root: bun.root, list: [...bun.list, ...crumbs.list] },
    { root: stick.root, list: stick.list },
  ]
  const dust = puffs(root, small),
    spout = stream(root, small, 0.21),
    trickle = stream(root, small, 0.032)
  const lively = [old, ...doors, ...gates, ...hose, handle, nest, crew, bird].flatMap((a) => a.list)
  const all = [ground, coarse, crumb, clouds]
    .flatMap((a) => a.list)
    .concat(lively, ...things.map((t) => t.list))
  let deep: readonly number[] = small

  return {
    water,
    him,
    doors,
    gates,
    hose,
    handle,
    nest,
    crew,
    bird,
    things,
    fire,
    lid: lid.root,
    brim: brim.mesh,
    crumbs: crumbs.root,
    // Swallows only build in a key that has not been moved for a long time.
    swallows: [home.root, swallows.root],
    dust,
    spout,
    trickle,
    /** The levels at which small moving things can be seen at all. */
    get deep() {
      return deep
    },
    /** Every level is as fine as its size on the screen deserves. */
    detail(eye: T.Vector3) {
      const lens = picture.eye?.projectionMatrix.elements[5] ?? 4
      const sharp = picture.height * lens * 0.5
      const unit = sharp / Math.max(0.05, eye.distanceTo(heart))
      const lists: number[][] = [[0], [], [], [0]]
      for (let l = 1; l < 7; l++) {
        const pixels = unit * times ** -l
        if (pixels > 9) lists[0]!.push(l)
        else if (pixels > 2) lists[1]!.push(l)
        else if (pixels > 0.3) lists[2]!.push(l)
        if (pixels > 2.6 && l < 5) lists[3]!.push(l)
      }
      ground.levels(lists[0]!)
      coarse.levels(lists[1]!, 0)
      crumb.levels(lists[2]!, 0)
      clouds.levels(lists[0]!)
      if (deep.length !== lists[3]!.length) deep = lists[3]!
      for (const n of lively) n.levels(crew.gone && crew.afloat.has(n) ? alone : deep)
      for (const n of all) n.sharpen(eye, sharp)
      grass.sharpen(unit)
    },
    dispose() {
      water.dispose()
      crew.dispose()
      clear.dispose()
    },
  }
}
type Made<G> = G extends Generator<unknown, infer R> ? R : never
export type Props = Made<ReturnType<typeof props>>

/** Water inside the teapot. One sees it when the lid stands open. */
function pool(host: T.Object3D) {
  const m = new T.MeshStandardMaterial({ color: 0x5fc6c4, roughness: 0.06, envMapIntensity: 1.6 })
  m.name = 'Pool'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: noiseMap }
    shader.uniforms.breezy = stir.breeze
    nesting(shader)
    shader.fragmentShader =
      'uniform sampler2D grain;uniform float breezy;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `vec2 w=texture2D(grain,vSpot.xz*.7+breezy*.02).rg-.5;
 normal=normalize((viewMatrix*vec4(w.x*.3,1.,w.y*.3,0.)).xyz);`,
      )
  }
  m.customProgramCacheKey = () => 'nest-pool'
  const mesh = new T.Mesh(new T.CircleGeometry(0.128, 24).rotateX(-Math.PI / 2), m)
  mesh.position.y = 0.352
  mesh.receiveShadow = true
  mesh.raycast = () => {}
  host.add(mesh)
  return nested(mesh, small, false)
}

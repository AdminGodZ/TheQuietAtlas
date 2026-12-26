import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { sequence } from '../../world/craft'
import { clamp } from '../../world/motion'
import { bind } from './stitch'
import { light, evening as dark } from './tour'
import { morning } from './sky'
import { press } from './paper'
import { soft } from './spring'

const { sin, cos, PI, max } = Math
type Piece = {
  kind: string
  at: [number, number, number]
  turn: number
  size: number
  // What it does: stand in the water, sway on its threads, circle, wait above, sail in.
  way: 'stand' | 'hang' | 'circle' | 'wait' | 'sail'
  // When it comes, in seconds of the ending, and from where.
  late?: number
  from?: [number, number]
  // Only for a phone held upright, which sees much more of the sea.
  tall?: boolean
}
function scenery() {
  const r = sequence(4021)
  const all: Piece[] = []
  // Broken rows of waves, wider and paler with the distance.
  for (const [ring, far] of [30, 35, 41].entries()) {
    const n = [9, 11, 13][ring]!
    for (let i = 0; i < n; i++) {
      const a = (((i + 0.5) / n - 0.5) * 2 + 0.05 * (r() - 0.5)) * 1.95
      if (r() < 0.12) continue
      const d = far + 1.6 * (r() - 0.5)
      all.push({
        kind: 'Row' + ring,
        at: [d * sin(a), -0.12 - 0.05 * ring, -d * cos(a)],
        turn: -a + 0.12 * (r() - 0.5),
        size: 0.9 + 0.25 * r() + 0.12 * ring,
        way: 'stand',
      })
    }
  }
  for (const [kind, x, z, size] of [
    [0, -27, -33, 1],
    [1, -9.5, -42, 1.05],
    [2, 15, -41, 1],
    [1, 34, -25, 1.15],
    [2, -42, -8, 0.8],
    [0, 42, 3, 0.9],
  ] as const)
    all.push({ kind: 'Isle' + kind, at: [x, -0.1, z], turn: Math.atan2(-x, -z), size, way: 'stand' })
  for (const [kind, x, y, z, size] of [
    [0, -14.5, 8.6, -19, 1],
    [1, 5.8, 10.6, -24, 1.1],
    [2, 20, 8.2, -17.5, 0.9],
    [1, -27, 11.2, -14, 1.1],
    [2, -5, 13.8, -30, 1.15],
    [0, 31, 12, -8, 1],
  ] as const)
    all.push({ kind: 'Cloud' + kind, at: [x, y, z], turn: Math.atan2(-x, -z) * 0.6, size, way: 'hang' })
  for (const [x, y, z, turn] of [
    [-12.5, 6.4, -13, 0.5],
    [-9.8, 8.1, -16, 0.9],
    [13.6, 7.2, -13.5, -0.8],
    [17.5, 5.9, -11, -0.3],
  ] as const)
    all.push({ kind: 'Gull', at: [x, y, z], turn, size: 1, way: 'circle' })
  for (const [kind, x, y, z, size, way] of [
    ['Cloud0', -6.2, 6.6, -13.5, 0.72, 'hang'],
    ['Cloud2', 7.6, 7.4, -17, 0.8, 'hang'],
    ['Isle1', -6.8, -0.1, -23.5, 0.62, 'stand'],
    ['Isle0', 9.6, -0.1, -27.5, 0.62, 'stand'],
    ['Row0', 4.6, -0.14, -20.5, 0.72, 'stand'],
    ['Row0', -7.4, -0.14, -18.4, 0.6, 'stand'],
    ['Row0', 0.6, -0.14, -14.6, 0.5, 'stand'],
  ] as const)
    all.push({ kind, at: [x, y, z], turn: Math.atan2(-x, 40 - z) * 0.5, size, way, tall: true })
  all.push({ kind: 'Moon', at: [5.1, 6.35, -6.6], turn: 0.12, size: 1, way: 'wait', late: 3.7 })
  const stars: [number, number, number][] = [
    [0.5, 6.9, -6.7],
    [-4.4, 6.7, -6.6],
    [3.4, 7.3, -7],
    [8.9, 6.9, -6.8],
    [11.2, 5.2, -4.6],
    [-10.6, 5.4, -5],
    [-3.5, 5.1, 0.2],
    [6.2, 4.9, 1.2],
    [9.9, 4.3, 4.2],
    [-9.4, 4.5, 3.4],
    [2.4, 5.6, -1.2],
    [-12.4, 3.6, 0.4],
    [12.6, 3.7, -0.6],
  ]
  stars.forEach((at, i) =>
    all.push({
      kind: 'Star' + (i % 3),
      at,
      turn: 0.5 * (r() - 0.5),
      size: 0.85 + 0.4 * r(),
      way: 'wait',
      late: 3.9 + 1.5 * r(),
    }),
  )
  for (const [kind, x, z, fromX, fromZ, late] of [
    ['SailA', -13.8, -8.6, -34, -14, 3.0],
    ['SailB', 13.4, -9.4, 35, -13, 3.3],
    ['SailC', -15.2, -2.4, -36, 2, 3.7],
  ] as const)
    all.push({ kind, at: [x, -0.12, z], turn: 0, size: 2.1, way: 'sail', late, from: [fromX, fromZ] })
  return all
}

// How long the ending lasts, and when its parts begin.
export const span = 8.4
export const cueing = { leave: 0.7, climb: 1.35, lens: 3.15, dusk: 2.7, moon: 3.7, bow: 5.7 }

// The morning, and the paper evening that comes with the light.
export function theatre(v: Visit, tower: T.Vector3) {
  const { root } = v.world
  const day = morning(root)
  const pieces = scenery()
  const stage = new T.Group()
  stage.name = 'Paper theatre'
  root.add(stage)
  const { bones, meshes } = bind(
    v,
    pieces.map((_, i) => 'Prop ' + i),
    stage,
    { kind: (name) => pieces[+name.slice(5)]!.kind },
  )
  // They are too far away to throw a shadow on the book.
  for (const m of meshes) {
    m.castShadow = false
    // The water only mirrors what shines. Threads would run through it like rain.
    if (m.name === 'Card Tissue') continue
    m.onBeforeRender = (_, __, camera) => m.geometry.setDrawRange(0, camera.position.y < 0 ? 0 : Infinity)
  }
  const lantern = new T.PointLight(0xffb45e, 0, 19, 1.5)
  lantern.position.copy(tower)
  root.add(lantern)
  const ray = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { power: { value: 0 } },
    vertexShader: `varying float far;varying vec3 n,e;
      void main(){
        far=uv.y;
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;e=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `uniform float power;varying float far;varying vec3 n,e;
      void main(){
        float edge=pow(abs(dot(normalize(n),normalize(e))),1.7);
        float a=power*edge*(.62*pow(far,3.)+.09*far)*smoothstep(1.,.96,far);
        gl_FragColor=vec4(vec3(1.,.74,.42)*a,a);
        #include <colorspace_fragment>
      }`,
  })
  const cone = new T.CylinderGeometry(0.16, 2.3, 27, 40, 1, true).translate(0, -13.5, 0).rotateZ(PI / 2)
  const beams = new T.Group()
  beams.name = 'Beams'
  for (const s of [0, PI]) {
    const b = new T.Mesh(cone, ray)
    b.rotation.y = s
    b.raycast = () => {}
    beams.add(b)
  }
  beams.position.copy(tower)
  beams.visible = false
  root.add(beams)

  const c = new T.Color(),
    d = new T.Color()
  let shown = -1
  function shade(f: number) {
    f = Math.round(f * 160) / 160
    if (f === shown) return
    const first = shown < 0
    shown = f
    day(1, f)
    press.dusk.value = f
    if (first && !f) return
    const col = (a: number, b: number) => c.set(a).lerp(d.set(b), f).getHex()
    const mix = (a: number, b: number) => a + (b - a) * f
    v.world.setLight?.({
      extent: light.extent,
      key: [
        light.key[0],
        light.key[1],
        light.key[2],
        mix(light.key[3], dark.key[3]),
        col(light.key[4], dark.key[4]),
      ],
      edge: [
        light.edge[0],
        light.edge[1],
        light.edge[2],
        mix(light.edge[3], dark.edge[3]),
        col(light.edge[4], dark.edge[4]),
      ],
      fill: [mix(light.fill[0], dark.fill[0]), col(light.fill[1], dark.fill[1])],
      sky: [col(light.sky[0], dark.sky[0]), col(light.sky[1], dark.sky[1]), mix(light.sky[2], dark.sky[2])],
      fog: [col(light.fog[0], dark.fog[0]), mix(light.fog[1], dark.fog[1])],
      sea: [col(light.sea[0], dark.sea[0]), col(light.sea[1], dark.sea[1]), col(light.sea[2], dark.sea[2])],
      shafts: col(light.shafts, dark.shafts),
      shadows: col(light.shadows, dark.shadows),
      saturation: mix(light.saturation, dark.saturation),
    })
    v.world.invalidate(true)
  }

  const q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    at = new T.Vector3(),
    size = new T.Vector3()
  return {
    // "t" counts the seconds of the ending. Before it, everything waits.
    draw(t: number, ending: boolean, tease = 0) {
      const time = v.world.lake.time
      const f = ending ? t : 0
      const upright = globalThis.innerWidth < 0.7 * globalThis.innerHeight
      press.climb.value = max(0, 4.9 * soft((f - cueing.climb) / 1.9), 2.6 * clamp(tease, 0, 1))
      const lit = soft((f - cueing.lens) / 0.3)
      const flash = lit * (1 + 1.5 * Math.exp(-2.2 * max(0, f - cueing.lens)))
      press.lens.value = max(flash, 0.1 * clamp(tease, 0, 1))
      press.wave.value = f > cueing.lens ? 0.01 + 6.2 * (f - cueing.lens) ** 1.12 : 0
      shade(soft((f - cueing.dusk) / 3))
      lantern.intensity = 46 * flash * (0.25 + 0.75 * press.dusk.value)
      beams.visible = lit > 0
      ray.uniforms.power!.value = lit * (0.2 + 0.8 * press.dusk.value)
      beams.rotation.set(0, 2.5 + 0.42 * max(0, f - cueing.lens) + (f >= span ? 0.42 * time : 0), 0.05)
      pieces.forEach((p, i) => {
        let [x, y, z] = p.at
        let turn = p.turn,
          tilt = 0,
          show = +(!p.tall || upright)
        if (p.way === 'stand') y += 0.09 * sin(0.7 * time + 1.7 * i)
        else if (p.way === 'hang') {
          tilt = 0.028 * sin(0.31 * time + 2 * i)
          x += 14 * sin(tilt)
          turn += 0.06 * sin(0.23 * time + i)
        } else if (p.way === 'circle') {
          const a = 0.5 * time + 2.2 * i
          x += 1.1 * cos(a)
          z += 1.1 * sin(a)
          y += 0.3 * sin(0.8 * time + i)
          turn = -a + PI / 2
          tilt = 0.2
        } else {
          const u = (f - p.late!) / (p.way === 'sail' ? 3.6 : 1.5)
          show = u > 0 ? 1 : 0
          if (p.way === 'wait') {
            // Let down on a thread. It stops with a jerk and swings out.
            const w = max(0, f - p.late! - 1.1)
            y += 15 * (1 - soft(u)) - 0.16 * Math.exp(-3 * w) * sin(9 * w)
            tilt = 0.11 * Math.exp(-0.5 * w) * sin(2.1 * w + i) + 0.022 * sin(0.6 * time + i)
            x += 6 * sin(tilt)
            turn += 0.3 * Math.exp(-0.4 * w) * sin(1.3 * w + i) + 0.12 * sin(0.37 * time + 1.3 * i)
          } else {
            const k = 1 - (1 - clamp(u, 0, 1)) ** 3
            x = p.from![0] + (x - p.from![0]) * k
            z = p.from![1] + (z - p.from![1]) * k
            y += v.world.lake.height(x, z)
            tilt = 0.05 * sin(1.1 * time + i) + 0.07 * (1 - k) * Math.sign(p.from![0])
          }
        }
        e.set(0, turn, tilt)
        const b = bones[i]!
        b.matrix.compose(at.set(x, y, z), q.setFromEuler(e), size.setScalar(show ? p.size : 1e-4))
        b.matrixWorldNeedsUpdate = true
      })
    },
    reset() {
      shown = -1
    },
    dispose() {
      cone.dispose()
      ray.dispose()
    },
  }
}

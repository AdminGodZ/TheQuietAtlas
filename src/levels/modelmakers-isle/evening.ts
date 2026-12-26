import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { horizon, middle, zenith } from './air'
import layout from './layout.json'
import { deeper } from './heart'
import { nestAt, nested } from './nest'
import type { Props } from './props'
import { spray } from './puffs'
import { glimmer } from './signal'
import { stir } from './stir'
import { dusk as dark, noon } from './tour'

const { sin, cos, PI, max, min, exp } = Math
const soft = (x: number) => T.MathUtils.smootherstep(x, 0, 1)

// How long the ending lasts, and when its parts begin.
export const span = 9.6
export const cues = { light: 0.7, wake: 1.25, sail: 2.1, rise: 4.7 }

// The colours of the sky are shared with the sea and the glass, so they are
// changed in place.
const day = [zenith, middle, horizon].map((c) => c.clone())
const night = [0x10235a, 0x4457a2, 0xf0a182].map((c) => new T.Color(c))
const warm = new T.Vector3(1, 0.62, 0.27)

/** The first evening on which the lighthouse is lit, on the island and in all its models. */
export function evening(v: Visit, p: Props) {
  const { root } = v.world
  const [x, y, z] = layout.places.tower as [number, number, number]
  const wick = new T.Vector3(x, y + 7 * layout.things.candle.height + 0.45, z)
  const post = new T.Group()
  post.position.copy(wick)
  root.add(post)
  const halo = glimmer(post, [0, 1, 2], 7.5)
  halo.mesh.visible = false

  // Two beams, as every proper lighthouse has.
  const power = { value: 0 }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { power },
    vertexShader: `
attribute vec3 nest;varying float far;varying vec3 n,e;
${nestAt}
void main(){
 far=uv.y;
 vec4 p=viewMatrix*vec4(nestAt((modelMatrix*vec4(position,1.)).xyz,nest.x),1.);
 n=normalMatrix*normal;e=-p.xyz;
 gl_Position=projectionMatrix*p;
}`,
    fragmentShader: `
uniform float power;varying float far;varying vec3 n,e;
void main(){
 float edge=pow(abs(dot(normalize(n),normalize(e))),1.8);
 float a=power*edge*(.5*pow(far,3.)+.13*far)*smoothstep(1.,.95,far);
 gl_FragColor=vec4(vec3(1.,.76,.43)*a,a);
 #include <colorspace_fragment>
}`,
  })
  m.name = 'Beam'
  const long = 34
  const cone = new T.CylinderGeometry(0.3, 2.9, long, 40, 1, true).translate(0, -long / 2, 0).rotateZ(PI / 2)
  const beams = new T.Group()
  for (const turn of [0, PI]) {
    const b = new T.Mesh(cone, m)
    b.rotation.y = turn
    b.raycast = () => {}
    b.renderOrder = 7
    beams.add(b)
    nested(b, [0, 1, 2], false)
  }
  beams.position.copy(wick)
  beams.visible = false
  root.add(beams)

  const hang = (i: number, at: T.Vector3, reach: number) => stir.lamp.value[i]!.set(at.x, at.y, at.z, reach)
  hang(0, wick, 15)
  hang(1, new T.Vector3(-5.6, 4.1, -2.6), 7.5)
  hang(2, new T.Vector3(-4.6, 2.7, -0.7), 3.2)
  // The lighthouse of the model shines at the one who built it.
  hang(5, deeper(wick.clone()).add(new T.Vector3(0, 0.1, 0)), 6)

  const c = new T.Color(),
    d = new T.Color(),
    at = new T.Vector3()
  let shown = 0,
    foam = 0
  function shade(f: number) {
    f = Math.round(f * 160) / 160
    if (f === shown) return
    shown = f
    ;[zenith, middle, horizon].forEach((colour, i) => colour.copy(day[i]!).lerp(night[i]!, f))
    stir.dusk.value = f
    const col = (a: number, b: number) => c.set(a).lerp(d.set(b), f).getHex()
    const mix = (a: number, b: number) => a + (b - a) * f
    const beam = (a: typeof noon.key, b: typeof noon.key) =>
      [mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2]), mix(a[3], b[3]), col(a[4], b[4])] as typeof noon.key
    v.world.setLight?.({
      extent: noon.extent,
      key: beam(noon.key, dark.key),
      edge: beam(noon.edge, dark.edge),
      fill: [mix(noon.fill[0], dark.fill[0]), col(noon.fill[1], dark.fill[1])],
      sky: [col(noon.sky[0], dark.sky[0]), col(noon.sky[1], dark.sky[1]), mix(noon.sky[2], dark.sky[2])],
      fog: [col(noon.fog[0], dark.fog[0]), mix(noon.fog[1], dark.fog[1])],
      sea: [col(noon.sea[0], dark.sea[0]), col(noon.sea[1], dark.sea[1]), col(noon.sea[2], dark.sea[2])],
      shafts: noon.shafts,
      shadows: col(noon.shadows, dark.shadows),
      saturation: mix(noon.saturation, dark.saturation),
    })
    v.world.invalidate(true)
  }

  return {
    /** "t" counts the seconds of the ending. Before it there is noon. */
    draw(t: number, time: number) {
      const on = t > 0
      shade(on ? soft((t - 0.25) / 3.4) : 0)
      const since = t - cues.light
      const lit = on ? soft(since / 0.4) : 0
      // The wick flares up, then burns steadily.
      const flash = lit * (1 + 1.6 * exp(-2.4 * max(0, since)))
      power.value = 0.95 * flash
      beams.visible = lit > 0
      const turn = 1.8 + 0.2 * max(0, since)
      beams.rotation.y = turn
      stir.beam.value.set(cos(turn), -sin(turn), 1.5 * lit * shown)
      halo.shine(0.42 * flash)
      const flicker = 1 + 0.05 * sin(time * 9.1) + 0.04 * sin(time * 14.3)
      stir.waking.value = on ? max(0, t - cues.wake) * 11 : 0
      const wake = (far: number) => soft((stir.waking.value - far) / 5)
      const glow = (i: number, strength: number) =>
        stir.glow.value[i]!.copy(warm).multiplyScalar(strength * flicker * shown)
      glow(0, 2.6 * flash)
      glow(1, 3.4 * wake(19))
      glow(2, 2.4)
      glow(3, 2.6 * wake(3))
      glow(4, 2.6)
      glow(5, 2.4 * lit)
      p.crew.lamps.forEach((lamp, i) => hang(4 - i, lamp.getWorldPosition(at), 4.5))
      p.crew.sail(max(0, t - cues.sail))
      if (on && t - cues.sail > 0.5 && t < span + 4 && time > foam) {
        foam = time + 0.45
        const { x, z, w } = stir.trail.value
        p.dust.burst(
          spray,
          { x: x + 1.7 * z, y: 0.08, z: stir.trail.value.y + 1.7 * w },
          0xcfe0f2,
          0.24,
          0.3,
          1.5,
        )
      }
    },
    /** The flame of the lighthouse stretches a little when it takes over from the sun. */
    flare: (t: number) =>
      1 + 0.35 * exp(-1.6 * max(0, t - cues.light)) * min(1, max(0, t - cues.light + 0.3) * 4),
    dispose() {
      shade(0)
      cone.dispose()
      m.dispose()
    },
  }
}

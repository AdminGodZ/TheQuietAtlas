import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { phase } from '../../world/isles/travel'
import { sequence } from '../../world/random'
import type { Painter } from './paint'
import site from './layout.json' with { type: 'json' }

// Things that have nothing to do with the way: a train that leaves and comes
// back, a clock without hands that strikes all the same, a fountain, the wind.
const { exp, sin, max, min, PI } = Math
const drops = `
in vec4 seed;
uniform vec3 mouth;
uniform float since;
out vec2 vAt;
out float vFade;
void main(){
  float t=since-seed.w*.5;
  float a=seed.x*6.2831853;
  vec3 p=mouth+vec3(sin(a),0.,cos(a))*(.03+(.25+.55*seed.y)*max(t,0.))+vec3(0.,(3.3+1.5*seed.z)*t-4.9*t*t,0.);
  Place at=where(p);
  bool mine=t>0.&&p.y>mouth.y-1.35&&(at.w==0||at.w==2||at.w==4);
  vec4 v=viewMatrix*vec4(p,1.);
  v.xy+=position.xy*(.018+.02*seed.y);
  vAt=position.xy;
  vFade=at.w==4?.6:1.;
  gl_Position=mine?projectionMatrix*v:vec4(2.,2.,2.,1.);
}`
const drop = `
in vec2 vAt;
in float vFade;
out vec4 result;
void main(){float r=length(vAt);result=vec4(vec3(.8,.95,.98)*vFade,smoothstep(1.,.5,r)*.85);}`

export function toys(v: Visit, painter: Painter, train: T.Object3D, audio: Song, world: () => number) {
  const { struck, spurt, gale } = painter.shared
  const random = sequence(77)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: 4 * 110 }, random), 4))
  g.instanceCount = 110
  const since = { value: 9 }
  const spray = new T.Mesh(
    g,
    new T.ShaderMaterial({
      name: 'Spray',
      glslVersion: T.GLSL3,
      uniforms: {
        ...painter.shared,
        since,
        mouth: { value: new T.Vector3(site.fountain[0], site.fountain[1]! + 1.85, site.fountain[2]) },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: painter.common + drops,
      fragmentShader: drop,
    }),
  )
  spray.name = 'Spray'
  spray.renderOrder = 7
  spray.frustumCulled = false
  spray.raycast = () => {}
  v.world.root.add(spray)
  // Seconds since each of them was touched.
  let away = 99,
    strokes = 0,
    pause = 0
  const start = train.position.x
  return {
    reset() {
      away = 99
      since.value = 9
      strokes = struck.value = spurt.value = gale.value = 0
    },
    hit(id: string) {
      const still = v.world.still
      if (id === 'train') {
        audio.play('whistle')
        if (!still && away > 12) away = 0
      } else if (id === 'clock') {
        audio.play('clock')
        if (!still) {
          struck.value = 1
          // Thirteen would be too many even for this clock.
          strokes = 2
          pause = 0.9
        }
      } else if (id === 'basin') {
        const w = world()
        audio.play(w === 3 ? 'glass' : w === 1 ? 'tap' : 'splash')
        if (!still && w !== 1 && w !== 3) since.value = 0
      } else if (id === 'flags') {
        audio.play('flap')
        v.gust(1.6)
      }
    },
    tick(dt: number) {
      const before = away
      away += dt
      if (before < 1.1 && away >= 1.1) audio.play('steam')
      since.value += dt
      spurt.value = max(0, 1.3 * exp(-1.1 * since.value) - 0.02)
      gale.value += (min(1.5, v.wind) - gale.value) * (1 - exp(-3 * dt))
      struck.value *= exp(-2.6 * dt)
      if (strokes && (pause -= dt) < 0) {
        strokes--
        pause = 0.9
        struck.value = 1
        audio.play('clock')
      }
    },
    draw() {
      spray.visible = since.value < 2.6
      const gone = away > 12 ? 0 : phase(away, 0.5, 5.4) - phase(away, 7, 11.8)
      train.position.x = start + 27 * gone
      // It rocks a little while it runs.
      train.position.y = 0.012 * sin(away * 9) * sin(PI * gone)
    },
  }
}

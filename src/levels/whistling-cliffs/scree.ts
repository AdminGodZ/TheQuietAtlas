import * as T from 'three'
import { sequence } from '../../world/random'
import type { Visit } from '../../world/isles/stage'
import { shared } from './noon'

const { sin, cos, PI } = Math
const most = 14,
  grains = 13,
  chips = 6

// A hoof that comes down hard raises dust and breaks a few pebbles loose. They
// fall down the cliff and into the sea.
export function scree(v: Visit) {
  const r = sequence(77)
  const born = Array.from({ length: most }, () => -99)
  const where = Array.from({ length: most }, () => new T.Vector3())
  const force = Array.from({ length: most }, () => 1)
  let turn = 0

  const cloud = new T.BufferGeometry()
  const count = most * grains
  cloud.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3))
  const seed = new Float32Array(count * 4)
  for (let i = 0; i < seed.length; i++) seed[i] = r()
  cloud.setAttribute('seed', new T.BufferAttribute(seed, 4))
  const birth = new T.BufferAttribute(new Float32Array(count * 2).fill(-99), 2)
  cloud.setAttribute('birth', birth)
  const dust = new T.Points(
    cloud,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { now: { value: 0 }, noises: shared.noises, high: { value: 1 } },
      vertexShader: `attribute vec4 seed;attribute vec2 birth;uniform float now,high;varying float age;varying vec2 spin;
      void main(){
        age=(now-birth.x)/(.7+.7*seed.x);
        spin=seed.yz;
        float a=seed.y*6.283,f=1.-exp(-3.2*max(age,0.));
        vec3 p=position+vec3(cos(a)*(.25+.75*seed.z),.12+.42*seed.w*f,sin(a)*(.2+.45*seed.z))*f*.75*birth.y;
        p.x+=.35*age*age;
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        float size=(.16+.38*f)*(.6+.8*seed.w)*birth.y;
        gl_PointSize=age<0.||age>1.?0.:size*projectionMatrix[1][1]*high*.5/gl_Position.w;
      }`,
      fragmentShader: `uniform sampler2D noises;varying float age;varying vec2 spin;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float puff=texture2D(noises,gl_PointCoord*.12+spin).r;
        float a=smoothstep(.5,.08,length(p)+.24*(puff-.5))*(1.-age)*smoothstep(0.,.06,age);
        gl_FragColor=vec4(vec3(1.18,1.04,.82),a*.5);
        #include <colorspace_fragment>
      }`,
    }),
  )
  const size = new T.Vector2()
  dust.onBeforeRender = (renderer) => {
    dust.material.uniforms.high!.value =
      renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(size).y
  }
  dust.frustumCulled = false
  dust.raycast = () => {}
  const stone = new T.IcosahedronGeometry(0.05, 0)
  const pebbles = new T.InstancedMesh(
    stone,
    new T.MeshStandardMaterial({ color: 0xd9c6a6, roughness: 0.95, flatShading: true }),
    most * chips,
  )
  pebbles.frustumCulled = false
  pebbles.castShadow = true
  pebbles.raycast = () => {}
  const own = Array.from({ length: most * chips }, () => [r(), r(), r(), r()] as const)
  const root = new T.Group()
  root.add(dust, pebbles)
  v.world.root.add(root)
  const m = new T.Matrix4(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    s = new T.Vector3()
  let now = 0
  return {
    root,
    // "loose" is how many pebbles break off, from none to all of them.
    puff(at: T.Vector3, strength = 1) {
      const k = turn++ % most
      born[k] = now
      force[k] = strength
      where[k]!.copy(at)
      const spots = cloud.getAttribute('position') as T.BufferAttribute
      for (let i = k * grains; i < (k + 1) * grains; i++) {
        spots.setXYZ(i, at.x + 0.3 * (seed[i * 4]! - 0.5), at.y + 0.03, at.z + 0.3 * (seed[i * 4 + 3]! - 0.5))
        birth.setXY(i, now, strength)
      }
      spots.needsUpdate = birth.needsUpdate = true
    },
    clear() {
      born.fill(-99)
      for (let i = 0; i < count; i++) birth.setX(i, -99)
      birth.needsUpdate = true
    },
    draw(time: number) {
      now = time
      const u = dust.material.uniforms
      u.now!.value = time
      const live = born.some((b) => time - b < 2.6)
      dust.visible = pebbles.visible = live && !v.world.still
      if (!dust.visible) return
      for (let i = 0; i < own.length; i++) {
        const k = Math.floor(i / chips),
          [a, b, c, d] = own[i]!
        const t = time - born[k]! - 0.05 * a
        const from = where[k]!
        const angle = PI * (0.1 + 0.8 * b)
        // They roll over the lip first and then fall freely.
        const out = 0.35 + 0.95 * d
        p.set(
          from.x + cos(angle) * out * t * 0.6,
          from.y + 0.05 + 1.1 * c * t - 4.6 * t * t,
          from.z + 0.35 + sin(angle) * out * t * 1.25,
        )
        const seen = t > 0 && t < 2.4 && p.y > -0.4 && (i % chips) / chips < force[k]!
        e.set(9 * t * a + 3 * b, 7 * t * b, 8 * t * d)
        m.compose(
          p,
          q.setFromEuler(e),
          s.set(0.6 + c, 0.6 + 0.6 * d, 0.7 + 0.7 * a).multiplyScalar(seen ? 0.95 : 0),
        )
        pebbles.setMatrixAt(i, m)
      }
      pebbles.instanceMatrix.needsUpdate = true
    },
  }
}

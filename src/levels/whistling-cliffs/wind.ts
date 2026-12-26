import * as T from 'three'
import { sequence } from '../../world/random'
import type { Visit } from '../../world/isles/stage'
import { noiseMap, skyTime } from '../../world/materials'
import site from './layout.json' with { type: 'json' }

const { sin, cos, PI } = Math
// The petals of the flowers at the foot of each stone, see flowers.py.
export const petals = [0xd8232f, 0xffffff, 0xffcb25, 0x3e77c6, 0x9a55e0, 0xf0681c]
// Where the wind goes through each stone, above its foot.
const holes = [1.12, 1.82, 0.7, 1.02, 1.06, 0.78]

// Air can be seen by what it carries. A call that waits for the next one keeps
// turning around its stone, with petals and pale streaks of dust in it.
export function wind(v: Visit) {
  const count = 240
  const shape = new T.BufferGeometry()
  shape.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, -0.05, -0.028, 0.008, 0, 0.028, 0.008, 0, 0, 0, 0.055], 3),
  )
  shape.setIndex([0, 1, 2, 1, 3, 2])
  shape.computeVertexNormals()
  const drift = new T.InstancedMesh(
    shape,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.7,
      emissive: 0xffffff,
      emissiveIntensity: 0.06,
    }),
    count,
  )
  drift.frustumCulled = false
  drift.castShadow = true
  drift.raycast = () => {}
  const r = sequence(41)
  const seeds = Array.from({ length: count }, () => [r(), r(), r(), r()] as const)
  const color = new T.Color()

  // Three strands of moving air, broad in the middle and gone at both ends.
  const steps = 96
  const strand = (k: number) => {
    const at: number[] = [],
      along: number[] = [],
      faces: number[] = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        a = t * PI * 3.4 + k * 2.1,
        radius = (0.86 + 0.24 * k) * (0.8 + 0.35 * t)
      const y = -0.75 + 1.7 * t + 0.12 * sin(3 * a)
      for (const edge of [-1, 1]) {
        at.push(cos(a) * radius, y + 0.11 * edge, sin(a) * radius * 0.86)
        along.push(t, edge)
      }
      if (i) faces.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(along, 2))
    g.setIndex(faces)
    return new T.Mesh(g, air)
  }
  const air = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { clock: skyTime, noises: { value: noiseMap }, way: { value: 1 }, tint: { value: color } },
    vertexShader: `varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 at;uniform float clock,way;uniform sampler2D noises;uniform vec3 tint;
    void main(){
      float thin=1.-at.y*at.y;
      float t=at.x*1.7-way*clock*.55;
      float streak=texture2D(noises,vec2(t*.21,at.y*.11+.3)).g*.6+texture2D(noises,vec2(t*.6,at.y*.31)).b*.4;
      float a=thin*smoothstep(0.,.18,at.x)*smoothstep(1.,.7,at.x)*smoothstep(.34,.72,streak);
      gl_FragColor=vec4(mix(vec3(1.9),tint*1.5,.3+.5*at.y*at.y),a*.9);
      #include <colorspace_fragment>
    }`,
  })
  const swirl = new T.Group()
  swirl.add(...[0, 1, 2].map(strand))
  swirl.traverse((n) => (n.raycast = () => {}))
  const root = new T.Group()
  root.add(drift, swirl)
  root.visible = false
  v.world.root.add(root)
  const m = new T.Matrix4(),
    at = new T.Vector3(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    s = new T.Vector3()
  let turning = 1
  return {
    root,
    // The call that waits, and whether its air turns against the sun.
    hold(stone: number | null, back: boolean) {
      root.visible = stone !== null
      if (stone === null) return
      const [x, y, z] = site.stones[stone]!.at as [number, number, number]
      root.position.set(x, y + holes[stone]!, z)
      turning = back ? -1 : 1
      swirl.scale.set(turning, 1, 1)
      air.uniforms.way!.value = 1
      const pale = new T.Color(0xf4e3b4)
      for (let i = 0; i < count; i++)
        drift.setColorAt(
          i,
          color
            .set(petals[stone]!)
            .lerp(pale, seeds[i]![3] > 0.72 ? 0.85 : 0)
            .multiplyScalar(0.8 + 0.4 * seeds[i]![2]),
        )
      color.set(petals[stone]!)
      drift.instanceColor!.needsUpdate = true
    },
    draw(time: number) {
      if (!root.visible) return
      seeds.forEach(([a, b, c, d], i) => {
        const f = (a + time * (0.045 + 0.03 * b)) % 1
        const angle = turning * (time * (1.5 + 0.7 * c) + a * 60),
          radius = 0.72 + 0.62 * b + 0.12 * sin(time + 9 * c)
        at.set(cos(angle) * radius, -0.85 + 1.95 * f + 0.1 * sin(5 * angle), sin(angle) * radius * 0.86)
        e.set(time * 2.1 * (c - 0.3) + 9 * a, time * 1.7 * b + 5 * c, 7 * d)
        const grow = Math.min(1, 6 * f, 6 * (1 - f)) * (1.05 + 0.95 * d)
        drift.setMatrixAt(i, m.compose(at, q.setFromEuler(e), s.setScalar(grow)))
      })
      drift.instanceMatrix.needsUpdate = true
    },
  }
}

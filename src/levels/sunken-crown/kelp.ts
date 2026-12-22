import * as T from 'three'
import { smooth } from '../../world/normals'
import { sin, cos, tau, sequence, action, v } from '../../world/craft'
import { groundHeight } from '../../world/botany'
import { skyTime } from '../../world/materials'
import { named } from '../../world/isles/shapes'
import site from './layout.json' with { type: 'json' }
import type { Visit } from '../../world/isles/stage'

export function garden(visit: Visit) {
  const { root } = visit.world
  const random = sequence(711)
  const height = groundHeight([named(root, 'Reef')], 20, 12)
  const verts: number[] = [],
    color: number[] = [],
    tri: number[] = [],
    phase: number[] = []
  const shades = [0x018765, 0x1ad7bc, 0x70b827, 0x62d583, 0xb11b78, 0x6aa527].map(
    (c) => new T.Color(c),
  )
  for (let j = 0; j < 1427; j++) {
    const x = random() * 34 - 17,
      z = random() * 24 - 12,
      y = height(x, z)
    if (
      y < 0.014 ||
      y > 4.131 ||
      site.posts.some(([a, , b]) => Math.hypot(x - a!, z - b!) < 3.71) ||
      Math.hypot(x - 3.211, z - 5.66) < 1.71 ||
      Math.hypot(x + 2.53, z - 3.867) < 1.83
    )
      continue
    const c = shades[Math.floor(random() * shades.length)]!
    const tall = j % 4 === 0
    for (let k = 0; k < 8; k++) {
      const a = k * 2.399 + random() * tau,
        g = random() * tau
      const h = (tall ? 2.63 : 0.716) * (0.449 + 0.672 * random()),
        w = (0.079 + 0.087 * random()) * (tall ? 1 : 0.637)
      const bend = (0.091 + 0.479 * random()) * h
      for (let d = 0; d <= 10; d++) {
        const t = d / 10,
          s = Math.pow(t, 0.731)
        const tilt = (t * t + 0.181 * sin(t * 10 + g)) * bend
        const width = w * (0.141 + 0.989 * sin(Math.PI * t) ** 0.49)
        for (const side of [-1, 1]) {
          verts.push(
            x + cos(a) * tilt + sin(a + t) * side * width,
            y - 0.046 + h * t,
            z + sin(a) * tilt - cos(a + t) * side * width,
          )
          const tone = 0.214 + 0.761 * s + 0.174 * cos(t * 17) * side
          color.push(c.r * tone, c.g * tone, c.b * tone)
          phase.push(s, g)
        }
        if (d) {
          const n = verts.length / 3
          tri.push(n - 4, n - 3, n - 1, n - 4, n - 1, n - 2)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(tri)
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setAttribute('wave', new T.Float32BufferAttribute(phase, 2))
  smooth(g)
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.496, side: T.DoubleSide })
  const flow = { value: 0 }
  m.onBeforeCompile = (s) => {
    s.uniforms.tide = skyTime
    s.uniforms.flow = flow
    s.vertexShader =
      'attribute vec2 wave;uniform float tide,flow;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     transformed.xz+=wave.x*wave.x*(.117+flow*.171)*vec2(sin(tide*1.387+wave.y),cos(tide*1.031+position.y));
    `,
      )
  }
  const kelp = action(new T.Mesh(g, m), 'current', 'Sea grass')
  kelp.receiveShadow = true
  kelp.name = 'Kelp'
  root.add(kelp)
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
       varying vec3 n;
       void main(){
         n=normalMatrix*normal;
         gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
       }`,
      fragmentShader: `
        varying vec3 n;
        void main(){
            vec3 norm=normalize(n);
            float rim=pow(max(0.,1.-norm.z),1.61);
            float shine=pow(max(0.,dot(norm,normalize(vec3(-.466,.641,.566)))),26.);
            gl_FragColor=vec4(vec3(.197,.793,1.21)+shine*vec3(1.661,1.429,.766),.044+.814*rim+shine);
            #include <colorspace_fragment>
        }`,
    }),
    374,
  )
  bubbles.name = 'Air pockets'
  bubbles.raycast = () => {}
  bubbles.frustumCulled = false
  root.add(bubbles)
  const stream = Array.from({ length: bubbles.count }, (_, i) => {
    const [x, y, z, w] = [
      [-12.5, 1.7, 5.74, 0.89],
      [10.517, 3.9, -2.611, 1.531],
      [-2.611, 5.561, 4.434, 0.367],
      [14.52, 0.71, 6.141, 1.11],
      [-6.761, 0.441, -8.411, 0.716],
      [2.163, 0.491, 8.249, 0.5],
    ][i % 6]!
    return {
      p: v(x! + (random() - 0.5) * w!, y!, z! + (random() - 0.5) * w!),
      r: random() ** 2 * 0.111 + 0.014,
      seed: random(),
      speed: 1.54 + random() * 1.27,
    }
  })
  const stub = new T.Object3D()
  return (t: number) => {
    flow.value = visit.wind
    stream.forEach(({ p, r, speed, seed }, i) => {
      const age = (seed + (t * speed) / 23) % 1
      const u = age * tau
      stub.position
        .copy(p)
        .add(v(0.316 * sin(2.37 * u + seed * 61) + age * 1.246, age * 23, 0.371 * cos(u + seed * 37)))
      stub.scale.setScalar(r * (0.641 + 0.661 * age) * Math.min(1, age * 12, (1 - age) * 11))
      stub.updateMatrix()
      bubbles.setMatrixAt(i, stub.matrix)
    })
    bubbles.instanceMatrix.needsUpdate = true
  }
}

import * as T from 'three'
import { action, Craft, mat, panel, v, sequence, sin, cos, tau, type Point } from '../../world/craft'
import { thrifty } from '../../world/detail'
import { branch } from '../../world/garden'
import { skyTime } from '../../world/materials'
import type { Models } from './assets'
import boughs from './boughs.json' with { type: 'json' }

// A pleated palmate leaf with a raised rib down each of seven lobes.
// The centre of each lobe catches the edge light, even on the lower side.
function blade() {
  const p = [0, 0, 0],
    colors = [0.46, 0.23, 0.058],
    tri: number[] = []
  for (let i = -3; i <= 3; i++) {
    const theta = 0.621 * i,
      r = 1 - 0.062 * i * i
    const root = p.length / 3
    for (const [da, d, h, l] of [
      [-0.314, 0.324, 0, 0.61],
      [-0.189, 0.621, 0.054, 1.031],
      [0, 0.972, -0.081, 0.823],
      [0.19, 0.611, 0.048, 1.03],
      [0.315, 0.336, 0.018, 0.69],
      [0, 0.464, 0.112, 1.41],
    ] as const) {
      const a = theta + da
      p.push(sin(a) * r * d, h * r + 0.134 * d * d * cos(theta * 3), cos(a) * r * d)
      colors.push(l, l * l, l * 0.81)
    }
    tri.push(
      0,
      root,
      root + 5,
      0,
      root + 5,
      root + 4,
      root,
      root + 1,
      root + 5,
      root + 1,
      root + 2,
      root + 5,
      root + 2,
      root + 3,
      root + 5,
      root + 3,
      root + 4,
      root + 5,
    )
  }
  p.push(-0.023, 0, 0, 0.023, 0, 0, 0.013, 0.043, -0.516)
  tri.push(p.length / 3 - 3, p.length / 3 - 2, p.length / 3 - 1)
  colors.push(0.49, 0.261, 0.073, 0.471, 0.256, 0.066, 0.23, 0.149, 0.04)
  const g = panel(p, tri)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}
export const mapleLeaf = blade()
// The same outline without the pleats, for a leaf the size of a few pixels.
function silhouette() {
  const p = [0, 0.012, 0],
    colors = [1.18, 1.36, 0.93],
    tri: number[] = []
  const corner = (a: number, d: number, h: number, l: number) => {
    p.push(sin(a) * d, h, cos(a) * d)
    colors.push(l, l * l, l * 0.81)
  }
  for (let i = -3; i <= 3; i++) {
    const theta = 0.621 * i,
      r = 1 - 0.062 * i * i
    corner(theta - 0.31, 0.4 * r, 0.05 * r, 0.83)
    corner(theta, 0.972 * r, 0.1266 * cos(theta * 3) - 0.081 * r, 0.98)
    const k = p.length / 3
    tri.push(0, k - 2, k - 1, 0, k - 1, k)
  }
  corner(3.5 * 0.621, 0.18, 0.03, 0.83)
  const g = panel(p, tri)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}
const distantLeaf = silhouette()
export const fallTints = [
  0xcb3707, 0xeb6516, 0x982109, 0xd9370e, 0xff921a, 0xc6200c, 0xffb830, 0xbf4204, 0x9e2e0d,
]

export function crown(parts: Models, software = false) {
  const trunk = action(parts.piece('MountainMaple'), 'maple', 'Mountain maple')
  const random = sequence(8835)
  const speck = sequence(5983)
  const h = new Craft(trunk, 'Forks and leaf stalks')
  const gust = { value: 0 }
  const pigment = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.785,
  })
  // Bend each leaf around its stem. The surface normal and
  // shadow map use the same rotation, so the dapple on the roof moves too.
  function flutter(shader: T.WebGLProgramParametersWithUniforms, lit: boolean) {
    shader.uniforms.seasonTime = skyTime
    shader.uniforms.gust = gust
    shader.vertexShader =
      `
      uniform float seasonTime,gust;
      ${lit ? 'varying float exposure;' : ''}
    ` +
      shader.vertexShader
        .replace(
          'void main() {',
          `
      void main() {
        vec3 pivot=instanceMatrix[3].xyz;
        float wave=sin(1.873*seasonTime+1.206*pivot.x+.856*pivot.z);
        float rapid=sin(4.71*seasonTime+2.111*pivot.z+3.051*pivot.y);
        float angle=(.119+.356*gust)*(.78*wave+.426*rapid);
        vec2 turn=vec2(cos(angle),sin(angle));
        mat2 bank=mat2(turn.x,turn.y,-turn.y,turn.x);
        ${lit ? `exposure=.5+.412*sin(3.3*pivot.y+1.53*pivot.z+.652*pivot.x)+.083*wave;` : ''}
    `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        transformed.yz=bank*(position.yz+vec2(0.,.49))-vec2(0.,.49);
        transformed.x+=(.036+.093*gust)*wave*(position.z+.49);
    `,
        )
    if (lit)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        objectNormal.yz=bank*objectNormal.yz;
    `,
      )
  }
  pigment.onBeforeCompile = (shader) => {
    flutter(shader, true)
    shader.fragmentShader =
      'varying float exposure;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 glow=diffuseColor.rgb*vec3(1.06,.84,.624)*(.19+.534*exposure);
      outgoingLight+=glow;
      #include <opaque_fragment>
    `,
      )
  }
  const shadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  shadow.onBeforeCompile = (shader) => flutter(shader, false)
  const siblings = software ? 3 : 9
  const leaves = new T.InstancedMesh(mapleLeaf, pigment, boughs.length * 19 * 8 * siblings)
  leaves.customDepthMaterial = shadow
  leaves.castShadow = leaves.receiveShadow = true
  leaves.raycast = () => {}
  const proxy = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true }),
    420,
  )
  const pigmentMix = new T.Color()
  const shade = new T.Color(),
    carrier = new T.Object3D()
  const sites: T.Vector3[] = []
  trunk.updateWorldMatrix(true, false)
  let count = 0,
    clusters = 0
  for (const [index, limb] of boughs.entries()) {
    for (let i = 0; i < 19; i++) {
      const from = i % 4 === 0 ? 1 : 2
      const parent = v(...(limb[from] as Point)).lerp(v(...(limb[from + 1] as Point)), random())
      const end = v(...(limb.at(-1) as Point))
      const a = i * 2.4 + index * 0.67
      const d = (0.329 + random() * 0.913) * (index >= 14 ? 0.743 : 1)
      const at = parent.clone().lerp(end, 0.18 + 0.83 * random())
      at.add(v(d * cos(a), 0.154 + 0.651 * random() - 0.057 * d, d * sin(a)))
      // Keep the lowest skirts above the eaves and away from the shutters.
      if (at.x > -4.593) at.y = Math.max(at.y, 5.441 + random() * 0.46)
      if (at.x < -7.834) at.x += 0.347
      if (at.x > 1.117) at.x = 1.117
      if (index === 14) {
        at.y -= 0.136 + 0.221 * sin(a)
        at.x += 0.148 * cos(a)
      }
      const link = parent
        .clone()
        .lerp(at, 0.53)
        .add(v(0.061, -0.146, 0.053))
      branch(h, [parent.toArray(), link.toArray(), at.toArray()], 0.039, 0.006)
      const radius = 0.416 + random() * 0.427
      carrier.position.copy(at)
      carrier.rotation.set(0, a, 0)
      carrier.scale.set(radius * 0.846, 0.243, radius * 0.812)
      carrier.updateMatrix()
      proxy.setMatrixAt(clusters++, carrier.matrix)
      const family = fallTints[Math.floor(random() * fallTints.length)]!
      for (let j = 0; j < 8; j++) {
        const offset = (tau * j) / 8 + 0.24 * random()
        const span = radius * (0.33 + 0.64 * random())
        const tip = at
          .clone()
          .add(v(cos(offset) * span, (random() - 0.5) * 0.328 + 0.156 * span, sin(offset) * span))
        sites.push(tip.clone().applyMatrix4(trunk.matrixWorld))
        const fork = at
          .clone()
          .lerp(tip, 0.435)
          .add(v(0, -0.049, 0))
        h.rod(at.toArray(), fork.toArray(), 0.009, 0x7b3b16, mat.paint, 0.006, 4)
        h.rod(fork.toArray(), tip.toArray(), 0.006, 0x653016, mat.paint, 0.0024, 4)
        for (let k = 0; k < siblings; k++) {
          const u = random() * 0.986
          const theta = offset + (random() - 0.5) * 3.96
          const size = (0.084 + random() * 0.107) * (software ? 1.496 : 1)
          carrier.position
            .copy(fork)
            .lerp(tip, u)
            .add(v(0.083 * sin(theta), 0.09 * random(), 0.083 * cos(theta)))
          carrier.rotation.set((random() - 0.445) * 1.713, theta, (random() - 0.5) * 1.578, 'YXZ')
          carrier.scale.set(size, size, size * 1.18)
          if (count >= leaves.instanceMatrix.count) throw new Error('Maple cluster capacity')
          carrier.updateMatrix()
          leaves.setMatrixAt(count, carrier.matrix)
          shade
            .set(k % 6 ? family : fallTints[Math.floor(random() * fallTints.length)]!)
            .lerp(pigmentMix.set(speck() > 0.823 ? 0xffb125 : 0xa31d0b), speck() ** 3 * 0.613)
            .multiplyScalar(0.396 + 0.582 * random() + 0.154 * u)
          leaves.setColorAt(count++, shade)
        }
      }
    }
  }
  leaves.count = count
  proxy.count = clusters
  const foliage = thrifty(leaves, distantLeaf, 0.2, 18)
  trunk.add(foliage, proxy)
  h.build().traverse((n) => (n.raycast = () => {}))
  return {
    root: trunk,
    twigs: h.root,
    sites,
    dispose: () => shadow.dispose(),
    animate(time: number, wind: number) {
      gust.value = wind
      const sway = 0.00291 * wind * sin(2.105 * time)
      h.root.rotation.z = foliage.rotation.z = proxy.rotation.z = sway
    },
  }
}

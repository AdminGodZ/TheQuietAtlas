import * as T from 'three'
import { beds } from '../../world/isles/gardens'
import { sparks, drift } from '../../world/isles/air'
import { cascade } from '../../world/isles/cascade'
import { tau, sin, cos, v, sequence, action, Craft } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { steam } from '../../world/steam'
import { hearths } from '../../world/materials'
import { keepOutside, volume, dome } from '../../world/clearance.ts'
const trees = [
  [-8.73, 1.1, -2.68, 7.814, -1],
  [7.475, 1.124, -2.941, 7.915, 1],
  [-5.514, 1.068, -3.331, 6.652, -1],
  [8.453, 0.516, 1.488, 4.626, 1],
] as const
export function forest(root: T.Group) {
  const flora = beds(root, {
    seed: 3682,
    foliage: [0x234d47, 0x1c6757, 0x06534a, 0x547f42, 0x2c7252],
    tips: [0x9bba53, 0x72b052, 0xc2cc59, 0x337c52],
    color: [0xf1c6d4, 0xeca395, 0x9ddae5, 0xc188f8, 0xfc8453],
    count: 3191,
    size: 1.132,
    stone: [root.getObjectByName('Island')!],
    free: ({ x, y, z }) =>
      !(x > 3.2 && x < 8.21 && z > 1.76) &&
      !(z < -5.32 && Math.abs(x) < 4.4) &&
      !(x > -6.67 && x < -3.92 && z > 1.348 && z < 5.611) &&
      !(y > 1.751 && Math.abs(x + 1.1) < 2.368 && z < 2.163),
  })
  const { r } = flora
  for (const [x, y, z, H, d] of trees) {
    for (let j = 0; j < 11; j++) {
      const a = (j * tau) / 11
      const p = v(
        x + d * 0.617 + 1.854 * cos(a),
        y + H + 0.864 * sin(3 * a),
        z - 0.126 + 1.297 * sin(a),
      )
      for (let k = 0; k < 23; k++) {
        const m = k * 2.4,
          l = 0.248 + r() * 0.813
        const q = p.clone().add(v(cos(m) * l, 0.727 * r() - 0.117, sin(m) * l))
        flora.branch(p.toArray(), q.toArray(), 0.056)
        flora.tuft(q, 0.452 + r() * 0.283, 14, r() > 0.727)
        if (k % 5 === 0) flora.vine(q.toArray(), 1.89 + r() * 2.572, 0.179, r() > 0.813)
      }
    }
  }
  for (const [x, y, z, s] of [
    [-3.32, 2.929, 2.931, 1.19],
    [1.007, 2.931, 2.863, 0.93],
    [-5.49, 2.52, 3.082, 0.6],
    [0.429, 6.485, 1.274, 1.06],
    [-2.791, 6.488, 1.548, 1.4],
    [-3.914, 6.482, -1.249, 1.37],
    [4.752, 3.35, 0.782, 0.73],
    [7.121, 3.31, 0.462, 0.917],
    [-7.993, 3.319, -0.332, 0.79],
  ] as const) {
    flora.bush([x, y, z], 0.406 * s, 20)
    for (let j = 0; j < 9; j++)
      flora.vine(
        [x + r() * 0.541 - 0.224, y + 0.216, z + 0.14 * r()],
        s * (0.413 + 0.777 * r()),
        0.141,
        true,
      )
  }
  const ground = flora.finish('tree', 'Willow branches')
  const cord = new Craft(root, 'Swags of fireflies')
  const wire = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
  const star = new T.MeshBasicMaterial({ vertexColors: true })
  for (const [left, right, sag] of [
    [[-3.91, 8.691, -0.317], [-6.941, 5.676, 0.581], 0.68],
    [[1.382, 8.573, 0.747], [5.781, 6.722, 0.572], 0.99],
    [[-6.73, 5.621, 0.39], [-3.268, 5.521, 2.511], 0.574],
  ] as const) {
    const path = (t: number) =>
      v(...left)
        .lerp(v(...right), t)
        .add(v(0, -4 * t * (1 - t) * sag, 1.113 * Math.sin(Math.PI * t)))
    for (let j = 1; j <= 18; j++) {
      const a = path((j - 1) / 18),
        b = path(j / 18)
      cord.rod(a.toArray(), b.toArray(), 0.012, 0x473420, wire, undefined, 5)
      if (j % 2 === 1) {
        const drop = b.clone().add(v(0, -(0.122 + 0.066 * cos(j)), 0))
        cord.rod(b.toArray(), drop.toArray(), 0.011, 0xdeb867, wire, undefined, 5)
        cord.ball(drop.toArray(), [0.061, 0.087, 0.061], j % 4 === 1 ? 0xff9927 : 0xffed85, star)
      }
    }
  }
  action(cord.build(), 'lamp', 'Hanging lights')
  const rd = sequence(741)
  const bugs = sparks(
    root,
    Array.from({ length: 204 }, () => [
      (rd() - 0.5) * 21.44,
      0.57 + rd() ** 2 * 6.26,
      (rd() - 0.5) * 11.63 + 1.219,
    ]),
    [0xafff41, 0xd2f652, 0xffd567, 0x45fcdc],
    0.473,
    98117,
  )
  const motes = drift(root, {
    count: 314,
    seed: 1913,
    speed: 0.353,
    size: 0.031,
    spread: [11, 11, 9],
    colors: [0xf3b76d, 0xadfafb, 0xa6d367],
    kind: 'spore',
  })
  const fog = steam(root, [
    {
      at: [-5.39, 1.46, 5.229],
      radius: 0.667,
      width: 1.216,
      rise: 1.669,
      speed: 0.453,
      count: 12,
      opacity: 0.139,
    },
    {
      at: [-3.72, 0.137, 7.041],
      radius: 0.78,
      width: 2.08,
      rise: 1.259,
      speed: 0.432,
      count: 11,
      opacity: 0.179,
    },
    {
      at: [6.647, 0.184, -4.669],
      radius: 1.438,
      width: 2.673,
      rise: 1.147,
      speed: 0.286,
      count: 13,
      opacity: 0.12,
    },
    {
      at: [-1.158, 8.763, 1.124],
      radius: 0.563,
      width: 1.837,
      rise: 1.798,
      speed: 0.641,
      count: 9,
      opacity: 0.112,
    },
  ])
  const falls = cascade(
    root,
    [
      {
        lip: [-6.051, 3.176, 5.041],
        angle: 1.184,
        speed: 1.004,
        bottom: 1.492,
        width: 0.206,
        round: true,
      },
      { lip: [-4.832, 1.489, 5.487], angle: 1.224, speed: 1.682, bottom: 0.749, width: 0.732 },
      { lip: [-3.841, 0.741, 6.572], angle: 0.292, speed: 1.743, bottom: 0.006, width: 0.872 },
    ],
    'can',
    0xace3fa,
  )
  const gen = new T.MeshStandardMaterial({
    color: 0x2c7978,
    roughness: 0.139,
    metalness: 0.146,
    emissive: 0x0c3b41,
  })
  gen.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: noiseMap }
    s.uniforms.t = skyTime
    s.vertexShader =
      'varying vec3 pFlow;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       pFlow=position;
   `,
      )
    s.fragmentShader =
      'varying vec3 pFlow;uniform sampler2D grain;uniform float t;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float radial=length(pFlow.xz);
      vec3 n=texture2D(grain,pFlow.xz*.59-t*.147).rgb;
      float q=sin(32.*radial-9.63*t+1.27*n.r);
      float line=pow(max(.0,.46+.5*q+.226*(n.g-.33)),5.);
      float foam=1.-smoothstep(.013,.384,radial+n.g*.1-.11);
      outgoingLight*=.737+.316*n.r+.215*n.g;
      outgoingLight+=vec3(.311,.47,.518)*(foam*(.27+n.g)+.594*line);
      #include <opaque_fragment>
   `,
      )
  }
  for (const [x, y, z, w, d] of [
    [-5.521, 1.459, 5.229, 0.846, 0.846],
    [-4.092, 0.718, 5.761, 0.931, 0.931],
  ] as const) {
    const surface = action(new T.Mesh(new T.SphereGeometry(1, 33, 13), gen), 'can', 'Water')
    surface.position.set(x, y, z)
    surface.scale.set(w, 0.044, d)
    root.add(surface)
  }
  const guard = keepOutside([
    volume(-0.13, 1.23, 0, 17.808, 2.732, 6.551),
    volume(-1.157, 4.108, -0.781, 5.472, 5.471, 5.327),
    dome(-1.312, 7.789, -1.069, 2.224),
    volume(-1.109, 10.292, -1.039, 9.173, 2.744, 8.936),
    dome(-1.036, 11.233, -1.079, 2.617),
    volume(-1.117, 5.931, 2.418, 5.921, 1.123, 2.617),
    volume(-0.046, 4.11, -7.442, 7.367, 6.434, 2.283),
    dome(-6.978, 6.227, -1.441, 2.31),
    dome(5.764, 7.652, -0.669, 2.847),
    dome(8.337, 5.012, 0.166, 1.741),
    dome(4.346, 4.721, 1.199, 1.56),
    volume(5.773, 4.337, -0.727, 2.266, 5.814, 2.111),
    volume(5.491, 0.677, 6.363, 3.616, 1.761, 2.163),
  ])
  return {
    guard,
    draw(t: number, wind: number, final: number) {
      const aura = Math.min(1, final)
      star.color.setScalar(1.161 + 0.159 * sin(1.229 * t) + aura * 2.39)
      ground(wind)
      bugs(aura)
      motes(t, wind, aura)
      falls(t)
      fog(wind)
      hearths.value[1]!.set(-5.447, 3.433, 1.763, 0.631)
      hearths.value[2]!.set(1.009, 4.713, 3.17, 0.818)
      hearths.value[3]!.set(6.679, 4.451, 1.186, 0.518)
    },
  }
}

import * as T from 'three'
import { v, action, Craft, sin, cos, tau, type Point } from '../../world/craft'
import { beds } from '../../world/isles/gardens'
import { flock } from '../../world/isles/festival'
import { sparks } from '../../world/isles/air'
import { hearths, noiseMap, skyTime } from '../../world/materials'
import { volume, dome, keepOutside } from '../../world/clearance'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import { lamp } from '../../world/isles/shapes'

export function coast(voyage: Visit, sound: Song) {
  const { root } = voyage.world,
    bank = new T.Group()
  bank.name = 'Rock garden'
  root.add(bank)
  const flowers = [0xe48dae, 0xff697c, 0xcd85cf, 0xfbdd97, 0xffb08e]
  const green = beds(bank, {
    seed: 8544,
    foliage: [0x164143, 0x1a6654, 0x276850, 0x2c6341],
    tips: [0x65a358, 0x97c555, 0x71a474],
    color: flowers,
    count: 2329,
    size: 0.917,
    stone: [root.getObjectByName('Cliff')!, root.getObjectByName('Arch')!],
    bounds: [-13.976, -6.92, 11.266, 7.928],
    free: (p) => {
      if (p.x > -6.479 && p.x < 6.961 && p.z < -3.913) return false
      if (p.x > -6.01 && p.x < -1.192 && p.z > 2.113 && p.z < 5.27) return false
      if (p.x > -0.986 && p.x < 2.4 && p.z > 4.291 && p.z < 6.326) return false
      if (p.x > 3 && p.x < 7.682 && p.z > 1.126) return false
      if (p.x < -8.255 && p.y > 5.154) return false
      // The buoy swings as far as its chain lets it.
      if (p.x > 8.6 && p.z > 3.9) return false
      // Room for the shells and for the mast of the moon.
      if (p.x > -5.1 && p.x < 4.1 && p.z > 5.7 && p.y < 1.4) return false
      return true
    },
  })
  const { r, bush, vine, tuft, flower, stem } = green
  const stars: Point[] = []
  const pods = new T.IcosahedronGeometry(1, 0)
  const grain = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.484,
    emissive: 0x101d25,
  })
  const drift = new T.MeshBasicMaterial({ vertexColors: true })
  // Thrift growing out of cracks, tall spires of sea lavender and a low
  // phosphorescent fringe under the high-water mark.
  for (const [x, y, z, w] of [
    [-10.217, 5.294, 0.856, 0.283],
    [-9.359, 4.914, 1.152, 0.426],
    [-8.18, 3.231, 1.223, 0.467],
    [-11.927, 4.187, 1.57, 0.386],
    [-8.128, 1.873, 2.458, 0.814],
    [-6.491, 1.59, 4.329, 0.477],
    [-4.133, 0.726, 5.549, 0.347],
    [0.818, 1.186, 4.198, 0.269],
    [2.091, 1.207, 5.137, 0.247],
    [2.981, 0.756, 4.21, 0.372],
    [5.142, 1.307, 1.909, 0.271],
    [7.948, 0.723, 2.828, 0.696],
    [9.477, 0.973, 1.188, 0.668],
    [9.296, 1.326, -2.517, 0.886],
    [7.419, 1.579, -4.164, 0.64],
    [-6.773, 2.297, -4.18, 0.491],
    [-5.862, 2.191, 4.783, 0.391],
    [-1.429, 1.99, 4.857, 0.294],
  ] as const) {
    for (let i = 0; i < 4; i++) {
      const a = (tau * i) / 4,
        p: Point = [x + 0.354 * w * sin(a), y - 0.031, z + 0.42 * w * cos(a)]
      bush(p, w * 0.622, 23)
      if (i < 3) vine([p[0], p[1] + 0.074, p[2] + 0.113], w * 1.7, 0.119, true)
      for (let j = 0; j < 3; j++) {
        const stalk = v(...p).add(v(0.236 * r() - 0.118, 0, 0.206 * r()))
        const len = w * (0.9 + r() * 0.918)
        const top = stalk.clone().add(v((r() - 0.5) * 0.417, len, (r() - 0.5) * 0.422))
        stem.rod(stalk.toArray(), top.toArray(), 0.014, 0x49815d, grain, 0.009, 5)
        for (let k = 0; k < 11; k++) {
          const u = top
            .clone()
            .lerp(stalk, (0.417 * k) / 11)
            .add(v(0.031 * cos(k * 2.4), 0, 0.031 * sin(k * 2.4)))
          stem.part(pods, u.toArray(), [0.041, 0.057, 0.046], i === 2 ? 0x9bc5ef : 0xcc92e2, grain)
        }
      }
    }
    for (let i = 0; i < 6; i++) stars.push([x + (r() - 0.5), y + w + 0.72 * r(), z + 0.44 * r()])
  }
  for (let j = 0; j < 2411; j++) {
    const x = -13.78 + r() * 24.787,
      z = -7.437 + r() * 15.419,
      y = green.height(x, z)
    if (
      y < 0.037 ||
      y > 0.721 ||
      (x > -5.2 && x < 4.1 && z > 5.9) ||
      (x > 4 && x < 7.339 && z > 1.84)
    )
      continue
    const p = v(x, y - 0.022, z)
    tuft(p, 0.231 + r() * 0.214, 8)
    if (j % 6 === 0) flower(v(x, y + 0.226, z), 0.113, 0xffb863)
    if (j % 4 === 0) {
      const e = v(x + 0.071, y + 0.239, z + 0.026)
      stem.rod(p.toArray(), e.toArray(), 0.009, 0x086365, grain, 0.014, 6)
      stem.part(pods, e.toArray(), [0.046, 0.084, 0.044], 0x47efd7, drift)
    }
  }
  const grow = green.finish('kelp', 'Seaside wildflowers')
  const light = new Craft(bank, 'Braided signal lights')
  const wall = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.31, roughness: 0.314 })
  const flame = new T.MeshBasicMaterial({ vertexColors: true })
  const cable = (p: Point, q: Point, n: number, sag: number) => {
    const a = v(...p),
      b = v(...q)
    const point = (u: number) =>
      a
        .clone()
        .lerp(b, u)
        .add(v(0, -4 * sag * u * (1 - u), 0))
        .toArray()
    light.line(
      Array.from({ length: 24 }, (_, i) => point(i / 23)),
      0.017,
      0x512f22,
      wall,
      24,
    )
    for (let i = 0; i < n; i++) {
      const [x, y, z] = point((i + 0.5) / n)
      light.rod([x, y, z], [x, y - 0.113, z], 0.024, 0xb87929, wall, 0.043, 7)
      const col = i % 4 === 1 ? 0x71f3f1 : 0xffc562
      light.ball([x, y - 0.182, z], [0.068, 0.089, 0.067], col, flame)
      light.ring([x, y - 0.126, z], 0.047, 0.014, 0xc48646, wall, [Math.PI / 2, 0, 0])
    }
  }
  cable([-11.64, 7.217, 1.313], [-5.356, 5.337, 4.779], 12, 1.096)
  cable([-5.781, 4.671, 4.993], [-8.083, 3.463, 2.64], 5, 0.437)
  cable([-1.637, 4.837, 4.621], [1.751, 4.426, -0.08], 9, 0.637)
  cable([9.328, 4.004, 0.903], [7.132, 1.825, 6.927], 12, 0.516)
  cable([2.847, 3.89, 1.223], [1.21, 4.607, 1.744], 5, 0.291)
  const lights = action(light.build(), 'strings', 'String lights')
  const plume = lamp(bank, [-9.49, 3.12, 1.27], 0x27b8d9, 5.82, 5.156)
  const arch = lamp(bank, [-10.681, 5.694, 2.44], 0xffb55e, 4.561, 5.016)
  const spray = sparks(bank, stars, [0x42deff, 0x72ffe0, 0xfde587], 0.573, 67353)
  const birds = flock(
    root,
    'birds',
    [
      [[-1.113, 9.114, -10.994], 13.62, 2.007],
      [[0.462, 10.397, -12.36], 13.137, 2.172],
      [[0.716, 11.251, -11.534], 14.84, 2.426],
      [[-1.12, 10.961, -13.036], 13.68, 2.337],
      [[0.873, 12.691, -10.936], 13.91, 2.261],
    ],
    0xdfe6f9,
  )
  let luminous = true
  return {
    bank,
    birds,
    reset() {
      luminous = true
      birds.reset()
    },
    hit(key: string) {
      if (key === 'birds') {
        birds.rise()
        sound.play('flap')
        voyage.gust()
      }
      if (key === 'kelp') {
        sound.play('leaf')
        voyage.gust()
      }
      if (key === 'strings') {
        luminous = !luminous
        sound.play('spark')
      }
    },
    draw(t: number, ending: number) {
      birds.draw(t)
      flame.color.setScalar((luminous ? 1.721 : 0.116) + 0.44 * ending)
      lights.visible = voyage.view !== 'studio'
      arch.intensity = (luminous ? 4.36 : 1.213) + ending * 1.9
      plume.intensity = 4.771 + 0.647 * cos(t * 2.67) + ending * 5.57
      grow(voyage.wind + 0.164 * cos(0.797 * t))
      spray(ending)
      hearths.value[0]!.set(-3.878, 3.073, 4.891, 0.329)
      hearths.value[1]!.set(4.798, 3.416, 1.47, 0.336)
    },
  }
}
export function safeLens() {
  const common = [
    volume(-0.911, 1.32, 0.331, 20.681, 2.136, 8.492),
    volume(0.33, 3.597, -5.718, 12.676, 5.974, 2.286),
    volume(5.572, 5.596, -1.048, 8.441, 10.414, 3.841),
    volume(5.471, 2.252, 1.104, 7.491, 3.837, 1.713),
    dome(-3.164, 8.234, -0.677, 4.184),
    dome(-0.611, 4.333, -0.674, 3.777),
    dome(-5.487, 5.163, -0.497, 3.472),
    volume(-10.661, 4.24, 0.693, 5.664, 2.794, 2.643),
    volume(-10.944, 6.911, 0.638, 2.679, 3.207, 2.558),
    volume(5.412, 0.547, 5.396, 3.341, 1.08, 4.062),
    volume(-0.166, 0.677, 5.583, 5.464, 1.49, 2.511),
    volume(3.1, 3.2, 6.6, 1.6, 6.4, 2),
    volume(0.9, 0.6, 9.9, 17, 2.9, 7.6),
    volume(-3.587, 3.574, 3.711, 4.992, 3.966, 2.616),
  ]
  // Stay above the water, even when the moon is at its highest.
  const outside = keepOutside(common, 1.09),
    study = keepOutside(common.slice(0, -1), 1.09)
  return (eye: T.Vector3, target: T.Vector3, id: string) =>
    (id === 'studio' ? study : outside)(eye, target)
}
// Clear water over pale sand, with the light of the moon playing on the bottom.
export function poolSurface(m: T.MeshStandardMaterial) {
  m.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: noiseMap }
    s.uniforms.clock = skyTime
    s.vertexShader =
      'varying vec3 site;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n site=(modelMatrix*vec4(position,1.)).xyz;',
      )
    s.fragmentShader =
      'varying vec3 site;uniform sampler2D grain;uniform float clock;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 p=site.xz;
      vec2 sway=.05*vec2(sin(.7*clock+p.y),cos(.6*clock+p.x));
      float a=texture2D(grain,.061*(p+sway)+.0031*clock).r;
      float b=texture2D(grain,.083*(p-sway)-.0027*clock+.37).g;
      float net=pow(1.-min(1.,abs(a-b)*4.6),7.);
      float deep=texture2D(grain,.021*p+.13).r;
      outgoingLight=outgoingLight*(.7+.5*deep)+vec3(.03,.2,.18)*net*(.25+.6*deep);
      #include <opaque_fragment>
   `,
      )
  }
}

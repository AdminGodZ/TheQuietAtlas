import * as T from 'three'
import { cos, Craft, mat, PI, radiance, sequence, sin, tau, type Point } from './craft'
import { noiseMap } from './materials'

// Wrap the lake in a bank of mist, with three ranges lit by the last of the sun.
// The horizon belongs to the world, including in the water's reflection camera.
export function nightfall(parent: T.Group) {
  const sky = new T.Mesh(
    new T.SphereGeometry(54, 96, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { cloud: { value: noiseMap } },
      vertexShader: `
        varying vec3 site;
        void main() {
          site = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec3 site;
        uniform sampler2D cloud;
        void main(){
          float t = atan(site.x,-site.z);
          float h = site.y;
          vec2 p = vec2(t/6.2831853,h);
          vec2 flow = p*vec2(8.,.039);
          vec3 n = texture2D(cloud,flow).rgb;
          float cirrus = texture2D(cloud, flow*vec2(2.,4.)+.17*n.rg).r;
          float wisps = .71*n.r+.29*cirrus;
          float dawn = .5+.5*cos(5.*t - 2.98);
          vec3 lastLight = mix(vec3(.037,.214,.32),vec3(.61,.274,.24),dawn);
          vec3 color = vec3(.008,.022,.084)+vec3(.027,.076,.132)*wisps;
          color += lastLight*exp(-abs(h-3.)*.27)*(.47+.92*wisps);
          color += vec3(.089,.031,.135)*smoothstep(.45,.89,wisps+.133*sin(7.*t+h*.27));
          color *= 1.-.66*smoothstep(5.,12.,h);
          // A field of stars between the clouds. The cells wrap at one full turn.
          vec2 cell = p*vec2(512.,1.6);
          vec3 seed = texture2D(cloud,(floor(cell)+.5)/512.).rgb;
          vec2 delta = fract(cell)-.5+.67*(fract(seed.rg*23.)-.5);
          float point = exp(-dot(delta,delta)*189.);
          color += vec3(.96,.89,.73)*point*smoothstep(.82,.998,seed.b)*1.69;
          for(int i=0; i<3; i++) {
            float f = float(i);
            float u = t+2.3*f;
            float rock = texture2D(cloud,vec2(p.x*21.,.23*f)).r;
            float top = 4.8-1.67*f + 1.05*cos(11.*u)+.62*sin(27.*u)+.31*sin(47.*u)+1.68*(rock-.5);
            float slope = top-h;
            vec3 ridge = mix(vec3(.081,.104,.212),vec3(.009,.028,.064),.5*f);
            ridge += lastLight*(.21-.082*f)*(.38+wisps);
            ridge += vec3(.038,.083,.131)*smoothstep(.07,2.83,slope);
            color = mix(color,ridge,smoothstep(0.,.095,slope));
          }
          color = mix(vec3(.013,.042,.093),color,smoothstep(-.17,1.14,h+.39*(wisps-.5)));
          gl_FragColor = vec4(color,1.);
        }`,
    }),
  )
  sky.name = 'Dusk over the sound'
  sky.raycast = () => {}
  parent.add(sky)

  // The last islands on the horizon. Their lights sit close enough to shore
  // to leave broken ribbons in the waves.
  const random = sequence(9311)
  const banks = new Craft(parent, 'Distant pines')
  const rock = new T.IcosahedronGeometry(1, 1)
  for (let i = 0; i < 22; i++) {
    const t = (tau * i) / 22
    const distance = 22 + random() * 14
    const at = (x: number, h: number, z = 0): Point => [
      sin(t) * (distance - z) + x * cos(t),
      h,
      -cos(t) * (distance - z) + x * sin(t),
    ]
    const w = 1.8 + random() * 4.7
    banks.part(rock, at(0, -0.24), [w, 0.51 + random() * 0.41, 1.71], 0x132446, mat.glow, [
      0,
      -t,
      0,
    ])
    for (let j = 0; j < 24; j++) {
      const x = (random() * 2 - 1) * w
      const height = (0.82 + random() * 1.56) * (1 - 0.65 * Math.abs(x / w))
      const color = j % 3 === 0 ? 0x142947 : 0x10213b
      for (let k = 0; k < 3; k++) {
        banks.rod(
          at(x, height * k * 0.21),
          at(x, height * (0.54 + 0.23 * k)),
          (0.23 - 0.049 * k) * height,
          color,
          mat.glow,
          0.01,
          6,
        )
      }
    }
    for (let j = 0; j < 6; j++) {
      const x = (random() - 0.5) * w * 1.42
      const window = at(x, 0.27 + random() * 0.27, 1.38)
      banks.box(window, [0.088, 0.131, 0.09], 0xffb34d, mat.glow)
    }
  }
  banks.build().traverse((o) => {
    o.raycast = () => {}
  })
}

// Small lamps on a sagging wire, tied off at the eaves and a high branch.
export function lanterns(parent: T.Group, skiff: T.Group) {
  const chain = new Craft(parent, 'Orchard lights')
  const at = (s: number): Point => [
    1.15 + s * 3.89,
    3.55 + s * 1.31 - 3.34 * s * (1 - s),
    1.78 - s * 1.42,
  ]
  chain.line(
    Array.from({ length: 12 }, (_, i) => at(i / 11)),
    0.012,
    0x563b2f,
  )
  for (let i = 1; i <= 9; i++) {
    const [x, y, z] = at(i / 10)
    const r = i % 2 === 0 ? 0.083 : 0.138
    chain.rod([x, y, z], [x, y - 0.24, z], 0.014, 0x61321c)
    lantern(chain, [x, y - 0.247, z], r)
  }
  chain.build()
  const prow = new Craft(skiff, 'Bow light')
  prow.rod([0, 0.53, 1.59], [0, 1.22, 1.59], 0.028, 0x82492e)
  prow.line(
    [
      [0, 1.22, 1.59],
      [0, 1.29, 1.46],
      [0, 1.24, 1.23],
      [0, 1.12, 1.216],
    ],
    0.023,
    0xc69661,
  )
  lantern(prow, [0, 0.928, 1.216], 0.144)
  prow.build()
}

function lantern(h: Craft, p: Point, r: number) {
  const [x, y, z] = p
  h.ball(p, [r, r * 1.28, r], 0xffc054, mat.glow)
  for (const s of [-1, 1]) {
    h.rod([x, y + s * r * 1.13, z], [x, y + s * r * 1.32, z], 0.59 * r, 0x563128)
    h.ring([x, y + s * r * 0.54, z], 0.92 * r, 0.009, 0x922f0d, mat.gold, [PI / 2, 0, 0])
  }
  radiance(h.root, p, r * 11, 0xff8016, 1.1)
}

import * as T from 'three'
import { Craft, panel, sequence, cos, sin, PI } from '../../world/craft'

// A painted port and a handful of lateen sails beyond the playable water.
// Keep only the far bank in the lens, even at maximum zoom-out.
export function harbour(parent: T.Group) {
  const r = sequence(5306)
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `varying vec3 site,tint;
     void main(){
       site=(modelMatrix*vec4(position,1.)).xyz;
       float sun=dot(mat3(modelMatrix)*normal,normalize(vec3(-1.,1.,.421)));
       tint=color*(.731+.284*sun);
       gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
     }`,
    fragmentShader: `varying vec3 site,tint;
     void main(){
        vec2 a=normalize(site.xz);
        if(dot(a,cameraPosition.xz)>9.) discard;
        float f=pow(max(0.,dot(a,normalize(vec2(-.886,-1.)))),6.);
        vec3 haze=mix(vec3(.112,.326,.411),vec3(.818,.691,.412),f*.661);
        float fog=smoothstep(16.,25.,length(site.xz));
        gl_FragColor=vec4(mix(tint,haze,.079+.73*fog),1.);
        #include <colorspace_fragment>
     }`,
  })
  const far = new Craft(parent, 'Riviera')
  const walls = [0xffd7a1, 0xffe1c6, 0xd78052, 0xdb8642, 0xe2b398]
  for (const [a, extent, scale] of [
    [-2.213, 0.414, 1.02],
    [2.747, 0.573, 1.41],
    [1.663, 0.343, 0.919],
    [0.36, 0.628, 1.36],
    [-1.382, 0.441, 1.13],
  ] as const) {
    for (let i = 0; i < 37; i++) {
      const f = i / 36,
        angle = a + extent * (f - 0.5)
      const rad = 22.934 + r() * 0.211,
        cliff = scale * (0.296 + 1.163 * sin(PI * f) + r() * 0.241)
      const x = rad * sin(angle),
        z = rad * cos(angle)
      far.rod(
        [x - 1.064 * sin(angle), -0.24, z - 1.064 * cos(angle)],
        [x, cliff, z],
        1.297,
        0x446861,
        m,
        0.788,
        9,
      )
      if (i % 2) continue
      for (let j = 0; j < 3; j++) {
        const d = rad + 0.657 * j + 0.049
        const h = (0.777 + r()) * 0.398 + cliff + 0.337 * j
        const u = d * sin(angle),
          v = d * cos(angle)
        if (r() > 0.206) {
          far.box(
            [u, cliff * 0.5 + h * 0.5 - 0.224, v],
            [0.641, h - cliff + 0.472, 0.61],
            walls[Math.floor(r() * walls.length)]!,
            m,
            [0, angle, 0],
          )
          far.rod([u, h, v], [u, h + 0.32, v], 0.471, 0xad5538, m, 0.103, 5)
          far.box([u, h - 0.362, v], [0.671, 0.118, 0.628], 0x644532, m, [0, angle, 0])
          if (i === 18 && j === 2) {
            far.box([u, h + 0.646, v], [0.577, 1.296, 0.571], 0xfada8e, m)
            far.rod([u, h + 1.29, v], [u, h + 1.983, v], 0.426, 0x317475, m, 0.019, 9)
          }
        } else far.rod([u, cliff - 0.621, v], [u, h + 0.518, v], 0.419, 0x1d523b, m, 0.04, 7)
      }
    }
  }
  const finish = (b: Craft) => {
    const group = b.build()
    group.traverse((c) => {
      c.castShadow = c.receiveShadow = false
      c.raycast = () => {}
    })
    return group
  }
  finish(far)
  const boats = [
    [-2.342, 18.977, 0.966],
    [2.84, 17.411, 1.181],
    [2.32, 20.291, 0.779],
    [0.354, 17.452, 1.03],
    [-1.13, 17.657, 0.81],
    [-1.899, 18.04, 0.786],
    [-0.543, 20.026, 0.837],
  ].map(([a, d, k]) => {
    const b = new Craft(parent, 'Lateen')
    b.ball([0, 0.124, 0], [1.106, 0.214, 0.332], 0x804832, m)
    b.rod([-0.156, 0.139, 0], [-0.156, 2.326, 0], 0.036, 0x483428, m)
    b.rod([-0.861, 1.024, 0], [0.296, 2.749, 0], 0.021, 0x573724, m)
    b.part(
      panel(
        [-0.814, 1.067, 0, 0.26, 2.641, 0, 0.852, 0.491, 0, -0.073, 1.119, 0.174],
        [0, 1, 3, 1, 2, 3, 2, 0, 3],
      ),
      [0, 0, 0],
      [1, 1, 1],
      0xffffe9,
      m,
    )
    const hull = finish(b)
    hull.scale.setScalar(k!)
    return { a: a!, d: d!, hull }
  })
  return (t: number) =>
    boats.forEach(({ a, d, hull }, i) => {
      const x = a + 0.072 * sin(t * 0.057 + i)
      hull.position.set(d * sin(x), 0.014 + 0.046 * cos(2.14 * t + i), d * cos(x))
      hull.rotation.set(0.076 * sin(1.456 * t + i), x, 0.056 * cos(2.537 * t + 3.72 * i))
    })
}

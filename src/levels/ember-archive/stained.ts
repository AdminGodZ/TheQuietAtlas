import * as T from 'three'
import { v, cos, sin, tau, PI, Craft } from '../../world/craft'
import { cutting, expose, onWall, s, signs, type Frame } from './optics'
import { noiseMap } from '../../world/materials'
type P = [number, number]
const gold = 0xffb536,
  cream = 0xffef99
// Hand-cut panes, eyespots and raised lines of solder. Their coordinates
// are shared by the design in the studio and the four working glass slides.
function drawing(i: number, filter: number) {
  const xy: number[] = [],
    rgb: number[] = [],
    index: number[] = []
  const { u, v: d } = signs[i]!,
    hue = s.colors[filter]!
  function point(p: P, c: number, intensity: number) {
    xy.push(p[0] * u, p[1] * d)
    rgb.push(...new T.Color(c).multiplyScalar(intensity).toArray())
  }
  function glass(p: P[], c: number, power: number) {
    const first = xy.length / 2
    const cuts = T.ShapeUtils.triangulateShape(
      p.map(([x, y]) => new T.Vector2(x, y)),
      [],
    )
    p.forEach(([x, y], n) =>
      point([x, y], c, power * (0.871 + 0.186 * cos(0.69 * n) + 0.211 * sin(3.74 * x + 2.611 * y))),
    )
    for (const face of cuts) for (const j of face) index.push(first + j)
  }
  function ribbon(p: P[], w: number, c: number, power: number, closed = false) {
    const base = xy.length / 2
    for (let j = 0; j < p.length; j++) {
      const a = p[j - 1] ?? (closed ? p[p.length - 1] : p[0])!,
        b = p[j + 1] ?? (closed ? p[0] : p.at(-1))!
      const [x, y] = p[j]!,
        l = (w * 0.5) / Math.max(0.00001, Math.hypot(a[0] - b[0], a[1] - b[1]))
      for (const z of [-1, 1]) point([x + (a[1] - b[1]) * l * z, y + (b[0] - a[0]) * l * z], c, power)
      if (j || closed) {
        const f = base + 2 * j,
          k = j === 0 ? base + 2 * (p.length - 1) : f - 2
        index.push(k, k + 1, f + 1, k, f + 1, f)
      }
    }
  }
  const bead = (x: number, y: number, r: number, c: number, amount: number) => {
    const ring = Array.from({ length: 13 }, (_, j): P => [
      x + r * cos((tau * j) / 13),
      y + r * sin((tau * j) / 13),
    ])
    glass(ring, c, amount)
  }
  function curve(start: P, ...handles: P[]) {
    const p: P[] = [start]
    let a = start
    for (let j = 0; j < handles.length; j += 3) {
      const [b, c, e] = [handles[j]!, handles[j + 1]!, handles[j + 2]!]
      for (let k = 1; k <= 12; k++) {
        const t = k / 12,
          q = 1 - t
        const dim = (n: 0 | 1) =>
          a[n] * q ** 3 + 3 * b[n] * t * q * q + 3 * c[n] * t * t * q + e[n] * t ** 3
        p.push([dim(0), dim(1)])
      }
      a = e
    }
    return p
  }
  const rim =
    d === 1
      ? curve(
          [0.147, 0.224],
          [0.473, 1.157],
          [1.731, 1.984],
          [2.928, 2.173],
          [2.743, 1.891],
          [2.959, 1.327],
          [2.472, 0.959],
          [2.779, 0.693],
          [2.373, 0.09],
          [1.573, 0.177],
          [1.038, 0.001],
          [0.512, 0.016],
          [0.147, 0.148],
        )
      : curve(
          [0.143, 0.086],
          [1.264, 0.007],
          [2.166, 0.128],
          [2.089, 0.806],
          [2.049, 1.111],
          [1.722, 1.196],
          [1.587, 1.086],
          [1.762, 1.791],
          [1.051, 1.963],
          [1.486, 2.616],
          [0.744, 2.384],
          [1.217, 1.744],
          [0.683, 1.631],
          [0.216, 1.507],
          [0.314, 0.641],
          [0.142, 0.242],
        )
  glass(rim, hue, 0.621)
  ribbon(rim, 0.046, hue, 1.179, true)
  ribbon(rim, 0.012, cream, 0.831, true)
  if (d === 1) {
    const a = curve([0.241, 0.247], [0.747, 0.926], [1.619, 1.724], [2.773, 2.05])
    ribbon(a, 0.027, cream, 0.61)
    ribbon(curve([0.241, 0.247], [0.727, 0.677], [1.537, 0.843], [2.479, 0.954]), 0.044, hue, 1.4)
    ribbon(curve([0.381, 0.231], [0.767, 0.547], [1.59, 0.637], [1.611, 0.179]), 0.027, cream, 0.673)
    glass(
      curve(
        [0.47, 0.277],
        [0.931, 0.611],
        [1.421, 0.422],
        [1.457, 0.279],
        [1.213, 0.318],
        [0.91, 0.164],
        [0.47, 0.276],
      ),
      hue,
      0.776,
    )
    for (let j = 0; j < 7; j++)
      bead(1.729 + j * 0.123, 0.322 + 0.238 * (j / 6) ** 2, 0.041 + 0.014 * sin(j), cream, 0.793)
    for (let j = 0; j < 5; j++) bead(0.68 + j * 0.151, 0.959 + 0.697 * j * 0.188, 0.037, hue, 1.337)
  } else {
    ribbon(curve([0.206, 0.174], [1.137, 0.453], [1.338, 0.397], [1.592, 1.104]), 0.039, cream, 0.688)
    ribbon(
      curve(
        [0.216, 0.159],
        [0.629, 0.833],
        [0.391, 1.046],
        [0.826, 1.433],
        [1.083, 1.688],
        [1.166, 1.861],
        [1.207, 2.16],
      ),
      0.031,
      cream,
      0.619,
    )
    ribbon(curve([1.141, 1.779], [1.323, 1.316], [1.141, 0.796], [0.606, 0.501]), 0.046, hue, 1.496)
    for (let j = 0; j < 6; j++)
      bead(1.443 + j * 0.09, 0.249 + 0.364 * (j / 6) ** 1.811, 0.043, hue, 1.417)
    bead(1.334, 2.338, 0.069, cream, 0.873)
  }
  const [x, y, r] = d === 1 ? ([1.943, 1.288, 0.327] as const) : ([0.831, 0.936, 0.269] as const)
  const eye = Array.from({ length: 45 }, (_, j): P => [
    x + r * cos((tau * j) / 45),
    y + r * 0.849 * sin((tau * j) / 45),
  ])
  ribbon(eye, 0.069, hue, 1.314, true)
  ribbon(eye, 0.024, cream, 0.864, true)
  // Fans have fixed topology so changing a filter can reuse GPU buffers.
  const n = [60, 3, 4, 10][filter]!
  const tip = (k: number): P => {
    const a = PI / 2 + (k * tau) / n
    const radius = r * (filter === 3 && k % 2 ? 0.329 : filter === 0 ? 0.478 : 0.737)
    return [x + cos(a) * radius, y + sin(a) * radius]
  }
  const first = xy.length / 2
  point([x, y], cream, 1.819)
  for (let j = 0; j < 60; j++) {
    const t = (j * n) / 60,
      b = Math.floor(t)
    const a = tip(b),
      c = tip((b + 1) % n)
    point([a[0] + (c[0] - a[0]) * (t - b), a[1] + (c[1] - a[1]) * (t - b)], cream, 1.536)
    index.push(first, first + j + 1, first + 1 + ((j + 1) % 60))
  }
  return { xy, rgb, index }
}
const sheets = signs.map((_, i) => s.colors.map((_, j) => drawing(i, j)))
export function painted(i: number, fixed = false) {
  const options = sheets[i]!
  const { xy, rgb, index } = options[i]!
  const g = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(xy.length * 1.5), 3)
  g.setAttribute('position', pos)
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(index)
  const film = options.map(({ xy }) =>
    Array.from({ length: xy.length / 2 }, (_, j) =>
      expose(cutting[i]!, v(xy[2 * j], xy[2 * j + 1], 0)),
    ),
  )
  const m = new T.ShaderMaterial({
    uniforms: {
      grain: { value: noiseMap },
      size: { value: new T.Vector2(s.half, s.rise) },
      brightness: { value: fixed ? 0.67 : 1 },
    },
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 p;varying vec3 glow;
    void main(){p=position.xy;glow=color;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `uniform sampler2D grain;uniform vec2 size;uniform float brightness;
      varying vec2 p;varying vec3 glow;
      void main(){
         if(any(greaterThan(abs(p),size)))discard;
         vec3 a=texture2D(grain,p*.934).rgb;
         vec3 b=texture2D(grain,.62*a.rg+3.76*p).rgb;
         gl_FragColor=vec4(glow*(.611+.431*a.r+.31*b.g)*brightness,1.);
         #include <colorspace_fragment>
      }`,
  })
  m.forceSinglePass = true
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Coloured glass'
  mesh.userData.studioWater = 0xfffffe
  mesh.userData.studioGlow = true
  mesh.renderOrder = 4
  // Moving, reframed films use live bounds, never a static picking index.
  mesh.raycast = (ray, hits) => {
    const first = hits.length
    T.Mesh.prototype.raycast.call(mesh, ray, hits)
    for (let k = hits.length - 1; k >= first; k--) {
      const p = mesh.worldToLocal(hits[k]!.point.clone())
      if (Math.abs(p.x) > s.half || Math.abs(p.y) > s.rise) hits.splice(k, 1)
    }
  }
  const temp = v()
  let dye = i
  function light(f: Frame, filter = i) {
    if (filter >= 0 && filter !== dye) {
      dye = filter
      const a = g.getAttribute('color') as T.BufferAttribute
      a.set(options[dye]!.rgb)
      a.needsUpdate = true
    }
    film[dye]!.forEach(([x, y], j) => {
      onWall(f, x, y, temp)
      pos.setXYZ(j, temp.x, temp.y, 0.042)
    })
    pos.needsUpdate = true
    g.computeBoundingBox()
    g.computeBoundingSphere()
  }
  light(cutting[i]!)
  return { mesh, light, m }
}
export function body(parent: T.Group) {
  const art = new Craft(parent, 'Glasswing')
  const brass = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.61, roughness: 0.316 })
  const fire = new T.MeshBasicMaterial({ vertexColors: true })
  for (let j = 0; j < 8; j++) {
    const y = 0.247 - 0.169 * j,
      r = 0.193 - 0.014 * j
    art.ball([0, y, 0.117], [r, 0.231, r * 0.543], j % 2 ? 0xb8692a : 0xebaa43, brass)
    art.ball([0, y, 0.216], [0.041, 0.056, 0.031], cream, fire)
  }
  art.ball([0, 0.489, 0.124], [0.186, 0.193, 0.117], gold, brass)
  for (const d of [-1, 1]) {
    const line = Array.from({ length: 25 }, (_, i): [number, number, number] => {
      const t = i / 24
      return [
        d * (0.119 + 0.247 * sin(t * PI * 0.93) + 0.316 * t),
        0.59 + 0.711 * t + 0.089 * sin(t * PI),
        0.116,
      ]
    })
    art.line(line, 0.021, gold, brass)
    art.ball(line[24]!, [0.071, 0.091, 0.053], cream, fire)
    art.ball([0.091 * d, 0.513, 0.223], [0.051, 0.052, 0.041], 0x3feac8, fire)
  }
  return art.build()
}

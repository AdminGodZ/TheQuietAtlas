import * as T from 'three'
import { action, Craft, panel, sequence, cos, sin, tau, type Point } from '../../world/craft'
import { skyTime, noiseMap, polarLight } from '../../world/materials'
import { Floe } from './mechanics'
import { snow, rock, rime, ice, cap, icicle, slope, debris, randColor, white } from './atelier'

export const river = (z: number) => 3.54 - 0.29 * z + 0.338 * sin(0.94 * z + 0.46)
const width = (z: number) => 1.481 + 0.16 * sin(1.89 * z) + 0.071 * sin(z * 3.16) - 0.15 * cos(0.92 * z)
const end = 7.62
const extent = (z: number) =>
  10.01 - 0.099 * cos(z * 1.343) - 0.101 * sin(z * 2.165) - 2.74 * (Math.abs(z) / end) ** 5.3
const bank = (z: number, side: number) => river(z) + side * width(z)
function ground(x: number, z: number) {
  const d = Math.abs(x - river(z)) - width(z)
  const rolling =
    0.174 * sin(0.821 * x + z * 0.271) * cos(1.53 * z) +
    0.167 * cos(z * 0.82 - x * 0.318) +
    0.066 * sin(x * 2.23 + z * 2.069)
  const level = 1.35 + rolling + 0.61 * slope((-z - 1.361) / 4.814)
  const field = slope((Math.hypot((x + 5.203) * 0.86, z - 4.18) - 2.05) / 0.936)
  const pad = slope((Math.hypot(x - 6.276, z - 2.48) - 2.03) / 1.307)
  const base = 1.295 + (level - 1.295) * field * pad
  return 0.084 + (base - 0.084) * slope((d + 0.213) / 1.414)
}
export function height(x: number, z: number) {
  return Math.abs(z) > end || Math.abs(x) > extent(z) ? 0 : ground(x, z)
}
const palette = [0x524746, 0x4c5058, 0x575358, 0x45454b, 0x736964, 0x666163]
function shelf(h: Craft, s: number, r: () => number) {
  const cols = 91,
    rows = 123,
    p: number[] = [],
    indices: number[] = []
  const boundary: Point[] = []
  const rim: Point[][] = [[], [], [], []]
  for (let j = 0; j <= rows; j++) {
    const z = -end + (2 * end * j) / rows
    const inner = bank(z, s),
      outer = s * extent(z)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const dx = (r() - 0.5) * 0.069,
        dz = (r() - 0.5) * 0.074
      const x = inner + (outer - inner) * u + dx
      const top = ground(x, z + dz) + 0.014 * (r() - 0.5)
      const a: Point = [x, top, z + dz]
      p.push(...a)
      if (i === 0) rim[0]!.push(a)
      if (j === rows) rim[1]!.push(a)
      if (i === cols) rim[2]!.unshift(a)
      if (j === 0) rim[3]!.unshift(a)
      const k = j * (cols + 1) + i
      if (i && j)
        indices.push(
          ...(s > 0
            ? [k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1]
            : [k - cols - 2, k, k - 1, k - cols - 2, k - cols - 1, k]),
        )
    }
  }
  h.part(panel(p, indices), [0, 0, 0], [1, 1, 1], 0xffffff, snow)
  rim.forEach((side) => boundary.push(...side))
  const fringe: number[] = [],
    walls: number[] = [],
    top: number[] = [],
    iceEdge: number[] = []
  for (let i = 0; i < boundary.length; i++) {
    const [x, y, z] = boundary[i]!
    const q = 2 * i
    const h0 = y - (0.089 + 0.111 * r())
    fringe.push(x, y + 0.022, z, x, h0, z)
    top.push(x, h0 + 0.022, z, x - 0.071 * s, -0.274, z)
    if (i) {
      for (const out of [walls, iceEdge]) out.push(q - 2, q - 1, q, q, q - 1, q + 1)
    }
    if (i % 4 === 0 && y > 0.253) {
      const k = 0.111 + 0.251 * r()
      cap(h, [x, y + 0.014, z], [k * 1.25, k * 0.41, k * 0.92])
      if (r() > 0.41)
        icicle(h, [x, y - 0.027, z + Math.sign(z) * 0.173], 0.138 + r() * 0.436, 0.03 + r() * 0.055)
    }
  }
  h.part(panel(fringe, iceEdge), [0, 0, 0], [1, 1, 1], 0x9bbcd1, rime)
  h.part(panel(top, walls), [0, 0, 0], [1, 1, 1], 0x3b4148, rock)
}
function sheet() {
  const ripple = new T.Vector3(0, 0, -10)
  const material = new T.ShaderMaterial({
    uniforms: { pores: { value: noiseMap }, t: skyTime, polar: polarLight, ripple: { value: ripple } },
    side: T.DoubleSide,
    vertexShader: `varying vec3 site;varying vec2 strip;
  void main(){site=position;strip=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 site;varying vec2 strip; uniform sampler2D pores;
  uniform float t,polar;uniform vec3 ripple;
  vec2 jitter(vec2 p){
    return fract(sin(vec2(dot(p,vec2(127.13,311.72)),dot(p,vec2(267.6,185.3))))*4371.256);
  }
  float faults(vec2 p){
    vec2 a=floor(p),f=fract(p);float u=4.,w=4.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec2 q=vec2(float(i),float(j));
      vec2 d=q+jitter(a+q)-f;
      float m=dot(d,d);
      if(m<u){w=u;u=m;}else if(m<w)w=m;
    }
    return sqrt(w)-sqrt(u);
  }
  void main(){
    vec2 p=site.xz;
    vec3 A=texture2D(pores,p*.374).rgb;
    vec3 B=texture2D(pores,p*1.676+vec2(.07*A.g,0.)).rgb;
    float edge=strip.x;
    float d=faults(p*vec2(.982,.746)+.068*A.rg+.013*B.rg);
    float cracks=(1.-smoothstep(.002,.023,d))*(.26+.86*B.r);
    vec3 eye=normalize(cameraPosition-site);
    float sheen=pow(1.-clamp(eye.y,0.,1.),3.);
    vec3 frost=mix(vec3(.012,.065,.092),vec3(.081,.228,.317),.65*A.g+.31*B.r);
    frost+=vec3(.25,.48,.621)*cracks+vec3(.19,.29,.353)*sheen;
    float age=t-ripple.z;
    float pulse=min(1.,exp(-2.1*age))*exp(-49.*pow(abs(length(p-ripple.xy)-age*2.04),2.));
    float band=sin(p.y*21.-1.1*t+sin(p.x*5.));
    float thin=1.-smoothstep(.02,.204,edge);
    frost=mix(frost,vec3(.032,.101,.134)*(.63+.71*A.g+.22*band),thin);
    frost+=vec3(.28,.47,.5)*pulse;
    float dust=smoothstep(.61,.908,edge*.35+A.r*.45+B.g*.41);
    vec3 top=mix(frost,vec3(.37,.566,.734),dust*.75);
    top+=vec3(.023,.295,.231)*polar*(.5+.5*sin(4.2*p.x+.356*t+4.*A.r));
    gl_FragColor=vec4(top,1.);
    #include <colorspace_fragment>
  }`,
  })
  return { material, ripple }
}

function lead(z: number) {
  return (
    0.197 +
    0.471 * slope(0.59 + 0.57 * sin(1.015 * z) + 0.15 * cos(7.73 * z)) +
    0.528 * Math.exp(-((z - 3.32) ** 2) / 0.96)
  )
}
export function terrain(root: T.Group) {
  const r = sequence(2156),
    h = new Craft(root, 'Snowfields')
  const { material, ripple } = sheet()
  const water = new Craft(root, 'River ice')
  for (const s of [-1, 1]) {
    shelf(h, s, r)
    const p: number[] = [],
      tri: number[] = [],
      uv: number[] = []
    for (let j = 0; j < 180; j++) {
      const z = -7.644 + (15.288 * j) / 179
      const x = river(z) + 0.079 * sin(1.78 * z)
      const inner = x + s * (lead(z) + 0.072 * (r() - 0.5)),
        outer = bank(z, s) + 0.175 * s
      for (let k = 0; k <= 6; k++) {
        const u = k / 6,
          idx = j * 7 + k
        p.push(inner * (1 - u) + outer * u, 0.055 + u * 0.046 + 0.022 * r(), z)
        uv.push(u, z)
        if (k && j) tri.push(idx - 8, idx - 1, idx, idx - 8, idx, idx - 7)
      }
      if (r() > 0.744)
        water.part(
          debris[2]!,
          [inner, 0.033, z],
          [0.061 + r() * 0.137, 0.063, 0.133 + r() * 0.146],
          0x568498,
          ice,
          [0.05, r(), -0.022],
        )
      if (j % 4 === 0 && r() > 0.5)
        cap(
          water,
          [inner + 0.047 * s, 0.102, z],
          [0.122 + r() * 0.161, 0.033 + r() * 0.042, 0.23 + r() * 0.181],
          0xc5e4f9,
        )
      if (r() > 0.659)
        water.part(debris[0]!, [outer - 0.193 * s, 0.082, z], [0.257, 0.094, 0.171], 0x7da3b6, rime)
    }
    water.part(panel(p, tri, uv), [0, 0, 0], [1, 1, 1], 0xffffff, material)
  }
  function boulder(x: number, y: number, z: number, a: number, b: number, c: number) {
    const tilt: Point = [r() * 0.221, r() * tau, (r() - 0.5) * 0.28]
    h.part(debris[Math.floor(r() * 3)]!, [x, y, z], [a, b, c], randColor(palette, r), rock, tilt)
    const drift: Point = [x - 0.02 * a, y + 0.756 * b, z + 0.016 * c]
    cap(h, drift, [a * 0.862, b * 0.374 + 0.053, c * 0.867], white, tilt)
    if (a > 0.38) {
      cap(h, [x + 0.19 * a, y + 0.944 * b, z], [a * 0.55, b * 0.21 + 0.069, c * 0.52])
      if (r() > 0.44) icicle(h, [x, y + 0.741 * b, z + c * 0.77], 0.134 + 0.342 * r(), 0.046)
    }
  }
  for (let i = 0; i < 232; i++) {
    const s = i % 2 ? 1 : -1
    const z = (r() - 0.5) * 15.234
    const x = r() > 0.48 ? bank(z, s) + s * (0.047 + 0.793 * r()) : s * (extent(z) - r() * 0.618)
    const k = 0.105 + r() ** 2 * 0.556
    if (x > 3.71 && z > 1.3 && z < 5 && x < 8.635) continue
    boulder(x, ground(x, z) - 0.233 * k, z, k, k * (0.52 + r() * 0.687), k * (0.67 + 0.461 * r()))
  }
  for (let i = 0; i < 103; i++) {
    const x = r() * 14.1 - 7.05,
      z = (i % 3 === 0 ? 7.317 : -7.17) + (r() - 0.5) * 0.661
    const size = 0.14 + r() ** 1.3 * (z < 0 ? 0.916 : 0.338)
    if (Math.abs(x - river(z)) < 1.7) continue
    boulder(x, height(x, z) - 0.26 * size, z, size, size * (z < 0 ? 1.26 : 0.66), size * 0.79)
  }
  for (let i = 0; i < 70; i++) {
    const a = r() * tau,
      x = -1.692 + cos(a) * (3.437 + r() * 1.099),
      z = -1.86 + sin(a) * (3.235 + r() * 0.668)
    const size = 0.13 + r() * 0.562
    if (Math.abs(x - river(z)) < 1.652) continue
    boulder(x, height(x, z) - 0.206 * size, z, size, size * 0.88, size * 0.816)
  }
  for (let i = 0; i < 590; i++) {
    const z = -7.6 + r() * 15.2,
      x = -8.5 + r() * 17
    if (Math.abs(x) > extent(z) || Math.abs(x - river(z)) < 1.35) continue
    const q = 0.075 + r() ** 2 * 0.421
    cap(h, [x, height(x, z) - 0.059 * q, z], [q, 0.026 + 0.139 * q, 0.769 * q], i % 3 ? white : 0xe6f4fb)
  }
  h.build()
  action(water.build(), 'river-ice', 'River')
  // A detached ice slab in the open lead.
  const slab = new Craft(root, 'Drifting ice')
  const outline = new T.Shape()
  outline.moveTo(-0.55, -0.289)
  for (const [x, y] of [
    [-0.477, 0.326],
    [-0.231, 0.449],
    [0.306, 0.413],
    [0.543, 0.242],
    [0.49, -0.276],
    [0.17, -0.432],
    [-0.407, -0.431],
  ] as const)
    outline.lineTo(x, y)
  outline.closePath()
  const slabGeo = new T.ExtrudeGeometry(outline, {
    depth: 0.23,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.018,
    bevelSegments: 2,
  })
  slabGeo.rotateX(-Math.PI / 2).translate(0, -0.115, 0)
  slab.part(slabGeo, [0, 0, 0], [1, 1, 1], 0x7eb3ce, rime)
  cap(slab, [-0.038, 0.124, -0.061], [0.49, 0.061, 0.321])
  action(slab.build(), 'ice', 'Ice floe')
  const floe = new Floe()
  return {
    floe,
    reset() {
      floe.reset()
      ripple.z = -10
    },
    tap(point: T.Vector3 | undefined, slabHit: boolean) {
      const p = point ?? slab.root.position
      if (slabHit) floe.push(point ? (p.x - slab.root.position.x) * 1.95 : 1)
      ripple.set(p.x, p.z, skyTime.value - 0.1)
      return p
    },
    animate(t: number) {
      slab.root.position.set(
        river(3.325) + 0.031 * sin(0.61 * t),
        floe.y,
        3.325 + 0.055 * sin(t * 0.426),
      )
      slab.root.rotation.set(0.024 * sin(1.07 * t), 0.15 + 0.129 * sin(t * 0.511), floe.roll.angle)
    },
  }
}

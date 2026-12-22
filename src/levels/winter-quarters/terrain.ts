import * as T from 'three'
import { smooth } from '../../world/normals'
import { action, Craft, panel, sequence, cos, sin, tau, type Point } from '../../world/craft'
import { skyTime, noiseMap, polarLight } from '../../world/materials'
import { copyPose } from '../../physics/world'
import { pieces, rim, iceThickness, river, shoreX } from './river'
import layout from './layout.json' with { type: 'json' }
import type { Workings } from './workings'
import { snow, rock, rime, ice, cap, icicle, slope, debris, randColor, white } from './atelier'

export { river } from './river'
const width = (z: number) =>
  1.481 + 0.16 * sin(1.89 * z) + 0.071 * sin(z * 3.16) - 0.15 * cos(0.92 * z)
const end = 7.62
const extent = (z: number) =>
  10.01 - 0.099 * cos(z * 1.343) - 0.101 * sin(z * 2.165) - 2.74 * (Math.abs(z) / end) ** 5.3
const bank = (z: number, side: number) => river(z) + side * width(z)
// Swept footprint on compacted snow, including both curled runner tips.
const { at, sledge, heading, travel } = layout.camp
export function sledBed(x: number, z: number, padding = 0) {
  const a = x - at[0]!,
    b = z - at[2]!
  const u =
    Math.abs(a * cos(heading) - b * sin(heading) - sledge[0]! - 0.049) - 1.253 - travel - padding
  const v = Math.abs(a * sin(heading) + b * cos(heading) - sledge[2]!) - 0.562 - padding
  return Math.max(u, v)
}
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
  const natural = 0.084 + (base - 0.084) * slope((d + 0.213) / 1.414)
  const bed = sledBed(x, z)
  const packed = at[1]! + sledge[1]! - 0.0075
  return packed + (natural - packed) * slope(bed / 0.376)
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
  // Overhanging snow cornices sit above layers of exposed, fractured slate.
  // Use a continuous cut around all four sides, including the last corner.
  const edge = sequence(s > 0 ? 407 : 89)
  const rimPositions: number[] = [],
    cliff: number[] = [],
    wall: number[] = []
  const section = 5,
    count = boundary.length
  for (let i = 0; i < count; i++) {
    const [x, y, z] = boundary[i]!
    const before = boundary[(i + count - 1) % count]!,
      after = boundary[(i + 1) % count]!
    const nx = s * (before[2] - after[2]),
      nz = s * (after[0] - before[0])
    const factor = 1 / Math.max(0.001, Math.hypot(nx, nz))
    const sill = Math.min(0.32, y * 0.49) * (0.61 + 0.13 * sin(3.201 * x + z * 0.41) + 0.21 * edge())
    const w = Math.min(0.22, y * 0.28) * (0.72 + 0.2 * sin(z * 2.167 + x * 0.61) + edge() * 0.23)
    const u = w * nx * factor,
      v = w * nz * factor
    const inward = 0.12 + 0.72 * edge()
    rimPositions.push(
      x - 0.56 * u,
      y - 0.013,
      z - 0.56 * v,
      x,
      y + 0.007,
      z,
      x + 0.64 * u,
      y - 0.021,
      z + 0.64 * v,
      x + 0.8 * u,
      y - 0.61 * sill,
      z + 0.8 * v,
      x + 0.53 * u,
      y - sill,
      z + 0.53 * v,
    )
    const t = y - sill,
      veer = edge() * 0.55
    cliff.push(
      x + 0.61 * u,
      t + 0.043,
      z + 0.61 * v,
      x + u * 0.47,
      t * 0.81,
      z + v * 0.47,
      x + u * veer,
      t * 0.57,
      z + v * veer,
      x - u * inward,
      t * 0.2,
      z - v * inward,
      x - 0.75 * u,
      -0.185,
      z - 0.75 * v,
    )
    const start = section * i,
      next = ((i + 1) % count) * section
    for (let k = 0; k < section - 1; k++) {
      const a = start + k,
        b = next + k
      if (s > 0) wall.push(a, a + 1, b, b, a + 1, b + 1)
      else wall.push(a, b, a + 1, b, b + 1, a + 1)
    }
    if (edge() > 0.67 && y > 0.783) {
      const length = 0.052 + 0.39 * edge() ** 1.93
      icicle(h, [x + 0.645 * u, t + 0.062, z + 0.645 * v], length, 0.018 + length * 0.059)
    }
    if (edge() > 0.47 && y > 0.52) {
      const k = 0.13 + 0.221 * edge()
      skerry(
        h,
        edge,
        x + 0.13 * u,
        t * 0.42,
        z + 0.13 * v,
        k,
        t * (0.365 + 0.19 * edge()),
        k * 0.726,
        false,
      )
    }
  }
  h.part(panel(rimPositions, wall), [0, 0, 0], [1, 1, 1], 0xc9e1f1, snow)
  const cut = panel(cliff, wall).toNonIndexed()
  smooth(cut)
  h.part(cut, [0, 0, 0], [1, 1, 1], 0x524d56, rock)
}

// The snow and rock use the same irregular fracture line. The last few rings
// roll inward, so the powder stays in contact even on quite steep ledges.
function skerry(
  h: Craft,
  r: () => number,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  capped = true,
) {
  const sides = rx > 0.36 ? 10 : 7,
    turn = tau * r(),
    dx = 0.24 * (r() - 0.5),
    dz = 0.31 * (r() - 0.5)
  const base: number[] = [],
    coat: number[] = [],
    indices: number[] = []
  const tilt = 0.37 * (r() - 0.5)
  const quad = (a: number, b: number) => {
    indices.push(a, a + 1, b, b, a + 1, b + 1)
  }
  for (let j = 0; j < sides; j++) {
    const a = turn + (tau * (j + 0.49 * r())) / sides
    const k = 0.772 + 0.253 * r()
    const u = cos(a) * k,
      v = sin(a) * k
    const height = 0.684 + 0.218 * r() + tilt * u
    const taper = 0.743 + 0.155 * r()
    const push = (out: number[], rad: number, h: number) => {
      out.push((rad * u + dx * h) * rx, h * ry, (rad * v + dz * h) * rz)
    }
    push(base, 0.56, -0.91)
    push(base, 0.881 + 0.213 * r(), -0.378 + 0.245 * r())
    push(base, 0.96 + 0.207 * r(), 0.116 + 0.31 * r())
    push(base, taper, height)
    push(base, 0, 0.787)
    if (capped) {
      push(coat, taper * 0.81, height - 0.22)
      push(coat, taper + 0.073, height - 0.058 - 0.202 * r())
      push(coat, taper + 0.118, height + 0.047 + 0.044 * r())
      push(coat, taper * 0.79, 0.971 + 0.054 * r() + 0.458 * tilt * u)
      push(coat, 0, 1.061)
    }
    for (let k = 0; k < 4; k++) quad(5 * j + k, 5 * ((j + 1) % sides) + k)
  }
  const geo = panel(base, indices).toNonIndexed()
  smooth(geo)
  h.part(geo, [x, y, z], [1, 1, 1], randColor(palette, r), rock)
  if (capped) h.part(panel(coat, indices), [x, y, z], [1, 1, 1], white, snow)
}
function sheet() {
  const ripple = new T.Vector3(0, 0, -10)
  const material = new T.ShaderMaterial({
    uniforms: {
      pores: { value: noiseMap },
      t: skyTime,
      polar: polarLight,
      ripple: { value: ripple },
    },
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
      const inner = shoreX(z, s) + s * (0.012 + 0.039 * r()),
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
          [inner + 0.157 * s, 0.049, z],
          [0.042 + r() * 0.075, 0.051, 0.059 + r() * 0.11],
          0x568498,
          ice,
          [0.05, r(), -0.022],
        )
      if (j % 4 === 0 && r() > 0.5)
        cap(
          water,
          [inner + 0.224 * s, 0.083, z],
          [0.091 + r() * 0.105, 0.023 + r() * 0.046, 0.101 + r() * 0.122],
          0xc5e4f9,
        )
      if (r() > 0.659)
        water.part(debris[0]!, [outer - 0.193 * s, 0.082, z], [0.257, 0.094, 0.171], 0x7da3b6, rime)
    }
    water.part(panel(p, tri, uv), [0, 0, 0], [1, 1, 1], 0xffffff, material)
  }
  const stone = sequence(41801)
  function boulder(x: number, y: number, z: number, a: number, b: number, c: number) {
    if (Math.abs(x - river(z)) < 1.163 + 1.129 * a || sledBed(x, z, 1.19 * a) < 0) return
    skerry(h, stone, x, y, z, a, b, c)
    if (a > 0.317) {
      const f = stone() * 0.324 + 0.261
      skerry(
        h,
        stone,
        x + 0.628 * a,
        y - b * 0.182,
        z - c * 0.484,
        a * f,
        b * (0.432 + stone() * 0.175),
        c * f,
      )
    }
  }
  for (let i = 0; i < 232; i++) {
    const s = i % 2 ? 1 : -1
    const z = (r() - 0.5) * 15.234
    const x = r() > 0.48 ? bank(z, s) + s * (0.047 + 0.793 * r()) : s * (extent(z) - r() * 0.618)
    const k = 0.109 + r() ** 2 * 0.491
    if (x > 3.71 && z > 1.3 && z < 5 && x < 8.635) continue
    boulder(x, ground(x, z) - 0.233 * k, z, k, k * (0.52 + r() * 0.687), k * (0.67 + 0.461 * r()))
  }
  for (let i = 0; i < 103; i++) {
    const x = r() * 14.1 - 7.05,
      z = (i % 3 === 0 ? 7.317 : -7.17) + (r() - 0.5) * 0.661
    const size = 0.14 + r() ** 1.3 * (z < 0 ? 0.916 : 0.338)
    if (Math.abs(x - river(z)) < 1.7) continue
    boulder(x, height(x, z) - 0.26 * size, z, size, size * (z < 0 ? 1.26 : 0.627), size * 0.79)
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
    if (sledBed(x, z, 1.38 * q) <= 0) continue
    cap(
      h,
      [x, height(x, z) - 0.059 * q, z],
      [1.406 * q, 0.026 + 0.102 * q, 0.636 * q],
      i % 3 ? white : 0xe6f4fb,
    )
  }
  for (const s of [-1, 1]) {
    const u = sledge[0]! + 0.048,
      v = sledge[2]! + s * 0.397
    const x = at[0]! + u * cos(heading) + v * sin(heading),
      z = at[2]! - u * sin(heading) + v * cos(heading)
    h.box([x, at[1]! + 0.002, z], [2.914, 0.012, 0.11], 0x92acbf, rime, [0, heading, 0], true)
    for (let i = 0; i < 43; i++) {
      const along = 2.99 * (r() - 0.5)
      const side = (r() > 0.5 ? -1 : 1) * (0.103 + 0.097 * r())
      cap(
        h,
        [
          x + along * cos(heading) + side * sin(heading),
          at[1]! + 0.005,
          z - along * sin(heading) + side * cos(heading),
        ],
        [0.121, 0.016 + 0.042 * r(), 0.048],
        white,
        [0, heading, 0],
      )
    }
  }
  h.build()
  action(water.build(), 'river-ice', 'River')
  const floes = pieces.map(({ size }, index) => {
    const slab = new Craft(root, 'Detached ice')
    const path = new T.Shape(rim.map(([x, z]) => new T.Vector2(x, -z)))
    const bevel = 0.009 * size
    const slabGeo = new T.ExtrudeGeometry(path, {
      depth: iceThickness * size - 2 * bevel,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: 0.008 * size,
      bevelSegments: 2,
    })
    slabGeo.rotateX(-Math.PI / 2).translate(0, (-iceThickness * size) / 2 + bevel, 0)
    slab.part(slabGeo, [0, 0, 0], [size, 1, size], 0x8ecae7, rime)
    // A windward lip and pockets of blue glass are bound to the moving
    // floe. Keep the crust inside the bevel allowance of the collision hull.
    const rand = sequence(502 + 71 * index),
      n = rim.length * 4
    const positions: number[] = [],
      indices: number[] = [],
      paint: number[] = []
    for (let j = 0; j < n; j++) {
      const k = Math.floor(j / 4)
      const [x, z] = rim[k]!,
        [u, v] = rim[(k + 1) % rim.length]!
      const f = (j % 4) / 4,
        a = x + f * (u - x),
        b = z + f * (v - z)
      const edge = 0.928 - 0.127 * rand() ** 2 + 0.029 * sin(j * 0.871)
      const whiteness = 0.327 + 0.658 * rand() + 0.173 * sin(j * 0.619)
      for (let i = 0; i < 3; i++) {
        const r = [0.987, edge, 0.551 + 0.052 * rand()][i]!
        const y = [0.117, 0.134 + 0.005 * rand(), 0.133 + 0.009 * rand()][i]!
        positions.push(a * size * r, y * size, b * size * r)
        const tone = [0.28, 0.771 + 0.223 * rand(), whiteness][i]!
        paint.push(tone, tone, tone)
      }
      const after = ((j + 1) % n) * 3
      for (let m = 0; m < 2; m++) {
        const t = j * 3 + m,
          next = after + m
        indices.push(t, t + 1, next, next, t + 1, next + 1)
      }
      indices.push(j * 3 + 2, n * 3, after + 2)
    }
    positions.push(0, 0.139 * size, 0)
    paint.push(0.667, 0.696, 0.743)
    const crest = panel(positions, indices)
    crest.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
    slab.part(crest, [0, 0, 0], [1, 1, 1], 0xe4f1f7, snow)
    for (let j = 0; j < 6; j++) {
      const [x, z] = rim[(index + j) % rim.length]!
      slab.rod(
        [0.869 * x * size, 0.14 * size, 0.871 * z * size],
        [(0.28 * x + 0.078 * rand()) * size, 0.141 * size, 0.466 * z * size],
        0.007 * size,
        j % 2 ? 0xb6d7de : 0x7391a0,
        ice,
        0.001,
        4,
      )
    }
    return action(slab.build(), 'ice-' + index, 'Ice floe')
  })
  return {
    reset() {
      ripple.z = -10
    },
    tap(sim: Workings, index: number, point?: T.Vector3) {
      const p = point ?? floes[Math.max(0, index)]!.position
      if (index >= 0) sim.ice.tap(index, point)
      ripple.set(p.x, p.z, skyTime.value - 0.1)
      return p
    },
    animate(sim: Workings) {
      floes.forEach((o, i) => copyPose(sim.ice.bodies[i]!, o))
    },
  }
}

import * as T from 'three'
import { acts, along, size } from './rules'
import { lights, material, space, slot, type Look } from './body'
import { agate, stones } from './stone'
import { farthest, type Layer } from './space'
import { bore, hollowed, hollows } from './hollows'

// The court lies in a frame: a line of brass, a rill, a walk, a cornice in steps,
// the polished flank and a foot in the water. Its section is drawn once and led
// around the body. Lengths in metres, outwards on the open and on the walled
// sides, then height over the court.
type Point = [number, number, number, number?]
const round = 0.016
const parts: Record<string, Point[][]> = {
  Brass: [
    [
      [0, 0, -0.03],
      [0, 0, 0.022, 0.01],
      [0.06, 0.06, 0.022, 0.01],
      [0.06, 0.06, -0.02],
    ],
    [
      [0.875, 0.875, -0.06],
      [0.875, 0.875, 0.036, 0.008],
      [0.905, 0.905, 0.036, 0.008],
      [0.905, 0.905, 0.0],
    ],
  ],
  Stone: [
    [
      [0.06, 0.06, 0.0, 0.004],
      [0.27, 0.27, 0.0, round],
      [0.27, 0.27, -0.075, 0.006],
      [0.345, 0.345, -0.075, round],
      [0.345, 0.345, -0.24],
    ],
    [
      [0.8, 0.8, -0.24],
      [0.8, 0.8, -0.075, round],
      [0.875, 0.875, -0.075, 0.004],
    ],
    [
      [0.905, 0.905, 0.012, 0.004],
      [1.94, 1.98, 0.012, 0.022],
      [1.94, 1.98, -0.15, round],
      [1.84, 1.88, -0.15, 0.006],
      [1.84, 1.88, -0.27, round],
      [1.74, 1.78, -0.27, 0.006],
      [1.74, 1.78, -0.4, round],
      [1.62, 1.66, -0.4],
    ],
    [
      [1.62, 1.66, -2.74],
      [1.76, 1.8, -2.74, round],
      [1.76, 1.8, -2.86, 0.006],
      [1.94, 1.98, -2.86, round],
      [1.94, 1.98, -3.0, 0.006],
      [2.34, 2.22, -3.0, 0.03],
      [2.34, 2.22, -3.2, 0.006],
      [2.95, 2.5, -3.2, 0.03],
      [2.95, 2.5, -3.9],
    ],
  ],
  Rill: [
    [
      [0.33, 0.33, -0.135],
      [0.81, 0.81, -0.135],
    ],
  ],
  Agate: [
    [
      [1.62, 1.66, -0.4],
      [1.62, 1.66, -2.74],
    ],
  ],
}
export const drop = 3.36

const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const
// Which two corners a side runs between, and which way it faces in the world.
const sides = [
  { from: 0, to: 1, x: 0, z: 1 },
  { from: 1, to: 2, x: 1, z: 0 },
  { from: 2, to: 3, x: 0, z: -1 },
  { from: 3, to: 0, x: -1, z: 0 },
] as const
const notch = 0.045

function rounded(points: Point[]) {
  // Every corner becomes two points with a small bright facet between them.
  const out: { p: [number, number, number]; soft: boolean }[] = []
  points.forEach((p, i) => {
    const r = p[3] ?? 0
    if (!r || !i || i === points.length - 1) return out.push({ p: [p[0], p[1], p[2]], soft: false })
    for (const [k, q] of [points[i - 1]!, points[i + 1]!].entries()) {
      const l = Math.hypot(q[0] - p[0], q[2] - p[2])
      const f = Math.min(0.45, r / l)
      out.push({
        p: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f],
        soft: k === 0,
      })
    }
  })
  return out
}

function sweep(list: Point[][]) {
  const at: number[] = [],
    normal: number[] = [],
    corner: number[] = [],
    tuck: number[] = [],
    out: number[] = [],
    index: number[] = []
  const spot = (c: readonly number[], t: readonly number[], e: number, y: number) => [
    c[0]! * (5 + e - t[0]!),
    y,
    -c[1]! * (5 + e - t[1]!),
  ]
  function face(rim: { c: readonly number[]; t: readonly number[]; p: number[]; n: number[] }[]) {
    const base = at.length / 3
    for (const { c, t, p, n } of rim) {
      at.push(0, p[2]!, 0)
      normal.push(...n)
      corner.push(...c)
      tuck.push(...t)
      out.push(p[0]!, p[1]!)
    }
    const [a, b, d] = rim.slice(0, 3).map(({ c, t, p }) => new T.Vector3(...spot(c, t, p[0]!, p[2]!)))
    const up = b!.clone().sub(a!).cross(d!.clone().sub(a!))
    const facing = up.dot(new T.Vector3(...rim[0]!.n)) + up.dot(new T.Vector3(...rim[2]!.n))
    index.push(...(facing > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => base + i))
  }
  for (const line of list) {
    const pts = rounded(line)
    const slope = (i: number) => {
      const a = pts[i]!.p,
        b = pts[i + 1]!.p
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
      return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l] as const
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = pts[i]!.p,
        q = pts[i + 1]!.p
      const flat = slope(i)
      const soft = pts[i]!.soft
      const first = soft && i ? slope(i - 1) : flat,
        last = soft && i + 2 < pts.length ? slope(i + 1) : flat
      const tilt = ([o, y]: readonly [number, number], x: number, z: number) => [o * x, y, o * z]
      sides.forEach(({ from, to, x, z }) => {
        const a = corners[from]!,
          b = corners[to]!
        const t = x ? [0, notch] : [notch, 0]
        face([
          { c: a, t, p, n: tilt(first, x, z) },
          { c: b, t, p, n: tilt(first, x, z) },
          { c: b, t, p: q, n: tilt(last, x, z) },
          { c: a, t, p: q, n: tilt(last, x, z) },
        ])
        // The upright edge between this side and the next is broken as well.
        const k = Math.SQRT1_2,
          dx = b[0] * k,
          dz = -b[1] * k
        const u = x ? [0, notch] : [notch, 0],
          v = x ? [notch, 0] : [0, notch]
        face([
          { c: b, t: u, p, n: tilt(first, dx, dz) },
          { c: b, t: v, p, n: tilt(first, dx, dz) },
          { c: b, t: v, p: q, n: tilt(last, dx, dz) },
          { c: b, t: u, p: q, n: tilt(last, dx, dz) },
        ])
      })
    }
  }
  return { at, normal, corner, tuck, out, index }
}

function geometry(list: ReturnType<typeof sweep>, room: number) {
  const g = new T.InstancedBufferGeometry()
  const put = (name: string, a: number[], n: number) =>
    g.setAttribute(name, new T.Float32BufferAttribute(a, n))
  put('position', list.at, 3)
  put('normal', list.normal, 3)
  put('corner', list.corner, 2)
  put('tuck', list.tuck, 2)
  put('out2', list.out, 2)
  put(
    'color',
    list.at.map(() => 1),
    3,
  )
  g.setIndex(list.index)
  const layer = new T.InstancedBufferAttribute(new Float32Array(room), 1)
  g.setAttribute('layer', layer)
  g.setAttribute('kind', new T.InstancedBufferAttribute(new Float32Array(room), 1))
  return { g, layer }
}

// Shallow clear water over a bed of pale tiles. Light runs over the bottom in nets.
export const still = {
  body: `vec4 p4=vec4(here.xyz*2.,0.);
    vec4 a=calm(p4+vec4(.05,.04,.03,0.)*time,.06,2.),b=calm(p4-vec4(.06,.02,.05,0.)*time,.13,2.);
    lift=(a.r*.6+b.g*.4)*.05;
    // One looks through the surface down to the bottom, also from low above it.
    vec3 e=normalize(abroad-cameraPosition);
    vec3 down=vec3(e.xz/1.33,0.);
    down.xy*=(here.w>.2?.62:.16)/sqrt(max(.2,1.-dot(down.xy,down.xy)));
    vec4 bed=p4+vec4(across*down.x-into*down.y,0.);
    vec4 c=calm(bed+(a.r-.5)*1.2+vec4(.03,-.05,.02,0.)*time,.16,2.);
    float net=pow(1.-abs(2.*c.g-1.),9.)*.7+pow(1.-abs(2.*c.r-1.),14.)*.5;
    vec4 stone=grit(bed,.5);
    vec3 g=abs(fract(bed.xyz*2.)-.5);
    float tile=smoothstep(.44,.49,max(g.x*step(.01,abs(across.x)+abs(into.x)),max(g.y*step(.01,abs(across.y)+abs(into.y)),g.z*step(.01,abs(across.z)+abs(into.z)))));
    diffuseColor.rgb=mix(vec3(.016,.105,.105),vec3(.050,.255,.225),smoothstep(.35,.65,stone.r*.5+a.b*.5));
    diffuseColor.rgb*=1.-.4*tile;
    diffuseColor.rgb+=vec3(.12,.25,.205)*net;
    roughnessFactor=.05;metalnessFactor=0.;`,
  relief: `normal=bump(normal,lift,1.);`,
  shine: `
    vec3 e=normalize(cameraPosition-abroad);
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    float f=.05+.95*pow(1.-max(0.,dot(e,n)),4.6);
    outgoingLight=mix(outgoingLight,pearl(reflect(-e,n)),min(here.w>.2?.30:.62,f*.9));`,
}
const slabs = `
  // A slab for every step along the island, each of its own stone.
  float along2=clamp(floor(here.y),0.,4.);
  vec4 p4=vec4(here.xyz*2.,here.w);
  Stone s=stoneOf(along2,p4);
  vec3 g=abs(fract(here.xyz-.5)-.5)*2.;
  vec3 w=fwidth(here.xyz)*2.+.011;
  vec3 seams=smoothstep(w*1.5,w*.4,g)*step(fwidth(here.xyz),vec3(.2));
  float seam=max(seams.x,max(seams.y,seams.z));
`
export const looks: Record<string, [Look, T.MeshStandardMaterialParameters]> = {
  Stone: [
    {
      frame: true,
      head: stones,
      body: `${slabs}
        diffuseColor.rgb=s.colour*(1.-.42*seam);
        roughnessFactor=mix(s.rough,.9,seam);metalnessFactor=s.glint;
        // Water has stood at the foot for a long time.
        float wet=smoothstep(-2.95,-3.33,here.w);
        diffuseColor.rgb*=1.-.35*wet;roughnessFactor*=1.-.6*wet;
        lift=s.height-.03*seam;`,
      relief: `normal=bump(normal,lift,1.);`,
    },
    { envMapIntensity: 1.15 },
  ],
  Brass: [
    {
      frame: true,
      body: `vec4 n=grit(vec4(here.xyz*2.,here.w),.6);
        diffuseColor.rgb=mix(vec3(.72,.44,.17),vec3(.98,.73,.36),n.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.42,.34),smoothstep(.62,.8,n.g)*.5);
        metalnessFactor=.85;roughnessFactor=.24+.3*n.g;`,
      shine: `lamp+=vec3(.9,.55,.22)*stir*.55;`,
    },
    { envMapIntensity: 1.6 },
  ],
  Rill: [{ frame: true, ...still }, {}],
  Agate: [
    {
      frame: true,
      hole: hollowed,
      bore,
      head: agate,
      uniforms: { hollows },
      body: `
        vec4 p4=vec4(here.xyz*2.,here.w);
        vec3 eye=normalize(abroad-cameraPosition);
        // Look a little way into the stone. What lies deeper is softer and warmer.
        vec4 inward=vec4(across*eye.x-into*eye.z,eye.y);
        float d=swell(p4);
        vec4 top=band(d);
        vec3 deep=vec3(0.);
        for(int i=1;i<5;i++)deep+=band(swell(p4+inward*(.10*float(i)))).rgb*(.42-.07*float(i));
        float clear=top.a;
        diffuseColor.rgb=mix(top.rgb,mix(top.rgb,deep*1.1,.62),clear*.62);
        roughnessFactor=.11+.12*(1.-clear);metalnessFactor=0.;
        // While the island turns, the fresh cut shines from within like a lamp of horn.
        diffuseColor.rgb*=1.-.45*stir;
        vec3 rim=vec3(1.);
        lamp+=deep*deep*mix(vec3(.12,.10,.08),vec3(.66,.36,.19),stir)*clear;
        float run=fract(d*.42-time*.16);
        lamp+=vec3(1.,.62,.30)*stir*1.1*smoothstep(.86,1.,run)*clear;`,
      shine: `
        vec3 e=normalize(cameraPosition-abroad);
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        float f=.03+.72*pow(1.-max(0.,dot(e,n)),4.);
        outgoingLight+=pearl(reflect(-e,n))*f*.7;`,
    },
    { envMapIntensity: 0.9 },
  ],
}

// Rakes follow whatever stands in their way. The distance to the nearest wall,
// kept for the whole body, draws the lines in every slice, slanted ones too.
const fine = 12
function raked(act: number) {
  const n = size * fine
  const { walls, seals } = acts[act]!
  const list = walls.flatMap((w, c) => (w ? [[along(c, 0), along(c, 1), along(c, 2)]] : []))
  const near: number[][][] = Array.from({ length: walls.length }, (_, c) =>
    list.filter((b) => [0, 1, 2].every((i) => Math.abs(b[i]! - along(c, i)) <= 1)),
  )
  const rings = seals.map((c) => [0, 1, 2].map((i) => along(c, i) + 0.5))
  const data = new Uint16Array(n ** 3)
  let i = 0
  for (let c = 0; c < n; c++)
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const x = (a + 0.5) / fine,
          y = (b + 0.5) / fine,
          z = (c + 0.5) / fine
        let d = Math.min(x, y, z, size - x, size - y, size - z)
        for (const [u, v, w] of near[Math.floor(x) + size * (Math.floor(y) + size * Math.floor(z))]!) {
          const dx = Math.max(u! - x, 0, x - u! - 1),
            dy = Math.max(v! - y, 0, y - v! - 1),
            dz = Math.max(w! - z, 0, z - w! - 1)
          d = Math.min(d, Math.hypot(dx, dy, dz))
        }
        for (const [u, v, w] of rings)
          d = Math.min(d, Math.abs(Math.hypot(x - u!, y - v!, z - w!) - 0.38) + 0.0)
        data[i++] = T.DataUtils.toHalfFloat(d)
      }
  const t = new T.Data3DTexture(data, n, n, n)
  t.format = T.RedFormat
  t.type = T.HalfFloatType
  t.minFilter = t.magFilter = T.LinearFilter
  t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping
  t.needsUpdate = true
  return t
}

export function frame(root: T.Object3D) {
  const field = { value: raked(0) }
  let shown = 0
  looks.Gravel = [
    {
      frame: true,
      head: `uniform highp sampler3D field;
      // At the end nothing is left but the lanterns, and the rings lie around them.
      float rake(vec3 q){
        if(keep*sunk<.68)return texture(field,q/${size.toFixed(1)}).r;
        vec3 edge=min(q,${size.toFixed(1)}-q);
        float d=min(edge.x,min(edge.y,edge.z));
        for(int i=1;i<${lights};i++)if(lamps[i].w>0.)d=min(d,abs(distance(q,lamps[i].xyz)-.38));
        return d*.55;
      }
      float drawn(){return 1.-smoothstep(.4,.66,sunk)+keep*smoothstep(.7,1.,sunk);}
      ${stones}`,
      uniforms: { field },
      body: `
        vec3 q=here.xyz;
        float d=rake(q);
        float t=d*${(1 / 0.1).toFixed(1)}*6.28318;
        float wide=fwidth(d)*62.;
        float clear=(1.-smoothstep(1.2,3.6,wide))*drawn();
        float ridge=cos(t);
        vec4 p4=vec4(q*2.,0.);
        vec4 a=grit(p4,.31),b=grit(p4,1.9),c=grit(p4,3.7);
        float grains=b.b*.5+c.b*.5;
        vec3 pale=mix(vec3(.80,.755,.69),vec3(.93,.90,.85),a.r);
        // Gravel is broken from the stone it lies between.
        Stone s=stoneOf(floor(clamp(q.y,0.,4.99)),p4);
        pale=mix(pale,s.colour*1.25+.10,.17);
        pale*=.72+.56*grains;
        pale*=1.-.26*clear*(.5-.5*ridge);
        // Frost on the winter side.
        pale=mix(pale,vec3(.95,.97,1.),.55*smoothstep(1.3,.2,q.x)*smoothstep(.35,.6,a.g+.2*ridge*clear));
        diffuseColor.rgb=pale;
        roughnessFactor=.92;metalnessFactor=0.;
        lift=(b.g*.5+c.b*.5)*.02;
        // During a turn a wave of light runs outwards through the furrows.
        float far=length(vec2(dot(q-from[${farthest}],across),dot(q-from[${farthest}],into)));
        float run=pow(.5+.5*sin(far*2.4-time*2.2),6.);
        lamp+=vec3(1.,.72,.42)*stir*(.5+.5*ridge)*clear*(.05+.42*run);`,
      relief: `
        vec3 q=here.xyz;
        float e=.022;
        vec2 g=vec2(rake(q+across*e)-rake(q-across*e),rake(q+into*e)-rake(q-into*e))/(2.*e);
        float d=rake(q);
        float wide=fwidth(d)*62.;
        float k=sin(d*62.8318)*.85*(1.-smoothstep(1.2,3.6,wide))*drawn();
        vec3 up=normalize(vec3(g.x*k,1.,-g.y*k));
        normal=normalize((viewMatrix*vec4(up,0.)).xyz);
        normal=bump(normal,lift,1.);`,
    },
    {},
  ]
  const meshes: { mesh: T.Mesh; g: T.InstancedBufferGeometry; layer: T.InstancedBufferAttribute }[] = []
  function add(name: string, list: ReturnType<typeof sweep>) {
    const { g, layer } = geometry(list, 2 * farthest + 1)
    const m = material(...looks[name]!)
    m.name = name
    const mesh = new T.Mesh(g, m)
    mesh.name = name
    mesh.customDepthMaterial = m.userData.depth
    mesh.castShadow = name === 'Stone' || name === 'Agate'
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    root.add(mesh)
    meshes.push({ mesh, g, layer })
  }
  for (const [name, list] of Object.entries(parts)) add(name, sweep(list))
  // The floor of the court, one sheet from edge to edge.
  add('Gravel', {
    at: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    normal: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    corner: corners.flat(),
    tuck: [0, 0, 0, 0, 0, 0, 0, 0],
    out: [0, 0, 0, 0, 0, 0, 0, 0],
    index: [0, 1, 2, 0, 2, 3],
  })
  return {
    act(n: number) {
      if (n === shown || !acts[n]) return
      field.value.dispose()
      field.value = raked(n)
      shown = n
    },
    draw(all: Layer[]) {
      for (const { mesh, g, layer } of meshes) {
        let i = 0
        for (const l of all)
          // Nobody sees the flank of a mirage below the haze.
          if (mesh.name !== 'Agate' || space.veils.value[slot(l.n)]! < 0.9) layer.setX(i++, slot(l.n))
        g.instanceCount = i
        layer.needsUpdate = true
      }
    },
    dispose: () => field.value.dispose(),
  }
}

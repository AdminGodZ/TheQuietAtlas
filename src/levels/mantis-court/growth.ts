import * as T from 'three'
import type { Models } from '../../world/models'
import { skinOf } from '../../world/pelt'
import { sequence } from '../../world/random'
import { skyTime } from '../../world/materials'
import { picture } from '../../world/detail'
import { swell, uniforms } from './dusk'
import { flock, graded, shepherd, sized } from './spare'
import { steady } from './finishes'

// Stems are drawn straight and bent on the graphics card. A vertex knows its place
// along the stem and its offset from there, so a thorn or a bell keeps its shape
// however far the stem bends. What hangs from a stem always points down.
const looks: Record<string, [metal: number, clear: number, soft: number, rough: number]> = {
  StemGold: [0.92, 0, 0, 0.26],
  StemHoney: [0, 0.85, 0, 0.34],
  StemWood: [0, 0.12, 0, 0.42],
  StemVelvet: [0, 0.2, 1, 0.95],
  StemGreen: [0, 0.5, 0, 0.38],
  StemSilver: [0.1, 0.35, 0.25, 0.6],
  StemStar: [0, 0.7, 0.15, 0.5],
  FloraPetal: [0, 0.55, 0, 0.5],
  FloraLeaf: [0, 0.3, 0, 0.42],
  FloraWax: [0, 0.3, 0, 0.17],
  FloraBark: [0, 0, 0, 0.9],
}
interface Placed {
  part: string
  // Place along the stem, turn around it, size, and whether it hangs from it.
  t: number
  turn: number
  size: number
  hangs?: boolean
}

export function parts(models: Models) {
  const store = new Map<string, { g: T.BufferGeometry; look: number[] }[]>()
  function unit(name: string) {
    let list = store.get(name)
    if (!list) {
      const root = models.piece(name, new T.Group())
      root.updateMatrixWorld(true)
      list = []
      const found = list
      root.traverse((o) => {
        if (o instanceof T.Mesh) found.push({ g: skinOf(o, root), look: looks[o.material.name]! })
      })
      store.set(name, list)
    }
    return list
  }
  // Merge a stem and all it bears into one shape.
  return function string(places: Placed[]) {
    const position: number[] = [],
      normal: number[] = [],
      color: number[] = [],
      root: number[] = [],
      look: number[] = [],
      index: number[] = []
    const p = new T.Vector3(),
      up = new T.Vector3(0, 1, 0)
    for (const { part, t, turn, size, hangs } of places)
      for (const { g, look: l } of unit(part)) {
        const vine = part.startsWith('Vine')
        const at = g.getAttribute('position'),
          to = g.getAttribute('normal'),
          tone = g.getAttribute('color')
        const base = position.length / 3
        for (let i = 0; i < at.count; i++) {
          p.fromBufferAttribute(at, i)
          root.push(vine ? p.y : t, hangs ? 1 : 0)
          if (vine) p.y = 0
          p.multiplyScalar(size).applyAxisAngle(up, turn)
          position.push(p.x, p.y, p.z)
          p.fromBufferAttribute(to, i).applyAxisAngle(up, turn)
          normal.push(p.x, p.y, p.z)
          color.push(tone.getX(i), tone.getY(i), tone.getZ(i))
          look.push(...l)
        }
        for (let i = 0; i < g.index!.count; i++) index.push(base + g.index!.getX(i))
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.setAttribute('root', new T.Float32BufferAttribute(root, 2))
    g.setAttribute('look', new T.Float32BufferAttribute(look, 4))
    g.setIndex(index)
    return g
  }
}

const bending = `
attribute vec2 root;attribute vec4 p0,p1,p2,p3;attribute vec3 aim,drop;uniform float clock;${swell}
vec3 bentAt,bentUp;
void bend(){
  // A young stem reaches only so far. Its tip is thin, and what it bears opens behind the tip.
  // Below zero it grows from its other end.
  float young=min(1.,abs(p0.w))*1.35,from=step(p0.w,0.),own=mix(root.x,1.-root.x,from);
  float full=smoothstep(0.,.35,young-own);
  float reach=min(own,young),t=mix(reach,1.-reach,from),s=1.-t;
  vec3 c=p0.xyz*(s*s*s)+p1.xyz*(3.*s*s*t)+p2.xyz*(3.*s*t*t)+p3.xyz*(t*t*t);
  vec3 way=(p1.xyz-p0.xyz)*(s*s)+(p2.xyz-p1.xyz)*(2.*s*t)+(p3.xyz-p2.xyz)*(t*t);
  vec3 y=normalize(way+vec3(0.,1e-5,0.));
  if(root.y>.5){
    float sway=sin(clock*1.7+p2.w*6.3+t*9.)*.075*(1.-p3.w);
    y=normalize(-drop+sway*cross(aim,drop)+.6*sway*sin(clock*.9+p2.w*9.)*aim);
  }
  vec3 z=normalize(aim-y*dot(aim,y));
  mat3 m=mat3(cross(y,z),y,z);
  bentAt=c+m*(position*full);
  bentAt.y+=p3.w*swellAt(c.xz,tide);
  bentUp=m*normal;
}
`
// Leaves nod in the draught that comes in through the broken panes.
const wind = `
uniform float clock;${swell}
vec3 wave(vec3 p,vec3 at){
  float h=min(p.y*p.y,2.5)+.25*dot(p.xz,p.xz);
  float a=clock*1.1+at.x*1.7+at.z*1.3,b=clock*2.3+at.x*3.1+p.x*5.+p.z*4.;
  vec3 d=h*(vec3(.022,-.006,.016)*sin(a)+vec3(.008,.01,-.007)*sin(b));
  // What stands on the water rides it.
  return at.y<.05?vec3(0.,swellAt(at.xz,tide)/max(.05,length(instanceMatrix[1].xyz)),0.):d;
}
`
const surface = `
centroid varying vec4 vLook;centroid varying vec3 vOwn;varying vec3 vSite;
`
// One material for everything that hangs: metal, honey, velvet and leaves differ
// by numbers that travel with the vertices.
function dress(m: T.MeshStandardMaterial, bent: boolean, waving = false) {
  m.onBeforeCompile = (s) => {
    steady(s)
    Object.assign(s.uniforms, { clock: skyTime, tide: uniforms.tide })
    s.vertexShader =
      (bent ? bending : '') +
      'attribute vec4 look;' +
      (waving ? wind : '') +
      surface +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          bent ? 'bend();vec3 objectNormal=bentUp;' : '#include <beginnormal_vertex>',
        )
        .replace(
          '#include <begin_vertex>',
          `${bent ? 'vec3 transformed=bentAt;' : '#include <begin_vertex>'}
          ${waving ? 'transformed+=wave(position,(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz);' : ''}
          vLook=look;vOwn=${bent ? 'vec3(p1.w,p2.w,p3.w)' : 'vec3(0.)'};`,
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 there=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            there=instanceMatrix*there;
          #endif
          vSite=(modelMatrix*there).xyz;`,
        )
    s.fragmentShader =
      surface +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(vLook.w-.25*vOwn.z,.12,1.);',
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vLook.x;')
        .replace(
          '#include <opaque_fragment>',
          `
          vec3 eye=normalize(vViewPosition);
          float facing=clamp(abs(dot(normal,eye)),0.,1.);
          float rim=pow(1.-facing,2.6);
          vec3 own=diffuseColor.rgb;
          // Petals glow with the light behind them, velvet along its edges.
          outgoingLight+=own*vLook.y*(.3+.42*rim);
          outgoingLight+=own*vLook.z*(.12+2.1*rim)+vec3(.09,.02,.035)*vLook.z*rim;
          vec3 r=transformDirectionByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
          outgoingLight+=vLook.x*own*(.17+1.05*smoothstep(-.1,.75,r.y)*smoothstep(-.6,.5,-r.x)+1.2*pow(max(0.,dot(r,normalize(vec3(-.4,.55,.72)))),22.));
          // What hangs by the chosen stem lights up from within, with a bright edge.
          outgoingLight+=vOwn.x*(own*1.25+vec3(.62,.44,.36)*(.16+1.5*rim));
          outgoingLight*=mix(1.,.74,vOwn.z);
          // Dew. It sits on leaves and petals, never on metal.
          vec3 cell=vSite*70.;
          float size=max(length(dFdx(cell)),length(dFdy(cell)));
          if(size<.55&&vLook.x<.5){
            vec3 i=floor(cell),h=fract(sin(vec3(dot(i,vec3(127.1,311.7,74.7)),dot(i,vec3(269.5,183.3,246.1)),dot(i,vec3(113.5,271.9,124.6))))*43758.5453);
            float drop=length(fract(cell)-.5-.28*(h-.5))/(.16+.2*h.y);
            float there=step(.945,h.x)*(1.-smoothstep(.75,1.,drop))*(1.-smoothstep(.3,.55,size));
            outgoingLight=mix(outgoingLight,outgoingLight*1.25+.05,there*.6)+there*vec3(1.,.9,.88)*(1.-smoothstep(.0,.34,drop))*.9;
          }
          #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'mantis-stem' + bent + waving
  return m
}

// "grown" runs from 0 to 1, or from 0 to -1 for a stem that grows from its far end.
// "lying" is 1 on the water, where the waves carry it.
export interface Pose {
  curve: readonly T.Vector3[]
  aim: T.Vector3
  drop: T.Vector3
  grown: number
  glow: number
  phase: number
  lying: number
}
const back = { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 5.5, polygonOffsetUnits: 12 }
export const thin = new T.MeshDepthMaterial(back)
export function growth(models: Models) {
  const string = parts(models)
  // What fell in the game before lies on the bottom, bleached. Only a pale shape of it
  // still shows through the dark water.
  const drowned = new T.ShaderMaterial({
    uniforms: { clock: skyTime, tide: uniforms.tide },
    // It still writes its depth: one layer, however many leaves lie on top of each other.
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `attribute vec3 color;varying vec3 tone;varying float own;varying vec2 site;${bending}
    void main(){
      bend();
      vec3 p=bentAt;
      p.y=.034+.1*(p.y-swellAt(p.xz,tide))+swellAt(p.xz,tide);
      p.xz+=.016*vec2(sin(clock*1.1+p.x*7.+p.z*3.),cos(clock*.9+p.z*6.));
      tone=color;own=p1.w;site=p.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying vec3 tone;varying float own;varying vec2 site;uniform float clock;
    void main(){
      float light=max(0.,dot(tone,vec3(.3,.59,.11)));
      float caught=.5+.5*sin(site.x*5.+clock*.5+2.*sin(site.y*4.-clock*.4));
      vec3 c=mix(mix(vec3(.24,.17,.3),vec3(.86,.72,.8),sqrt(light)),tone*1.1,.42);
      gl_FragColor=vec4(c*(.5+.26*caught),(.74+.12*caught)*own);
      #include <colorspace_fragment>
    }`,
  })
  const base = { vertexColors: true, side: T.DoubleSide, envMapIntensity: 0.8 }
  const bent = dress(new T.MeshStandardMaterial(base), true)
  const plain = dress(new T.MeshStandardMaterial(base), false)
  const shadow = new T.MeshDepthMaterial({ side: T.DoubleSide })
  shadow.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock: skyTime, tide: uniforms.tide })
    s.vertexShader =
      bending + s.vertexShader.replace('#include <begin_vertex>', 'bend();vec3 transformed=bentAt;')
  }
  // Thin sheets would throw a fine moire of shadow on themselves. Push what casts it back a little.
  Object.assign(shadow, back)
  const cast = thin
  const random = sequence(415)
  const vary = (size: number, by: number) => size * (1 + by * (2 * random() - 1))
  // Every kind comes in two drawings. Bells hang in loose clusters, no two alike.
  const gold = (k: number) =>
    string([
      { part: 'VineGold', t: 0, turn: 0, size: 1 },
      ...(k
        ? [
            [0.1, 0.72],
            [0.17, 1.2],
            [0.24, 0.85],
            [0.47, 1.08],
            [0.55, 0.62],
            [0.74, 1.24],
            [0.83, 0.9],
          ]
        : [
            [0.13, 1.16],
            [0.2, 0.66],
            [0.4, 0.94],
            [0.48, 1.26],
            [0.54, 0.74],
            [0.78, 0.7],
            [0.88, 1.12],
          ]
      ).map(([t, size], i) => ({
        part: 'Bell',
        t: t!,
        turn: (i % 2 ? 0 : Math.PI) + 2.2 * (random() - 0.5),
        size: size!,
        hangs: true,
      })),
      ...Array.from({ length: 9 }, (_, i) => ({
        part: 'GoldLeaf',
        t: 0.06 + 0.105 * i,
        turn: i * 2.4 + random(),
        size: vary(1.05, 0.35),
      })),
    ])
  const crimson = (k: number) =>
    string([
      { part: 'VineCrimson', t: 0, turn: 0, size: 1 },
      ...Array.from({ length: 17 }, (_, i) => ({
        part: 'Thorn',
        t: 0.05 + 0.056 * i,
        turn: i * 2.2 + 0.5 * random(),
        size: vary(1.42, 0.24),
      })),
      { part: 'Velvet', t: k ? 0.36 : 0.62, turn: k ? 0.4 : -0.35, size: 1.24 },
      { part: 'Velvet', t: k ? 0.8 : 0.24, turn: k ? -0.75 : 0.7, size: 0.7 },
      { part: 'VelvetBud', t: k ? 0.62 : 0.86, turn: k ? 1.7 : -1.5, size: 1.1 },
      { part: 'VelvetBud', t: k ? 0.14 : 0.42, turn: k ? -1.6 : 1.9, size: 0.85 },
    ])
  const green = (k: number) =>
    string([
      { part: 'VineGreen', t: 0, turn: 0, size: 1 },
      ...[0.21, 0.42, 0.61, 0.8].flatMap((t, i) =>
        [0, Math.PI].map((side) => ({
          part: 'GreenLeaf',
          t,
          turn: i * 1.25 + side + 0.6,
          size: vary(1.12, 0.26),
        })),
      ),
      ...[0.1, 0.33, 0.7].map((t, i) => ({
        part: 'Tendril',
        t: t + 0.05 * k,
        turn: 2.1 * i + 1.2 + k,
        size: vary(1.35, 0.25),
      })),
      ...[0.15, 0.5, 0.88].map((t, i) => ({
        part: 'Bud',
        t,
        turn: 2.6 * i - 0.8 + k,
        size: vary(1.15, 0.2),
      })),
    ])
  const shapes = [gold, crimson, green].map((make) => [make(0), make(1)])

  // Up to "room" stems of one kind, drawn at once around "middle". "put" writes one of
  // them, "done" tells how many there are.
  function bundle(root: T.Object3D, shape: T.BufferGeometry, room: number, middle: T.Vector3, sunk = false) {
    graded(shape, [0.22, 0.05])
    const g = new T.InstancedBufferGeometry()
    g.setIndex(shape.index)
    g.userData.parts = shape.userData.parts
    for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a)
    const slots = (['p0', 'p1', 'p2', 'p3', 'aim', 'drop'] as const).map((name, i) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(room * (i < 4 ? 4 : 3)), i < 4 ? 4 : 3)
      a.setUsage(T.DynamicDrawUsage)
      g.setAttribute(name, a)
      return a
    })
    g.instanceCount = 0
    const mesh = new T.Mesh<T.BufferGeometry, T.Material>(g, sunk ? drowned : bent)
    mesh.customDepthMaterial = shadow
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.name = 'Hanging stems'
    if (sunk) {
      mesh.name = 'Drowned stems'
      mesh.castShadow = false
      mesh.renderOrder = -3
      const [, plain] = shape.userData.parts as [number, number][]
      mesh.onBeforeRender = (_r, _s, camera) =>
        g.setDrawRange(plain![0], camera === picture.eye ? plain![1] : 0)
      root.add(mesh)
    } else root.add(sized(mesh, [middle], 7.5, 19))
    return {
      put(i: number, { curve, aim, drop, grown, glow, phase, lying }: Pose) {
        slots[0]!.setXYZW(i, curve[0]!.x, curve[0]!.y, curve[0]!.z, grown)
        slots[1]!.setXYZW(i, curve[1]!.x, curve[1]!.y, curve[1]!.z, glow)
        slots[2]!.setXYZW(i, curve[2]!.x, curve[2]!.y, curve[2]!.z, phase)
        slots[3]!.setXYZW(i, curve[3]!.x, curve[3]!.y, curve[3]!.z, lying)
        slots[4]!.setXYZ(i, aim.x, aim.y, aim.z)
        slots[5]!.setXYZ(i, drop.x, drop.y, drop.z)
      },
      done(count: number) {
        g.instanceCount = count
        mesh.visible = count > 0
        for (const a of slots) a.needsUpdate = true
      },
    }
  }
  const sitting = {
    knot: () =>
      string([
        { part: 'KnotTuft', t: 0, turn: 0, size: 1 },
        { part: 'KnotStar', t: 0, turn: 0, size: 1.08 },
      ]),
    end: () => string([{ part: 'KnotEnd', t: 0, turn: 0, size: 1.15 }]),
    basket: () => string([{ part: 'Basket', t: 0, turn: 0, size: 1 }]),
    gate: () => string([{ part: 'GateLeaf', t: 0, turn: 0, size: 1 }]),
    sword: () => string([{ part: 'Sword', t: 0, turn: 0, size: 1 }]),
    pad: () => string([{ part: 'Victoria', t: 0, turn: 0, size: 1 }]),
  }
  // Knots and baskets keep their shape, so ordinary copies will do.
  function copies(root: T.Object3D, kind: keyof typeof sitting, room: number, middle: T.Vector3) {
    const shape = graded(sitting[kind](), kind === 'pad' ? [0.7, 0.3] : [0.26, 0.07])
    const mesh = new T.InstancedMesh(shape, plain, room)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.customDepthMaterial = cast
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.name = 'Knots'
    mesh.count = 0
    root.add(sized(mesh, [middle], 7.5, 19))
    return mesh
  }
  // Whole plants, by the dozen.
  const nodding = dress(new T.MeshStandardMaterial({ ...base, envMapIntensity: 0.7 }), false, true)
  const still = new Map<string, T.BufferGeometry>()
  const watch = shepherd()
  // Too small or too flat to matter in a shadow or in the water.
  const slight = /^(LoosePetal|Pad|Lily|Grass|Slipper)/
  function sown(root: T.Object3D, name: string, places: T.Matrix4[], tints?: T.Color[]) {
    let shape = still.get(name)
    if (!shape) still.set(name, (shape = string([{ part: name, t: 0, turn: 0, size: 1 }])))
    const share = slight.test(name) ? 0 : name.startsWith('Ivy') ? 0.36 : 1
    const bed = flock(shape, nodding, places, tints, { shadow: share, mirror: share })
    for (const m of bed.meshes) {
      m.name = name
      m.customDepthMaterial = cast
    }
    watch.add(bed)
    root.add(...bed.meshes)
    return bed.all
  }
  return { shapes, bundle, copies, sown, look: watch.look }
}
export type Growth = ReturnType<typeof growth>

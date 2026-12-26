import * as T from 'three'
import { panel, sequence } from '../../world/craft'
import { shared } from './dusk'
import { sound } from './ring'
import { along, lines, places } from './plan'

// Blue, white, red, green and yellow, always in this order.
const dyes = [0x2a63e6, 0xf6f1e6, 0xe22b20, 0x1fa257, 0xfbc51f]
const pitch = 0.45,
  wide = 0.375,
  high = 0.46

const sway = `
uniform float clock,wind;uniform vec4 sound;
vec3 swing(float i,float s,vec3 at){
  float k=4.*s*(1.-s)*(.6+wind);
  // The sound of the gong pushes the string outwards as it passes.
  float away=distance(at,sound.xyz)-sound.w;
  float push=sound.w>0.?.2*exp(-away*away*1.1)*min(1.,4.*s*(1.-s)*1.6):0.;
  return k*vec3(.045*sin(.9*clock+1.7*i),.03*sin(1.3*clock+i),.09*sin(.7*clock+2.3*i))+vec3(0.,push*.5,push);
}`
// For each string: how far the fire from either end has come, and how bright it is.
export const fires = { value: Array.from({ length: lines.length }, () => new T.Vector4()) }
const heat = `
uniform vec4 fires[${lines.length}];
float heat(float i,float s,float size){
  vec4 f=fires[int(i+.5)];
  float a=s-f.x,b=1.-s-f.z;
  float x=f.y*(exp(-a*a*size*size*7.)+.42*step(a,0.)*exp(a*size*.9));
  float y=f.w*(exp(-b*b*size*size*7.)+.42*step(b,0.)*exp(b*size*.9));
  return x+y;
}`

// The printing on every flag: a horse with a jewel, between lines of script.
function print() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, 256, 256)
  c.strokeStyle = c.fillStyle = '#fff'
  c.lineWidth = 3
  c.strokeRect(17, 15, 222, 226)
  c.lineWidth = 1.5
  c.strokeRect(24, 22, 208, 212)
  const r = sequence(88)
  const script = (x0: number, x1: number, y: number) => {
    for (let x = x0; x < x1;) {
      const w = 4 + r() * 6
      c.fillRect(x, y, w, 2.4)
      c.fillRect(x + w * 0.6, y, 2, 5 + r() * 8)
      if (r() > 0.5) c.fillRect(x + 1, y + 4, 2, 3 + r() * 3)
      if (r() > 0.72) c.fillRect(x + w * 0.3, y - 4, w * 0.5, 2)
      x += w + (r() > 0.85 ? 8 : 2)
    }
  }
  for (const y of [32, 49, 66]) script(32, 224, y)
  for (const y of [184, 201, 218]) script(32, 224, y)
  for (const y of [88, 106, 124, 142, 160]) {
    script(32, 72, y)
    script(188, 224, y)
  }
  c.beginPath()
  // The horse, walking to the left.
  const body = [
    [92, 116],
    [84, 124],
    [80, 133],
    [86, 136],
    [96, 128],
    [104, 134],
    [108, 146],
    [101, 166],
    [106, 168],
    [116, 150],
    [142, 148],
    [148, 156],
    [144, 168],
    [150, 168],
    [158, 150],
    [160, 134],
    [170, 138],
    [178, 152],
    [176, 132],
    [164, 122],
    [150, 118],
    [120, 120],
    [110, 110],
    [102, 104],
    [100, 98],
    [95, 104],
  ]
  body.forEach(([x, y], i) => (i ? c.lineTo(x!, y!) : c.moveTo(x!, y!)))
  c.fill()
  c.beginPath()
  c.arc(131, 100, 9, 0, 7)
  c.fill()
  for (let i = -2; i < 3; i++) {
    c.beginPath()
    c.moveTo(128 + i * 6, 90)
    c.quadraticCurveTo(129 + i * 9, 80, 131 + i * 5, 72 + Math.abs(i) * 5)
    c.lineTo(134 + i * 6, 90)
    c.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  return map
}

export function hang(root: T.Group) {
  const group = new T.Group()
  group.name = 'Prayer flags'
  root.add(group)
  const wind = { value: 0.35 }
  const r = sequence(1959)
  const anchors: number[] = [],
    ways: number[] = [],
    marks: number[] = [],
    dye: number[] = []
  const p = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Color()
  const cord: number[] = [],
    mark: number[] = [],
    faces: number[] = []
  lines.forEach((line, i) => {
    // Where a string climbs steeply, its first flags would hang into the bowl below them.
    const rise = (places[line.b]!.y - places[line.a]!.y) / line.length
    const first = rise > 0.5 ? 1.16 : 0.42,
      last = rise < -0.5 ? 1.16 : 0.42
    const n = Math.max(2, Math.floor((line.length - first - last) / pitch))
    const start = (first + (line.length - first - last - (n - 1) * pitch) / 2) / line.length
    const shift = Math.floor(r() * 5)
    for (let k = 0; k < n; k++) {
      const s = start + (k * pitch) / line.length
      along(line, s, p)
      along(line, s - 0.01, a)
      along(line, s + 0.01, b)
      b.sub(a).normalize()
      // Always run from left to right, or upwards, so that the prints stand the right way.
      if (b.x < -0.05 || (Math.abs(b.x) <= 0.05 && b.y > 0)) b.negate()
      anchors.push(p.x, p.y, p.z)
      ways.push(b.x, b.y, b.z)
      marks.push(i, s, r(), line.length)
      c.set(dyes[(k + shift) % 5]!).multiplyScalar(0.82 + 0.26 * r())
      dye.push(c.r, c.g, c.b)
    }
    // A red cord, strong enough to be followed wherever no flag hangs on it.
    const steps = 26
    const base = cord.length / 3
    for (let k = 0; k <= steps; k++) {
      const s = k / steps
      along(line, s, p)
      for (const [x, y] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ] as const) {
        cord.push(p.x + x * 0.028, p.y + y * 0.028, p.z + x * 0.02)
        mark.push(i, s, line.length)
      }
      if (k)
        for (let j = 0; j < 4; j++) {
          const q = base + (k - 1) * 4 + j,
            t = base + (k - 1) * 4 + ((j + 1) % 4)
          faces.push(q, t, t + 4, q, t + 4, q + 4)
        }
    }
  })
  const cloth = new T.PlaneGeometry(1, 1, 5, 7)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', cloth.getAttribute('position'))
  g.setAttribute('normal', cloth.getAttribute('normal'))
  g.setAttribute('uv', cloth.getAttribute('uv'))
  g.setIndex(cloth.index)
  const set = (name: string, from: number[], size: number) =>
    g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(from), size))
  set('anchor', anchors, 3)
  set('way', ways, 3)
  set('mark', marks, 4)
  set('dye', dye, 3)
  g.instanceCount = marks.length / 4
  const place = `
  attribute vec3 anchor,way,dye;attribute vec4 mark;
  varying vec3 tint;varying vec2 at;varying float warm,fold;
  ${sway}
  ${heat}
  vec3 flutter(vec2 q,out vec3 out_normal){
    float gust=.5+.5*sin(.6*clock+anchor.x*.5+anchor.y*.3);
    float blow=(.25+.55*gust)*(.5+wind);
    // The free edge hangs down and is pushed away from the mountain.
    vec3 fall=normalize(vec3(.2+.42*blow,-1.,.34*blow));
    if(abs(way.y)>.8)fall=normalize(vec3(1.,-.42,.22+.3*blow));
    fall=normalize(fall-way*dot(fall,way));
    vec3 face=cross(way,fall)*-1.;
    float v=q.y;
    float t=clock*(3.1+1.3*mark.z)+mark.z*40.;
    float wave=sin(v*4.2-t+q.x*1.4)*.052+sin(v*7.1-t*1.7+q.x*3.)*.02;
    float bend=v*(wave*(.5+1.1*blow))+.035*v*sin(q.x*5.+mark.z*20.);
    vec3 o=way*(q.x*${wide.toFixed(3)}*(1.-.05*v*mark.z))+fall*(v*${high.toFixed(3)}*(.93+.13*mark.z))+face*bend;
    float slope=cos(v*4.2-t+q.x*1.4)*.22*(.5+1.1*blow)*v;
    out_normal=normalize(face-fall*slope*1.8+way*.25*v*cos(q.x*5.+mark.z*20.));
    fold=bend*9.;
    return anchor+o+swing(mark.x,mark.y,anchor);
  }`
  const flags = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.94, name: 'Flags' }),
  )
  const map = print()
  const shade = flags.material as T.MeshStandardMaterial
  shade.customProgramCacheKey = () => 'lamps flags'
  shade.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared(), { wind, fires, sound, ink: { value: map } })
    s.vertexShader = s.vertexShader
      .replace(
        'void main() {',
        place + '\nvoid main() {\n  vec3 flown;vec3 blown=flutter(vec2(position.x,.5-position.y),flown);',
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=flown;')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed=blown;
        tint=dye;at=vec2(position.x+.5,position.y+.5);
        warm=heat(mark.x,mark.y+position.x*.05,mark.w);`,
      )
    s.fragmentShader =
      'varying vec3 tint;varying vec2 at;varying float warm,fold;uniform sampler2D ink,grain;uniform float late;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
          // Years of wind have eaten the lower hem.
          float torn=texture2D(grain,vec2(tint.r*3.+at.x*.09,tint.b)).g;
          if(at.y<.03+.13*smoothstep(.5,.72,torn))discard;
          float press=texture2D(ink,at).r;
          diffuseColor.rgb=tint*(.9+.2*texture2D(grain,at*.6+tint.rg).r);
          float light=dot(tint,vec3(.3,.6,.1));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.24,press*.62);
          diffuseColor.rgb*=at.y>.93?.62:1.;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          // Thin cotton: the sky behind shines through, and so does a flame.
          outgoingLight+=diffuseColor.rgb*(.34+.12*fold)*mix(vec3(1.,.96,1.02),vec3(.27,.31,.46),late);
          outgoingLight+=(diffuseColor.rgb*vec3(1.7,1.,.55)+vec3(.36,.11,.02))*warm*mix(2.5,.75,at.y);
          #include <opaque_fragment>`,
        )
  }
  flags.name = 'Flags'
  flags.frustumCulled = false
  flags.castShadow = false
  flags.receiveShadow = true
  flags.raycast = () => {}
  group.add(flags)

  const rope = panel(cord, faces)
  rope.setAttribute('mark', new T.Float32BufferAttribute(mark, 3))
  const twine = new T.MeshStandardMaterial({ color: 0xa02c20, roughness: 0.9 })
  twine.customProgramCacheKey = () => 'lamps cord'
  twine.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clock: shared().clock, late: shared().late, wind, fires, sound })
    s.vertexShader =
      `attribute vec3 mark;varying float warm;${sway}${heat}\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        'vec3 transformed=position+swing(mark.x,mark.y,position);warm=heat(mark.x,mark.y,mark.z);',
      )
    s.fragmentShader =
      'varying float warm;uniform float late;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight+=vec3(1.9,.66,.13)*warm+diffuseColor.rgb*vec3(.3,.42,.6)*late;\n#include <opaque_fragment>',
      )
  }
  const cords = new T.Mesh(rope, twine)
  cords.name = 'Cords'
  cords.frustumCulled = false
  cords.castShadow = true
  cords.raycast = () => {}
  group.add(cords)
  return { group, wind, dispose: () => map.dispose() }
}

import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { nested, nesting } from './nest'
import { edge } from './air'
import layout from './layout.json'

// The bay of the island and the bay on the table are one sheet of water, so
// both need the same colours and the same waves. The shared lake can only be
// drawn once and at one size, so this island brings its own.
const low = [-16, -14] as const,
  span = [38, 27] as const,
  cells = [380, 270] as const
const reach = 6

/** How far every spot of water is from the nearest rock, wall or post. */
function shoreline(land: T.Object3D) {
  const [w, h] = cells
  const far = new Float32Array(w * h).fill(99)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  const mark = (x: number, z: number) => {
    const i = Math.round(((x - low[0]) / span[0]) * (w - 1)),
      j = Math.round(((z - low[1]) / span[1]) * (h - 1))
    if (i >= 0 && j >= 0 && i < w && j < h) far[j * w + i] = 0
  }
  land.updateWorldMatrix(true, true)
  land.traverse((o) => {
    if (!(o instanceof T.Mesh) || !['Strata', 'Stone', 'Oak'].includes(o.material.name)) return
    const p = o.geometry.getAttribute('position'),
      index = o.geometry.index!
    for (let i = 0; i < index.count; i += 3) {
      const corners = [a, b, c]
      corners.forEach((v, k) => v.fromBufferAttribute(p, index.getX(i + k)).applyMatrix4(o.matrixWorld))
      const above = corners.filter((v) => v.y > 0).length
      if (above === 0 || above === 3) continue
      for (let k = 0; k < 3; k++) {
        const u = corners[k]!,
          v = corners[(k + 1) % 3]!
        if (u.y > 0 === v.y > 0) continue
        const f = u.y / (u.y - v.y)
        mark(u.x + (v.x - u.x) * f, u.z + (v.z - u.z) * f)
      }
    }
  })
  const dx = span[0] / (w - 1)
  const relax = (at: number, from: number, cost: number) => {
    const d = far[from]! + cost
    if (d < far[at]!) far[at] = d
  }
  for (let j = 1; j < h; j++)
    for (let i = 1; i < w - 1; i++) {
      const at = j * w + i
      relax(at, at - 1, dx)
      relax(at, at - w, dx)
      relax(at, at - w - 1, dx * 1.414)
      relax(at, at - w + 1, dx * 1.414)
    }
  for (let j = h - 2; j >= 0; j--)
    for (let i = w - 2; i > 0; i--) {
      const at = j * w + i
      relax(at, at + 1, dx)
      relax(at, at + w, dx)
      relax(at, at + w + 1, dx * 1.414)
      relax(at, at + w - 1, dx * 1.414)
    }
  const data = new Uint8Array(w * h * 4)
  far.forEach((d, i) => {
    data[i * 4] = Math.min(255, (d / reach) * 255)
    data[i * 4 + 3] = 255
  })
  const map = new T.DataTexture(data, w, h)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function water(coast: T.Texture, basin: boolean, horizon: T.Color) {
  const m = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.1,
    metalness: 0,
    envMapIntensity: 1.5,
    fog: false,
  })
  const [x0, x1] = layout.dock.x as [number, number],
    [z0, z1] = layout.dock.z as [number, number]
  m.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: noiseMap }
    shader.uniforms.coast = { value: coast }
    shader.uniforms.clock = skyTime
    shader.uniforms.horizon = { value: horizon }
    // Clear water takes a shadow softly.
    nesting(shader, undefined, 0, 0.42)
    shader.fragmentShader =
      `uniform sampler2D grain,coast;uniform float clock;uniform vec3 horizon;uniform vec4 shock,trail;uniform float force,trailing;

   vec2 slope(vec2 p){
    vec2 a=texture2D(grain,p*.043+clock*vec2(.0021,.0013)).rg-.5;
    vec2 b=texture2D(grain,p*.117-clock*vec2(.0032,-.0024)).ra-.5;
    vec2 c=texture2D(grain,p*.33+clock*vec2(.007,.0041)).ga-.5;
    return a*.55+b*.42+c*.3;
   }
   ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    vec2 p=vSpot.xz;
    ${basin ? '' : `if(p.x>${x0.toFixed(3)}&&p.x<${x1.toFixed(3)}&&p.y>${z0.toFixed(3)}&&p.y<${(z1 + 0.14).toFixed(3)})discard;`}
    vec2 at=(p-vec2(${low.join(',')}.))/vec2(${span.join(',')}.);
    vec2 waves=slope(p);
    float shore=texture2D(coast,clamp(at,0.,1.)).r*${reach.toFixed(1)};
    vec4 patchy=texture2D(grain,p*.021+vec2(.31,.17));
    float away=length((p-vec2(3.,-1.5))*vec2(.72,1.)),away0=length(p-vec2(${edge.x.toFixed(1)},${edge.z.toFixed(1)}));
    // Pale sand under clear water, then turquoise, then the blue of the open sea.
    float depth=shore*(.72+.7*patchy.r)+max(0.,away-11.)*.5${basin ? '+.35' : ''};
    vec3 tint=mix(vec3(.34,.66,.52),vec3(.075,.5,.5),smoothstep(.05,1.15,depth));
    tint=mix(tint,vec3(.018,.31,.41),smoothstep(.9,3.4,depth));
    tint=mix(tint,vec3(.01,.16,.31),smoothstep(3.,9.5,depth));
    // The dark foot of the rocks shows through close to the shore.
    tint=mix(vec3(.13,.17,.11),tint,smoothstep(.0,.34,shore+.25*(patchy.g-.5)));
    // Light gathered by the waves dances on the sand.
    vec2 w=p*.35+waves*.5;
    float net=abs(texture2D(grain,w*.42+clock*.006).g-texture2D(grain,w*.39-clock*.005+.37).g);
    float caustic=pow(1.-clamp(net*5.5,0.,1.),3.);
    tint+=vec3(.2,.3,.22)*caustic*(1.-smoothstep(.8,4.2,depth))*smoothstep(.1,.5,shore);
    tint*=.9+.24*(waves.x+waves.y);
    // A giant that comes down presses the sea aside: a few rings run out from it.
    float swell=0.;
    if(force>0.){
     float d=distance(p,shock.xz),w=shock.w-d*.16;
     swell=w<=0.?0.:force*exp(-d*.1)*exp(-w*1.5)*sin(w*7.);
     waves+=(p-shock.xz)/max(d,.1)*swell*1.5;
     tint*=1.+.5*swell;
    }
    tint*=mix(vec3(1.),vec3(.3,.4,.6),dusk);
    // Behind the boat the water opens like a zip.
    float wash=0.;
    if(trailing>0.){
     vec2 q=p-trail.xy;
     float back=1.6-dot(q,trail.zw),aside=abs(q.x*trail.w-q.y*trail.z);
     float v=aside-.16-.2*max(0.,back);
     wash=trailing*step(0.,back)*exp(-back*.16)*(exp(-v*v*42.)+.5*exp(-aside*aside*9.)*step(3.2,back));
     waves.x+=.2*wash;
    }
    // Two thin lines of foam breathe along the shore.
    float breath=.09+.045*sin(clock*.7+6.28*patchy.r*2.);
    float lace=texture2D(grain,p*.9+waves*.4).g;
    float foam=(1.-smoothstep(0.,.07,abs(shore-breath)-.03*lace))*smoothstep(.34,.62,lace+.1);
    foam=max(foam,smoothstep(.16,.5,swell+.35*(lace-.5)));
    foam=max(foam,.6*(1.-smoothstep(0.,.05,abs(shore-.42-.09*sin(clock*.5+patchy.g*9.))-.012))*smoothstep(.5,.7,lace));
    foam=max(foam,smoothstep(.2,.75,wash+.5*(lace-.5)));
    diffuseColor.rgb=mix(tint,vec3(.93,.97,.95),foam*.85);
   `,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.8,foam);')
        .replace(
          '#include <normal_fragment_maps>',
          `
    vec3 crest=normalize(vec3(waves.x*.34,1.,waves.y*.34));
    normal=normalize((viewMatrix*vec4(crest,0.)).xyz);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    outgoingLight+=tint*.12*(1.-.6*dusk);
    // The beam wanders over the water and glitters on every small wave.
    if(dusk>0.){
     float spark=texture2D(grain,p*.62+waves*.3+clock*vec2(.011,-.007)).g*texture2D(grain,p*.47-clock*vec2(.009,.004)).b;
     outgoingLight+=lamplight(vSpot,vec3(0.,1.,0.))*(.06+.8*smoothstep(.3,.42,spark));
    }
    if(vInner<.5)outgoingLight=mix(outgoingLight,horizon,.94*smoothstep(mix(${(edge.radius * 0.42).toFixed(1)},${(edge.radius * 0.66).toFixed(1)},dusk),${edge.radius.toFixed(1)},away0));
    #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'nest-water' + basin
  m.name = 'Water'
  return m
}

const levels = [0, 1, 2, 3, 4]
export function bay(root: T.Group, land: T.Object3D, horizon: T.Color) {
  const coast = shoreline(land)
  const open = water(coast, false, horizon)
  // The tray on the table ends where its frame begins. Outside, the sea goes on.
  const tray = { x0: -13.25, x1: 19.6, z0: -11.5, z1: 9.85 }
  const sheet = (g: T.BufferGeometry, m: T.Material, list: readonly number[]) => {
    const mesh = new T.Mesh(g, m)
    mesh.receiveShadow = true
    root.add(mesh)
    return nested(mesh, list, false)
  }
  const rect = (x0: number, x1: number, z0: number, z1: number, at: number[], n: number[]) => {
    const i = at.length / 3
    for (const [x, z] of [
      [x0, z0],
      [x0, z1],
      [x1, z1],
      [x1, z0],
    ] as const)
      at.push(x, 0, z)
    n.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const plane = (list: readonly (readonly [number, number, number, number])[]) => {
    const at: number[] = [],
      index: number[] = []
    for (const r of list) rect(...r, at, index)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    g.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        at.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    )
    g.setIndex(index)
    return g
  }
  sheet(plane([[tray.x0, tray.x1, tray.z0, tray.z1]]), open, levels)
  const e = 60
  const ring = sheet(
    plane([
      [-e, e, -e, tray.z0],
      [-e, e, tray.z1, e],
      [-e, tray.x0, tray.z0, tray.z1],
      [tray.x1, e, tray.z0, tray.z1],
    ]),
    open,
    [0],
  )
  const [x0, x1] = layout.dock.x as [number, number],
    [z0, z1] = layout.dock.z as [number, number]
  // It reaches a little under the open water, so that no crack shows between them.
  const basin = sheet(plane([[x0, x1, z0 - 0.02, z1 + 0.18]]), water(coast, true, horizon), levels)
  return {
    ring: ring.mesh,
    /** The level of the water in the dock, from the dry floor at 0 to the sea at 1. */
    fill(f: number) {
      basin.mesh.visible = f > 0.001
      basin.mesh.position.y = (layout.dock.floor + 0.05) * (1 - f) - 0.003
    },
    dispose() {
      coast.dispose()
    },
  }
}

import * as T from 'three'
import { sequence } from '../../world/craft'

// A crossed road turns to sand grain by grain, starting where the fox left it.
// Every deck gets its own amount and its own direction. The shader itself is
// shared by all of them, so nothing has to be compiled during a crossing.
const grit = `
  float crumbs(vec3 p){return fract(sin(dot(floor(p),vec3(12.989,78.233,37.719)))*43758.547);}
  float lumps(vec3 p){
    vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
    vec2 o=vec2(0.,1.);
    return mix(
      mix(mix(crumbs(i),crumbs(i+o.yxx),f.x),mix(crumbs(i+o.xyx),crumbs(i+o.yyx),f.x),f.y),
      mix(mix(crumbs(i+o.xxy),crumbs(i+o.yxy),f.x),mix(crumbs(i+o.xyy),crumbs(i+o.yyy),f.x),f.y),f.z);
  }
  float hold(vec3 p,vec3 d){
    float grain=lumps(p*47.),lump=lumps(p*8.3+3.1);
    return (.5+d.y*p.z/d.z)*.58+.2*grain+.05*crumbs(p*93.)+.17*lump-d.x*1.06;
  }
`
function loosen(m: T.Material, state: { value: T.Vector3 }, shape: { value: T.Matrix4 }) {
  const copy = m.clone()
  const { onBeforeCompile } = m
  const key = m.customProgramCacheKey()
  copy.customProgramCacheKey = () => 'sand ' + key
  copy.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(m, shader, renderer)
    shader.uniforms.crumble = state
    shader.uniforms.shape = shape
    shader.vertexShader =
      'varying vec3 crumb;uniform mat4 shape;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncrumb=(shape*vec4(position,1.)).xyz;')
    shader.fragmentShader =
      'varying vec3 crumb;uniform vec3 crumble;\n' +
      grit +
      shader.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          `
       #include <clipping_planes_fragment>
       float left=crumble.x>0.?hold(crumb,crumble):1.;
       if(left<0.)discard;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       outgoingLight=mix(vec3(1.62,.79,.24),outgoingLight,crumble.x>0.?smoothstep(0.,.085,left):1.);
       #include <opaque_fragment>
    `,
        )
  }
  return copy
}

const grains = 1500
// The grains of the road that is falling. Only one falls at a time.
export function pour(root: T.Object3D) {
  const r = sequence(4183),
    seeds = new Float32Array(grains * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = r()
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(grains * 3), 3))
  geometry.setAttribute('seed', new T.BufferAttribute(seeds, 4))
  const uniforms = {
    crumble: { value: new T.Vector3(0, 1, 1) },
    width: { value: 0.5 },
    fall: { value: 0 },
  }
  const mesh = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 seed;uniform vec3 crumble;uniform float width,fall;varying float a;varying float tone;
      void main(){
        float z=seed.x-.5,start=(.5+crumble.y*z)*.58+.42*seed.y;
        float t=max(0.,crumble.x*1.06-start)*1.7;
        vec3 p=vec3((seed.z-.5)*2.*width+(seed.w-.5)*.5*t,-.1-.31*seed.w-2.9*t*t-.3*t,z*crumble.z+(seed.y-.5)*.4*t);
        p.y+=fall*z;
        a=t>0.?1.-smoothstep(.45,.95,t):0.;
        tone=seed.w;
        vec4 m=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*m;
        gl_PointSize=a>0.?clamp((21.+24.*seed.y)/-m.z*projectionMatrix[1][1]*.42,1.,5.):0.;
      }`,
      fragmentShader: `varying float a,tone;
      void main(){
        float d=length(gl_PointCoord-.5);
        if(d>.5||a<=0.)discard;
        gl_FragColor=vec4(mix(vec3(.86,.43,.13),vec3(1.32,.83,.35),tone),a*.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.name = 'Falling sand'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.raycast = () => {}
  root.add(mesh)
  return { mesh, uniforms }
}

export function crumbling(deck: T.Object3D) {
  const state = { value: new T.Vector3(0, 1, 1) },
    // Packed models store their corners in small whole numbers. This brings them
    // back to metres from the middle of the road.
    shape = { value: new T.Matrix4() },
    box = new T.Box3(),
    copies = new Map<T.Material, T.Material>()
  deck.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    m.updateMatrix()
    shape.value.copy(m.matrix)
    for (let o = m.parent; o && m !== deck && o !== deck; o = o.parent) {
      o.updateMatrix()
      shape.value.premultiply(o.matrix)
    }
    m.geometry.computeBoundingBox()
    box.union(m.geometry.boundingBox!.clone().applyMatrix4(shape.value))
    if (!copies.has(m.material)) copies.set(m.material, loosen(m.material, state, shape))
    m.material = copies.get(m.material)!
  })
  const length = box.max.z - box.min.z
  state.value.z = length
  return {
    length,
    named: (key: string) =>
      [...copies.values()].filter((m): m is T.MeshStandardMaterial => m.name === key),
    // Forwards, the end at the road's first terrace gives way first.
    set(amount: number, forwards = true) {
      state.value.x = amount
      state.value.y = forwards ? 1 : -1
      deck.visible = amount < 1
    },
  }
}

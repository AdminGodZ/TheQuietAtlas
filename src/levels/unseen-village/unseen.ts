import * as T from 'three'
import type { Models } from '../../world/models'
import { shared, heavens, towardsSun, light } from './air'
import { roofs, bent, sunSpace, ground } from './surfaces'
import site from './layout.json' with { type: 'json' }

// Everything nobody can see: nine houses, the lighthouse and the ways between
// them. All of it is one solid that is never drawn as itself. A picture of its
// faces is taken first, and the weather is then painted onto that picture.
export const ways = site.paths
  .map(([a, b], i) => ({ name: `Way${a}-${b}`, path: i }))
  .filter(({ path }) => ![1, 7, 9, 12, 13].includes(path))
export const homes = [...site.houses.map((h) => h.id), 'Tower']
export const lots = [...homes, ...ways.map((w) => w.name)]
// Where a house comes back from, and how far it has come. Large means whole.
export const whole = 99
export const shown = { value: lots.map(() => new T.Vector4(0, 0, 0, 0)) }

const film = new Set(['Snow', 'Ice', 'Stream'])
export function gather(roots: T.Object3D[], skip = film) {
  const parts: { mesh: T.Mesh; lot: number }[] = []
  let corners = 0,
    faces = 0
  roots.forEach((root, lot) => {
    root.updateWorldMatrix(true, true)
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || skip.has(o.material.name)) return
      parts.push({ mesh: o, lot })
      corners += o.geometry.attributes.position.count
      faces += o.geometry.index!.count
    })
  })
  const at = new Float32Array(corners * 3),
    up = new Int8Array(corners * 4),
    index = new Uint32Array(faces)
  const p = new T.Vector3(),
    n = new T.Vector3(),
    turn = new T.Matrix3()
  let i = 0,
    k = 0
  for (const { mesh, lot } of parts) {
    const { position, normal } = mesh.geometry.attributes as Record<string, T.BufferAttribute>
    turn.getNormalMatrix(mesh.matrixWorld)
    const first = i
    for (let j = 0; j < position!.count; j++, i++) {
      p.fromBufferAttribute(position!, j)
        .applyMatrix4(mesh.matrixWorld)
        .toArray(at, i * 3)
      n.fromBufferAttribute(normal!, j).applyMatrix3(turn).normalize().multiplyScalar(127)
      up.set([n.x, n.y, n.z, lot], i * 4)
    }
    const { array, count } = mesh.geometry.index!
    for (let j = 0; j < count; j++) index[k++] = array[j]! + first
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('face', new T.BufferAttribute(up, 4))
  g.setIndex(new T.BufferAttribute(index, 1))
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 4, 0), 22)
  return g
}

// A house grows out of its lamp with a ragged edge.
export const edge = `
uniform sampler2D grain;
float front(vec3 p,vec4 from){
  vec3 n=texture2D(grain,p.xy*.23+p.z*vec2(.31,.17)).rgb;
  vec3 m=texture2D(grain,p.zy*.71+p.x*vec2(.13,.41)).rgb;
  return distance(p,from.xyz)-from.w+(n.r-.5)*1.1+(m.g-.5)*.4;
}`
const vertex = `
attribute vec4 face;
uniform vec4 shown[${lots.length}];
varying vec3 here,facing;
varying vec4 from;
void main(){
  here=position;
  facing=face.xyz/127.;
  from=shown[int(face.w+.5)];
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  if(from.w>90.)gl_Position=vec4(2.,2.,2.,1.);
}`

export function village(root: T.Group, parts: Models) {
  const houses = homes.map((id) => parts.piece(id, root))
  const paths = ways.map(({ name }) => parts.piece(name, root))
  const geometry = gather([...houses, ...paths])
  const hidden = new T.Scene()
  const faces = new T.ShaderMaterial({
    uniforms: { shown, grain: shared.grain },
    vertexShader: vertex,
    fragmentShader: `${edge}
varying vec3 here,facing;
varying vec4 from;
void main(){
  if(from.w>0.&&front(here,from)<0.)discard;
  gl_FragColor=vec4(normalize(facing),distance(here,cameraPosition));
}`,
    side: T.DoubleSide,
  })
  // From above, only the highest point counts.
  const plan = new T.ShaderMaterial({
    vertexShader: `varying float y;void main(){y=position.y;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader: `varying float y;void main(){gl_FragColor=vec4(y,0.,0.,1.);}`,
    side: T.DoubleSide,
  })
  // From the sun, every pane and edge adds to the light it bends.
  const bend = new T.ShaderMaterial({
    uniforms: { shown, towardsSun: shared.towardsSun },
    vertexShader: vertex,
    fragmentShader: `varying vec3 here,facing;
varying vec4 from;
uniform vec3 towardsSun;
void main(){
  // The more nearly light passes along a pane, the more of it is turned.
  float a=1.-abs(dot(normalize(facing),towardsSun));
  gl_FragColor=vec4(0.,1.+3.*pow(clamp(a,0.,1.),5.),0.,gl_FragCoord.z*2.-1.);
}`,
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneFactor,
    blendEquationAlpha: T.MinEquation,
  })
  const ghost = new T.Mesh(geometry, faces)
  ghost.frustumCulled = false
  hidden.add(ghost)
  const float = { type: T.HalfFloatType, depthBuffer: true }
  const guise = new T.WebGLRenderTarget(1, 1, {
    ...float,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const above = new T.WebGLRenderTarget(1536, 1152, { ...float })
  const through = new T.WebGLRenderTarget(2048, 2048, {
    ...float,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  roofs.value = above.texture
  bent.value = through.texture

  const over = new T.OrthographicCamera(
    ground[0],
    ground[0] + ground[2],
    -ground[1],
    -ground[1] - ground[3],
    0,
    40,
  )
  over.position.set(0, 30, 0)
  over.up.set(0, 0, -1)
  over.lookAt(0, 0, 0)
  over.updateMatrixWorld()
  // The rows of this picture run from the back of the island to the front.
  over.projectionMatrix.elements[5]! *= -1
  over.projectionMatrixInverse.copy(over.projectionMatrix).invert()
  const reach = light.extent! + 1
  const lamp = new T.OrthographicCamera(-reach, reach, reach, -reach, 1, 70)
  lamp.position.copy(towardsSun).multiplyScalar(36)
  lamp.lookAt(0, 0, 0)
  lamp.updateMatrixWorld()
  sunSpace.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)

  const uniforms = {
    ...shared,
    guise: { value: guise.texture },
    pixel: { value: new T.Vector2() },
    back: { value: new T.Matrix4() },
    on: { value: 1 },
  }
  const paint = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `varying vec2 coord;uniform float on;
void main(){coord=position.xy;gl_Position=on>.5?vec4(position.xy,0.,1.):vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec2 coord;
uniform sampler2D guise,grain;
uniform vec2 pixel;
uniform mat4 back,projectionMatrix;
uniform float clock;
${heavens}
// Water runs down a wall in threads. A heavy drop leads each of them, now and
// then it stops, and the thread behind it thins out and breaks.
vec3 runs(vec2 q,float wide,float seed){
  float c=floor(q.x/wide),k=texture2D(grain,vec2(c*.0137+seed,seed*3.1)).b;
  float k2=fract(k*57.31);
  float bend=(texture2D(grain,vec2(c*.071+seed,q.y*.09+k)).r-.5)*1.3;
  float x=(fract(q.x/wide)-.5-bend*.5)*wide;
  float speed=.5+.9*k2,run=1.5+2.6*k;
  float y=(q.y+clock*speed)/run+k*9.;
  float f=clamp(fract(y),0.,1.)*run;
  float w=.0065+.006*k2;
  float drop=exp(-pow((f-.06)/.035,2.));
  float thread=smoothstep(.05,.09,f)*(1.-smoothstep(.35*run,run,f));
  float beads=.55+.45*texture2D(grain,vec2(c*.37,q.y*.9)).g;
  float r=w*(1.+1.1*drop);
  float body=1.-smoothstep(r*.5,r,abs(x));
  return vec3(body*max(drop,thread*beads),x/r,body*drop);
}
void main(){
  vec4 g=texture2D(guise,coord*.5+.5);
  if(g.a<=0.)discard;
  vec4 far=back*vec4(coord,1.,1.);
  vec3 ray=normalize(far.xyz/far.w-cameraPosition);
  vec3 p=cameraPosition+ray*g.a;
  vec4 clip=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_FragDepth=clip.z/clip.w*.5+.5-.00002;
  vec3 n=normalize(g.xyz);
  if(dot(n,ray)>0.)n=-n;
  float rim=0.,crease=0.;
  for(int i=0;i<4;i++){
    vec2 d=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);
    vec4 o=texture2D(guise,coord*.5+.5+d*pixel);
    float gap=o.a<=0.?9.:o.a-g.a;
    rim=max(rim,smoothstep(.12,.45,gap));
    crease=max(crease,(1.-smoothstep(.02,.1,abs(gap)))*smoothstep(.12,.6,1.-dot(normalize(o.xyz+1e-5),normalize(g.xyz))));
  }
  // Lines are never drawn whole. They gather and thin out like breath on glass.
  float broken=smoothstep(.3,.68,texture2D(grain,p.xy*.37+p.z*vec2(.29,.41)).r+.3*(texture2D(grain,p.zy*1.3+p.x).g-.5));
  float line=max(rim,crease*.35)*mix(.35,1.,broken);
  float graze=clamp(1.-abs(dot(n,ray)),0.,1.);
  float skin=pow(graze,3.);
  vec4 sum=vec4(0.);
  vec3 wave=texture2D(grain,p.xz*.05+p.y*vec2(.031,.045)+clock*vec2(.0052,-.0031)).rgb;
  if(weather.x>.001){
    // A soap skin that is only there when the light happens to cross it.
    float pass=smoothstep(.55,.7,wave.r+.25*(wave.g-.5));
    vec3 tint=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+2.2*graze+.33*p.y+1.7*wave.g));
    vec3 col=mix(vec3(1.),tint,.75)*1.25;
    float a=(line*.56+skin*.40)*pass+line*.07+skin*.035;
    sum+=weather.x*vec4(col*a,a*.72);
  }
  if(weather.y>.001){
    float wall=smoothstep(.75,.25,abs(n.y));
    vec3 along=normalize(vec3(-n.z,0.,n.x)+vec3(1e-4,0.,0.));
    vec2 q=vec2(dot(p,along),p.y);
    vec3 a=runs(q,.085,.13),b=runs(q+3.3,.13,.57);
    vec3 r=a.x>b.x?a:b;
    vec3 w=n;
    float sheet=0.;
    if(n.y>.22){
      // Roofs: a thin sheet with ripples running down the slope.
      vec2 s=normalize(n.xz+1e-4);
      vec2 u=vec2(dot(p.xz,vec2(-s.y,s.x)),dot(p.xz,s));
      float f=texture2D(grain,vec2(u.x*.9,u.y*.34-clock*.21)).g;
      float h=texture2D(grain,vec2(u.x*2.3,u.y*.6-clock*.37)).r;
      sheet=smoothstep(.42,.7,.6*f+.45*h);
      w=normalize(n+.5*vec3(s.x,0.,s.y)*(f-.5)+.35*vec3(-s.y,0.,s.x)*(h-.5));
      // Every drop that hits it throws up a small crown.
      vec2 c=floor(p.xz/.21),e=fract(p.xz/.21)-.5;
      float k=texture2D(grain,(c+.5)/512.).b,t=fract(clock*(1.3+k)+k*8.);
      float d=length(e-(vec2(k,fract(k*31.))-.5)*.6);
      sheet+=1.6*exp(-900.*pow(d-t*.3,2.))*(1.-t)*(1.-t)+1.8*exp(-300.*d*d)*step(t,.12);
    }
    float body=mix(sheet,r.x,wall);
    w=normalize(w+wall*r.x*along*r.y*1.15);
    vec3 m=reflect(ray,w);
    float f=.06+.94*pow(1.-clamp(dot(-ray,w),0.,1.),4.);
    vec3 shine=heavens(m)*1.5;
    float spark=pow(max(0.,dot(m,towardsSun)),24.)*2.2+wall*r.z*.5;
    // A drop is a small lens: dark on one side and bright on the other.
    float shade=wall*r.x*smoothstep(-.1,1.,-r.y);
    vec3 col=shine*(f*.85+.5*body)+spark*vec3(1.,.98,.95)*(.35+body);
    float cover=clamp(.13+.42*f+.5*body+.45*shade,0.,.9);
    col+=rim*vec3(.30,.34,.43)*mix(.25,1.,broken);
    cover=max(cover,rim*.35);
    sum+=weather.y*vec4(col*(1.-.55*shade),cover);
  }
  if(weather.z>.001){
    float frost=smoothstep(.5,.75,texture2D(grain,p.xy*.9+p.z*.7).g);
    float a=rim*.16*broken+skin*.10*frost;
    sum+=weather.z*vec4(vec3(.86,.92,1.1)*a,a*.8);
  }
  if(weather.w>.001){
    // Only what rises out of the bank needs an outline. Below, the fog draws it.
    float a=rim*.44*broken*mix(.16,1.,smoothstep(4.2,7.,p.y))+skin*.08;
    sum+=weather.w*vec4(vec3(1.05,.97,.95)*a,a*.8);
  }
  gl_FragColor=sum;
  #include <colorspace_fragment>
}`,
    }),
  )
  paint.name = 'Weather on nothing'
  paint.frustumCulled = false
  paint.renderOrder = 6
  paint.raycast = () => {}
  let stale = true,
    settled = false
  const solids = new T.Mesh(new T.BufferGeometry(), plan)
  solids.frustumCulled = false
  const clear = new T.Color()
  const size = new T.Vector2()
  function take(gl: T.WebGLRenderer, target: T.WebGLRenderTarget, camera: T.Camera, alpha: number) {
    gl.setRenderTarget(target)
    gl.setClearColor(0, alpha)
    gl.clear()
    gl.render(hidden, camera)
  }
  paint.onBeforeRender = (gl, _scene, camera) => {
    uniforms.on.value = camera.position.y > 0 ? 1 : 0
    if (!uniforms.on.value) return
    const target = gl.getRenderTarget()
    gl.getClearColor(clear)
    const alpha = gl.getClearAlpha()
    const auto = gl.autoClear
    gl.autoClear = false
    if (!settled) {
      // Snow, rain and the dry patches under the houses all need to know what
      // lies above. The houses never move, so this is drawn only once.
      settled = true
      ghost.material = plan
      hidden.add(solids)
      take(gl, above, over, 0)
      hidden.remove(solids)
      solids.geometry.dispose()
    }
    if (stale) {
      stale = false
      ghost.material = bend
      take(gl, through, lamp, 1)
    }
    ghost.material = faces
    gl.getDrawingBufferSize(size)
    guise.setSize(size.x, size.y)
    uniforms.pixel.value.set(1.3 / size.x, 1.3 / size.y).multiplyScalar(Math.max(1, size.y / 900))
    uniforms.back.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    take(gl, guise, camera, 0)
    gl.autoClear = auto
    gl.setClearColor(clear, alpha)
    gl.setRenderTarget(target)
  }
  root.add(paint)
  return {
    houses,
    paths,
    // What else the rain and snow fall on.
    shelter(roots: T.Object3D[]) {
      solids.geometry = gather(roots, new Set(['Hull', 'Canal', 'Stream', 'Snow', 'Ice']))
    },
    refresh() {
      stale = true
    },
    dispose() {
      for (const t of [guise, above, through]) t.dispose()
      geometry.dispose()
      for (const m of [faces, plan, bend]) m.dispose()
    },
  }
}

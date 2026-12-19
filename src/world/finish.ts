import * as T from 'three'
import { noiseMap, skyPattern, skyTime, afternoon, twilight, polarLight } from './materials'

const vertexShader = `varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`
const depth = `
varying vec2 coord;
uniform vec2 clip;
uniform sampler2D depth;
float distanceAt(vec2 uv){
 float d=texture2D(depth,uv).x;
 return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
}`

// Integrate light only inside the volume occupied by the island. This pass uses
// the same gaps in the canopy and the same occluders as the surface lighting.
const atmosphere = `
${depth}
${skyPattern}
uniform highp sampler2DShadow occluders;
uniform mat4 lightMatrix, inverseCamera;
uniform vec3 eye,forward;
uniform vec3 towardsSun;
uniform float twilight;
void main(){
 vec4 farP=inverseCamera*vec4(coord*2.-1.,1.,1.);
 vec3 ray=normalize(farP.xyz/farP.w-eye);
 float center=-dot(eye,ray);
 float lengthAlong=dot(ray,forward);
 float opaque=distanceAt(coord)/max(.12,lengthAlong);
 float start=max(0.,center-8.5);
 float stepSize=clamp(min(opaque,center+7.)-start,0.,16.)/32.;
 float sum=0.;
 vec3 p=eye+ray*(start+stepSize*texture2D(weatherNoise,gl_FragCoord.xy/512.).b);
 for(int i=0;i<32;i++){
   vec3 uv=(lightMatrix*vec4(p,1.)).xyz;
   float vis=texture(occluders,uv);
   float gap=lightGap(p);
   vec2 lane=vec2(p.x+.88*p.y,p.z-.31*p.y);
   float clearing=exp(-.16*dot(lane-vec2(-.45,1.1),lane-vec2(-.45,1.1)));
   gap*=.73+2.18*clearing;
   float density=1.-smoothstep(4.8+afternoon*1.9+twilight*1.85,9.+afternoon*2.9+twilight*3.7,length(p-vec3(0.,3.+afternoon*.73,0.)));
   gap*=1.-.29*afternoon;
   float cloud=textureLod(weatherNoise,p.xz*.125+vec2(.01*skyTime,.028*p.y),1.).r;
   sum+=density*vis*gap*gap*(.33+cloud*.98);
   p+=ray*stepSize;
 }
 float angle=dot(ray,towardsSun);
 float glow=sum*stepSize*(.0041+.008*pow(max(0.,angle),2.));
 gl_FragColor=vec4(mix(vec3(1.,.84,.55),vec3(.32,.613,1.),twilight)*glow,1.);
}`

const composite = `
${depth}
uniform sampler2D image,light,weatherNoise,exterior;
uniform float exteriorWeight;
uniform bool miniature;
uniform float footprint;
uniform float afternoon,twilight,polarLight;
uniform mat4 inverseCamera;
uniform vec2 size;
uniform float focus;
uniform float skyTime;
float grain(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
void main(){
 vec3 original=texture2D(image,coord).rgb;
 float z=distanceAt(coord);
 float behind=smoothstep(4.,14.,z-focus);
 float close=smoothstep(4.7,10.,focus-z);
 float blur=max(close,behind);
 vec2 pixel=1./size;
 float occ=0.;
 vec3 halo=vec3(0.),soft=vec3(0.);
 float phase=grain(gl_FragCoord.xy)*6.283;
 vec2 dir=vec2(cos(phase),sin(phase));
 float lens=(.32+blur*10.)*size.y/900.;
 for(int i=0;i<14;i++){
   float f=(float(i)+.5)/14.;
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
   vec2 delta=dir*pixel;
   float diff=z-distanceAt(coord+delta*(1.35+f*f*19.)*min(2.,22./z));
   occ+=smoothstep(.018,.132,diff)*(1.-smoothstep(.12,1.1,diff));
   vec3 c=texture2D(image,coord+delta*(1.+30.*f*f)).rgb;
   halo+=min(c,vec3(2.))*smoothstep(.68,1.65,max(c.r,c.g));
   soft+=texture2D(image,coord+delta*(.65+f*lens)).rgb;
 }
 vec3 color=mix(original,soft/14.,.165+.82*blur);
 color=mix(color,vec3(.01,.023,.024),.74*smoothstep(25.,44.,z-focus));
 // The far shore disappears into humid air behind the station. Depth
 // keeps the distant colour gradient off buildings and close foliage.
 float farShore=smoothstep(8.3,25.,z-focus)*afternoon;
 float shine=pow(max(0.,1.-distance(coord,vec2(.21,.79))),2.);
 color=mix(color,vec3(.016,.032,.029)+vec3(.048,.056,.033)*shine,farShore);
 if(twilight>.5){
    vec4 farP=inverseCamera*vec4(coord*2.-1.,1.,1.);
    vec3 site=farP.xyz/farP.w;
    float damp=texture2D(weatherNoise,site.xz*.003).r;
    vec3 night=vec3(.006,.019,.045)+vec3(.018,.037,.058)*(coord.y*.56+damp*.46);
    float veil=smoothstep(10.5,32.,z-focus);
    // Flakes are translucent and share the depth of the distant sky.
    // Keep their forward scatter when the shore is immersed in fog.
    vec3 scatter=max(vec3(0.),original-vec3(.066,.126,.191));
    color=mix(color*vec3(.77,.885,1.)+vec3(.002,.006,.015),night+scatter*.64,veil);
    color+=vec3(.006,.013,.025)*smoothstep(3.,15.,z-focus);
    farShore=veil;
    if(polarLight>.001){
      float lane=site.x*.045+site.z*.017;
      float top=.79+.093*sin(lane*1.7+skyTime*.326)+.07*sin(lane*4.-.357*skyTime);
      float curtain=exp(-abs(coord.y-top)*9.)*smoothstep(.62,.936,coord.y);
      float f=texture2D(weatherNoise,vec2(lane*.547,skyTime*.062)).r;
      color+=mix(vec3(.183,.073,.32),vec3(.034,.638,.394),.58+.42*sin(lane*4.))*curtain*veil*polarLight*(.48+f);
    }
 }
 color*=max(.31,1.-.072*occ*(1.-farShore));
 if(exteriorWeight>0.){
   vec3 outside=texture2D(exterior,coord).rgb;
   // Reuse the shore and lens treatment where the two views agree.
   float diff=length(outside-original);
   float amount=exteriorWeight*smoothstep(.004,.061,diff)*(1.-farShore);
   color=mix(color,outside,amount);
 }
 color+=halo*(.009-.0021*afternoon);
 vec2 off=coord-.5;
 color*=1.0-1.1*dot(off,off);
 vec3 mist=(texture2D(light,coord).rgb*2.+texture2D(light,coord+pixel*1.6).rgb+
   texture2D(light,coord-pixel*1.6).rgb+texture2D(light,coord+pixel*vec2(-1.6,1.6)).rgb+
   texture2D(light,coord+pixel*vec2(1.6,-1.6)).rgb)/6.;
 color+=mist*(1.0-dot(off,off));
 // A gentle shoulder keeps the etched metal and pale flowers legible.
 color=max(vec3(0.),color-.0061);
 color=color*(1.25+.104*color)/(1.+.82*color);
 float luminance=dot(color,vec3(.21,.72,.07));
 color=mix(vec3(luminance),color,.94+.058*afternoon);
 color+=vec3(.0015,.0024,.0026)*(1.-smoothstep(0.,.2,luminance));
 gl_FragColor=vec4(max(color,0.),1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(phase/6.283-.5)*.014;
 // Cut the atlas vignette out in world space. Only the surrounding water
 // fades into the paper, so the silhouette survives an orbit.
 if(miniature){
   float d=texture2D(depth,coord).x;
   vec4 p=inverseCamera*vec4(coord*2.-1.,d*2.-1.,1.);
   vec3 world=p.xyz/p.w;
   float dist=length(world.xz/(vec2(7.9,5.65)*footprint));
   vec2 grain=texture2D(weatherNoise,coord*2.2).rg;
   float ink=1.-smoothstep(.64,1.12,dist+.17*(grain.x-.5)+.09*(grain.y-.5));
   float solid=smoothstep(.007,.06,world.y)*(1.-smoothstep(1.2,1.55,dist));
   float coverage=max(solid,ink);
   vec2 edge=min(coord,1.-coord);
   coverage*=smoothstep(0.,.065,min(edge.x,edge.y));
   gl_FragColor=vec4(gl_FragColor.rgb*coverage,coverage);
 }
}
`

export function finish(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, sun: T.DirectionalLight) {
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 4,
  })
  const haze = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type: target.texture.type })
  // This second view is drawn only for a cutaway transition. Both use
  // the same camera pose and simulation time, so silhouettes stay aligned.
  const exterior = new T.WebGLRenderTarget(1, 1, { type: target.texture.type })
  const uniforms = {
    exterior: { value: exterior.texture },
    exteriorWeight: { value: 0 },
    depth: { value: target.depthTexture },
    clip: { value: new T.Vector2(camera.near, camera.far) },
    inverseCamera: { value: new T.Matrix4() },
    eye: { value: camera.position },
    forward: { value: new T.Vector3() },
    lightMatrix: { value: sun.shadow.matrix },
    occluders: { value: null as T.DepthTexture | null },
    towardsSun: { value: sun.position.clone().normalize() },
    skyTime,
    afternoon,
    twilight,
    polarLight,
    weatherNoise: { value: noiseMap },
    image: { value: target.texture },
    light: { value: haze.texture },
    size: { value: new T.Vector2() },
    focus: { value: 20 },
    miniature: { value: false },
    footprint: { value: 1 },
  }
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  function pass(fragmentShader: string) {
    const screen = new T.Scene()
    screen.add(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms,
          depthTest: false,
          depthWrite: false,
          vertexShader,
          fragmentShader,
        }),
      ),
    )
    return screen
  }
  const air = pass(atmosphere),
    lens = pass(composite)
  return {
    dispose() {
      for (const screen of [air, lens]) {
        const mesh = screen.children[0] as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      exterior.dispose()
      target.dispose()
      haze.dispose()
    },
    reveal(scene: T.Scene, weight: number) {
      if (!weight) return
      const { x, y } = uniforms.size.value
      exterior.setSize(x, y)
      uniforms.exteriorWeight.value = weight
      renderer.setRenderTarget(exterior)
      renderer.render(scene, camera)
      renderer.setRenderTarget(target)
    },
    begin(range: number, preview: boolean, width?: number) {
      uniforms.exteriorWeight.value = 0
      uniforms.footprint.value = width ? width / 17.5 : 1
      uniforms.miniature.value = preview
      renderer.getDrawingBufferSize(uniforms.size.value)
      const { x, y } = uniforms.size.value
      target.setSize(x, y)
      haze.setSize(Math.ceil(x / 3), Math.ceil(y / 3))
      uniforms.focus.value = range
      renderer.setRenderTarget(target)
    },
    end() {
      uniforms.occluders.value = sun.shadow.map!.depthTexture
      camera.getWorldDirection(uniforms.forward.value)
      uniforms.inverseCamera.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      renderer.setRenderTarget(haze)
      renderer.render(air, flat)
      renderer.setRenderTarget(null)
      renderer.render(lens, flat)
    },
  }
}

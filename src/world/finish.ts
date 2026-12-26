import * as T from 'three'
import type { Island, Veil } from '../game/types'
import {
  noiseMap,
  animatedWater,
  seaLevel,
  grading,
  skyPattern,
  skyTime,
  autumn,
  afternoon,
  twilight,
  sunset,
  morning,
  polarLight,
  hearths,
} from './materials'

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
uniform float twilight,sunset,morning,animatedWater,terrain,vibrance,seaLevel;
uniform vec3 shafts,shade;
uniform vec4 hearths[4];
void main(){
 vec4 farP=inverseCamera*vec4(coord*2.-1.,1.,1.);
 vec3 ray=normalize(farP.xyz/farP.w-eye);
 float center=-dot(eye,ray);
 float lengthAlong=dot(ray,forward);
 float opaque=distanceAt(coord)/max(.12,lengthAlong);
 float start=max(0.,center-8.5);
 // A ray that soon meets a surface needs fewer samples for the same spacing.
 float span=clamp(min(opaque,center+7.)-start,0.,16.);
 int count=int(clamp(ceil(span*AIR_DENSITY),6.,float(AIR_SAMPLES)));
 float stepSize=span/float(count);
 float sum=0.;
 vec3 p=eye+ray*(start+stepSize*texture2D(weatherNoise,gl_FragCoord.xy/512.).b);
 // Most samples lie outside the lit volume or in shadow and add nothing.
 // Settle that first. The patterns of light are by far the larger expense.
 if(stepSize>0.)for(int i=0;i<count;i++){
   float density;
   if(afternoon>.5)density=(1.-smoothstep(6.,13.5,length(p-vec3(-.8,4.17,.45))))*(.796+.55*smoothstep(2.,7.,p.y));
   else if(morning>.5)density=(1.-smoothstep(8.,14.,distance(p,vec3(-1.13,4.4,1.5))))*(.616+.88*smoothstep(2.,8.,p.y));
   else if(terrain>.5)density=(1.-smoothstep(7.,14.,length(p-vec3(-.7,4.244,0.))))*(.487+.96*smoothstep(1.,6.,p.y));
   else density=1.-smoothstep(4.8+twilight*1.85,9.+twilight*3.7,length(p-vec3(-1.926*autumn,3.+1.462*autumn,0.)));
   float vis=density>0.?texture(occluders,(lightMatrix*vec4(p,1.)).xyz):0.;
   if(vis>0.){
     float gap;
     if(afternoon>.5){
        vec2 across=vec2(p.x+.901*p.y,p.z-.411*p.y)-vec2(1.418,-1.142);
        float r=length(across*vec2(1.644,.679));
        float band=textureLod(weatherNoise,vec2(.133*across.x+.006*sin(.72*skyTime),.047*across.y+.003*skyTime),1.).g;
        float cone=exp(-.097*r*r);
        gap=.285+.49*lightGap(p)+(.728+cone*1.147)*smoothstep(.31,.796,band);
     }else if(morning>.5){
        vec2 uvSun=vec2(p.x+.83*p.y,p.z-.508*p.y);
        float bands=textureLod(weatherNoise,vec2(uvSun.x*.127+.013*sin(.22*skyTime),.068*uvSun.y+.003*skyTime),1.).g;
        gap=.274+1.04*smoothstep(.34,.774,bands);
     }else if(terrain>.5){
        vec2 q=vec2(p.x+.841*p.y,p.z-.413*p.y);
        float w=textureLod(weatherNoise,vec2(.144*q.x+skyTime*.003,.041*q.y+.013*sin(.352*skyTime)),1.).g;
        gap=.373+.381*lightGap(p)+1.21*smoothstep(.263,.781,w);
     }else if(autumn>.5){
        // Long shafts from breaks in a layer of high cloud. Evaluate them
        // in the plane normal to the key light and march to the first solid.
        vec2 q=beamPlane(p)-vec2(-.724,.851);
        float cone=exp(-.111*q.x*q.x-.235*q.y*q.y);
        vec2 bands=textureLod(weatherNoise,vec2(q.x*.168+.009*sin(skyTime*.53),.23+.017*q.y+skyTime*.003),0.).rg;
        float slits=smoothstep(.209,.812,.319*bands.r+.681*bands.g);
        gap=lightGap(p)*.755+cone*(.986+2.686*slits)*(.553+.621*smoothstep(1.,6.,p.y));
     }else{
        vec2 lane=vec2(p.x+.88*p.y,p.z-.31*p.y);
        float clearing=exp(-.16*dot(lane-vec2(-.45,1.1),lane-vec2(-.45,1.1)));
        gap=lightGap(p)*(.73+2.18*clearing);
     }
     float cloud=textureLod(weatherNoise,p.xz*.125+vec2(.01*skyTime,.028*p.y),1.).r;
     sum+=density*vis*gap*gap*(.33+cloud*.98);
   }
   p+=ray*stepSize;
 }
 float angle=dot(ray,towardsSun);
 float glow=sum*stepSize*(.0041+.008*pow(max(0.,angle),2.));
 vec3 haze=mix(vec3(1.,.84,.55),vec3(.207,.468,.817),twilight)*glow;
 if(afternoon>.5)haze*=vec3(.808,.668,.701);
 if(morning>.5)haze*=vec3(.916,1.02,.981);
 if(sunset+terrain>.5){
    haze*=terrain>.5?shafts:vec3(.593,.524,.671);
    for(int i=0;i<4;i++){
       vec3 d=hearths[i].xyz-eye;
       float t=dot(ray,d);
       float fog=exp(-1.436*length(d-t*ray))*smoothstep(t-.91,t+.71,opaque);
       haze+=hearths[i].w*vec3(.193,.054,.013)*fog*step(.1,t);
    }
 }
 if(twilight>.5){
   // A line integral through airborne ice crystals, bounded by the nearest
   // opaque surface. The lamp halos cannot shine through the shell.
   for(int light=0;light<4;light++){
     vec3 v=hearths[light].xyz-eye;
     float at=dot(v,ray);
     float radius=length(v-at*ray);
     float visible=smoothstep(at-1.09,at+.79,opaque);
     float dust=textureLod(weatherNoise,(eye+at*ray).xy*.171+skyTime*.016,1.).g;
     float scatter=visible*exp(-radius*(light==0?.773:1.141))*(.811+.44*dust);
     haze+=vec3(.243,.083,.018)*scatter*hearths[light].w*step(.1,at);
   }
 }
 // Restrict lake mist to a shallow layer above the waves. Rays terminate
 // at scene depth, so a wisp behind the boat never softens its silhouette.
 if(animatedWater>.5&&ray.y<-.003){
   float enter=max(0.,(eye.y-seaLevel-1.49)/-ray.y);
   float leave=min(opaque,(eye.y-seaLevel-.016)/-ray.y);
   float stride=clamp(leave-enter,0.,19.)/6.;
   if(stride>0.){
     vec3 samplePoint=eye+ray*(enter+stride*.5)-vec3(0.,seaLevel,0.);
     for(int i=0;i<6;i++){
        vec2 uv=samplePoint.xz*vec2(.058,.112)-skyTime*vec2(.012,.006);
        float n=textureLod(weatherNoise,uv+samplePoint.y*.127,1.).r;
        float r=textureLod(weatherNoise,uv*2.13+.073*n,1.).a;
        float radius=length(samplePoint.xz);
        float band=smoothstep(3.8,11.5,radius)*(1.-smoothstep(17.,28.,radius));
        if(twilight>.5){
           // A low layer of blown powder over the outer skerries.
           float sweep=.5+.5*sin(.417*skyTime+.316*sin(skyTime*.892));
           float plume=textureLod(weatherNoise,samplePoint.xz*vec2(.076,.436)-skyTime*vec2(.067,.011),.5).r;
           n+=pow(sweep,5.)*smoothstep(.23,.79,plume)*.318;
        }
        float wisp=smoothstep(.29,.88,.68*n+.418*r-.25*samplePoint.y);
        float height=1.-smoothstep(.023,1.4,samplePoint.y);
        haze+=mix(vec3(.0039,.0063,.0065),vec3(.007,.016,.026),twilight)*wisp*height*band*stride;
        samplePoint+=ray*stride;
     }
   }
 }
 gl_FragColor=vec4(haze,1.);
}`

// Downsample once into two mip chains. One stores only the bright, diffuse
// highlights. The other carries full colour for continuous lens defocus.
// Use the same blend as the cutaway so even the light fades with the roof.
const highlights = `
varying vec2 coord;
uniform sampler2D image,exterior;
uniform vec2 size;
uniform float exteriorWeight;
layout(location=1) out vec4 softScene;
vec3 source(vec2 at){
  vec3 c=texture2D(image,at).rgb;
  if(exteriorWeight>0.)c=mix(c,texture2D(exterior,at).rgb,exteriorWeight);
  return c;
}
vec3 scatter(vec3 c){
  float light=max(.65*c.r,dot(c,vec3(.23,.68,.09)));
  return min(c,vec3(4.))*smoothstep(.31,1.04,light);
}
void main(){
  vec2 offset=.5/size;
  vec3 a=source(coord+offset),b=source(coord-offset);
  vec3 c=source(coord+vec2(offset.x,-offset.y)),d=source(coord+vec2(-offset.x,offset.y));
  gl_FragColor=vec4((scatter(a)+scatter(b)+scatter(c)+scatter(d))*.25,1.);
  softScene=vec4((a+b+c+d)*.25,1.);
}`

const composite = `
${depth}
uniform sampler2D image,light,weatherNoise,exterior,bloom,defocus,veil;
uniform float exteriorWeight,veiled;
uniform bool miniature;
uniform float footprint;
uniform vec4 optics;
uniform float afternoon,twilight,polarLight,autumn,sunset,morning,animatedWater,terrain,vibrance,seaLevel;
uniform vec3 shafts,shade;
uniform mat4 inverseCamera;
uniform vec2 size;
uniform float focus;
uniform float skyTime;
// A tap on a coarser mip gathers a wider area of the lens. Offset
// four samples by a fraction of a texel to hide the square mip footprint.
vec3 gather(sampler2D pyramid,float radius) {
 float level=max(0.,log2(radius*.5));
 vec2 d=.455*radius/size;
 return .25*(textureLod(pyramid,coord+vec2(d.x,d.y),level).rgb+
             textureLod(pyramid,coord+vec2(d.x,-d.y),level).rgb+
             textureLod(pyramid,coord+vec2(-d.x,d.y),level).rgb+
             textureLod(pyramid,coord-d,level).rgb);
}
vec3 bokeh(float radius) {
  float level=max(0.,log2(radius*.263));
  vec3 sum=textureLod(defocus,coord,level).rgb*2.;
  vec2 d=radius*vec2(.692,.083);
  for(int i=0;i<8;i++){
    sum+=textureLod(defocus,coord+d/size,level).rgb;
    d=mat2(.707107,.707107,-.707107,.707107)*d;
  }
  return sum*.1;
}
float grain(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
void main(){
 vec3 original=texture2D(image,coord).rgb;
 float z=distanceAt(coord);
 // Large walkable islands span several terraces in depth. Keep the
 // foreground routes readable, preserving the defocused distant shore.
 float field=1.+.612*smoothstep(2.07,2.54,footprint);
 float behind=smoothstep(4.,14.,(z-focus)/field);
 float close=smoothstep(4.7,10.,(focus-z)/field);
 float blur=max(close,behind)*optics.y;
 vec2 pixel=1./size;
 float occ=0.;
 vec3 halo=vec3(0.),soft=vec3(0.);
 float phase=grain(gl_FragCoord.xy)*6.283;
 vec2 dir=vec2(cos(phase),sin(phase));
 float lens=(.32+blur*10.)*size.y/900.;
 for(int i=0;i<LENS_SAMPLES;i++){
   float f=(float(i)+.5)/float(LENS_SAMPLES);
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
   vec2 delta=dir*pixel;
   float diff=z-distanceAt(coord+delta*(1.35+f*f*19.)*min(2.,22./z));
   occ+=smoothstep(.018,.132,diff)*(1.-smoothstep(.12,1.1,diff));
   if(animatedWater<.5){
     vec3 c=texture2D(image,coord+delta*(1.+30.*f*f)).rgb;
     halo+=min(c,vec3(2.))*smoothstep(.68,1.65,max(c.r,c.g));
     soft+=texture2D(image,coord+delta*(.65+f*lens)).rgb;
   }
 }
 float ratio=14./float(LENS_SAMPLES);
 halo*=ratio;occ*=ratio;
 vec3 color=mix(original,soft/float(LENS_SAMPLES),.165+.82*blur);
 color=mix(color,vec3(.01,.023,.024),.74*smoothstep(25.,44.,z-focus)*(1.-autumn));
 if(animatedWater>.5){
   float falloff=.092+.877*blur;
   vec3 blurred=blur<.107?textureLod(defocus,coord,0.).rgb:bokeh(max(1.05,lens*.764));
   color=mix(original,blurred,falloff);
   float distant=smoothstep(8.,36.,z-focus);
   color=mix(color,vec3(.006,.016,.016),distant*.598*autumn);
 }
 float farShore=0.;
 if(terrain>.5){
    farShore=smoothstep(8.,29.,z-focus);
    float level=dot(color,vec3(.219,.694,.087));
    color*=mix(shade,vec3(1.034,.984,.977),smoothstep(.018,.231,level));
    color=mix(vec3(dot(color,vec3(.219,.694,.087))),color,vibrance);
    color+=.0078*shade*(1.-smoothstep(.023,.112,level));
 }
 if(afternoon>.5){
   farShore=smoothstep(9.,31.,z-focus);
   float lum=dot(color,vec3(.223,.692,.085));
   color*=mix(vec3(.749,.923,1.114),vec3(1.088,.967,.979),smoothstep(.021,.272,lum));
   color+=vec3(.0018,.0037,.0076)*(1.-smoothstep(.027,.123,lum));
 }
 if(twilight>.5){
    float veil=smoothstep(6.,32.,z-focus);
    float l=dot(color,vec3(.194,.744,.062));
    float warmth=smoothstep(.076,.331,color.r-color.b);
    vec3 night=mix(vec3(.653,.811,.953),vec3(.861,.963,1.017),smoothstep(.027,.291,l));
    color*=mix(night,vec3(1.164,.962,.864),warmth);
    vec3 snowGleam=max(vec3(0.),original-vec3(.154,.217,.285));
    color+=snowGleam*veil*.403;
    color+=vec3(.002,.0068,.014)*veil;
    color+=vec3(.0013,.0042,.0061)*(1.-smoothstep(.021,.124,l));
    farShore=veil;
 }
 if(morning>.5){
    farShore=smoothstep(9.,37.,z-focus);
    float contrast=smoothstep(.057,.494,dot(color,vec3(.224,.66,.116)));
    color*=mix(vec3(.682,.937,1.071),vec3(1.024,.964,.946),contrast);
    color+=vec3(.0026,.008,.009)*(1.-contrast);
    color*=mix(.914,1.042,contrast);
    color=mix(vec3(dot(color,vec3(.213,.715,.072))),color,1.126);
 }
 if(sunset>.5){
   farShore=smoothstep(5.,29.,z-focus);
   float l=dot(color,vec3(.226,.683,.091));
   vec3 shadows=vec3(.74,.963,1.09);
   color*=mix(shadows,vec3(1.083,.971,.904),smoothstep(.033,.216,l));
   color+=vec3(.002,.006,.014)*(1.-smoothstep(.013,.103,l));
 }
 farShore=max(farShore,autumn*smoothstep(4.,15.,z-focus));
 color*=max(.31,1.-(.072+autumn*.016)*occ*(1.-farShore));
 if(exteriorWeight>0.){
   vec3 outside=texture2D(exterior,coord).rgb;
   // Reuse the shore and lens treatment where the two views agree.
   float diff=length(outside-original);
   float amount=exteriorWeight*smoothstep(.004,.061,diff)*(1.-farShore);
   color=mix(color,outside,amount);
 }
 if(animatedWater>.5){
    float scale=clamp(min(size.x,size.y)/1000.,.43,2.25);
    vec3 glow=textureLod(bloom,coord,max(0.,log2(2.29*scale))).rgb*.094+gather(bloom,11.8*scale)*.125
             +gather(bloom,29.4*scale)*.194+gather(bloom,68.2*scale)*.219;
    color+=optics.x*glow*mix(vec3(1.,.93,.808),vec3(1.208,.898,.674),twilight)*mix(.36,.769,smoothstep(5.,22.,focus));
 }else color+=halo*(.009-.0021*afternoon);
 vec2 off=coord-.5;
 if(veiled>0.){
   vec4 over=texture2D(veil,coord);
   color=color*over.a+over.rgb;
 }
 color*=1.0-1.1*optics.w*dot(off,off);
 vec3 mist=(texture2D(light,coord).rgb*2.+texture2D(light,coord+pixel*1.6).rgb+
   texture2D(light,coord-pixel*1.6).rgb+texture2D(light,coord+pixel*vec2(-1.6,1.6)).rgb+
   texture2D(light,coord+pixel*vec2(1.6,-1.6)).rgb)/6.;
 color+=mist*optics.z*(1.0-dot(off,off));
 if(autumn>.5){
   float low=1.-smoothstep(.019,.198,dot(color,vec3(.21,.72,.07)));
   color*=mix(vec3(1.014,1.,.969),vec3(.909,1.,1.042),low);
 }
 // A gentle shoulder keeps the etched metal and pale flowers legible.
 color=max(vec3(0.),color-.0061);
 color=color*(1.25+.104*color)/(1.+.82*color);
 float luminance=dot(color,vec3(.21,.72,.07));
 color=mix(vec3(luminance),color,.94+.058*afternoon-.014*autumn);
 if(animatedWater>.5){
   // Retain colour and detail in the brightest illuminated fibres.
   vec3 high=max(vec3(0.),color-.806);
   color-=high*high/(.194+high);
 }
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
   // A resolved depth can come from any subpixel sample. Reconstructing it
   // at the pixel centre can lift the lake by up to half a pixel in world space.
   float halfPixel=abs(inverseCamera[1].y)*pixel.y/p.w;
   float solid=smoothstep(.007,.06,world.y-seaLevel-halfPixel)*(1.-smoothstep(1.2,1.55,dist));
   float coverage=max(solid,ink);
   vec2 edge=min(coord,1.-coord);
   coverage*=smoothstep(0.,.065,min(edge.x,edge.y));
   gl_FragColor=vec4(gl_FragColor.rgb*coverage,coverage);
 }
}
`

export function finish(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  sun: T.DirectionalLight,
  software = false,
) {
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: software ? 0 : 4,
  })
  const glow = new T.WebGLRenderTarget(1, 1, {
    count: 2,
    depthBuffer: false,
    type: target.texture.type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const haze = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type: target.texture.type })
  // This second view is drawn only for a cutaway transition. Both use
  // the same camera pose and simulation time, so silhouettes stay aligned.
  const exterior = new T.WebGLRenderTarget(1, 1, { type: target.texture.type, depthBuffer: false })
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
    autumn,
    twilight,
    sunset,
    morning,
    animatedWater,
    seaLevel,
    ...grading,
    polarLight,
    hearths,
    weatherNoise: { value: noiseMap },
    image: { value: target.texture },
    light: { value: haze.texture },
    bloom: { value: glow.texture },
    defocus: { value: glow.textures[1] },
    size: { value: new T.Vector2() },
    focus: { value: 20 },
    miniature: { value: false },
    footprint: { value: 1 },
    optics: { value: new T.Vector4(1, 1, 1, 1) },
    veil: { value: null as T.Texture | null },
    veiled: { value: 0 },
  }
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  // What the light in the air was last drawn for.
  const hung = { view: new T.Matrix4(), time: -1 }
  let veil: Veil | undefined
  function pass(fragmentShader: string) {
    const screen = new T.Scene()
    screen.add(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms,
          defines: {
            AIR_SAMPLES: software ? 12 : 32,
            AIR_DENSITY: software ? '1.5' : '2.8',
            LENS_SAMPLES: software ? 6 : 14,
          },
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
    diffusion = pass(highlights),
    lens = pass(composite)
  return {
    // Start compiling everything a frame needs, against the targets it draws to.
    compile(scene: T.Scene) {
      renderer.setRenderTarget(target)
      renderer.compile(scene, camera)
      renderer.compile(air, flat)
      renderer.compile(diffusion, flat)
      renderer.setRenderTarget(null)
      renderer.compile(lens, flat)
    },
    compiled() {
      const programs = renderer.info.programs as unknown as { isReady: () => boolean }[]
      return programs.every((program) => program.isReady())
    },
    dispose() {
      for (const screen of [air, lens, diffusion]) {
        const mesh = screen.children[0] as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      exterior.dispose()
      target.dispose()
      haze.dispose()
      glow.dispose()
    },
    reveal(scene: T.Scene, weight: number) {
      if (!weight) return
      const { x, y } = uniforms.size.value
      exterior.setSize(x, y)
      uniforms.exteriorWeight.value = weight
      // Draw both sides with the same multisampling and depth format. A
      // different target here can force the driver to build a new pipeline
      // for every material on the very first frame inside a building.
      renderer.render(scene, camera)
      renderer.initRenderTarget(exterior)
      renderer.copyTextureToTexture(target.texture, exterior.texture)
      renderer.setRenderTarget(target)
    },
    begin(range: number, preview: boolean, width?: number, optics?: Island['optics']) {
      uniforms.optics.value.set(
        optics?.bloom ?? 1,
        optics?.defocus ?? 1,
        optics?.haze ?? 1,
        optics?.vignette ?? 1,
      )
      veil = optics?.veil
      uniforms.exteriorWeight.value = 0
      uniforms.footprint.value = width ? width / 17.5 : 1
      uniforms.miniature.value = preview
      renderer.getDrawingBufferSize(uniforms.size.value)
      const { x, y } = uniforms.size.value
      target.setSize(x, y)
      if (animatedWater.value) glow.setSize(Math.ceil(x / 2), Math.ceil(y / 2))
      const scale = software ? 5 : 3
      if (haze.width !== Math.ceil(x / scale) || haze.height !== Math.ceil(y / scale)) {
        haze.setSize(Math.ceil(x / scale), Math.ceil(y / scale))
        hung.time = -1
      }
      uniforms.focus.value = range
      uniforms.towardsSun.value.copy(sun.position).normalize()
      renderer.setRenderTarget(target)
    },
    end() {
      uniforms.occluders.value = sun.shadow.map!.depthTexture
      camera.getWorldDirection(uniforms.forward.value)
      uniforms.inverseCamera.value.multiplyMatrices(
        camera.matrixWorld,
        camera.projectionMatrixInverse,
      )
      if (animatedWater.value) {
        renderer.setRenderTarget(glow)
        renderer.render(diffusion, flat)
      }
      // Shafts and mist drift slowly. While the camera rests, one drawing of them
      // lasts for two frames.
      const age = skyTime.value - hung.time
      if (!(age > 0 && age < 0.029 && hung.view.equals(uniforms.inverseCamera.value))) {
        hung.time = skyTime.value
        hung.view.copy(uniforms.inverseCamera.value)
        renderer.setRenderTarget(haze)
        renderer.render(air, flat)
      }
      const { x, y } = uniforms.size.value
      uniforms.veiled.value = veil?.draw(renderer, camera, target.depthTexture!, x, y) ? 1 : 0
      uniforms.veil.value = veil?.texture ?? null
      renderer.setRenderTarget(null)
      renderer.render(lens, flat)
    },
  }
}

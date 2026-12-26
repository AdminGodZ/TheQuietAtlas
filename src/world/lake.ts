import {
  autumn,
  twilight,
  sunset,
  morning,
  afternoon,
  animatedWater,
  seaLevel,
  grading,
  polarLight,
} from './materials'
import { WaveField, waveSource, rippleSpeed, disturbances, maxSections } from '../physics/waves'
import * as T from 'three'
import { cos, sin, sequence, v, tau } from './craft'
import { picture } from './detail'

const noise = `
float hash(vec2 p) {
 vec3 u=fract(p.xyx * vec3(.1031,.103,.0973));
 u+=dot(u,u.yzx+33.33);
 return fract((u.x+u.y)*u.z);
}
float noise(vec2 p) {
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
`

function mountains(scene: T.Group) {
  const rand = sequence(34171)
  for (let j = 0; j < 4; j++) {
    const pos: number[] = [],
      shade: number[] = []
    const radius = 53 + j * 8
    const add = (x: number, y: number, z: number, c: number) => {
      pos.push(x, y, z)
      const tint = new T.Color([0x132826, 0x193837, 0x264645, 0x315452][j]!)
        .lerp(new T.Color(0x192b2a), Math.exp(-Math.max(0, y - 1.8) / 2.65))
        .multiplyScalar(c)
      shade.push(tint.r, tint.g, tint.b)
    }
    const ridge = (t: number) =>
      3.25 +
      j * 2.93 +
      1.25 * cos(7 * t + 4 * j) +
      0.87 * sin(13 * t + 8 * j) +
      0.4 * cos(28 * t) +
      1.75 * sin(4 * t + j) +
      0.35 * sin(45 * t) +
      0.2 * sin(83 * t)
    for (let i = 0; i < 560; i++) {
      const t = (i * tau) / 560,
        u = ((i + 1) * tau) / 560
      const x = sin(t) * radius,
        z = cos(t) * radius,
        y = ridge(t),
        bx = sin(u) * radius,
        bz = cos(u) * radius,
        by = ridge(u)
      add(x, y, z, 1)
      add(bx, by, bz, 1)
      add(x, -4, z, 1)
      add(x, -4, z, 1)
      add(bx, by, bz, 1)
      add(bx, -4, bz, 1)
      if (j > 1) continue
      const h = 0.4 + rand() * 2.43
      for (let f = 0; f < 6; f++) {
        const w = (0.18 + rand() * 0.12) * h * (1 - f * 0.126)
        add(x, y + h * (0.4 + f * 0.137), z, 0.92)
        for (const s of [-1, 1])
          add(x + s * w * cos(t), y + h * (f * 0.132 - 0.078), z - s * w * sin(t), 0.95)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
    const hills = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        fog: false,
        toneMapped: false,
      }),
    )
    scene.add(hills)
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(100, 36, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
  void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 dir;
  ${noise}
  void main(){
    vec3 d=normalize(dir);
    float halo=max(0.,dot(d,normalize(vec3(-.59,.48,-.65))));
    vec2 p=d.xz/(max(d.y,0.)+.28);
    float n=.55*noise(p*2.)+.28*noise(p*5.)+.17*noise(p*14.);
    vec3 color=mix(vec3(.048,.123,.178),vec3(.004,.019,.04),smoothstep(.0,.53,d.y));
    color+=(n-.43)*vec3(.049,.073,.085)+pow(halo,15.)*vec3(.085,.084,.073)+pow(halo,80.)*.1;
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`,
    }),
  )
  scene.add(sky)
}

// Project the world rendered from below the lake onto the water plane.
// The three clue lights stay anchored to the pier even when the lanterns are off.
const waves = `
uniform sampler2D reflection;
uniform mat4 hullSpace;
uniform vec4 sections[${maxSections}];
uniform vec2 vessel;
uniform float terrain,glassy;
uniform vec3 seaNear,seaFar,glitter;
${waveSource()}
uniform float autumn,twilight,polar,sunset,morning,afternoon,animatedWater;
uniform vec4 splashes[8];
uniform float time;
uniform vec3 impacts[6];
uniform vec3 clues;
varying vec4 projection;
varying vec3 world;
${noise}
void main(){
 vec2 p=world.xz;
 float foam=0.;
 if(vessel.x>0.){
    vec3 local=(hullSpace*vec4(world,1.)).xyz;
    if(abs(local.z)<=vessel.x&&abs(local.x)<1.){
      float station=(local.z/vessel.x+1.)*vessel.y*.5;
      int i=min(int(station),int(vessel.y)-1);
      vec4 s=mix(sections[i],sections[i+1],station-float(i));
      float h=s.z+(s.w-s.z)*pow(abs(local.x)/s.y,2.18)-.006;
      if(local.y<s.w+.032&&local.y>h)discard;
      foam=1.-smoothstep(.002,.044,abs(h-local.y));
    }
 }
 vec3 eye=cameraPosition-world;
 float range=length(eye);
 vec2 d=normalize(eye.xz);
 vec2 sideways=vec2(d.y,-d.x);
 float a=noise(p*vec2(3.,9.)+vec2(time*.6,time*.82));
 float b=noise(p*vec2(11.,20.)-time*.89);
 float swell=sin(2.*p.x+1.64*p.y+time*1.27)*.3+noise(p*1.42-time*.49);
 float wave=(a-.5)+.43*(b-.5)+.61*(swell-.5);
 float ripple=0.;
 vec2 normalSlope=vec2(0.);
 if(animatedWater<.5)for(int i=0;i<6;i++){
  float age=time-impacts[i].z;
  float dist=length(p-impacts[i].xy);
  float off=dist-1.72*age;
  ripple+=cos(off*22.)*exp(-off*off*5.)*max(0.,1.-age*.39);
 }
 if(animatedWater>.5){
   normalSlope=swellSlope(p,time);
   for(int i=0;i<8;i++){
     float age=time-splashes[i].z;
     if(age>=2.5)continue;
     vec2 radial=p-splashes[i].xy;
     float r=length(radial);
     float off=r-${rippleSpeed}*age;
     if(abs(off)>1.2)continue;
     float envelope=splashes[i].w*exp(-off*off*5.)*decay(age);
     float wavelet=envelope*cos(off*15.);
     ripple+=wavelet;
     normalSlope-=.014*(radial/max(.021,r))*(15.*envelope*sin(off*15.)+10.*off*wavelet);
   }
 }
 vec2 coord=projection.xy/projection.w*.5+.5;
 coord+=vec2(.005*(a-.5)+.004*ripple,.02*wave+.024*ripple)*min(1.45,16./range);
 if(animatedWater>.5){
    coord=projection.xy/projection.w*.5+.5;
    vec2 slope=-vec2(dot(normalSlope,sideways),dot(normalSlope,d));
    coord+=(.098*slope+vec2(.004*(a-.5)+.002*ripple,.012*wave+.008*ripple)*(1.-glassy))*min(1.083,16./range);
 }
 vec3 mirrored=texture2D(reflection,clamp(coord,.001,.999)).rgb;
 float radial=length(p);
 vec3 color;
 if(terrain>.5){
   float distanceFog=smoothstep(11.,36.,radial);
   float horizon=pow(max(0.,1.-clamp(eye.y/range,0.,1.)),2.);
   float path=exp(-.044*pow(abs(p.x+4.81-.41*p.y+.317*swell),2.));
   float ribbon=noise(p*vec2(6.21,39.11)-time*.571);
   float shine=pow(max(0.,wave*.771+.246*ribbon+.423),8.);
   float shallows=1.-smoothstep(7.4,15.7,radial+.94*swell);
   vec3 deep=mix(seaFar,seaNear,.46+.54*shallows);
   color=mix(deep,mirrored,.391+.42*horizon);
   color+=seaNear*(.249*wave+.23*abs(ripple)+foam*.297);
   color+=glitter*((.036+.55*shine)*path+.171*shine+.36*foam+.016*abs(ripple));
   color=mix(color,seaFar,distanceFog*.723);
 }else if(afternoon>.5){
   float distant=smoothstep(9.,27.,radial);
   float k=pow(1.-clamp(eye.y/range,0.,1.),2.);
   float path=exp(-.061*pow(abs(p.x+6.7-.36*p.y+.27*swell),2.));
   float strips=noise(p*vec2(6.91,26.137)-time*.673);
   float gleam=pow(max(0.,wave*.849+.242*strips+.427),8.);
   vec3 deep=mix(vec3(.008,.044,.043),vec3(.031,.078,.084),distant);
   vec3 m=mirrored*(.811+.196*k);
   color=mix(deep,m,.361+.411*k);
   color+=vec3(.084,.132,.125)*(.189+.157*wave)*(.744+distant);
   color+=vec3(1.51,.817,.352)*(.032+.81*gleam)*path;
   color+=vec3(.173,.288,.351)*(abs(ripple)*.499+foam*.347);
   color=mix(color,vec3(.095,.147,.172),distant*.816);
 }else if(morning>.5){
   float distanceFog=smoothstep(11.,37.,radial);
   float grazing=pow(1.-clamp(eye.y/range,0.,1.),2.);
   float shallows=1.-smoothstep(.65,1.62,length(p*vec2(.093,.131))+.097*swell);
   float glitter=pow(max(0.,.567+wave*.769+.266*(b-.5)),8.);
   float path=exp(-.091*pow(abs(p.x+6.-.27*p.y),2.));
   vec3 deep=mix(vec3(.019,.18,.204),vec3(.037,.317,.256),shallows);
   color=mix(deep,mirrored,.331+.476*grazing);
   color+=vec3(.246,.448,.443)*(.106*wave+.152*abs(ripple));
   color+=vec3(.831,.749,.436)*(.088+1.368*path)*glitter;
   color=mix(color,vec3(.166,.364,.383),.697*distanceFog);
 }else if(sunset>.5){
   float distanceFog=smoothstep(12.,32.,radial);
   float grazing=pow(1.-clamp(eye.y/range,0.,1.),2.);
   vec3 deep=mix(vec3(.006,.051,.058),vec3(.031,.07,.102),distanceFog);
   vec3 m=mirrored;
   vec2 off=vec2(.0027,.0061)*(1.+.169*wave);
   m=mix(m,.5*(texture2D(reflection,clamp(coord+off,.001,.999)).rgb+
       texture2D(reflection,clamp(coord-off,.001,.999)).rgb),.29+.36*distanceFog);
   float streak=noise(p*vec2(5.69,41.44)-time*.551);
   float glimmer=pow(max(.0,.656+wave*.679+.212*(streak-.5)),6.);
   float path=exp(-.076*pow(abs(p.x-2.19+.51*p.y),2.));
   color=mix(deep,m*vec3(1.097,.995,1.13),.383+grazing*.438);
   color+=vec3(.014,.059,.072)*(.361+wave)+vec3(.132,.377,.433)*abs(ripple)*.3;
   color+=vec3(.866,.391,.185)*(.009+.126*glimmer)*path;
   color=mix(color,vec3(.068,.108,.147),distanceFog*.846);
 }else if(twilight>.5){
    float centre=3.54-.29*p.y+.338*sin(.94*p.y+.46);
    float lead=(1.-smoothstep(1.04,1.41,abs(p.x-centre)))*(1.-smoothstep(7.1,8.61,abs(p.y)));
    vec2 flow=vec2((p.x-centre)*2.1,p.y*.934-time*.323);
    float froth=noise(flow*vec2(4.,1.761)+a*.237);
    float silt=noise(flow*vec2(9.741,5.642)+.3*froth);
    float horizon=smoothstep(10.,24.,radial);
    float waterline=pow(1.-max(.0,eye.y/range),3.);
    float daylight=smoothstep(-.07,.667,wave+a*.113);
    vec3 lake=mix(vec3(.008,.027,.048),vec3(.021,.054,.096),horizon);
    lake+=vec3(.021,.043,.067)*(wave+.085)*(.51+waterline);
    lake+=vec3(.08,.18,.24)*pow(daylight,3.)*.117;
    vec3 sheet=mirrored*vec3(.94,1.,1.076);
    lake=mix(lake,sheet,(.316+.29*waterline)*(1.-horizon*.792));
    vec3 river=vec3(.012,.061,.107)*(.462+.557*froth+.219*silt);
    river+=vec3(.168,.46,.611)*smoothstep(.69,.994,.618*froth+.52*silt)*.382;
    river+=sheet*(.259+.353*waterline);
    float streak=noise(flow*vec2(12.,13.)-.673*time);
    float lacy=pow(max(.0,.412*froth+.63*silt+.43*streak-.323),5.);
    river+=vec3(.361,.66,.816)*lacy*(.419+.52*smoothstep(.37,.8,abs(flow.x*.5)));
    color=mix(lake,river,lead);
    color+=vec3(.143,.363,.492)*abs(ripple)*.221;
    color+=vec3(.029,.237,.193)*polar*(.54+.444*cos(3.625*flow.y+3.*p.x))*max(.16,lead);
    color=mix(color,vec3(.023,.063,.11),horizon*.914);
 }else{
   vec3 base=vec3(.007,.018,.016)+vec3(.021,.044,.029)*swell;
   float edge=length(p/vec2(5.3,3.55))-.985;
   base*=.42+.58*smoothstep(-.1,.46,edge);
   float fresnel=.275+.54*pow(1.-clamp(eye.y/range,0.,1.),2.);
   color=mix(base,mirrored*vec3(.84,.95,.91),fresnel);
   color*=1.-.65*smoothstep(4.5,13.,length(p));
   color*=1.-.36*min(abs(wave),.7);
   float sunlight=exp(-.06*pow(abs(p.x+p.y*.52+6.3),2.));
   float sparkle=smoothstep(.36,.89,wave+.17*cos(a*17.+p.x*6.));
   color+=vec3(1.,.86,.53)*sunlight*(.008+sparkle*.133)*(1.-smoothstep(8.,19.,length(p)));
   color+=vec3(.15,.35,.48)*max(0.,ripple*.45);
   color+=pow(max(0.,wave+.03),7.)*vec3(.042,.076,.094);

   float glint = sin(wave*6.+radial*9.-time*1.6);
   color+=vec3(.044,.092,.112)*smoothstep(.86,.99,glint)*(.19+a*.4)*exp(-abs(radial-5.));
   float strip=abs(edge+.013*wave);
   color+=.18*vec3(.35,.6,.65)*(1.-smoothstep(.0,.009,strip))*max(0.,sin(time+24.*strip)+wave);
   if(autumn>.5){
     float horizon=smoothstep(7.,34.,radial);
     // Preserve the hull and reflected canopy near the quay. The far shore
     // spreads out in the rougher water across the open lake.
     float bay=smoothstep(6.72,13.54,radial);
     vec2 blur=vec2(.0045,.0078)*bay;
     vec3 reflectionBlur=texture2D(reflection,clamp(coord+blur,.001,.999)).rgb+
                         texture2D(reflection,clamp(coord-blur,.001,.999)).rgb+
                         texture2D(reflection,clamp(coord+vec2(-blur.x,blur.y),.001,.999)).rgb+
                         texture2D(reflection,clamp(coord+vec2(blur.x,-blur.y),.001,.999)).rgb;
     mirrored=mix(mirrored,.25*reflectionBlur,bay*.786);
     vec3 deep=mix(vec3(.004,.016,.017),vec3(.008,.021,.022),horizon);
     float flakes=noise(p*vec2(17.,63.)+time*.37);
     float dawn=exp(-.021*pow(abs(p.x+.516*p.y+6.01),2.));
     float facing=pow(1.-clamp(eye.y/range,0.,1.),3.);
     float shore=smoothstep(-.014,.338,edge);
     vec3 sky=mix(vec3(.009,.028,.031),vec3(.04,.079,.093),.46+wave*.29);
     vec3 reflectionColor=mix(mirrored*vec3(.871,.942,.978),sky,.036+.435*bay+.188*horizon);
     color=mix(deep,reflectionColor,.376+.364*facing)*(.616+.384*shore);
     color+=vec3(.116,.183,.181)*(.042+.134*facing)*(wave+.18*ripple+.32);
     color+=vec3(.211,.173,.104)*dawn*(.024+pow(max(0.,wave+.24*flakes),4.)*1.21);
     color+=vec3(.237,.437,.46)*(.132*abs(ripple)+foam*.179*flakes);
     color=mix(color,vec3(.009,.026,.028),.622*horizon);
     color+=vec3(.011,.021,.021)*smoothstep(7.,19.,radial)*smoothstep(.33,.87,noise(p*vec2(.062,.21)+vec2(time*.013,0.)));
     color=mix(color,vec3(.014,.028,.029),smoothstep(16.,23.,radial));
   }
   for(int i=0;i<3;i++){
    vec2 delta=p-vec2(clues[i],3.29);
    float across=dot(delta,sideways)+wave*.305;
    float along=dot(delta,d);
    float lengthScale=clamp(.084*range,1.19,2.24);
    float lobe=exp(-across*across*14.)*smoothstep(.12,.7,along)*(1.-smoothstep(.64,1.4,along/lengthScale));
    float jitter=noise(vec2(dot(p,sideways)*4.,dot(p,d)*29.+time*1.4)+swell);
    color+=vec3(2.55,.98,.213)*lobe*(.068+smoothstep(.41,.85,jitter))*
       (.72+.28*cos(dot(p,d)*101.+time*3.+b*2.));
   }
   float veil=noise(vec2(p.x*.11+time*.016,p.y*.27));
   color=mix(color,vec3(.0097,.0242,.0232),smoothstep(7.,38.,length(p))*(1.-autumn));
   color+=vec3(.011,.018,.016)*(1.-autumn)*veil*veil*smoothstep(9.,18.,radial)*(1.-smoothstep(24.,48.,radial));
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}
`

export function lake(scene: T.Scene, renderer: T.WebGLRenderer, software = false) {
  const animated = () => animatedWater.value !== 0
  const horizon = new T.Group()
  scene.add(horizon)
  mountains(horizon)
  const buffer = new T.WebGLRenderTarget(640, 400)
  const mirror = new T.PerspectiveCamera()
  const matrix = new T.Matrix4()
  const impacts = Array.from({ length: 6 }, () => v(0, 0, -90))
  let next = 0
  const waterline = new T.Plane(),
    clip = new T.Vector4(),
    corner = new T.Vector4()
  const field = new WaveField()
  const splashes = Array.from({ length: disturbances }, () => new T.Vector4())
  const base = new T.PlaneGeometry(168, 168)
  const samples = software ? 96 : 296
  const grid = new T.PlaneGeometry(168, 168, samples, samples)
  const verts = grid.getAttribute('position')
  const spacing = (x: number) => {
    const u = x / 84
    return 12 * u + 72 * u ** 7
  }
  for (let i = 0; i < verts.count; i++) verts.setXY(i, spacing(verts.getX(i)), spacing(verts.getY(i)))
  const surface = new T.Mesh(
    base,
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        displace: { value: false },
        autumn,
        twilight,
        sunset,
        morning,
        animatedWater,
        ...grading,
        afternoon,
        polar: polarLight,
        hullSpace: { value: new T.Matrix4() },
        sections: { value: Array.from({ length: maxSections }, () => new T.Vector4()) },
        vessel: { value: new T.Vector2() },
        splashes: { value: splashes },
        reflection: { value: buffer.texture },
        viewMirror: { value: matrix },
        impacts: { value: impacts },
        clues: { value: new T.Vector3().setScalar(1000) },
      },
      vertexShader: `uniform mat4 viewMirror;
   uniform float time;
   uniform bool displace;
   uniform vec4 splashes[8];
   ${waveSource()}
   varying vec4 projection; varying vec3 world;
   void main(){
     vec4 coord=modelMatrix*vec4(position,1.);
     if(displace){
       coord.y+=swellAt(coord.xz,time);
       for(int i=0;i<8;i++){
         float age=time-splashes[i].z;
         float dist=length(coord.xz-splashes[i].xy);
         float off=dist-${rippleSpeed}*age;
         if(age<2.5)coord.y+=.014*splashes[i].w*cos(off*15.)*exp(-off*off*5.)*decay(age);
       }
     }
     world=coord.xyz;
     projection=viewMirror*coord;
     gl_Position=projectionMatrix*viewMatrix*coord;
   }`,
      fragmentShader: waves,
    }),
  )
  // Ray queries use the analytic height at the cursor instead of
  // intersecting every triangle of the displacement grid.
  surface.raycast = (ray, hits) => {
    const d = ray.ray.direction
    if (d.y >= -0.0001) return
    const point = v()
    let depth = (surface.position.y - ray.ray.origin.y) / d.y
    ray.ray.at(depth, point)
    if (animated()) {
      depth = (field.height(point.x, point.z) - ray.ray.origin.y) / d.y
      ray.ray.at(depth, point)
      if (field.hull?.contains(point)) return
    }
    if (depth >= ray.near && depth <= ray.far && Math.abs(point.x) < 84 && Math.abs(point.z) < 84)
      hits.push({ distance: depth, point, object: surface })
  }
  surface.name = 'Lake'
  surface.rotation.x = -Math.PI / 2
  scene.add(surface)
  return {
    horizon,
    field,
    dispose() {
      buffer.dispose()
      base.dispose()
      grid.dispose()
    },
    ripple(x: number, z: number, time: number) {
      if (animated()) field.strike(x, z)
      impacts[next]!.set(x, z, time)
      next = (next + 1) % impacts.length
    },
    setReflections(anchors?: [number, number, number]) {
      for (const impact of impacts) impact.z = -90
      const uniform = surface.material.uniforms.clues!.value as T.Vector3
      if (anchors) uniform.fromArray(anchors)
      else uniform.setScalar(1000)
    },
    draw(
      camera: T.PerspectiveCamera,
      target: T.Vector3,
      time: number,
      reflect: boolean,
      miniature: boolean,
      submerged = false,
    ) {
      surface.visible = !submerged
      // An underwater world supplies its own seabed and overhead surface.
      if (submerged) {
        renderer.render(scene, camera)
        return
      }
      // The book uses height above sea level to cut out each island.
      // Keep its water flat so crests cannot show through the paper.
      // Reflections and surface shading still move inside the shoreline.
      const displace = animated() && !miniature
      const level = animated() ? field.level : 0
      surface.position.y = seaLevel.value = level
      surface.geometry = displace ? grid : base
      surface.material.uniforms.time!.value = animated() ? field.time : time
      const hull = field.hull
      const u = surface.material.uniforms
      u.displace!.value = displace
      u.vessel!.value.set(hull?.halfLength ?? 0, hull?.segments ?? 0)
      if (hull) {
        u.hullSpace!.value.copy(hull.toLocal)
        u.sections!.value = hull.sections
      }
      if (animated()) field.events.forEach((e, i) => splashes[i]!.set(e.x, e.z, e.at, e.gain))
      if (reflect) {
        const w = Math.min(
          software ? 386 : autumn.value ? 1536 : 1024,
          Math.ceil(renderer.domElement.width * (autumn.value ? 0.772 : 0.55)),
        )
        buffer.setSize(w, Math.ceil(w / camera.aspect))
        mirror.copy(camera)
        mirror.position.y = 2 * level - mirror.position.y
        mirror.lookAt(target.x, 2 * level - target.y, target.z)
        mirror.updateMatrixWorld()
        // Move the reflection camera's near plane onto the waterline. Pilings
        // and the underside of the hull must never appear in the reflection.
        if (animated()) {
          waterline.normal.set(0, 1, 0)
          waterline.constant = 0.029 - level
          waterline.applyMatrix4(mirror.matrixWorldInverse)
          clip.set(...waterline.normal.toArray(), waterline.constant)
          const proj = mirror.projectionMatrix
          corner
            .set(Math.sign(clip.x), Math.sign(clip.y), 1, 1)
            .applyMatrix4(mirror.projectionMatrixInverse)
          const f = clip.dot(corner)
          if (Math.abs(f) > 0.0001) {
            clip.multiplyScalar(2 / f)
            const m = proj.elements
            m[2] = clip.x
            m[6] = clip.y
            m[10] = clip.z + 1
            m[14] = clip.w
            mirror.projectionMatrixInverse.copy(proj).invert()
          }
        }
        matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
        surface.visible = false
        const destination = renderer.getRenderTarget(),
          { height } = picture
        renderer.setRenderTarget(buffer)
        picture.height = buffer.height
        renderer.render(scene, mirror)
        picture.height = height
        renderer.setRenderTarget(destination)
        surface.visible = true
      }
      renderer.render(scene, camera)
    },
  }
}

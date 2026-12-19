import * as T from 'three'
import { cos, sin, sequence, v, tau, posts, pattern } from './craft'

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

function mountains(scene: T.Scene) {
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
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false, toneMapped: false }),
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
uniform float time;
uniform vec3 impacts[6];
uniform vec3 clues;
varying vec4 projection;
varying vec3 world;
${noise}
void main(){
 vec2 p=world.xz;
 vec3 eye=cameraPosition-world;
 float range=length(eye);
 vec2 d=normalize(eye.xz);
 vec2 sideways=vec2(d.y,-d.x);
 float a=noise(p*vec2(3.,9.)+vec2(time*.6,time*.82));
 float b=noise(p*vec2(11.,20.)-time*.89);
 float swell=sin(2.*p.x+1.64*p.y+time*1.27)*.3+noise(p*1.42-time*.49);
 float wave=(a-.5)+.43*(b-.5)+.61*(swell-.5);
 float ripple=0.;
 for(int i=0;i<6;i++){
  float age=time-impacts[i].z;
  float dist=length(p-impacts[i].xy);
  float off=dist-1.72*age;
  ripple+=cos(off*22.)*exp(-off*off*5.)*max(0.,1.-age*.39);
 }
 vec2 coord=projection.xy/projection.w*.5+.5;
 coord+=vec2(.005*(a-.5)+.004*ripple,.02*wave+.024*ripple)*min(1.45,16./range);
 vec3 mirrored=texture2D(reflection,clamp(coord,.001,.999)).rgb;
 vec3 base=vec3(.007,.018,.016)+vec3(.021,.044,.029)*swell;
 float edge=length(p/vec2(5.3,3.55))-.985;
 base*=.42+.58*smoothstep(-.1,.46,edge);
 float fresnel=.275+.54*pow(1.-clamp(eye.y/range,0.,1.),2.);
 vec3 color=mix(base,mirrored*vec3(.84,.95,.91),fresnel);
 color*=1.-.65*smoothstep(4.5,13.,length(p));
 color*=1.-.36*min(abs(wave),.7);
 float sunlight=exp(-.06*pow(abs(p.x+p.y*.52+6.3),2.));
 float sparkle=smoothstep(.36,.89,wave+.17*cos(a*17.+p.x*6.));
 color+=vec3(1.,.86,.53)*sunlight*(.008+sparkle*.133)*(1.-smoothstep(8.,19.,length(p)));
 color+=vec3(.15,.35,.48)*max(0.,ripple*.45);
 color+=pow(max(0.,wave+.03),7.)*vec3(.042,.076,.094);
 float radial=length(p);
 float glint = sin(wave*6.+radial*9.-time*1.6);
 color+=vec3(.044,.092,.112)*smoothstep(.86,.99,glint)*(.19+a*.4)*exp(-abs(radial-5.));
 float strip=abs(edge+.013*wave);
 color+=.18*vec3(.35,.6,.65)*(1.-smoothstep(.0,.009,strip))*max(0.,sin(time+24.*strip)+wave);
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
 color=mix(color,vec3(.0097,.0242,.0232),smoothstep(7.,38.,length(p)));
 color+=vec3(.011,.018,.016)*veil*veil*smoothstep(9.,18.,radial)*(1.-smoothstep(24.,48.,radial));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}
`

export function lake(scene: T.Scene, renderer: T.WebGLRenderer) {
  mountains(scene)
  const buffer = new T.WebGLRenderTarget(640, 400)
  const mirror = new T.PerspectiveCamera()
  const matrix = new T.Matrix4()
  const impacts = Array.from({ length: 6 }, () => v(0, 0, -90))
  let next = 0
  const surface = new T.Mesh(
    new T.PlaneGeometry(168, 168),
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        reflection: { value: buffer.texture },
        viewMirror: { value: matrix },
        impacts: { value: impacts },
        clues: { value: new T.Vector3().fromArray(posts.filter((_, i) => pattern[i])) },
      },
      vertexShader: `uniform mat4 viewMirror;
   varying vec4 projection; varying vec3 world;
   void main(){
     vec4 coord=modelMatrix*vec4(position,1.);
     world=coord.xyz;
     projection=viewMirror*coord;
     gl_Position=projectionMatrix*viewMatrix*coord;
   }`,
      fragmentShader: waves,
    }),
  )
  surface.name = 'Lake'
  surface.rotation.x = -Math.PI / 2
  scene.add(surface)
  return {
    surface,
    ripple(x: number, z: number, time: number) {
      impacts[next]!.set(x, z, time)
      next = (next + 1) % impacts.length
    },
    title(on: boolean) {
      for (const impact of impacts) impact.z = -90
      const uniform = surface.material.uniforms.clues!.value as T.Vector3
      if (on) uniform.set(1000, 1000, 1000)
      else uniform.fromArray(posts.filter((_, i) => pattern[i]))
    },
    draw(camera: T.PerspectiveCamera, target: T.Vector3, time: number, reflect: boolean) {
      surface.material.uniforms.time!.value = time
      if (reflect) {
        const w = Math.min(1024, Math.ceil(renderer.domElement.width * 0.55))
        buffer.setSize(w, Math.ceil(w / camera.aspect))
        mirror.copy(camera)
        mirror.position.y *= -1
        mirror.lookAt(target.x, -target.y, target.z)
        mirror.updateMatrixWorld()
        matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
        surface.visible = false
        const destination = renderer.getRenderTarget()
        renderer.setRenderTarget(buffer)
        renderer.render(scene, mirror)
        renderer.setRenderTarget(destination)
        surface.visible = true
      }
      renderer.render(scene, camera)
    },
  }
}

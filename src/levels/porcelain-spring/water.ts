import * as T from 'three'
import { action, sequence, sin, cos, tau, panel } from '../../world/craft'
import { WaveField, waveSource, rippleSpeed } from '../../physics/waves'
import { noiseMap } from '../../world/materials'
import { g } from '../../world/motion'
import site from './layout.json' with { type: 'json' }
import { drop, flight, falls, type Fall } from './hydraulics.ts'
const cells = { value: noiseMap }

const tint = `
 uniform sampler2D cells;
 uniform float time;
 float ripples(vec2 p){
  vec3 c=texture2D(cells,p*.256).rgb;
  vec3 n=texture2D(cells,p*.816+.037*c.rg).rgb;
  return .46*c.r+.347*n.r+.193*n.g;
 }
`

function pool(root: T.Group, index: number, field: WaveField) {
  const { center, rx, rz } = site.baths[index]!
  const w = rx * 2.035,
    d = rz * 2.035
  const hit = falls.find((f) => f.target === index)
  const at = hit ? drop(hit, flight(hit)).point : new T.Vector3(7.92, 1.659, 1.372)
  const impacts = field.events.map(() => new T.Vector4())
  const a = new T.PlaneGeometry(w, d, 72, 44)
  a.rotateX(-Math.PI * 0.5)
  const mat = new T.ShaderMaterial({
    uniforms: {
      cells,
      center: { value: new T.Vector3().fromArray(center) },
      radii: { value: new T.Vector2(rx, rz) },
      source: { value: new T.Vector2(at.x, at.z) },
      time: { value: 0 },
      impacts: { value: impacts },
    },
    vertexShader: `varying vec3 p;varying float wave;
  uniform float time;
  uniform vec4 impacts[8];
  ${waveSource()}
  void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    float h=swellAt(p.xz,time);
    wave=0.;
    for(int i=0;i<8;i++){
      float age=time-impacts[i].z;
      if(age>=0.&&age<2.5){
        float off=length(p.xz-impacts[i].xy)-${rippleSpeed}*age;
        wave+=cos(15.*off)*impacts[i].w*exp(-5.*off*off)*decay(age);
      }
    }
    p.y+=.516*(h+.014*wave);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
    fragmentShader: `varying vec3 p;varying float wave;
  uniform vec3 center;
  uniform vec2 radii,source;
  ${tint}
  void main(){
    vec2 q=(p.xz-center.xz)/radii;
    float r=length(q);
    if(r>1.008)discard;
    vec3 eye=normalize(cameraPosition-p);
    float fres=pow(1.-max(0.,eye.y),3.);
    float nearSource=length(p.xz-source);
    float u=sin(23.*nearSource-11.1*time)*exp(-2.*nearSource);
    vec2 wind=vec2(.072,.028)*time;
    float a=ripples(p.xz-wind),b=ripples(-p.zx+wind.yx);
    vec2 wobble=vec2(a,b)-.5+.093*wave+.084*u;
    vec3 ice=texture2D(cells,p.xz*vec2(.82,1.31)+wobble*.24+wind*.5).rgb;
    float lace=pow(max(0.,1.-1.92*abs(ice.r-.465)),13.);
    float lace2=pow(max(0.,1.-1.92*abs(ice.g-.541)),11.);
    float shallow=smoothstep(.17,1.,r+.078*(a-.5));
    float current=smoothstep(.281,.663,wobble.x*.261+.57*b+.36*a);
    vec3 col=mix(vec3(.019,.237,.261),vec3(.101,.551,.426),shallow);
    col+=vec3(.044,.139,.103)*(.31*lace+.46*lace2+current);
    col*=1.-.62*smoothstep(.844,.999,r+.042*(b-.5));
    vec2 reflectAt=p.xz-eye.xz*.34/max(.126,eye.y)+wobble*1.096;
    vec3 sky=mix(vec3(.024,.13,.128),vec3(.639,.947,1.),smoothstep(.211,.618,ripples(reflectAt*.27+wind*.162)));
    sky=mix(sky,vec3(.11,.184,.122),smoothstep(.55,1.,length((reflectAt-center.xz)/radii)));
    col=mix(col,sky,.193+.49*fres);
    ${
      index === 0
        ? site.family
            .map(
              ({ at, size }) => `
    {
     vec2 disp=p.xz-vec2(${at[0]},${at[2]});
     float r0=length(disp*vec2(1.,.79));
     float dist=r0-${size}*.684;
     float ring=(.5+.5*cos(37.*dist-4.*time+12.*a))*exp(-6.651*abs(dist));
     col*=1.-.63*exp(-3.77*abs(dist));
     col+=vec3(.132,.197,.171)*ring;
     float refl=length((p.xz-vec2(${at[0]},${at[2]})-.61*eye.xz+wobble*1.031)*vec2(1.,.578));
     col=mix(col,vec3(.29,.163,.09),(.18+.63*fres)*(1.-smoothstep(.16,${size}*.87,refl)));
    }
    `,
            )
            .join('')
        : ''
    }
    vec3 n=normalize(vec3(wobble.x*.462,1.,wobble.y*.426));
    vec3 l=normalize(vec3(-.757,.962,-.389));
    float glint=pow(max(0.,dot(reflect(-eye,n),l)),88.);
    float crest=pow(max(0.,b*.719+ice.r*.671-.138+.1*wave),10.);
    col+=vec3(.98,.917,.616)*(.87*glint+.36*crest+.149*abs(wave));
    float foam=1.-smoothstep(.064,.863,nearSource+(.5-ice.r)*.581);
    col=mix(col,vec3(.738,.984,.908),foam*(.49+.496*ice.g)+.29*abs(u));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`,
  })
  const mesh = action(new T.Mesh(a, mat), 'pool-' + index, 'Warm spring')
  mesh.name = 'Mineral pool ' + index
  mesh.position.fromArray(center)
  // A geometric ellipse also clips ray tests and the editable still.
  const tri = a.index!,
    p = a.attributes.position!,
    indices: number[] = []
  for (let i = 0; i < tri.count; i += 3) {
    const v = tri.getX(i)
    if (Math.hypot(p.getX(v) / rx, p.getZ(v) / rz) < 1.054)
      indices.push(v, tri.getX(i + 1), tri.getX(i + 2))
  }
  a.setIndex(indices)
  root.add(mesh)
  return () => {
    mat.uniforms.time!.value = field.time
    field.events.forEach(({ x, z, at, gain }, i) => impacts[i]!.set(x, z, at, gain))
  }
}

export function stream(f: Fall) {
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const n = 35,
    k = 24
  const end = flight(f) + 0.028
  for (let j = 0; j <= n; j++) {
    const t = ((end + (f.round ? 0.173 : 0.25)) * j) / n - (f.round ? 0.173 : 0.25)
    const { point, vertical, across, width, depth } = drop(f, t)
    for (let i = 0; i <= k; i++) {
      const a = (tau * i) / k
      const u = f.round ? cos(a) : Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), 0.694)
      const v = f.round ? sin(a) : Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), 0.429)
      const r = 1 + 0.068 * sin((i % k) * 2.416 + t * 3.1) + 0.046 * sin((i % k) * 4.5 - t * 1.906)
      positions.push(
        ...point
          .clone()
          .addScaledVector(across, 0.5 * width * u * r)
          .addScaledVector(vertical, 0.5 * depth * v * r - (f.round ? 0 : 0.042))
          .toArray(),
      )
      uv.push(f.round ? i / k : u, t)
      if (i && j) {
        const e = j * (k + 1) + i
        indices.push(e - k - 2, e - 1, e, e, e - k - 1, e - k - 2)
      }
    }
  }
  const m = new T.ShaderMaterial({
    uniforms: { cells, time: { value: 0 }, end: { value: end } },
    side: T.DoubleSide,
    vertexShader: `varying vec3 p,n;varying vec2 stream;
   uniform float time;
   void main(){
    stream=uv;
    n=normal;
    p=position;
    float j=sin(uv.x*18.849556+uv.y*43.-time*43.)+.42*sin(uv.x*87.964594-time*27.+uv.y*27.);
    p+=normal*(.009*j*smoothstep(-.1,.4,uv.y));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `varying vec3 p,n;varying vec2 stream;
   uniform float end;
   ${tint}
   void main(){
     float sn=stream.y-time;
     vec2 q=vec2(stream.x,sn);
     vec3 a=texture2D(cells,q*vec2(1.609,.82)).rgb;
     vec3 b=texture2D(cells,q*vec2(4.622,1.324)+.059*a.rg).rgb;
     float stripe=.477*a.g+.283*b.r+.24*b.g;
     vec3 v=normalize(cameraPosition-p);
     float edge=1.-abs(dot(v,normalize(n)));
     float broken=smoothstep(.346,.839,stripe+.11*edge+.126*stream.y/end);
     vec3 color=mix(vec3(.018,.191,.243),vec3(.687,1.106,1.099),broken);
     color+=vec3(1.31,1.151,.98)*(.174*edge*edge+ .118*pow(stripe+.326,8.));
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`,
  })
  const mesh = new T.Mesh(panel(positions, indices, uv), m)
  mesh.name = 'Waterfall'
  return mesh
}

export function springs(root: T.Group, fields: WaveField[]) {
  const pools = fields.map((field, i) => pool(root, i, field))
  const streams = falls.map((f, i) => {
    const s = action(stream(f), i === 0 ? 'pour' : 'cascade', 'Mineral cascade')
    root.add(s)
    return s
  })
  // A droplet follows the same gravity as the parent stream. Its lifetime
  // ends on the receiving plane so it never reappears below the water.
  const rand = sequence(92721)
  const list = falls.flatMap((f) => {
    const hit = drop(f, flight(f))
    return Array.from({ length: Math.round(51 + f.width * 41) }, () => {
      const a = tau * rand(),
        v = 0.416 + 1.967 * rand(),
        speed = 0.171 + rand() * 1.119
      return {
        point: hit.point.clone().addScaledVector(hit.across, (rand() - 0.5) * hit.width),
        v,
        x: cos(a) * speed,
        z: sin(a) * speed,
        phase: rand(),
        size: 0.007 + rand() * 0.026,
      }
    })
  })
  const bubbles = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      color: 0xe9ffff,
      transparent: true,
      opacity: 0.717,
      depthWrite: false,
    }),
    list.length,
  )
  bubbles.name = 'Water spray'
  bubbles.frustumCulled = false
  bubbles.raycast = () => {}
  const dummy = new T.Object3D()
  root.add(bubbles)
  return (t: number) => {
    for (const pool of pools) pool()
    streams.forEach((s) => (s.material.uniforms.time!.value = t))
    list.forEach(({ point, x, z, v, size, phase }, i) => {
      const span = (2 * v) / g
      const u = (t + phase * span) % span
      dummy.position.copy(point)
      dummy.position.x += u * x
      dummy.position.z += u * z
      dummy.position.y += u * (v - 0.5 * g * u)
      dummy.scale.set(size, size * 1.31, size)
      dummy.updateMatrix()
      bubbles.setMatrixAt(i, dummy.matrix)
    })
    bubbles.instanceMatrix.needsUpdate = true
  }
}

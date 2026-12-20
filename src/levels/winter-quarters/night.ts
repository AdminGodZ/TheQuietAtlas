import * as T from 'three'
import { cos, sin, tau, sequence } from '../../world/craft'
import { skyTime, noiseMap, polarLight } from '../../world/materials'

// The shore, sky and aurora all live in island space, including the mirror
// camera. A low angle reveals the ribbon over the tops of the trees.
export function fjord(parent: T.Group) {
  const root = new T.Group()
  root.name = 'The northern sound'
  parent.add(root)
  const rand = sequence(5221)
  const weather = { clock: skyTime, clouds: { value: noiseMap }, arc: polarLight }
  const world = `varying vec3 site;
 void main(){
    site=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
 }`
  const noise = `
 varying vec3 site;
 uniform float arc,clock;
 uniform sampler2D clouds;
 const float tau=6.28318530718;
 float angle(vec3 p){return atan(p.x,-p.z)/tau;}
 float hash(vec2 x){
   vec3 p=fract(x.xyx*vec3(.1031,.103,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 vec3 polar(vec3 p){
    float u=angle(p);
    float w=sin(u*tau*4.+clock*.084)*.047+.021*cos(u*tau*9.-clock*.052);
    float fold=texture2D(clouds,vec2(u*4.+clock*.003,.286+w)).r;
    float v=p.y/length(p)-(w+fold*.121+.068);
    float vertical=texture2D(clouds,vec2(9.*u+.28*w+fold*.032,clock*.016+.41)).a;
    float detail=texture2D(clouds,vec2(119.*u+.079*fold+clock*.011,.19)).g;
    float band=smoothstep(-.009,.024,v)*exp(-max(0.,v)*8.3);
    float glow=band*(.148+1.294*vertical*vertical)*(.728+.694*detail);
    float veil=.22+.78*pow(.5+.5*sin(3.*tau*u-.4+clock*.12),2.);
    return glow*mix(vec3(.029,.519,.42),vec3(.25,.104,.466),smoothstep(.036,.26,v))*(.139+arc*1.24)*veil;
 }
 `
  const sky = new T.Mesh(
    new T.SphereGeometry(50, 96, 56),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: weather,
      vertexShader: world,
      fragmentShader:
        noise +
        `
   void main(){
     vec3 dir=normalize(site);
     float u=angle(dir),h=dir.y;
     float n=texture2D(clouds,vec2(u*3.+clock*.0015,h*.873)).r;
     float fine=texture2D(clouds,vec2(7.*u-clock*.002,h*3.1+.46*n)).a;
     float damp=smoothstep(.276,.82,.664*n+.416*fine);
     vec3 col=mix(vec3(.026,.074,.113),vec3(.003,.009,.036),smoothstep(.004,.58,h));
     col+=vec3(.032,.057,.084)*damp;
     float moon=distance(dir,normalize(vec3(.157,.202,-.959)));
     col+=vec3(.126,.206,.288)*exp(-5.47*moon)*(.714+.46*fine);
     col+=vec3(.784,1.22,1.74)*(1.-smoothstep(.027,.028,moon))*(1.-damp*.716);
     vec2 id=vec2(428.,84.)*vec2(u,h);
     float seed=hash(floor(id));
     float point=length(fract(id)-vec2(.181+.636*seed,.132+.743*hash(floor(id)+.327)));
     float scintillation=.78+.22*sin(61.*seed+clock*1.1);
     col+=vec3(.696,.91,1.51)*scintillation*(1.-smoothstep(.016,.113,point))*step(.926,seed)*(1.-damp*.856);
     col+=polar(site)*(1.-damp*.56);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`,
    }),
  )
  root.add(sky)
  for (let k = 0; k < 3; k++) {
    const vertices: number[] = [],
      lighting: number[] = []
    const len = 1536,
      r = 30.54 + 7.155 * k
    const add = (u: number, y: number, d: number, h: number) => {
      vertices.push(d * sin(u), y, d * cos(u))
      lighting.push(h)
    }
    function crest(t: number) {
      return (
        2.138 +
        2.084 * k +
        1.679 * sin(5 * t + 0.86 * k) +
        0.843 * sin(9 * t + k * 2.86) +
        0.583 * cos(17 * t + 4.734 * k) +
        0.243 * sin(61 * t) +
        0.116 * cos(131 * t)
      )
    }
    for (let j = 0; j < len; j++) {
      const t = (j * tau) / len,
        end = ((j + 1) * tau) / len,
        a = crest(t),
        b = crest(end)
      const shade = 0.693 + 0.217 * sin(41 * t) + 0.183 * sin(97 * t)
      add(t, -0.47, r - 0.84, 0.22)
      add(t, a, r, shade)
      add(end, b, r, shade * 0.972)
      add(t, -0.47, r - 0.84, 0.22)
      add(end, b, r, shade * 0.972)
      add(end, -0.47, r - 0.84, 0.235)
      if (k > 1 || rand() > 0.683) continue
      const h = 0.285 + rand() ** 2 * 2.367,
        w = h / (5.841 * r)
      for (let tier = 0; tier < 4; tier++) {
        const s = tier * 0.2
        add(t, a + h * (s + 0.459), r - 0.048, 0.94)
        add(t - w * (1 - s), a + h * (s - 0.192), r - 0.114, 0.453)
        add(t + w * (1 - s), a + h * (s - 0.183), r - 0.112, 0.31)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('tint', new T.Float32BufferAttribute(lighting, 1))
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { ...weather, layer: { value: k } },
      vertexShader:
        'attribute float tint;varying float hue;\n' +
        world.replace('void main(){', 'void main(){ hue=tint;'),
      fragmentShader:
        noise +
        `uniform float layer;varying float hue;
       void main(){
         if(dot(site.xz,cameraPosition.xz-site.xz)>0.)discard;
         vec2 p=vec2(9.*angle(site),.057*site.y);
         float n=texture2D(clouds,p*vec2(1.,1.5)).r;
         float w=texture2D(clouds,p*vec2(.636,1.188)+clock*.004).r;
         float fog=(1.-smoothstep(.041,5.1+1.79*layer,site.y+3.*w-1.567))*.69+.215*w+.083*layer;
         vec3 stone=mix(vec3(.003,.011,.023),vec3(.027,.056,.105),layer*.41);
         stone*=hue*(.734+.829*n);
         vec3 col=mix(stone,vec3(.029,.076,.124),min(1.,fog));
         col+=vec3(.093,.161,.203)*exp(-11.*distance(normalize(site),normalize(vec3(.157,.202,-.959))))*w;
         col+=.198*polar(site)*layer;
         gl_FragColor=vec4(col,1.);
         #include <colorspace_fragment>
       }`,
    })
    root.add(new T.Mesh(geo, mat))
  }
  root.traverse((n) => (n.raycast = () => {}))
}

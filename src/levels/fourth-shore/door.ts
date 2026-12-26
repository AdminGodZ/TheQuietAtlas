import * as T from 'three'
import type { Models } from '../../world/models'
import { noiseMap, skyTime } from '../../world/materials'
import { skinOf } from '../../world/pelt'
import { door as site } from './finale'

// A round door that stands in the void. Behind it lies the evening the whole
// journey began with: the same last light over the sound, the same ranges of
// islands, the same stars, and the lamps of the observatory.
const evening = `
uniform sampler2D cloud;uniform float time,ajar,inside;uniform mat3 turned;
varying vec3 spot,abroad;
vec3 sky(float t,float h){
  vec2 p=vec2(t/6.2831853,h);
  vec2 flow=p*vec2(8.,.039);
  vec3 n=texture2D(cloud,flow+vec2(.0008*time,0.)).rgb;
  float cirrus=texture2D(cloud,flow*vec2(2.,4.)+.17*n.rg).r;
  float wisps=.71*n.r+.29*cirrus;
  float dawn=.5+.5*cos(2.3*t);
  vec3 lastLight=mix(vec3(.037,.214,.32),vec3(.78,.33,.22),dawn);
  vec3 c=vec3(.010,.028,.10)+vec3(.03,.085,.15)*wisps;
  c+=lastLight*exp(-abs(h-2.6)*.22)*(.55+1.05*wisps);
  c+=vec3(.089,.031,.135)*smoothstep(.45,.89,wisps+.133*sin(7.*t+h*.27));
  c*=1.-.55*smoothstep(7.,22.,h);
  vec2 cell=p*vec2(420.,1.9);
  vec3 seed=texture2D(cloud,(floor(cell)+.5)/512.).rgb;
  vec2 delta=fract(cell)-.5+.67*(fract(seed.rg*23.)-.5);
  c+=vec3(.96,.89,.73)*exp(-dot(delta,delta)*120.)*smoothstep(.70,.95,seed.b)*1.5*smoothstep(3.,9.,h);
  for(int i=0;i<3;i++){
    float f=float(i),u=t+2.3*f;
    float rock=texture2D(cloud,vec2(p.x*21.,.23*f)).r;
    float top=3.6-1.15*f+.9*cos(9.*u)+.5*sin(23.*u)+.26*sin(47.*u)+1.4*(rock-.5);
    vec3 ridge=mix(vec3(.10,.115,.22),vec3(.012,.034,.075),.5*f);
    ridge+=lastLight*(.20-.08*f)*(.38+wisps);
    c=mix(c,ridge,smoothstep(0.,.12,top-h));
  }
  // The observatory on its rock, with a light in every window.
  vec2 o=vec2((t-.11)*34.,h);
  float rock=length(max(abs(o-vec2(0.,.1))-vec2(2.6,.35),0.))-.5;
  float house=max(abs(o.x+.2)-1.15,abs(o.y-1.5)-1.0);
  float dome=max(length((o-vec2(-.2,2.5))*vec2(1.,1.05))-1.2,2.45-o.y);
  float mast=max(abs(o.x-1.9)-.10,abs(o.y-1.5)-1.3);
  float body=min(min(rock,house),min(dome,mast));
  c=mix(vec3(.014,.026,.055),c,smoothstep(-.02,.06,body));
  float slit=max(abs(o.x+.35-(o.y-2.5)*.35)-.14,abs(o.y-3.05)-.5);
  c+=vec3(1.6,.95,.42)*(1.-smoothstep(0.,.10,slit));
  for(int i=0;i<3;i++){
    vec2 w=abs(o-vec2(-.95+.75*float(i),1.45))-vec2(.15,.26);
    c+=vec3(1.7,.86,.30)*(1.-smoothstep(0.,.09,max(w.x,w.y)));
  }
  c+=vec3(.9,.42,.14)*.34*exp(-.32*length(o-vec2(-.2,1.8)));
  c+=vec3(1.7,.9,.35)*exp(-9.*length(o-vec2(1.9,2.95)));
  return c;
}
void main(){
  vec3 d=turned*normalize(abroad-cameraPosition);
  // The sea fills the door from wherever somebody looks, and still lies far behind it.
  float t=spot.x*.42+atan(d.x,-d.z)*.5;
  float steep=d.y/max(.05,length(d.xz));
  float h=spot.y*8.5+2.1+(steep+.2)*9.;
  vec3 c;
  if(h>0.)c=sky(t,h);
  else{
    float far=1./(-h+.35);
    vec2 q=vec2(t*far*30.,far*22.);
    float a=texture2D(cloud,q*vec2(.07,.21)+vec2(.012,.05)*time).r-.5,b=texture2D(cloud,q*vec2(.16,.5)-vec2(.02,.07)*time).g-.5;
    float wave=(a+b)*min(1.,-h*.55);
    c=sky(t+.05*wave,-h*.9+2.2*abs(wave))*vec3(.62,.70,.80);
    c=mix(c,vec3(.010,.045,.075),.30);
    // Broken light runs from the lamps to the door.
    float path=exp(-pow(abs((t-.11)*34.+.6*wave*-h),2.)*(.10/(1.-h*.35)));
    c+=vec3(1.5,.72,.27)*path*pow(max(0.,.52+wave*1.6),3.)*.75;
  }
  // Whoever went through is still a small light on the water for a while.
  if(inside>=0.){
    float k=1.-exp(-inside*.55);
    vec2 at=vec2(-.03+.05*(1.-k)*sin(inside*1.3),mix(-6.4,-.5,k));
    vec2 o=vec2((t-at.x)*34.,h-at.y-mix(1.4,.25,k));
    float size=mix(.75,.16,k);
    c+=vec3(2.4,1.25,.50)*exp(-dot(o,o)/(size*size))+vec3(1.,.45,.16)*.5*exp(-length(o)/(size*2.6));
    vec2 m=o+vec2(0.,mix(2.2,.6,k));
    c+=vec3(1.3,.62,.22)*exp(-m.x*m.x/(size*size)-abs(m.y)/(size*3.))*(.5+.5*sin(h*6.-time*3.))*.6;
  }
  float r=length(spot.xy);
  // A skin of light lies in the door and shivers when somebody passes.
  float ring=inside<0.?0.:exp(-pow((r-inside*2.6)*3.2,2.))*exp(-inside*1.6);
  c+=vec3(1.,.72,.48)*(ring*1.4+(1.-ajar)*1.6+.55*smoothstep(.80,1.,r)*(.6+.4*sin(atan(spot.y,spot.x)*3.+time*.7)));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

export function gate(root: T.Object3D, piece: Models['piece']) {
  const body = new T.Group()
  body.name = 'Evening door'
  body.position.set(site.x, site.y, site.z)
  body.rotation.y = site.facing
  body.visible = false
  root.add(body)
  const uniforms = {
    cloud: { value: noiseMap },
    time: skyTime,
    ajar: { value: 0 },
    inside: { value: -1 },
    turned: { value: new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationY(-site.facing)) },
  }
  const pane = new T.Mesh(
    new T.CircleGeometry(1, 72),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec3 spot,abroad;
        void main(){
          spot=position;
          vec4 w=modelMatrix*vec4(position,1.);
          abroad=w.xyz;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: evening,
    }),
  )
  pane.name = 'Evening sea'
  pane.scale.setScalar(site.wide)
  body.add(pane)
  // The same ring as in every wall of the garden, only large enough to walk through.
  const ring = new T.Group()
  const shapes: T.BufferGeometry[] = [],
    stuffs: T.Material[] = []
  const model = piece('GateRing', new T.Group())
  model.updateMatrixWorld(true)
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const brass = o.material.name === 'Brass'
    const g = skinOf(o, model)
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: brass ? 0.85 : 0.1,
      roughness: brass ? 0.28 : 0.35,
      envMapIntensity: brass ? 1.6 : 1.1,
      emissive: brass ? 0x5a3010 : 0x000000,
    })
    shapes.push(g)
    stuffs.push(m)
    const mesh = new T.Mesh(g, m)
    mesh.castShadow = true
    ring.add(mesh)
  })
  ring.scale.setScalar(site.wide / 0.84)
  body.add(ring)
  body.traverse((o) => {
    o.raycast = () => {}
    o.frustumCulled = false
  })
  return {
    draw(ajar: number, inside: number) {
      body.visible = ajar > 0.002
      // It opens like an eye.
      body.scale.set(ajar, 0.3 + 0.7 * Math.sqrt(ajar), Math.max(0.05, ajar))
      uniforms.ajar.value = ajar
      uniforms.inside.value = inside
    },
    dispose() {
      pane.geometry.dispose()
      pane.material.dispose()
      for (const x of [...shapes, ...stuffs]) x.dispose()
    },
  }
}

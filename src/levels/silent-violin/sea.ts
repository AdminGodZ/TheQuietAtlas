import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { action } from '../../world/craft'

// The water that has found its way into the body. Something down there glows.
export function pool(parent: T.Object3D, y: number) {
  // Where a finger touched the water, and when. And how much of its light has
  // come back.
  const drop = { value: new T.Vector3(0, 0, -100) },
    awake = { value: 0 }
  const m = new T.ShaderMaterial({
    uniforms: { time: skyTime, grain: { value: noiseMap }, drop, awake },
    vertexShader: `varying vec3 site,abroad;
    void main(){
      site=position;
      vec4 w=modelMatrix*vec4(position,1.);abroad=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `varying vec3 site,abroad;uniform float time,awake;uniform vec3 drop;uniform sampler2D grain;
    void main(){
      vec3 eye=normalize(cameraPosition-abroad);
      vec2 p=site.xz;
      float since=time-drop.z,off=distance(p,drop.xy);
      float ring=since>0.&&since<5.?exp(-1.1*since-.35*off)*smoothstep(since*1.5+.1,since*1.5-.5,off)*sin(off*13.-since*19.):0.;
      vec2 a=texture2D(grain,p*.13+vec2(.011,.017)*time).rg-.5,b=texture2D(grain,p*.31-vec2(.013,.009)*time).gr-.5;
      vec2 drift=(a+b)*.16+(p-drop.xy)/max(.1,off)*ring*.2;
      // One looks past the surface, down to where the light comes from. It
      // moves against the edge of the hole, so the depth can be felt.
      vec2 deep=p-eye.xz/max(.4,eye.y)*2.6+drift;
      float well=0.;
      for(int i=0;i<4;i++){
        float side=i<2?-1.:1.;
        vec2 at=vec2(side*(i%2==0?1.5:2.0),i%2==0?-.9:2.1);
        vec2 off=(deep-at)*vec2(1.25,.8);
        well+=exp(-dot(off,off)*.5)*(.8+.2*sin(time*.41+float(i)*2.1));
      }
      // Nets of light, as on the floor of a pool.
      vec2 q=mod(deep*2.3,6.2831853)-250.,w=q;
      float net=1.;
      for(int n=0;n<5;n++){
        float t=time*.35*(1.-3.5/float(n+1));
        w=q+vec2(cos(t-w.x)+sin(t+w.y),sin(t-w.y)+cos(t+w.x));
        net+=1./length(vec2(q.x/(sin(w.x+t)/.005),q.y/(cos(w.y+t)/.005)));
      }
      net=min(1.5,pow(abs(1.17-pow(net/5.,1.4)),8.));
      vec3 c=vec3(.0012,.012,.016)+vec3(.008,.17,.14)*well+vec3(.10,.40,.27)*well*well*.45;
      c+=vec3(.22,.60,.38)*net*(.04+.55*well);
      c*=1.+1.1*awake+1.6*max(0.,ring);
      vec3 n=normalize(vec3(drift.x*.35,1.,drift.y*.35));
      float skim=.03+.97*pow(1.-max(0.,dot(eye,n)),5.);
      // What it mirrors is mostly the dark wood above it.
      c=mix(c,vec3(.15,.085,.04),skim*.8);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })
  const g = new T.PlaneGeometry(7.4, 17, 1, 1)
  g.rotateX(-Math.PI / 2)
  const mesh = action(new T.Mesh(g, m), 'lagoon', 'Lagoon')
  mesh.position.set(0, y, 0.6)
  mesh.name = 'Lagoon'
  parent.add(mesh)
  return {
    awake,
    touch(x: number, z: number) {
      drop.value.set(x, z - mesh.position.z, skyTime.value)
    },
    reset() {
      drop.value.z = -100
      awake.value = 0
    },
  }
}
export type Lagoon = ReturnType<typeof pool>

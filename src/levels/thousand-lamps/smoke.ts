import * as T from 'three'
import { shared } from './dusk'
import { places } from './plan'
import { lamps } from './rules.ts'

// Where two flames meet over a bowl, all that is left of them is a burst of
// smoke. It hangs there until the next gong, so that nobody has to have seen it.
export function smoke(root: T.Group) {
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.getAttribute('position'))
  g.setAttribute('uv', quad.getAttribute('uv'))
  g.setIndex(quad.index)
  // Place, and how much of the burst has happened (0 to 1) or drifted off (to 2).
  const spot = new T.InstancedBufferAttribute(new Float32Array(lamps * 4), 4).setUsage(T.DynamicDrawUsage)
  places.forEach((p, i) => spot.setXYZW(i, p.x, p.y, p.z, 0))
  g.setAttribute('spot', spot)
  g.instanceCount = lamps
  const cloud = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: shared(),
      vertexShader: `attribute vec4 spot;varying vec2 p;varying float age;varying float own;
      void main(){
        vec3 eye=normalize(vec3(cameraPosition.x-spot.x,0.,cameraPosition.z-spot.z));
        vec3 side=vec3(eye.z,0.,-eye.x);
        p=vec2(position.x*2.,uv.y*2.);
        age=spot.w;own=spot.x*.37+spot.y*.61;
        vec3 q=spot.xyz+side*(position.x*2.1)+vec3(0.,uv.y*2.1+.02,0.)+eye*.3;
        gl_Position=age>.01?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `uniform sampler2D grain;uniform float clock,late;
      varying vec2 p;varying float age;varying float own;
      float body(vec2 q){
        float grow=min(age,1.),sum=0.;
        // Two streams rise from both sides and roll into one head.
        for(int k=0;k<11;k++){
          float f=float(k)/10.;
          float s=(k&1)==0?-1.:1.;
          float apart=pow(1.-f,1.6);
          vec2 c=vec2(s*(.36*apart+.2*f*f)+.04*sin(own*9.+f*7.+clock*.4),.14+1.12*grow*pow(f,.85));
          // Thin where it leaves the wick, wide where it rolls over.
          float r=(.05+.42*pow(f,.8)+.1*f*f)*(.6+.4*grow);
          sum+=exp(7.*(1.-length(q-c)/r));
        }
        float d=log(sum)/7.;
        float n=texture2D(grain,q*.33+vec2(own,-clock*.012)).r*.7+.5*texture2D(grain,q*.9+vec2(own,-clock*.03)).r;
        return d-.5*(n-.45)-.4*max(0.,age-1.)-smoothstep(.8,1.,abs(q.x))-smoothstep(1.75,2.,q.y);
      }
      void main(){
        float d=body(p);
        if(d<=0.)discard;
        // Lit by the sky from above on the left, dark where it rolls under.
        float slope=d-body(p+vec2(-.09,.13));
        float light=clamp(.42+1.5*slope,0.,1.);
        vec3 c=mix(vec3(.05,.045,.085),vec3(.6,.58,.72),light)*mix(vec3(1.),vec3(.42,.45,.58),late);
        c+=vec3(.5,.17,.04)*smoothstep(.55,.0,p.y)*.7*(2.-min(age,2.))*.5;
        float a=smoothstep(.02,.34,p.y)*smoothstep(.0,.2,d)*smoothstep(0.,.25,age)*(1.-smoothstep(1.,2.,age))*.96;
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`,
    }),
  )
  cloud.name = 'Smoke'
  cloud.frustumCulled = false
  cloud.raycast = () => {}
  cloud.renderOrder = 7
  root.add(cloud)
  return {
    set(i: number, age: number, height: number) {
      const y = places[i]!.y + height
      if (spot.getW(i) === age && spot.getY(i) === Math.fround(y)) return
      spot.setY(i, y)
      spot.setW(i, age)
      spot.needsUpdate = true
    },
  }
}

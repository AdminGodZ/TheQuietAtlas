import * as T from 'three'
import { sequence } from '../../world/craft'

// Powder that comes off the rosin as it runs along the strings, and hangs in the
// low sun for a while.
export function rosinDust(
  violin: T.Object3D,
  path: (t: number, out: T.Vector3) => T.Vector3,
  from: number,
  to: number,
) {
  const count = 520,
    r = sequence(311)
  const at = new Float32Array(count * 3),
    seed = new Float32Array(count * 4)
  const p = new T.Vector3()
  for (let i = 0; i < count; i++) {
    const born = from + (to - from) * r()
    path(born, p)
    at.set([p.x + (r() - 0.5) * 0.24, p.y - 0.05, p.z + (r() - 0.5) * 0.3], 3 * i)
    seed.set([born, r(), r(), r()], 4 * i)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3))
  g.setAttribute('seed', new T.BufferAttribute(seed, 4))
  const uniforms = { now: { value: -1 }, tall: { value: 900 } }
  const cloud = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 seed;uniform float now,tall;varying float shine;
      void main(){
        float age=now-seed.x,life=2.2+2.6*seed.y;
        float k=clamp(age/life,0.,1.);
        vec3 p=position;
        float slow=1.-exp(-1.3*age);
        p+=vec3((seed.z-.5)*1.1+.35,.25*(seed.w-.3),(seed.y-.5)*.9)*slow;
        p.y-=.1*age*age*(.35+.5*seed.z);
        p.x+=.05*sin(age*2.3+seed.w*30.);
        shine=step(0.,age)*smoothstep(0.,.12,k)*(1.-smoothstep(.35,1.,k))*(.35+.65*pow(.5+.5*sin(age*(5.+7.*seed.y)+seed.z*40.),3.));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=max(1.6,(.03+.035*seed.w)*tall*projectionMatrix[1][1]/gl_Position.w*.5);
      }`,
      fragmentShader: `varying float shine;
      void main(){
        float d=length(gl_PointCoord*2.-1.);
        gl_FragColor=vec4(vec3(1.5,.86,.32)*shine*pow(max(0.,1.-d),1.6),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  cloud.name = 'Rosin dust'
  cloud.frustumCulled = false
  cloud.visible = false
  cloud.raycast = () => {}
  violin.add(cloud)
  return {
    draw(t: number, tall: number) {
      cloud.visible = t > from && t < to + 5
      uniforms.now.value = t
      uniforms.tall.value = tall
    },
  }
}

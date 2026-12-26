import * as T from 'three'
import { sequence } from '../../world/craft'
import { shared } from './dusk'
import site from './layout.json' with { type: 'json' }

const { at, height } = site.gong
const middle = new T.Vector3(at[0]!, at[1]! + height, at[2]!)
// How far the sound of the gong has come: over the whole mountain in a second.
const reach = (t: number) => (t > 0 ? 17.5 * t ** 0.82 : 0)
// The flags billow when it passes, and strings.ts needs to know where it is.
export const sound = { value: new T.Vector4(middle.x, middle.y, middle.z, 0) }

// One stroke of the gong: a shell of trembling air, and the snow it shakes from the roofs.
export function peal(root: T.Object3D) {
  const force = { value: 0 }
  const shell = new T.Mesh(
    new T.SphereGeometry(1, 72, 48),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.FrontSide,
      uniforms: { ...shared(), force },
      vertexShader: `varying vec3 n,eye;varying float up;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        n=position;eye=cameraPosition-w.xyz;up=w.y;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: `uniform float force,late;varying vec3 n,eye;varying float up;
      void main(){
        float edge=1.-abs(dot(normalize(n),normalize(eye)));
        // Three rims, one behind the other, like rings on water.
        float a=pow(edge,9.)+.55*exp(-pow((edge-.72)/.05,2.))+.28*exp(-pow((edge-.5)/.045,2.));
        a*=force*smoothstep(-1.,1.5,up);
        vec3 c=mix(vec3(1.25,.98,.66),vec3(1.15,.82,.45),late);
        gl_FragColor=vec4(c,min(.8,a));
        #include <colorspace_fragment>
      }`,
    }),
  )
  shell.name = 'Peal'
  shell.position.copy(middle)
  shell.frustumCulled = false
  shell.renderOrder = 9
  shell.raycast = () => {}
  root.add(shell)

  const r = sequence(77)
  const spot: number[] = [],
    own: number[] = []
  for (const [x0, x1, y, z] of site.eaves as number[][]) {
    const n = Math.round((x1! - x0!) * 17)
    // It does not come down everywhere, but in two or three lumps.
    const lumps = [r(), r(), r()]
    for (let i = 0; i < n; i++) {
      const f = T.MathUtils.clamp(lumps[i % 3]! + (r() - 0.5) * 0.36, 0, 1)
      const x = x0! + (x1! - x0!) * f
      spot.push(x, y!, z! + 0.1 * r())
      own.push(r(), r(), Math.hypot(x - middle.x, y! - middle.y, z! - middle.z))
    }
  }
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.getAttribute('position'))
  g.setIndex(quad.index)
  g.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(spot), 3))
  g.setAttribute('own', new T.InstancedBufferAttribute(new Float32Array(own), 3))
  g.instanceCount = own.length / 3
  const since = { value: 99 }
  const powder = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared(), since },
      vertexShader: `attribute vec3 spot,own;uniform float since;varying vec2 p;varying float fade,seed;
      void main(){
        float age=since-pow(own.z/17.5,1.2)-.16*own.x;
        float life=1.1+.8*own.y,f=age/life;
        p=position.xy*2.;seed=own.x;
        // First it slides, then it falls, and at last it hangs in the air as dust.
        float drop=1.9*age*age/(1.+.9*age);
        vec3 q=spot+vec3((own.x-.5)*.5*age,-drop*(.6+.8*own.y),.24*age+.25*own.x*age);
        fade=f>0.&&f<1.?smoothstep(0.,.08,f)*pow(1.-f,1.3):0.;
        float size=.13+.75*f*(.5+own.x);
        vec4 v=viewMatrix*vec4(q,1.);
        v.xy+=position.xy*size;
        gl_Position=fade>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `uniform sampler2D grain;uniform float late;varying vec2 p;varying float fade,seed;
      void main(){
        float d=length(p);
        float n=texture2D(grain,p*.11+seed*7.).r;
        float a=smoothstep(1.,.2,d+.9*(n-.5))*fade;
        vec3 c=mix(vec3(.93,.95,1.),vec3(.3,.38,.6),late)*(.86+.2*p.y);
        gl_FragColor=vec4(c,a*.85);
        #include <colorspace_fragment>
      }`,
    }),
  )
  powder.name = 'Snow from the roofs'
  powder.frustumCulled = false
  powder.renderOrder = 4
  powder.raycast = () => {}
  root.add(powder)
  return (age: number) => {
    const size = reach(age)
    const loud =
      age > 0 ? Math.min(1, age * 12) * Math.exp(-age * 1.9) * (1 - T.MathUtils.smoothstep(age, 1, 1.6)) : 0
    shell.visible = loud > 0.01
    shell.scale.setScalar(Math.max(0.01, size))
    force.value = loud * 0.75
    sound.value.w = loud > 0.01 ? size : 0
    since.value = age
    powder.visible = age > 0 && age < 4
  }
}

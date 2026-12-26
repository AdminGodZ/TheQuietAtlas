import * as T from 'three'
import { sequence } from '../../world/craft'
import { shared } from './dusk'

// A few flakes are always in the air. They fall through a box around the
// mountain and begin again at the top.
export function snowfall(root: T.Object3D) {
  const count = 900
  const r = sequence(2412)
  const own = Float32Array.from({ length: count * 4 }, () => r())
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.getAttribute('position'))
  g.setIndex(quad.index)
  g.setAttribute('own', new T.InstancedBufferAttribute(own, 4))
  g.instanceCount = count
  const thick = { value: 1 },
    wind = { value: 0 }
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared(), thick, wind },
      vertexShader: `attribute vec4 own;uniform float clock,thick,wind;varying vec2 p;varying float soft;
      void main(){
        vec3 box=vec3(36.,27.,21.);
        vec3 q=own.xyz*box;
        q.y-=clock*(.42+.4*own.w);
        q.x+=clock*(.2+.25*own.w)+.35*sin(clock*(.5+own.w)+own.x*60.);
        q.z+=.3*cos(clock*(.4+own.z)+own.y*60.);
        q=mod(q,box)-vec3(18.,-.4,8.5);
        // It does not snow in the two rooms.
        vec3 a=abs(q-vec3(.75,7.,.6))-vec3(2.9,1.8,2.3),b=abs(q-vec3(6.25,2.2,1.8))-vec3(1.4,1.2,1.5);
        float dry=max(step(max(a.x,max(a.y,a.z)),0.),step(max(b.x,max(b.y,b.z)),0.));
        vec4 v=viewMatrix*vec4(q,1.);
        float size=.034+.045*own.w*own.w;
        // A flake right in front of the eye would be a blot.
        soft=smoothstep(1.5,5.,-v.z)*(1.-dry)*step(own.x*.999,thick);
        size=max(size,-v.z*.0011);
        v.xy+=position.xy*size;
        p=position.xy*2.;
        gl_Position=soft>0.?projectionMatrix*v:vec4(2.,2.,2.,1.);
      }`,
      fragmentShader: `uniform float late;varying vec2 p;varying float soft;
      void main(){
        float a=smoothstep(1.,.15,length(p))*soft;
        gl_FragColor=vec4(mix(vec3(1.,.97,.93),vec3(.5,.6,.86),late),a*.8);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.name = 'Falling snow'
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  mesh.raycast = () => {}
  root.add(mesh)
  return (amount: number) => {
    thick.value = amount
  }
}

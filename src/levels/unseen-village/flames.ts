import * as T from 'three'
import { shared } from './air'

// Every little fire of the village in one draw call.
export function flames(root: T.Group, count: number) {
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  g.setAttribute('position', quad.attributes.position!)
  g.setAttribute('uv', quad.attributes.uv!)
  g.setIndex(quad.index)
  // Where it burns, and how tall it is.
  const where = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  g.setAttribute('where', where)
  g.instanceCount = count
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: shared,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 where;
uniform float clock;
varying vec2 p;
varying float seed;
void main(){
  p=(uv-.5)*7.;
  seed=fract(where.x*3.7+where.z*1.3);
  vec4 c=viewMatrix*vec4(where.xyz,1.);
  c.xy+=p*where.w;
  // In front of the glass, not behind it.
  c.z+=.05+where.w*1.4;
  gl_Position=projectionMatrix*c;
}`,
      fragmentShader: `varying vec2 p;
varying float seed;
uniform float clock;
void main(){
  float t=clock+seed*40.;
  float lick=.05*sin(t*7.1)+.035*sin(t*11.3+1.);
  float y=p.y;
  float x=p.x-lick*max(0.,y)*1.6;
  // A drop with a pointed top.
  float wide=.34*sqrt(max(0.,y+.12))*(1.-smoothstep(.1,1.05+lick,y));
  float body=smoothstep(.07,-.05,abs(x)-wide)*step(-.12,y)*smoothstep(1.02,.8,y);
  float core=smoothstep(.05,-.1,abs(x)-wide*.62)*smoothstep(-.02,.2,y)*smoothstep(.75,.3,y);
  float d=length(p-vec2(0.,.3));
  float glow=.75*exp(-d*d*.8)+.26*exp(-d*.95)*smoothstep(3.4,1.4,d);
  vec3 col=vec3(3.2,1.25,.28)*body+vec3(2.6,2.4,1.5)*core+vec3(1.,.52,.2)*glow*(1.+lick);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  mesh.name = 'Flames'
  mesh.frustumCulled = false
  mesh.renderOrder = 9
  mesh.raycast = () => {}
  root.add(mesh)
  return (i: number, at: T.Vector3 | [number, number, number], size: number) => {
    if (at instanceof T.Vector3) where.setXYZW(i, at.x, at.y, at.z, size)
    else where.setXYZW(i, ...at, size)
    where.needsUpdate = true
  }
}

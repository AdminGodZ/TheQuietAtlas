import * as T from 'three'
import { shared } from './air'
import { places } from './places'

const { at, tall } = places.tower
const top = at[1] + tall + 0.75

// Gulls that come to see what the noise is about, wheeling round the light.
export function flock(root: T.Group) {
  const p: number[] = [],
    bend: number[] = []
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    for (const v of [a, b, c, c, b, d]) {
      p.push(v[0]!, v[1]!, v[2]!)
      bend.push(v[3] ?? 0)
    }
  }
  // A body like a drop, looking along z.
  const ring = [-0.3, -0.22, -0.08, 0.08, 0.18, 0.25, 0.3]
  const thick = [0.008, 0.035, 0.062, 0.062, 0.045, 0.03, 0.006]
  const sides = 8
  const hoop = (i: number, k: number) => {
    const w = (k / sides) * Math.PI * 2
    return [Math.cos(w) * thick[i]!, Math.sin(w) * thick[i]! * 0.9, ring[i]!, 0]
  }
  for (let i = 0; i < ring.length - 1; i++)
    for (let k = 0; k < sides; k++) quad(hoop(i, k), hoop(i, k + 1), hoop(i + 1, k), hoop(i + 1, k + 1))
  quad([-0.02, 0, -0.26], [0.02, 0, -0.26], [-0.07, 0, -0.42], [0.07, 0, -0.42])
  // Long narrow wings, swept back from the wrist.
  const lead = [0.12, 0.17, 0.2, 0.15, 0.06, -0.06, -0.2],
    trail = [-0.08, -0.07, -0.05, -0.05, -0.08, -0.13, -0.21]
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const v = (j: number, z: number) => [side * j * 0.115, 0.02, z, j / 6]
      quad(v(i, lead[i]!), v(i + 1, lead[i + 1]!), v(i, trail[i]!), v(i + 1, trail[i + 1]!))
    }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('bend', new T.Float32BufferAttribute(bend, 1))
  g.computeVertexNormals()
  const n = 11
  const seed = new Float32Array(n * 4)
  for (let i = 0; i < n; i++)
    seed.set([(i * 0.618) % 1, (i * 0.383 + 0.2) % 1, (i * 0.271 + 0.1) % 1, i / n], i * 4)
  g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4))
  g.instanceCount = n
  const here = { value: 0 }
  const gulls = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { ...shared, here },
      side: T.DoubleSide,
      vertexShader: `attribute vec4 seed;attribute float bend;
uniform float clock,here;
varying vec3 way;varying vec2 mark;
void main(){
  float side=seed.w>.45?1.:-1.;
  float turn=side*clock*(.42+.2*seed.y)+seed.x*6.2831;
  // They come in from the sea, one after the other.
  float near=smoothstep(seed.w*.5,seed.w*.5+.5,here);
  float r=mix(26.,2.3+3.4*seed.z,near);
  float beat=sin(clock*(6.+2.*seed.x)+seed.x*40.)*smoothstep(-.3,.5,sin(clock*.7+seed.z*30.));
  vec3 q=position;
  float up=bend*bend;
  q.y+=.34*up*(.35+beat)+.09*sin(bend*3.1416);
  q.x*=1.-.12*up;
  float lean=side*.42;
  q.xy=vec2(q.x*cos(lean)-q.y*sin(lean),q.x*sin(lean)+q.y*cos(lean));
  // Forward is along the circle.
  vec3 out_=vec3(cos(turn),0.,sin(turn)),along=side*vec3(-sin(turn),0.,cos(turn));
  vec3 right=normalize(cross(vec3(0.,1.,0.),along));
  float high=${top.toFixed(2)}+(seed.y-.42)*3.4+.4*sin(clock*.5+seed.x*9.);
  vec3 c=vec3(${at[0].toFixed(2)},high,${at[2].toFixed(2)})+out_*vec3(r,0.,r*.8);
  vec3 s=(right*q.x+vec3(0.,1.,0.)*q.y+along*q.z)*1.25;
  way=normalize(right*normal.x+vec3(0.,1.,0.)*normal.y+along*normal.z);
  mark=vec2(bend,position.z);
  gl_Position=near>0.?projectionMatrix*viewMatrix*vec4(c+s,1.):vec4(2.,2.,2.,1.);
}`,
      fragmentShader: `varying vec3 way;varying vec2 mark;
uniform vec3 towardsSun;
void main(){
  vec3 n=normalize(gl_FrontFacing?way:-way);
  vec3 coat=mix(vec3(.96,.95,.93),vec3(.60,.64,.72),smoothstep(.02,.12,mark.x));
  coat=mix(coat,vec3(.10,.10,.13),smoothstep(.80,.86,mark.x));
  coat=mix(coat,vec3(.95,.55,.12),smoothstep(.262,.27,mark.y)*step(mark.x,.01));
  float light=.62+.5*max(0.,dot(n,towardsSun))+.12*n.y;
  gl_FragColor=vec4(coat*light*vec3(1.05,.98,.95),1.);
  #include <colorspace_fragment>
}`,
    }),
  )
  gulls.name = 'Gulls'

  // Two fingers of light that reach out over the sea and go round.
  const long = 17
  const cone = new T.CylinderGeometry(1.75, 0.22, long, 40, 1, true)
    .translate(0, long / 2, 0)
    .rotateZ(-Math.PI / 2)
  const bright = { value: 0 }
  const beam = new T.InstancedMesh(
    cone,
    new T.ShaderMaterial({
      uniforms: { bright },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 here,n;varying float far;
void main(){
  far=uv.y;
  vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
  here=w.xyz;
  n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
      fragmentShader: `varying vec3 here,n;varying float far;
uniform float bright;
void main(){
  float face=abs(dot(normalize(cameraPosition-here),normalize(n)));
  float a=bright*.34*pow(clamp(face,0.,1.),1.7)*pow(clamp(1.-far,0.,1.),1.5);
  gl_FragColor=vec4(vec3(1.25,.98,.62)*a,1.);
  #include <colorspace_fragment>
}`,
    }),
    2,
  )
  beam.setMatrixAt(0, new T.Matrix4())
  beam.setMatrixAt(1, new T.Matrix4().makeRotationY(Math.PI))
  beam.position.set(at[0], top, at[2])
  beam.renderOrder = 9
  beam.name = 'Beam'
  for (const o of [gulls, beam]) {
    o.frustumCulled = false
    o.visible = false
    o.raycast = () => {}
    root.add(o)
  }
  return (come: number, shine: number, t: number) => {
    here.value = come
    gulls.visible = come > 0
    bright.value = shine
    beam.visible = shine > 0
    beam.rotation.set(0, 0.5 + t * 0.8, -0.05)
  }
}

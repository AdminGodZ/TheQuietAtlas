import * as T from 'three'
import { sequence, type Point } from './craft'
import { noiseMap, skyTime } from './materials'

export type Vent = {
  at: Point
  radius: number
  rise: number
  width: number
  speed: number
  opacity: number
  count: number
  drift?: number
}
// Camera-facing eddies stay in physical space, so a roof can occult a
// distant stream while the curl from a nearby cup passes in front.
export function steam(root: T.Group, sources: Vent[]) {
  const rand = sequence(6712)
  const g = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry(1, 1)
  g.setAttribute('position', plane.attributes.position!)
  g.setAttribute('uv', plane.attributes.uv!)
  g.setIndex(plane.index)
  const vent: number[] = [],
    flow: number[] = [],
    phase: number[] = []
  for (const s of sources)
    for (let i = 0; i < s.count; i++) {
      const a = rand() * Math.PI * 2,
        d = s.radius * Math.sqrt(rand())
      vent.push(
        s.at[0] + d * Math.cos(a),
        s.at[1],
        s.at[2] + d * Math.sin(a),
        s.opacity * (0.53 + rand() * 0.65),
      )
      flow.push(
        s.rise * (0.72 + 0.41 * rand()),
        s.width * (0.78 + 0.46 * rand()),
        s.speed * (0.81 + 0.367 * rand()),
        s.drift ?? 0.37,
      )
      phase.push(rand(), rand(), rand(), rand())
    }
  g.instanceCount = phase.length / 4
  for (const [key, data] of [
    ['vent', vent],
    ['flow', flow],
    ['phase', phase],
  ] as const)
    g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(data), 4))
  const m = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    uniforms: {
      clock: skyTime,
      cells: { value: noiseMap },
      wind: { value: 0 },
      intensity: { value: 1 },
    },
    vertexShader: `
  attribute vec4 vent,flow,phase;
  uniform float clock,wind,intensity;
  varying vec2 coord;
  varying vec3 sampleAt;
  varying float fade;
  void main(){
     float u=fract(phase.x+clock*flow.z/flow.x);
     vec3 p=vent.xyz;
     float swell=u*flow.x;
     float size=flow.y*(.36+.934*sqrt(u));
     float curve=flow.w*swell*(.63+.391*phase.y+.291*sin(.41*clock+vent.z)+.36*wind);
     p.y+=swell;
     p.x+=curve+.117*size*sin(u*4.13+phase.z*6.28+clock*.27);
     p.z+=.263*size*cos(6.283*phase.w+3.7*u);
     vec4 view=modelViewMatrix*vec4(p,1.);
     fade=vent.w*intensity*smoothstep(0.,.193,u)*(1.-smoothstep(.29,1.,u))*smoothstep(.5,1.97,-view.z);
     view.xy+=position.xy*vec2(1.,.861)*size;
     coord=uv;
     sampleAt=vec3(phase.y,phase.z,u);
     gl_Position=projectionMatrix*view;
  }`,
    fragmentShader: `
  varying vec2 coord;
  varying vec3 sampleAt;
  varying float fade;
  uniform sampler2D cells;
  void main(){
    vec2 p=coord-.5;
    float u=sampleAt.z;
    vec2 a=sampleAt.xy+coord*.163+vec2(.049,-.113)*u;
    vec3 n=texture2D(cells,a).rgb;
    vec3 b=texture2D(cells,a*2.93+.088*n.rg+vec2(0.,-.17)*u).rgb;
    float vapor=.642*n.r+.338*b.r+.146*b.g;
    float weight=1.-smoothstep(.024,.479,length(p+.119*(n.rg-.5)));
    float alpha=fade*weight*smoothstep(.22,.836,vapor);
    gl_FragColor=vec4(mix(vec3(.529,.716,.718),vec3(1.221,1.119,.929),vapor),alpha);
    #include <colorspace_fragment>
  }`,
  })
  const cloud = new T.Mesh(g, m)
  cloud.frustumCulled = false
  cloud.renderOrder = 5
  cloud.raycast = () => {}
  cloud.name = 'Steam'
  root.add(cloud)
  return (wind: number, intensity = 1) => {
    m.uniforms.wind!.value = wind
    m.uniforms.intensity!.value = intensity
  }
}

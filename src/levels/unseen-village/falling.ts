import * as T from 'three'
import { sequence } from '../../world/craft'
import { shared } from './air'
import { overhead, roofs } from './surfaces'

// Flakes and drops fall until they meet something. They look up what stands in
// their place, so they also stop on roofs that nobody can see.
export function falling(root: T.Group) {
  const r = sequence(4711)
  function field(count: number, vertex: string, fragment: string, blending: T.Blending = T.NormalBlending) {
    const g = new T.InstancedBufferGeometry()
    const quad = new T.PlaneGeometry(1, 1)
    g.setAttribute('position', quad.attributes.position!)
    g.setAttribute('uv', quad.attributes.uv!)
    g.setIndex(quad.index)
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < seeds.length; i++) seeds[i] = r()
    g.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
    g.instanceCount = count
    const mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { ...shared, roofs },
        transparent: true,
        depthWrite: false,
        blending,
        vertexShader: `attribute vec4 seed;
uniform vec4 weather;
uniform float clock,level;
varying vec2 p;
varying float light;
${overhead}
const float ceiling=13.;
vec3 landing(){
  vec2 at=vec2(mix(-15.,15.5,seed.x),mix(-10.,9.6,seed.y));
  return vec3(at.x,max(roofAt(at),0.),at.y);
}
${vertex}`,
        fragmentShader: `varying vec2 p;varying float light;
void main(){${fragment}
  #include <colorspace_fragment>
}`,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = 8
    mesh.raycast = () => {}
    root.add(mesh)
    return mesh
  }
  const snow = field(
    2600,
    `void main(){
  p=uv-.5;
  vec3 land=landing();
  float speed=.62+.5*seed.w,fall=(ceiling-land.y)/speed,rest=1.6;
  float age=mod(clock+seed.z*61.,fall+rest);
  float left=max(0.,fall-age);
  vec3 c=land+vec3(0.,.03+left*speed,0.);
  // The nearer the ground, the less a flake still wanders.
  float free=min(1.,left*.5);
  c.x+=free*(.24*sin(clock*.9+seed.x*40.)+.16*left);
  c.z+=free*.22*cos(clock*.7+seed.y*50.);
  vec4 v=viewMatrix*vec4(c,1.);
  float size=mix(.03,.075,seed.w*seed.w);
  light=weather.z*smoothstep(0.,1.2,age)*(1.-smoothstep(fall+.2,fall+rest,age))*smoothstep(3.,7.,-v.z);
  v.xy+=p*size;
  gl_Position=projectionMatrix*v;
}`,
    `float d=length(p);
  gl_FragColor=vec4(vec3(.97,.98,1.06),light*(1.-smoothstep(.18,.5,d))*.95);`,
  )
  const streak = `
  vec3 land=landing();
  float speed=9.+3.5*seed.w,fall=(ceiling-land.y)/speed,rest=.34;
  float age=mod(clock+seed.z*17.,fall+rest);`
  const rain = field(
    2400,
    `void main(){
  p=uv-.5;${streak}
  float left=fall-age;
  vec3 slant=vec3(.09,1.,-.02);
  float tail=.42+.4*seed.w;
  vec3 c=land+slant*(max(0.,left)*speed+tail*uv.y);
  vec4 v=viewMatrix*vec4(c,1.);
  light=weather.y*step(0.,left)*smoothstep(0.,.25,age)*smoothstep(3.,8.,-v.z)*(.35+.65*seed.w);
  v.x+=p.x*.016;
  gl_Position=projectionMatrix*v;
}`,
    `gl_FragColor=vec4(vec3(.86,.91,1.05),light*(1.-smoothstep(.1,.5,abs(p.x)))*(.5-p.y)*.62);`,
  )
  // Where a drop ends, three or four smaller ones jump up.
  const crowns = field(
    2400,
    `void main(){
  p=uv-.5;${streak}
  float t=(age-fall)/rest;
  float a=seed.w*37.;
  float hop=.35+.65*fract(seed.w*71.3);
  vec3 c=land+vec3(0.,.02,0.)+vec3(cos(a),0.,sin(a))*t*.13*hop+vec3(0.,hop*(.62*t-.62*t*t),0.);
  vec4 v=viewMatrix*vec4(c,1.);
  light=weather.y*step(0.,t)*(1.-t)*smoothstep(3.,8.,-v.z);
  v.xy+=p*vec2(.042,.06);
  gl_Position=projectionMatrix*v;
}`,
    `gl_FragColor=vec4(vec3(.95,.98,1.1),light*(1.-smoothstep(.12,.5,length(p)))*.95);`,
  )
  return () => {
    snow.visible = shared.weather.value.z > 0.01
    rain.visible = crowns.visible = shared.weather.value.y > 0.01
  }
}

import * as T from 'three'
import { v, cos, sin, sequence, tau, type Point } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { lamp } from '../../world/isles/shapes'
import { g } from '../../world/motion'
import type { Visit } from '../../world/isles/stage'
import layout from './layout.json' with { type: 'json' }

export function vapour(root: T.Group, at: Point, count: number, dark = false) {
  const r = sequence(dark ? 631 : 2431)
  const q = new T.PlaneGeometry(1, 1),
    g = new T.InstancedBufferGeometry()
  g.setAttribute('position', q.attributes.position!)
  g.setAttribute('uv', q.attributes.uv!)
  g.setIndex(q.index)
  const data: number[] = []
  for (let i = 0; i < count; i++) data.push(r(), r(), r(), r())
  g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  g.instanceCount = count
  const gust = { value: 0 }
  const m = new T.ShaderMaterial({
    uniforms: { gust, time: skyTime, grain: { value: noiseMap }, smoke: { value: +dark } },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time,gust,smoke;
    attribute vec4 seed;
    varying vec2 p,coords;varying float alpha,u;
    void main(){
       float a=time*(.31+seed.y*.137)+seed.x;
       float age=fract(a);
       vec2 j=vec2(sin(seed.w*111.+floor(a)),cos(seed.z*131.+floor(a)));
       vec3 d=vec3(j.x,.0,j.y)*(.232+age*1.096);
       d.x+=(.576+smoke*.551+.286*gust)*age*age;
       d.z+=.213*sin(a*3.21);
       d.y=.043+age*(2.347+seed.w*.926+1.759*smoke);
       float radius=.338+age*(1.886+seed.z*.916);
       vec4 x=modelViewMatrix*vec4(d,1.);
       float b=seed.z*3.+age*(seed.y-.41);
       p=uv-.5;
       coords=mat2(cos(b),-sin(b),sin(b),cos(b))*p*.9+seed.zw;
       x.xy+=position.xy*radius;
       alpha=(1.-smoothstep(.17,1.,age))*smoothstep(0.,.116,age);
       u=age;
       gl_Position=projectionMatrix*x;
    }`,
    fragmentShader: `uniform float time,smoke;uniform sampler2D grain;
    varying vec2 p,coords;varying float alpha,u;
    void main(){
       vec3 f=texture2D(grain,coords*.721-time*.037).rgb;
       float b=texture2D(grain,coords*1.721+.141*f.rb+time*.041).g;
       float cloud=smoothstep(.261,.76,.414*f.r+.311*f.g+.276*b);
       vec3 vapor=mix(vec3(1.38,.576,.183),vec3(.619,.717,.841),smoothstep(.083,.431,u));
       vec3 ash=mix(vec3(.293,.097,.067),vec3(.166,.117,.186),u);
       gl_FragColor=vec4(mix(vapor,ash,smoke),alpha*cloud*.323*(1.-smoothstep(.03,.52,length(p))));
       #include <colorspace_fragment>
    }`,
  })
  const gas = new T.Mesh(g, m)
  gas.position.fromArray(at)
  gas.frustumCulled = false
  gas.raycast = () => {}
  gas.name = 'Rising vapour'
  gas.renderOrder = 3
  root.add(gas)
  return (amount: number) => (gust.value = amount)
}

export function waterline(voyage: Visit) {
  const { root, lake } = voyage.world
  const p = v().fromArray(layout.magma.shore)
  const mist = vapour(root, p.toArray(), 38)
  const r = sequence(7738),
    count = 202
  const beads = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), count)
  const m = new T.Object3D()
  const parts = Array.from({ length: count }, (_, i) => {
    const a = tau * r(),
      u = 0.516 + r() * 1.617
    beads.setColorAt(i, new T.Color(i % 3 ? 0xff6a1b : 0xffc976).multiplyScalar(1.774))
    return {
      phase: r(),
      x: (r() - 0.5) * 0.571,
      vx: cos(a) * u,
      vz: sin(a) * u,
      vy: 1.112 + r() * 2.862,
      size: 0.007 + 0.022 * r(),
    }
  })
  beads.raycast = () => {}
  beads.frustumCulled = false
  beads.name = 'Hissing sparks'
  root.add(beads)
  const ring = new T.Mesh(
    new T.PlaneGeometry(3.78, 3.631),
    new T.ShaderMaterial({
      uniforms: { time: skyTime, grain: { value: noiseMap } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;
     void main(){
       p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `varying vec2 p;uniform sampler2D grain;uniform float time;
     void main(){
        float a=texture2D(grain,p*1.831-.091*time).r;
        float d=length(vec2(p.x*.817,p.y))+.031*a;
        float glow=exp(-9.*d);
        float stream=glow*smoothstep(.61,.95,cos(89.*d-time*8.71));
        gl_FragColor=vec4(vec3(1.661,.311,.042)*glow+vec3(.451,.704,.836)*stream,1.);
        #include <colorspace_fragment>
     }`,
    }),
  )
  ring.position.copy(p)
  ring.rotation.x = -Math.PI / 2
  ring.raycast = () => {}
  root.add(ring)
  const glow = lamp(root, [p.x, 0.662, p.z], 0xff7611, 4.86, 4.77)
  let next = 0
  return {
    reset() {
      next = 0
    },
    tick() {
      if (lake.time >= next) {
        lake.strike(p.x, p.z, 1.391)
        next = lake.time + 0.489
      }
    },
    draw(t: number) {
      mist(voyage.wind)
      const h = lake.height(p.x, p.z)
      ring.position.y = h + 0.059
      glow.intensity = 4.694 + 1.451 * cos(9.737 * t)
      parts.forEach(({ x, phase, vx, vy, vz, size }, i) => {
        const age = (phase + (t * g) / (2 * vy)) % 1
        const dt = (2 * vy * age) / g
        m.position.set(p.x + x + vx * dt, h + 0.026 + vy * dt - 0.5 * g * dt * dt, p.z + vz * dt)
        m.scale.set(size, size * 1.374, size)
        m.rotation.x = age * 6
        m.updateMatrix()
        beads.setMatrixAt(i, m.matrix)
      })
      beads.instanceMatrix.needsUpdate = true
    },
  }
}

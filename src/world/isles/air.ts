import * as T from 'three'
import { sequence, cos, sin, tau } from '../craft'
import { skyTime } from '../materials'
interface Drift {
  count: number
  seed: number
  speed: number
  size: number
  spread: [number, number, number]
  colors: number[]
  kind: 'spore' | 'down' | 'flame' | 'petal' | 'rain'
}
export function drift(root: T.Group, c: Drift) {
  const r = sequence(c.seed)
  const [w, h, d] = c.spread
  const fire = c.kind === 'flame',
    spore = c.kind === 'spore',
    rain = c.kind === 'rain'
  const leaf = c.kind === 'petal' || c.kind === 'down'
  const seeds = Array.from({ length: c.count }, () => ({
    phase: r(),
    x: (2 * r() - 1) * w,
    z: (2 * r() - 1) * d,
    speed: (0.491 + r() * 0.824) * c.speed,
    a: tau * r(),
    size: c.size * (0.484 + 0.851 * r()),
    color: new T.Color(c.colors[Math.floor(r() * c.colors.length)]!),
  }))
  const m = leaf
    ? new T.MeshStandardMaterial({ roughness: 0.733, emissive: 0x492b21, emissiveIntensity: 0.16 })
    : new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: rain ? 0.52 : 0.816 })
  const mesh = new T.InstancedMesh(
    leaf ? new T.SphereGeometry(1, 5, 3) : new T.IcosahedronGeometry(1, 0),
    m,
    c.count,
  )
  mesh.name = 'Loose leaves'
  mesh.raycast = () => {}
  mesh.frustumCulled = false
  root.add(mesh)
  seeds.forEach((s, i) => mesh.setColorAt(i, s.color.multiplyScalar(fire ? 3.51 : spore ? 2.43 : 1)))
  const q = new T.Object3D()
  return (time: number, gust: number, ending = 0) => {
    seeds.forEach((s, i) => {
      const age = (s.phase + (time * s.speed) / h) % 1
      const t = s.a + time
      const flare = fire || spore ? (0.712 + 0.281 * sin(3.821 * t)) * (1 + 1.617 * ending) : 1
      const size = s.size * flare * Math.min(1, 12 * age, 14 * (1 - age))
      const x = s.x + sin(t * 0.783) * 0.684 + (rain ? age * 2.11 : gust * 0.81 + age * 0.68)
      const z = s.z + cos(0.815 * t) * 0.652
      const y = 0.052 + (spore || fire ? age : 1 - age) * h
      q.position.set(x, y, z)
      if (leaf) {
        q.rotation.set(2.312 * t, t + 0.421 * cos(0.943 * t), 1.647 * t)
        q.scale.set(size, 0.147 * size, size * (c.kind === 'down' ? 0.334 : 0.756))
      } else if (rain) {
        q.rotation.z = 0.14 + 0.041 * gust
        q.scale.set(0.061 * size, 1.617 * size, 0.061 * size)
      } else {
        q.scale.set(size, size * (fire ? 1.676 : 1), size)
      }
      q.updateMatrix()
      mesh.setMatrixAt(i, q.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
}

// Halo texture shared by hundreds of insects without an image dependency.
export function sparks(
  root: T.Group,
  at: [number, number, number][],
  c: number[],
  size: number,
  seed: number,
) {
  const r = sequence(seed)
  const g = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry(1, 1)
  g.setAttribute('position', quad.attributes.position!)
  g.setAttribute('uv', quad.attributes.uv!)
  g.setIndex(quad.index)
  const data: number[] = [],
    hues: number[] = []
  at.forEach((p) => {
    data.push(...p, r())
    hues.push(...new T.Color(c[Math.floor(c.length * r())]!).toArray())
  })
  g.setAttribute('glint', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  g.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(hues), 3))
  g.instanceCount = at.length
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { time: skyTime, size: { value: size }, flux: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    uniform float time,size,flux;
    attribute vec4 glint;attribute vec3 tint;
    varying vec2 p;varying vec3 spectrum;
    void main(){
       float t=glint.w*51.62+time*(.596+.69*glint.w);
       vec3 here=glint.xyz+vec3(.49*cos(t),.35*sin(t*1.373),.64*sin(.811*t));
       vec4 q=modelViewMatrix*vec4(here,1.);
       float a=pow(max(0.,cos(t*2.71)),4.);
       q.xy+=position.xy*size*(.42+.672*a+.623*flux);
       spectrum=tint*(.351+.649*a+flux*.766);
       p=uv-.5;gl_Position=projectionMatrix*q;
    }`,
      fragmentShader: `
    varying vec2 p;varying vec3 spectrum;
    void main(){
      float r=dot(p,p);
      gl_FragColor=vec4(spectrum*(.41*exp(-30.*r)+2.73*exp(-710.*r)),1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  mesh.renderOrder = 6
  root.add(mesh)
  return (flux: number) => (mesh.material.uniforms.flux!.value = flux)
}

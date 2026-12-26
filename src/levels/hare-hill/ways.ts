import * as T from 'three'
import { ground } from './ground'
import { hedges } from './gates'
import { beat, held, next, run, type Nights } from './rules'
import { between } from './stride'

const { sin, cos, max } = Math
// The print of a hare in one bound: the forepaws one behind the other, the big hind
// paws side by side in front of them. Along, aside and size.
const paws = [
  [0, 0.012, 0.034],
  [0.15, -0.02, 0.034],
  [0.34, 0.085, 0.052],
  [0.37, -0.085, 0.052],
] as const
const most = 240

// Whoever points at a place out of reach is shown where the hare can go: prints of light run
// out along every path, and stop at the gates that are shut.
export function ways(root: T.Group) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3))
  g.setIndex([0, 2, 1, 1, 2, 3])
  const spot = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4),
    pose = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4)
  g.setAttribute('spot', spot)
  g.setAttribute('pose', pose)
  g.instanceCount = 0
  const uniforms = { age: { value: 9 }, calm: { value: 0 } }
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `attribute vec4 spot, pose; uniform float age, calm;
varying vec2 st; varying float power;
void main() {
  st = position.xz;
  // pose: yaw, slope to x, slope to z, size. spot.w: metres from the hare.
  vec2 d = vec2(sin(pose.x), cos(pose.x));
  vec2 q = d * position.z * 1.45 * pose.w + vec2(d.y, -d.x) * position.x * pose.w;
  vec3 p = spot.xyz + vec3(q.x, dot(q, pose.yz) + .015, q.y);
  float since = age - spot.w * .17;
  power = mix(smoothstep(0., .1, since) * smoothstep(2.3, .8, since), step(age, 8.), calm);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,
      fragmentShader: `varying vec2 st; varying float power;
void main() {
  float d = length(st);
  gl_FragColor = vec4(vec3(1.05, 1.12, 1.2), power * smoothstep(1., .55, d));
  #include <colorspace_fragment>
}`,
    }),
  )
  mesh.name = 'Prints'
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  mesh.raycast = () => {}
  mesh.visible = false
  root.add(mesh)
  let laid: Nights | undefined
  function lay(s: Nights) {
    const from = run(s).at(-1)!,
      open = held(s, beat(s))
    let n = 0
    for (const { to, hedge } of next[from]!) {
      const track = between(from, to)
      let end = track.long - 0.5
      if (hedge >= 0 && !open[hedge]) {
        const [gx, gz] = hedges.find(({ trail }) => trail === track.id)!.at
        let near = 9
        for (let m = 0; m < track.long; m += 0.1) {
          const p = track.at(m),
            d = Math.hypot(p.x - gx, p.z - gz)
          if (d < near) [near, end] = [d, m - 0.55]
        }
      }
      for (let m = 0.55; m + 0.4 < end; m += 0.72)
        for (const [along, aside, size] of paws) {
          if (n >= most) break
          const p = track.at(m + along),
            x = p.x + aside * cos(p.yaw),
            z = p.z - aside * sin(p.yaw),
            y = ground(x, z)
          spot.setXYZW(n, x, y, z, m + along)
          pose.setXYZW(
            n,
            p.yaw,
            (ground(x + 0.05, z) - y) / 0.05,
            (ground(x, z + 0.05) - y) / 0.05,
            size * 1.35,
          )
          n++
        }
    }
    g.instanceCount = n
    spot.needsUpdate = pose.needsUpdate = true
  }
  return (s: Nights, age: number, still: boolean) => {
    mesh.visible = age < 5 || (still && age < 8)
    uniforms.age.value = max(0, age)
    uniforms.calm.value = +still
    if (!mesh.visible) return void (laid = undefined)
    if (laid !== s) lay((laid = s))
  }
}

import * as T from 'three'
import { action, panel, sequence, tau, sin, cos, v, type Point } from '../craft'
import { noiseMap, skyTime } from '../materials'
import { g } from '../motion'

export type Drop = {
  lip: Point
  angle: number
  speed: number
  bottom: number
  width: number
  round?: boolean
}
export function streamAt(f: Drop, t: number) {
  const velocity = Math.hypot(f.speed, g * t)
  const tangent = v(sin(f.angle), 0, cos(f.angle))
  const across = v(tangent.z, 0, -tangent.x)
  const center = v(...f.lip).addScaledVector(tangent, f.speed * t)
  center.y -= 0.5 * g * t * t
  const upright = tangent.multiplyScalar((g * t) / velocity)
  upright.y = f.speed / velocity
  const ratio = f.speed / velocity
  return {
    center,
    velocity,
    across,
    upright,
    width: f.width * (f.round ? Math.sqrt(ratio) : 1),
    depth: f.round ? f.width * Math.sqrt(ratio) : ratio * 0.136,
  }
}
export function cascade(
  root: T.Group,
  streams: Drop[],
  id: string,
  foam = 0xcdfbf1,
  flow?: (age: number) => number,
) {
  const outlets: (() => void)[] = []
  const random = sequence(177)
  const geom = new T.IcosahedronGeometry(1, 0)
  const spray = new T.InstancedMesh(
    geom,
    new T.MeshBasicMaterial({ color: foam, transparent: true, opacity: 0.726, depthWrite: false }),
    96 * streams.length,
  )
  spray.name = 'Water spray'
  spray.raycast = () => {}
  spray.frustumCulled = false
  root.add(spray)
  const particles: {
    x: number
    z: number
    p: T.Vector3
    age: number
    v: number
    size: number
    duration: number
  }[] = []
  for (const f of streams) {
    const duration = Math.sqrt((2 * (f.lip[1] - f.bottom)) / g)
    const pos: number[] = [],
      indices: number[] = [],
      uv: number[] = []
    const centers: number[] = []
    const n = 32,
      k = 24
    for (let j = 0; j <= n; j++) {
      const t = (j / n) * (duration + 0.027)
      const { center, width, depth, across, upright } = streamAt(f, t)
      for (let i = 0; i <= k; i++) {
        const a = (tau * i) / k
        const x = f.round ? cos(a) : Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.677
        const y = f.round ? sin(a) : Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.471
        const q = center
          .clone()
          .addScaledVector(across, 0.5 * width * x)
          .addScaledVector(upright, 0.5 * depth * y)
        centers.push(...center.toArray())
        pos.push(...q.toArray())
        uv.push(f.round ? i / k : x, t)
        if (i && j) {
          const b = j * (k + 1) + i
          indices.push(b - k - 2, b - 1, b, b, b - k - 1, b - k - 2)
        }
      }
    }
    const m = new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        t: skyTime,
        noiseMap: { value: noiseMap },
        foam: { value: new T.Color(foam) },
        span: { value: duration },
      },
      vertexShader: `uniform float t;attribute float aperture;attribute vec3 centre;varying vec2 a;varying vec3 p,n;
      void main(){
        a=uv;n=normal;
        float e=sin(37.699*a.x+21.*(a.y-t))+.471*cos(56.5487*a.x-34.*(a.y-t));
        p=mix(centre,position+normal*e*.011,aperture);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `uniform float t,span;uniform sampler2D noiseMap;uniform vec3 foam;
      varying vec2 a;varying vec3 p,n;
      void main(){
         vec2 q=a-vec2(0.,t);
         vec3 x=texture2D(noiseMap,q*vec2(1.082,.491)).rgb;
         vec3 y=texture2D(noiseMap,q*vec2(2.782,.873)+.047*x.rg).rgb;
         float edge=1.-abs(dot(normalize(cameraPosition-p),normalize(n)));
         float r=.267*x.r+.337*x.g+.376*y.r;
         float white=smoothstep(.427,.921,r+.164*edge+.141*a.y/span);
         vec3 color=mix(.257*foam*vec3(.244,.656,.718),1.263*foam,white);
         color+=vec3(.7,.873,.937)*(.117*edge+.377*pow(max(0.,r+.161),9.));
         gl_FragColor=vec4(color,1.);
         #include <colorspace_fragment>
      }`,
    })
    const mesh = action(new T.Mesh(panel(pos, indices, uv), m), id, 'Spring water')
    const aperture = new T.BufferAttribute(new Float32Array(pos.length / 3).fill(1), 1)
    mesh.geometry.setAttribute('aperture', aperture)
    mesh.geometry.setAttribute('centre', new T.Float32BufferAttribute(centers, 3))
    if (flow)
      outlets.push(() => {
        let any = false
        for (let row = 0; row <= n; row++) {
          const amount = Math.sqrt(flow((row / n) * (duration + 0.027)))
          if (amount > 0.01) any = true
          for (let j = 0; j <= k; j++) aperture.setX(row * (k + 1) + j, amount)
        }
        aperture.needsUpdate = true
        mesh.visible = any
      })
    mesh.name = 'Falling water'
    mesh.userData.studioWater = foam
    root.add(mesh)
    const { center, across, width } = streamAt(f, duration)
    for (let j = 0; j < 96; j++) {
      const a = random() * tau,
        l = 0.21 + random() * 0.916
      particles.push({
        duration,
        x: l * cos(a),
        z: l * sin(a),
        p: center.clone().addScaledVector(across, width * (random() - 0.5)),
        age: random(),
        v: 0.471 + random() * Math.min(1.96, duration * 3.1),
        size: 0.007 + random() * 0.023,
      })
    }
  }
  const scratch = new T.Object3D()
  return (t: number) => {
    outlets.forEach((update) => update())
    particles.forEach(({ x, z, p, age, v, size, duration }, i) => {
      const dt = (v * 2) / g,
        u = ((age + t / dt) % 1) * dt
      if (flow) size *= Math.sqrt(flow(duration + u))
      scratch.position.set(p.x + x * u, p.y + v * u - 0.5 * g * u * u, p.z + z * u)
      scratch.scale.set(size, size * 1.346, size)
      scratch.updateMatrix()
      spray.setMatrixAt(i, scratch.matrix)
    })
    spray.instanceMatrix.needsUpdate = true
  }
}

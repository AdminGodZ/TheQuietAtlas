import * as T from 'three'
import { sequence, cos, sin, tau, radiance, type Point } from '../../world/craft'
import { steam, type Vent } from '../../world/steam'
import { noiseMap, skyTime } from '../../world/materials'
import { drop, flight, falls } from './hydraulics'
import site from './layout.json' with { type: 'json' }

const white = 0xffe8bc
export function air(root: T.Group) {
  const vents: Vent[] = [
    {
      at: [-2.263, 13.086, -1.532],
      radius: 0.137,
      rise: 3.686,
      width: 1.316,
      speed: 0.879,
      opacity: 0.461,
      count: 17,
      drift: 0.838,
    },
    {
      at: [-0.316, 4.651, 0.267],
      radius: 0.036,
      rise: 0.896,
      width: 0.328,
      speed: 0.342,
      opacity: 0.281,
      count: 11,
    },
    {
      at: [-0.817, 4.489, 0.284],
      radius: 0.014,
      rise: 0.527,
      width: 0.203,
      speed: 0.242,
      opacity: 0.243,
      count: 7,
    },
    {
      at: [-0.592, 4.243, 0.948],
      radius: 0.057,
      rise: 0.468,
      width: 0.243,
      speed: 0.281,
      opacity: 0.171,
      count: 7,
    },
    {
      at: [0.581, 4.22, 0.177],
      radius: 0.041,
      rise: 0.576,
      width: 0.257,
      speed: 0.279,
      opacity: 0.173,
      count: 8,
    },
    {
      at: [-8.125, 6.761, 0.531],
      radius: 0.149,
      rise: 1.446,
      width: 1.08,
      speed: 0.573,
      opacity: 0.321,
      count: 12,
      drift: -0.291,
    },
  ]
  const steamAt = (x: number, y: number, z: number, big: number) => {
    vents.push({
      at: [x, y, z],
      radius: 0.436 * big,
      rise: 1.249 * big,
      width: 1.363 * big,
      speed: 0.497,
      opacity: 0.238,
      count: 7,
      drift: 0.445,
    })
  }
  for (const [i, b] of site.baths.entries()) {
    const n = i === 0 ? 11 : 6
    for (let j = 0; j < n; j++) {
      const t = (tau * j) / n
      steamAt(
        b.center[0]! + 0.817 * b.rx * cos(t),
        b.center[1]! - 0.05,
        b.center[2]! + 0.797 * b.rz * sin(t),
        i === 0 && sin(t) > 0.2 ? 0.534 : 1,
      )
    }
  }
  const halos = [
    [-1.976, 5.543, 4.157],
    [1.976, 5.543, 4.157],
    [5.652, 3.164, 7.54],
    [2.93, 3.19, 7.54],
    [-2.151, 9.441, 1.129],
    [2.151, 9.441, 1.129],
    [9.721, 2.498, 5.601],
    [-1.627, 5.716, 0.786],
    [1.627, 5.716, 0.786],
  ].map((p, i) => radiance(root, p as Point, i < 2 ? 2.048 : 1.76, 0xff953e, 0.16))
  const marks = new T.PlaneGeometry(1, 1)
  const froth = new T.ShaderMaterial({
    uniforms: { cells: { value: noiseMap }, time: skyTime },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 coord;varying vec3 site;
   void main(){
     coord=uv;site=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
   }`,
    fragmentShader: `varying vec2 coord;varying vec3 site;
   uniform float time;uniform sampler2D cells;
   void main(){
     vec2 uv=coord-.5;
     vec2 d=normalize(uv+vec2(.001));
     float r=length(uv);
     vec2 p=site.xz-d*.071*time;
     float a=texture2D(cells,site.xz*.689+d*sin(time*.751)*.127).r;
     float b=texture2D(cells,p*1.831+a*.156).g;
     float c=texture2D(cells,p*1.394+vec2(b*.132,.37)).r;
     float ring=.5+.5*cos(52.*r-5.1*time+b*3.);
     float edge=1.-smoothstep(.096,.445,r+.113*(b-.44));
     float m=smoothstep(.281,.845,.567*b+.323*c+.196*ring+.269*a);
     gl_FragColor=vec4(vec3(.781,1.016,.986),edge*m*.886);
     #include <colorspace_fragment>
   }`,
  })
  for (const [i, f] of falls.entries()) {
    const end = drop(f, flight(f)).point
    steamAt(end.x, end.y, end.z, i === 0 ? 1.41 : 0.827)
    const foam = new T.Mesh(marks, froth)
    foam.raycast = () => {}
    foam.rotation.order = 'YXZ'
    foam.rotation.set(-Math.PI / 2, Math.atan2(f.direction.x, f.direction.z), 0)
    foam.position.copy(end)
    foam.position.y += f.target < 0 ? 0.036 : 0.024
    foam.scale.set(f.width * 1.32 + 1.121, 1.137, 1)
    foam.renderOrder = 2
    root.add(foam)
  }
  const vapor = steam(root, vents)
  const plume = petals(root)
  return {
    draw(t: number, wind: number, celebrate: number, dim: boolean) {
      vapor(wind, 1 + 0.42 * celebrate)
      plume(t, wind, celebrate)
      halos.forEach(
        (l, i) =>
          (l.material.opacity =
            (dim && i < 2 ? 0 : 0.123 + 0.031 * cos(i * 3.533 + 3.87 * t)) * (1 + celebrate)),
      )
    },
  }
}

function petals(root: T.Group) {
  const random = sequence(2971)
  const count = 236
  const g = new T.SphereGeometry(1, 5, 3)
  const m = new T.MeshStandardMaterial({
    roughness: 0.687,
    emissive: 0xffdc98,
    emissiveIntensity: 0.184,
  })
  const mesh = new T.InstancedMesh(g, m, count)
  mesh.name = 'Loose leaves'
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  const leaves = Array.from({ length: count }, (_, i) => {
    const pale = random() > 0.331
    const size = 0.023 + 0.042 * random()
    const x = i % 2 ? -11.567 + 5.949 * random() : 4.24 + 6.711 * random()
    const z = -5.71 + 11.137 * random()
    mesh.setColorAt(
      i,
      new T.Color(pale ? (random() > 0.23 ? white : 0xffb4b1) : random() > 0.4 ? 0xe68e17 : 0xaec536),
    )
    return { x, z, seed: random(), speed: 0.319 + random() * 0.364, size, turn: random() * tau }
  })
  root.add(mesh)
  const dummy = new T.Object3D()
  return (t: number, wind: number, celebrate: number) => {
    leaves.forEach(({ x, z, seed, speed, size, turn }, i) => {
      const reserved = i > 158
      const u = (seed + t * speed * 0.161) % 1
      const a = turn + t * 2.13
      const flutter = 0.356 * cos(0.973 * a) + 0.144 * sin(1.742 * a)
      let px = x + 0.923 * u + 0.891 * sin(0.753 * a) + wind * 0.911,
        pz = z + 0.34 * sin(a * 0.43) + 2.71 * u
      const py = (1 - u) * (x < 0 ? 7.773 : 7.086) + 0.21 * sin(a) + 0.61
      if (reserved) {
        px = 10 * sin(turn) + 0.84 * sin(t * 0.727)
        pz = 4.539 + 2.211 * cos(turn)
      }
      const factor = Math.min(1, u * 9, (1 - u) * 13) * (reserved ? celebrate : 1)
      dummy.position.set(px, py + size * flutter, pz)
      dummy.rotation.set(1.19 * a, turn + 0.416 * a + flutter, 0.687 * a)
      dummy.scale.set(size, size * 0.194, size * 0.651).multiplyScalar(Math.max(0.00001, factor))
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
}

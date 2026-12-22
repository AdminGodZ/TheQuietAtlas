import * as T from 'three'
import { smooth } from '../../world/normals'
import { Craft, mat, cos, sin, sequence, tau, v, PI } from '../../world/craft'
import { skyTime, cloudBreak } from '../../world/materials'
import { SurfaceField } from '../../world/surface'
import { g, step } from '../../world/motion'
import { type WaveField } from '../../physics/waves'
import type { Harbor } from './simulation'
import dimensions from './dimensions.json' with { type: 'json' }

// Radial veins meet just off-centre. Only the outer rim curls up. Each
// rosette follows the local slope of the water rather than a bobbing timer.
function pad() {
  const sections = 72
  const rings = [0.102, 0.28, 0.58, 0.79, 0.902, 0.972, 1]
  const pos = [0, 0.011, -0.073],
    indices: number[] = [],
    tint = [0.255, 0.364, 0.253]
  for (const [j, r] of rings.entries()) {
    for (let i = 0; i <= sections; i++) {
      const t = i / sections
      const notch = 0.037 + 0.081 * r * r
      const a = notch + (tau - 2 * notch) * t
      const vein = (0.5 + 0.5 * cos(t * tau * 12)) ** 5
      const edge = sin(a * 13 + 0.43 * cos(a * 3)) + 0.3 * sin(24 * a)
      const radius = r * (0.991 + 0.019 * edge + 0.031 * cos(3 * a))
      const height =
        0.013 +
        0.006 * vein +
        0.0034 * sin(4 * a + r * 2) +
        0.042 * r ** 9 * (1 + 0.673 * cos(a * 4 - r))
      const rich = 0.423 + 0.389 * r + 0.181 * cos(3 * a + r * 5) ** 2 + 0.128 * vein
      pos.push(sin(a) * radius, height, cos(a) * radius - 0.073 * (1 - r))
      tint.push(rich + 0.179 * vein + 0.243 * r ** 7, rich + 0.176 * r ** 8, rich * 0.833)
      if (i === 0) continue
      const n = pos.length / 3 - 1
      if (j === 0) indices.push(0, n - 1, n)
      else indices.push(n - sections - 2, n - 1, n, n - sections - 2, n, n - sections - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(indices)
  smooth(geo)
  return geo
}

function petal() {
  const geometry = new T.BufferGeometry(),
    pos: number[] = [],
    colors: number[] = [],
    tri: number[] = []
  for (let j = 0; j <= 8; j++) {
    const t = j / 8
    for (let i = 0; i <= 4; i++) {
      const u = i / 2 - 1
      const r = 0.022 + 0.319 * sin(t * PI) ** 0.823
      pos.push(u * r, 0.044 * sin(t * PI) + 0.583 * t * t + 0.223 * r * u * u, t)
      colors.push(0.674 + 0.368 * t, 0.424 + 0.526 * t - 0.241 * Math.abs(u) * t, 0.217 + 0.733 * t)
      if (!i || !j) continue
      const k = j * 5 + i
      tri.push(k - 6, k - 1, k, k - 6, k, k - 5)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(tri)
  smooth(geometry)
  return geometry
}

export function lilies(parent: T.Group, water: WaveField, land: SurfaceField) {
  const rand = sequence(5488)
  const mesh = new T.InstancedMesh(
    pad(),
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.54 }),
    144,
  )
  const pads: { x: number; z: number; r: number; a: number }[] = []
  const colors = [0x326642, 0x28532d, 0x4b7127, 0x4d843d, 0x778635]
  const lotus = new Craft(parent, 'Water lily')
  const blade = petal()
  const pink = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.648 })
  for (let j = 0; j < 3; j++) {
    const n = 10 - j * 2
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + j * 1.478,
        h = 0.139 - j * 0.023
      lotus.part(
        blade,
        [0.011 * sin(a), 0.003 + 0.012 * j, 0.011 * cos(a)],
        [h * 0.863, h, h],
        j === 0 ? 0xffcedf : 0xfff0e5,
        pink,
        new T.Quaternion().setFromEuler(new T.Euler(0.21 - j * 0.328, a, 0.076, 'YXZ')),
      )
    }
  }
  lotus.ball([0, 0.056, 0], [0.042, 0.033, 0.042], 0xffb025, mat.paint)
  for (let j = 0; j < 18; j++) {
    const a = (j * tau) / 18
    lotus.ball(
      [sin(a) * 0.035, 0.076 + 0.008 * cos(a * 5), cos(a) * 0.035],
      [0.005, 0.017, 0.005],
      0xffdb51,
      mat.paint,
    )
  }
  const flower = lotus.build()
  flower.removeFromParent()
  const flowers = new Map<number, T.Group>()
  for (const [cx, cz, s] of [
    [-6.43, 4.616, 1.37],
    [-4.877, 5.166, 0.769],
    [-7.672, 2.366, 0.984],
    [5.171, -4.143, 1.671],
    [-3.911, -5.106, 1.398],
    [6.8, -2.039, 0.916],
  ] as const) {
    for (let j = 0; j < 42; j++) {
      const a = j * 2.399,
        q = Math.sqrt(rand()) * s
      const x = cx + q * cos(a),
        z = cz + q * sin(a)
      if (
        (z < 3.941 && x > -5.631 && z > 0) ||
        (x < -5 && x > -7.481 && z < 3.298 && z > 0) ||
        (x > 4 && z > -1.741)
      )
        continue
      const r = 0.108 + rand() * 0.237
      let againstBank = land.sample(x, z) > 0.016
      for (let j = 0; j < 12 && !againstBank; j++) {
        const a = (tau * j) / 12
        againstBank = land.sample(x + cos(a) * r * 1.1, z + sin(a) * r * 1.1) > 0.016
      }
      if (
        againstBank ||
        pads.length === mesh.instanceMatrix.count ||
        pads.some((o) => Math.hypot(x - o.x, z - o.z) < (r + o.r) * 1.054)
      )
        continue
      const i = pads.length
      mesh.setColorAt(i, new T.Color(colors[i % colors.length]!))
      if (rand() < 0.218 && r > 0.194) {
        const o = flower.clone()
        parent.add(o)
        flowers.set(i, o)
        o.traverse((n) => (n.raycast = () => {}))
      }
      pads.push({ x, z, a, r })
    }
  }
  mesh.name = 'Lily pads'
  mesh.count = pads.length
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.raycast = () => {}
  parent.add(mesh)
  const dummy = new T.Object3D(),
    up = v(0, 1, 0),
    n = v()
  return () => {
    for (const [i, p] of pads.entries()) {
      const { x, z, r, a } = p
      const h = water.height(x, z)
      n.set(
        water.height(x - 0.103, z) - water.height(x + 0.103, z),
        0.206,
        water.height(x, z - 0.103) - water.height(x, z + 0.103),
      ).normalize()
      dummy.position.set(x, h + 0.0036, z)
      dummy.quaternion.setFromUnitVectors(up, n)
      dummy.rotateY(a + 0.079 * sin(water.time * 0.612 + a))
      dummy.scale.setScalar(r)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      const f = flowers.get(i)
      if (f) {
        f.position.copy(dummy.position)
        f.position.y += 0.009
        f.quaternion.copy(dummy.quaternion)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

// Track immersion of each paddle. Droplets inherit tangential velocity, fall
// under gravity and retire on contact with the same moving lake surface.
export function millSpray(root: T.Group, water: WaveField) {
  const count = 180
  const mesh = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xc5e4da, transparent: true, opacity: 0.654, depthWrite: false }),
    count,
  )
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  root.add(mesh)
  mesh.name = 'Water spray'
  const droplets = Array.from({ length: count }, () => ({ p: v(), u: v(), age: -1 }))
  const { at, paddle, width } = dimensions.wheel
  const radius = paddle.center + paddle.length * 0.5
  const [x, y, z] = at as [number, number, number]
  let slot = 0,
    angle = 0
  const rng = sequence(8531),
    d = new T.Object3D()
  return {
    reset() {
      slot = angle = 0
      droplets.forEach((p) => (p.age = -1))
    },
    advance(sim: Harbor) {
      const q = sim.rotor.rotation(),
        omega = sim.rotor.angvel().x
      const next = 2 * Math.atan2(q.x, q.w)
      if (Math.abs(omega) > 0.058) {
        for (let i = 0; i < paddle.count; i++) {
          const a = (tau * (i + 0.5)) / paddle.count,
            u = cos(a + next) * radius + y
          const pz = sin(a + next) * radius + z
          const level = water.height(x, pz)
          const prev = cos(a + angle) * radius + y
          if (prev >= level && u < level) water.strike(x, pz, Math.min(0.64, 0.218 * Math.abs(omega)))
          if (prev < level && u >= level) {
            for (let j = 0; j < Math.min(14, Math.ceil(10 * Math.abs(omega))); j++) {
              const particle = droplets[slot++ % count]!
              particle.age = 0
              // Shed water off the two ends, away from the following blade.
              const side = j % 2 === 0 ? 1 : -1
              particle.p.set(x + side * (width * 0.5 + 0.021), u + 0.016, pz)
              particle.u.set(
                side * (0.043 + rng() * (side > 0 ? 0.337 : 0.105)),
                Math.abs(omega) * (0.246 + 0.406 * rng()),
                omega * (-0.914 + rng() * 0.456),
              )
            }
          }
        }
      }
      angle = next
      for (const drop of droplets) {
        if (drop.age < 0) continue
        drop.age += step
        drop.u.y -= g * step
        drop.p.addScaledVector(drop.u, step)
        if (drop.p.y < water.height(drop.p.x, drop.p.z) || drop.age > 1.109) drop.age = -1
      }
    },
    draw() {
      droplets.forEach((drop, i) => {
        d.position.copy(drop.p)
        const s = drop.age < 0 ? 0 : 0.009 + 0.007 * sin(7.311 * i) ** 2
        d.scale.set(s, 1.62 * s, s)
        d.updateMatrix()
        mesh.setMatrixAt(i, d.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}

// World-space fireflies over the reeds, and much finer dust that only
// becomes visible when crossing an opening in the tree canopy.
export function pollen(parent: T.Group, surface: SurfaceField) {
  const rand = sequence(9320)
  const sites: number[] = [],
    phase: number[] = []
  for (let i = 0; i < 2230; i++) {
    const warm = i < 246
    const x = warm ? rand() * 21.14 - 10.57 : rand() * 15 - 10.6
    const z = (rand() - 0.445) * 14.82
    const y = warm ? 0.41 + rand() ** 1.619 * 6.173 : 0.418 + rand() * 9.63
    if (warm && x > 3.54 && z > -2.4 && z < 6.03 && y < (z < 1 ? 2.95 : 1.581)) continue
    if (y < 0.36 + surface.sample(x, z)) continue
    if (warm && Math.abs(x) < 4.95 && z > 1.6 && y < 1.66) continue
    if (Math.abs(x) < 4.5 && Math.abs(z) < 2.87 && y < 4.916) continue
    sites.push(x, y, z)
    phase.push(rand() * tau, rand(), warm ? 1 : 0)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(sites, 3))
  g.setAttribute('phase', new T.Float32BufferAttribute(phase, 3))
  const pixels = { value: 1024 }
  const mesh = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { clock: skyTime, pixels },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    ${cloudBreak}
    uniform float clock,pixels;
    attribute vec3 phase;
    varying float lightness,firefly;
    void main(){
       firefly=phase.z;
       float t=clock*(.451+.51*phase.y)+phase.x;
       vec3 p=position+vec3(.33*sin(t)+.081*sin(2.235*t),.218*cos(t*.736+phase.y*11.),
                             .314*sin(t*.57-phase.x));
       vec2 q=beamPlane(p)-vec2(-.42,.88);
       float cone=exp(-.157*q.x*q.x-.176*q.y*q.y);
       vec4 eye=modelViewMatrix*vec4(p,1.);
       float blink=.5+.5*cos(1.97*t+phase.x);
       float dust=(.019+cone*1.17)*(.259+1.14*blink);
       float shine=(.013+.96*blink*blink*blink)*(.53+.71*phase.y);
       lightness=mix(dust,shine,firefly)*smoothstep(1.28,5.81,-eye.z);
       gl_Position=projectionMatrix*eye;
       float scale=pixels*projectionMatrix[1][1]/max(3.,-eye.z);
       gl_PointSize=clamp(mix(.016+.016*phase.y,.052+.073*phase.y,firefly)*scale,1.24,26.);
    }`,
      fragmentShader: `
    varying float lightness,firefly;
    void main(){
       float d=length(gl_PointCoord-.5)*2.;
       float soft=pow(max(0.,1.-d),3.);
       float core=exp(-d*d*96.);
       vec3 gold=vec3(1.73,1.03,.323);
       vec3 light=mix(gold*soft*.831,gold*.644*soft+vec3(2.92,2.17,.933)*core,firefly);
       gl_FragColor=vec4(light*lightness,1.);
    }`,
    }),
  )
  mesh.name = 'Fireflies and drifting pollen'
  const size = new T.Vector2()
  mesh.onBeforeRender = (r) => {
    pixels.value = r.getDrawingBufferSize(size).y
  }
  mesh.raycast = () => {}
  parent.add(mesh)
  return mesh
}

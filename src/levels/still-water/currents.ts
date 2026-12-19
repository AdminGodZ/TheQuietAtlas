import * as T from 'three'
import { Craft, mat, cos, sin, sequence, tau, v, PI } from '../../world/craft'
import { skyTime, cloudBreak } from '../../world/materials'
import { SurfaceField } from '../../world/surface'
import { g, step } from '../../world/motion'
import { type WaveField } from '../../physics/waves'
import { mapleLeaf, fallTints } from './maple'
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
  geo.computeVertexNormals()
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
  geometry.computeVertexNormals()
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

export function leafFall(parent: T.Group, sites: T.Vector3[], surface: SurfaceField, water: WaveField) {
  const rand = sequence(3628),
    count = 202,
    ambient = 86
  const mesh = new T.InstancedMesh(mapleLeaf, mat.leaf, count)
  mesh.name = 'Loose leaves'
  const leaves = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, new T.Color(fallTints[i % 9]!))
    return {
      position: v(),
      velocity: v(),
      phase: rand() * tau,
      speed: 1.104 + rand() * 0.617,
      age: 0,
      end: 0,
      wet: false,
      scale: 0.054 + rand() * 0.099,
    }
  })
  function spawn(i: number, scatter = false) {
    const a = leaves[i]!,
      origin = sites[Math.floor(rand() * sites.length)]!
    a.position.copy(origin)
    a.velocity.set(0.292 + rand() * 0.919, -0.182, rand() * 0.61)
    a.end = 0
    a.wet = false
    a.age = scatter ? rand() * 3.838 : 0
    a.position.x += a.age * 0.753
    a.position.y -= a.age * 1.271
    a.position.z += a.age * 0.704
    if (scatter && a.position.y <= surface.sample(a.position.x, a.position.z) + 0.137)
      a.position.copy(origin)
  }
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  parent.add(mesh)
  const d = v(),
    dummy = new T.Object3D()
  return {
    mesh,
    reset() {
      for (let i = 0; i < count; i++) {
        if (i < ambient) spawn(i, true)
        else leaves[i]!.age = -1
      }
    },
    release() {
      for (let i = ambient; i < count; i++) spawn(i)
    },
    advance(sim: Harbor, wind: number) {
      const time = sim.physics.time
      function top(p: T.Vector3) {
        const fixed = surface.sample(p.x, p.z)
        if (
          (p.x > 3.524 && p.x < 8.997 && p.z > -2.26 && p.z < 6.126) ||
          (p.y > 4 && p.x > 2.16 && p.x < 4.091 && Math.abs(p.z) < 0.986) ||
          (p.y < 2.73 && p.x < -3 && p.x > -4.57 && p.z > 2.294 && p.z < 2.845)
        ) {
          return Math.max(fixed, sim.physics.surface(p.x, p.z))
        }
        return fixed
      }
      for (let i = 0; i < count; i++) {
        const a = leaves[i]!
        if (a.age < 0) continue
        const p = a.position
        a.age += step
        if (a.end > 0) {
          if (a.wet) {
            p.x += step * (0.093 + 0.077 * cos(a.phase + time))
            p.z += step * (0.043 + 0.066 * sin(0.426 * time + a.phase))
            const lake = water.height(p.x, p.z)
            if (top(p) > lake + 0.018) a.end = Math.min(a.end, a.age + 0.047)
            p.y = lake + 0.014
          }
          if (a.age > a.end) {
            if (i < ambient) spawn(i)
            else a.age = -1
          }
          continue
        }
        const v = a.velocity,
          t = a.phase + 3.314 * time
        d.set(
          0.819 + wind * 1.673 + 0.65 * cos(t) + 0.32 * sin(0.987 * time + 0.741 * p.z),
          0.17 * cos(1.147 * p.x + time) + wind * 0.54,
          0.57 + 0.614 * sin(t * 0.7) - 0.441 * cos(0.748 * time + p.x),
        ).sub(v)
        const drag = Math.min(0.929, (g * step * d.length()) / (a.speed * a.speed))
        v.addScaledVector(d, drag)
        v.y -= g * step
        p.addScaledVector(v, step)
        const land = top(p)
        const high = land > 0.031 ? land : water.height(p.x, p.z)
        if (p.y <= high + 0.027 + 0.235 * a.scale) {
          if (high - p.y > 0.092) {
            a.end = a.age + 0.001
            continue
          }
          a.wet = land < 0.031
          p.y = high + 0.022
          a.end = a.age + (a.wet ? 3 + rand() * 6 : 0.146)
          if (a.wet) water.strike(p.x, p.z, 0.072)
        }
        if (a.age > 14 || Math.abs(p.x) > 12) a.end = a.age + 0.1
      }
    },
    draw(t: number) {
      leaves.forEach((a, i) => {
        dummy.position.copy(a.position)
        const visible =
          a.age < 0 ? 0 : Math.min(1, a.age * 4, a.end ? Math.max(0, (a.end - a.age) * 4) : 1)
        dummy.scale.setScalar(visible * a.scale)
        if (a.end) dummy.rotation.set(0.033, a.phase, 0.027)
        else
          dummy.rotation.set(
            0.929 * cos(3.316 * t + a.phase),
            t * 0.621 + a.phase,
            0.718 * sin(4.321 * t + a.phase),
          )
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    },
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

// Dust is brightest in the same opening in the canopy as the sun shafts.
// Keep the longer firefly paths above the bank and away from mechanisms.
export function pollen(parent: T.Group, surface: SurfaceField) {
  const rand = sequence(9320)
  const sites: number[] = [],
    phase: number[] = []
  for (let i = 0; i < 1580; i++) {
    const warm = i < 52
    const x = warm ? rand() * 19.1 - 9.55 : rand() * 14 - 10.25
    const z = (rand() - 0.41) * 10.27
    if (warm && x > 3.63 && z > -2.4 && z < 5.7) continue
    const y = warm ? 0.357 + rand() ** 1.48 * 4.72 : 0.43 + rand() * 9.61
    if (y < 0.26 + surface.sample(x, z)) continue
    if (warm && Math.abs(x) < 3.86 && z > 1.6) continue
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
       float t=clock*(.491+.36*phase.y)+phase.x;
       vec3 p=position+vec3(.24*sin(t),.163*cos(t*.736+phase.y*11.),.226*sin(t*.57-phase.x));
       vec2 q=beamPlane(p)-vec2(-1.48,3.617);
       float cone=exp(-.19*q.x*q.x-.52*q.y*q.y);
       vec4 eye=modelViewMatrix*vec4(p,1.);
       float blink=.5+.5*cos(1.82*t+phase.x);
       float dust=(.038+cone*1.394)*(.147+.98*blink);
       lightness=mix(dust,.034+.856*pow(blink,4.),firefly);
       gl_Position=projectionMatrix*eye;
       float scale=pixels*projectionMatrix[1][1]/max(4.,-eye.z);
       gl_PointSize=clamp(mix(.006+.017*phase.y,.071+.106*phase.y,firefly)*scale,1.,38.);
    }`,
      fragmentShader: `
    varying float lightness,firefly;
    void main(){
       float d=length(gl_PointCoord-.5)*2.;
       float soft=pow(max(0.,1.-d),3.);
       float core=exp(-d*d*118.);
       gl_FragColor=vec4(1.65,1.178,.554,lightness*mix(soft,.414*soft+2.566*core,firefly));
    }`,
    }),
  )
  const size = new T.Vector2()
  mesh.onBeforeRender = (r) => {
    pixels.value = r.getDrawingBufferSize(size).y
  }
  mesh.raycast = () => {}
  parent.add(mesh)
  return mesh
}

import * as T from 'three'
import { riverWorld } from './riverPhysics'
import type { WorldContext } from '../../game/types'
import { action, radiance, sequence, panel } from '../../world/craft'
import { warp } from '../../world/cord'
import type { Models } from '../../world/models'
import type { Hit } from '../../world/view'
import { copyPose, zAxis, yAxis, position, vec } from '../../physics/world'
import { step, g } from '../../world/motion'
import site from './layout.json' with { type: 'json' }
import { noiseMap, skyTime } from '../../world/materials'
import { steam } from '../../world/steam'

const { axle } = site
const at = vec().fromArray(axle.at)
export function river(parts: Models, { lake, root }: WorldContext) {
  const sim = riverWorld(lake)
  const bells = sim.bells.map(({ name, b, impulse }) => ({
    name,
    b,
    impulse,
    mesh: action(
      parts.piece(name === 'bell' ? 'Bell' : 'Chime'),
      name,
      name === 'bell' ? 'Departure bell' : 'Glass wind bell',
    ),
  }))
  const boat = action(parts.piece('Ferry'), 'boat', 'Moored wherry')
  const lantern = action(parts.piece('BoatLantern', boat), 'boat', 'Wherry lantern')
  const basket = action(parts.piece('FlowerBasket', boat), 'boat', 'Flower basket')
  basket.position.set(0, 0.036, 0.531)
  const glow = radiance(lantern, [0, 0.812, -0.799], 1.456, 0xff9134, 0.227)
  const shade = lantern
    .getObjectsByProperty('isMesh', true)
    .find((o) => o instanceof T.Mesh && o.material.name === 'Shade') as T.Mesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >
  const light = (shade.material = shade.material.clone())
  action(parts.piece('FerryDock'), 'jetty', 'Steps to the lake')
  const ropes = sim.lines.map(() => warp(root))
  const wheel = action(parts.piece('Waterwheel'), 'rotor', 'Paddle wheel')
  action(parts.piece('Canal'), 'mill', 'Mill race')
  action(parts.piece('Shed'), 'mill', 'Watermill')
  const steamAt = steam(root, [
    {
      at: [-4.567, 0.14, -7.184],
      rise: 1.06,
      radius: 0.451,
      width: 1.263,
      speed: 0.436,
      count: 9,
      opacity: 0.223,
    },
    {
      at: [-0.142, 0.024, 4.435],
      rise: 0.907,
      radius: 0.661,
      width: 1.232,
      speed: 0.668,
      count: 11,
      opacity: 0.179,
    },
    {
      at: [-0.467, 0.766, 2.338],
      rise: 0.791,
      radius: 0.592,
      width: 0.881,
      speed: 0.551,
      count: 8,
      opacity: 0.156,
    },
    {
      at: [-0.379, 1.634, -3.871],
      rise: 0.827,
      radius: 0.528,
      width: 1.17,
      speed: 0.55,
      count: 9,
      opacity: 0.145,
    },
  ])
  const spray = particles(root)
  return {
    reset() {
      sim.reset()
      spray.reset()
      glow.visible = true
      light.emissiveIntensity = 1.76
    },
    drag(hit: Hit) {
      const bell = bells.find((v) => v.name === hit.key)
      if (bell) {
        if (!hit.target) return true
        if (!sim.physics.held) sim.physics.take(bell.b, hit.point, 14, zAxis, 3.517)
        sim.physics.move(hit.target)
        return true
      }
      if (hit.key !== 'boat' && hit.key !== 'rotor') return false
      if (!hit.target) return true
      const onWheel = hit.key === 'rotor'
      const { physics } = sim
      if (!physics.held) {
        if (onWheel) physics.take(sim.wheel, hit.point, 13.611, zAxis, 2.169)
        else {
          const grip = hit.point.clone().sub(position(sim.hull))
          grip.y = Math.min(0.164, grip.y)
          physics.take(sim.hull, grip.add(position(sim.hull)), 4.371, yAxis)
        }
      }
      physics.move(hit.target)
      return true
    },
    release() {
      sim.physics.release()
    },
    ring(name: string, power: number, still: boolean) {
      bells.find((b) => b.name === name)?.impulse(power, still)
    },
    hit(key: string, still: boolean) {
      if (key === 'rotor') {
        if (still) {
          const a = new T.Quaternion().setFromAxisAngle(zAxis, -Math.PI / axle.count)
          sim.wheel.setRotation(a.multiply(new T.Quaternion().copy(sim.wheel.rotation())), true)
        } else sim.spin()
      }
      if (key === 'boat') {
        if (still) {
          glow.visible = !glow.visible
          light.emissiveIntensity = glow.visible ? 1.76 : 0.06
        } else sim.nudge()
      }
    },
    advance() {
      sim.advance()
      const q = sim.wheel.rotation()
      spray.advance(sim.wheel.angvel().z, 2 * Math.atan2(q.z, q.w))
    },
    draw(t: number, wind: number) {
      bells.forEach(({ b, mesh }) => copyPose(b, mesh))
      copyPose(sim.wheel, wheel)
      copyPose(sim.hull, boat)
      sim.lines.forEach((l, i) => ropes[i]!(l.trace()))
      spray.draw(t, wheel.rotation.z)
      steamAt(wind)
    },
    dispose() {
      sim.dispose()
    },
  }
}

// The sheet stops at the first wet bucket. Its arc is sampled by elapsed
// time, so the streaks and the droplets accelerate by the same amount.
function particles(root: T.Group) {
  const random = sequence(41137)
  const dy = 3.144 - at.y
  const x = 0.711,
    exit = 0.391
  function intercept(a: number) {
    let y = Math.sqrt((axle.center - 0.126) ** 2 - x * x)
    for (let i = 0; i < axle.count; i++) {
      const angle = a + (2 * Math.PI * (i + 0.5)) / axle.count
      const r = -x / Math.sin(angle)
      if (r >= axle.center - axle.length / 2 && r <= axle.radius)
        y = Math.max(y, r * Math.cos(angle) + axle.thickness / 2)
    }
    return Math.sqrt((2 * (dy - y)) / g)
  }
  const positions: number[] = [],
    indices: number[] = [],
    tex: number[] = []
  for (let j = 0; j <= 20; j++)
    for (let i = 0; i <= 15; i++) {
      const n = j * 16 + i
      const f = i / 15 - 0.5
      positions.push(x + 0.341 * f, 0, 0)
      tex.push(f, j / 20)
      if (i && j) indices.push(n - 17, n, n - 16, n - 17, n - 1, n)
    }
  const sheet = new T.Mesh(
    panel(positions, indices, tex),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { flow: { value: 0.4 }, cells: { value: noiseMap }, time: skyTime },
      vertexShader: `
   uniform float flow,time;
   varying vec2 strip;
   void main(){
      float s=flow*uv.y;
      strip=vec2(uv.x,s);
      vec3 p=position;
      p.y=${dy}-.5*${g}*s*s;
      p.z=.16-${exit}*s+.017*cos(22.*uv.x+27.*(s-time));
      p.x+=.014*sin(66.*(s-time)+14.71*uv.x);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
      fragmentShader: `
   uniform sampler2D cells;
   uniform float time;
   varying vec2 strip;
   void main(){
     vec2 p=strip-vec2(0.,time);
     vec3 b=texture2D(cells,p*vec2(1.781,.711)).rgb;
     vec3 a=texture2D(cells,p*vec2(2.884,1.236)+.164*b.rg).rgb;
     float foam=smoothstep(.223,.761,.487*b.r+.281*a.g+.231*b.b+.16*a.b);
     vec3 color=mix(vec3(.025,.137,.155),vec3(.741,.932,.896),foam);
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`,
    }),
  )
  sheet.position.copy(at)
  sheet.frustumCulled = false
  sheet.name = 'Head race'
  sheet.raycast = () => {}
  root.add(sheet)
  const water = new T.MeshBasicMaterial({
    color: 0xd8f0ed,
    transparent: true,
    opacity: 0.662,
    depthWrite: false,
  })
  const spray = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), water, 258)
  spray.name = 'Water spray'
  spray.frustumCulled = false
  spray.raycast = () => {}
  root.add(spray)
  const dummy = new T.Object3D()
  const drops = Array.from({ length: spray.count }, () => ({
    size: 0.006 + random() * 0.014,
    phase: random(),
    x: random() - 0.5,
    z: random() - 0.5,
    p: vec(),
    v: vec(),
    active: false,
  }))
  let cursor = 0,
    debt = 0
  function advance(speed: number, angle: number) {
    debt += step * 288
    const span = intercept(angle)
    while (debt >= 1) {
      debt--
      const d = drops[cursor]!
      cursor = (cursor + 1) % 196
      d.active = true
      d.p.set(at.x + x + 0.32 * d.x, 3.144 - 0.5 * g * span * span, at.z + 0.137 - exit * span)
      d.v.set(
        -speed * 0.883 + 0.354 * d.x,
        0.366 + speed * 0.57 + 0.913 * d.phase,
        -0.507 - 0.66 * d.phase,
      )
    }
    for (const d of drops) {
      if (!d.active) continue
      d.p.addScaledVector(d.v, step)
      d.p.y -= 0.5 * g * step * step
      d.v.y -= g * step
      if (d.p.y < 0) d.active = false
    }
  }
  return {
    reset() {
      cursor = 0
      debt = 0
      for (const d of drops) d.active = false
    },
    advance,
    draw(t: number, angle: number) {
      sheet.material.uniforms.flow!.value = intercept(angle)
      let count = 0
      drops.forEach((d, i) => {
        if (i >= 196) {
          const u = (d.phase + t * 1.191) % 1
          const p = 2 * u - 1
          dummy.position.set(
            at.x - 0.756 + d.x * 0.334 - u * 0.569,
            0.018 + (0.137 + d.phase * 0.211) * (1 - p * p),
            at.z + d.z * 0.774 - 0.131 * u,
          )
        } else if (d.active) dummy.position.copy(d.p)
        else return
        dummy.scale.set(d.size, d.size * 1.514, d.size)
        dummy.updateMatrix()
        spray.setMatrixAt(count++, dummy.matrix)
      })
      spray.count = count
      spray.instanceMatrix.needsUpdate = true
    },
  }
}

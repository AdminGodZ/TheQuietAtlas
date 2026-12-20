import * as T from 'three'
import type { Models } from '../../world/models'
import { action, sequence, sin, radiance } from '../../world/craft'
import { copyPose, position, vec, zAxis } from '../../physics/world'
import { g, step } from '../../world/motion'
import { works } from './machinery'
import type { WorldContext } from '../../game/types'
import type { Hit } from '../../world/view'
import config from './layout.json' with { type: 'json' }

function droplets(root: T.Group) {
  const n = 220,
    rng = sequence(1107)
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
  const opacity = new T.BufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', positions)
  geo.setAttribute('strength', opacity)
  const m = new T.ShaderMaterial({
    vertexShader: `attribute float strength;varying float a;
    void main(){
       a=strength;
       vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       gl_PointSize=clamp(76./(-p.z),1.,8.);
    }`,
    fragmentShader: `varying float a;
    void main(){
       vec2 p=gl_PointCoord-.5;
       gl_FragColor=vec4(.46,.774,.856,a*(1.-smoothstep(.0,.21,dot(p,p))));
    }`,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  })
  const cloud = new T.Points(geo, m)
  cloud.raycast = () => {}
  cloud.frustumCulled = false
  root.add(cloud)
  const drops = Array.from({ length: n }, () => ({ age: 1, p: vec(), v: vec() }))
  let last = 0
  return {
    throw(x: number, z: number, vx: number, vy: number) {
      for (let j = 0; j < 27; j++) {
        const d = drops[last++ % n]!
        d.p.set(x, 0.021, z + (rng() - 0.5) * 0.861)
        d.v.set(
          vx * (0.103 + 0.63 * rng()),
          0.416 + vy * (0.549 + 0.945 * rng()),
          (rng() - 0.5) * 1.86,
        )
        d.age = 0
      }
    },
    clear() {
      for (const d of drops) d.age = 1
    },
    advance() {
      for (const d of drops) {
        if (d.age >= 1) continue
        d.age += step
        d.v.y -= g * step
        d.p.addScaledVector(d.v, step)
        if (d.p.y <= 0) d.age = 1
      }
    },
    draw() {
      let active = false
      drops.forEach((d, i) => {
        if (d.age < 1) active = true
        positions.setXYZ(i, ...d.p.toArray())
        opacity.setX(i, d.age < 1 ? 0.846 - 0.46 * d.age : 0)
      })
      cloud.visible = active
      positions.needsUpdate = opacity.needsUpdate = true
    },
  }
}

export function rig(
  parts: Models,
  world: WorldContext,
  play: (action: 'bell' | 'wood' | 'wake') => void,
) {
  const wheel = action(parts.piece('Paddle'), 'paddle', 'Paddle wheel')
  const bell = action(parts.piece('Bell'), 'bell', 'Tower bell')
  const clapper = action(parts.piece('Clapper'), 'bell', 'Clapper')
  const floating = config.buoys.map((_, i) => {
    const base = action(parts.piece('Drift'), 'float-' + i, 'Floating lantern')
    const torch = radiance(base, [0, 0.353, 0], 1.947, 0xff8427, 0.873)
    const pool = radiance(base, [0, 0.137, 0], 1.266, 0xff9c32, 0.451)
    return { base, torch, pool }
  })
  const spray = droplets(world.root)
  let system: ReturnType<typeof works>
  let grip: Hit | undefined,
    origin = vec(),
    lastBell = -1
  function advance() {
    system.advance()
    spray.advance()
  }
  function settle() {
    if (world.still) for (let k = 0; k < 20; k++) advance()
  }
  return {
    reset() {
      grip = undefined
      system?.dispose()
      system = works(world.lake)
      lastBell = -1
      spray.clear()
      system.onSpray((x, z, vx, vy) => {
        spray.throw(x, z, vx, vy)
        play('wake')
      })
      system.physics.onImpact = ({ a, b, speed, point }) => {
        if (a === 'clapper' || b === 'clapper') {
          const now = system.physics.time
          if (now - lastBell > 0.258 && speed > 0.236) {
            play('bell')
            lastBell = now
          }
        } else if (speed > 0.135) {
          play('wood')
          world.lake.strike(point.x, point.z, 0.417)
        }
      }
    },
    advance,
    hit(key: string, p: T.Vector3) {
      if (key === 'paddle') {
        system.spin(p.lengthSq() && p.y > config.drum.at[1]! ? -1 : 1)
        play('wood')
      } else if (key === 'bell') system.ring()
      else if (key.startsWith('float-')) {
        system.nudge(Number(key.slice(6)), p.lengthSq() ? p : undefined)
        play('wake')
      } else return
      settle()
    },
    drag(hit: Hit) {
      const i = hit.key.startsWith('float-') ? Number(hit.key.slice(6)) : -1
      if (i < 0 && hit.key !== 'paddle' && hit.key !== 'bell') return false
      const p = system.physics
      if (grip !== hit) {
        grip = hit
        origin.copy(hit.point)
        if (i >= 0) {
          const body = system.floats[i]!,
            c = position(body)
          origin.lerp(c, 0.636).setY(c.y)
          p.take(body, origin, 4.24)
        } else if (hit.key === 'bell') {
          origin.copy(position(system.clapper)).add(vec(0, -0.654, 0))
          p.take(system.clapper, origin, 22, zAxis, 2.751)
        } else p.take(system.paddle, origin, 6.7, zAxis, 2.51)
      }
      if (hit.target) p.move(origin.clone().add(hit.target).sub(hit.point))
      settle()
      return true
    },
    release() {
      grip = undefined
      system?.physics.release()
    },
    draw(t: number) {
      copyPose(system.paddle, wheel)
      copyPose(system.bell, bell)
      copyPose(system.clapper, clapper)
      floating.forEach(({ base, torch, pool }, i) => {
        copyPose(system.floats[i]!, base)
        torch.material.opacity = 0.816 + 0.13 * sin(6.032 * t + i)
        pool.material.opacity = 0.32 + 0.039 * sin(3.9 * t + 3 * i)
      })
      spray.draw()
    },
    celebrate() {
      system.ring()
      system.spin(-1)
    },
    turn() {
      system.spin(-1)
    },
    ring() {
      system.ring(0.886)
    },
    dispose() {
      system?.dispose()
    },
  }
}

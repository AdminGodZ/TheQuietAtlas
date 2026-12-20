import * as T from 'three'
import { action, sequence } from '../../world/craft'
import type { Models } from '../../world/models'
import { position, copyPose, vec, zAxis, yAxis } from '../../physics/world'
import { spa, bathLevel } from './floats'
import type { WaveField } from '../../physics/waves'
import type { Hit } from '../../world/view'
import { g, clamp } from '../../world/motion'
import { stream } from './water'
import { flight } from './hydraulics'
import site from './layout.json' with { type: 'json' }

const { rocker } = site
export function garden(parts: Models, root: T.Group, fields: WaveField[], knock: () => void) {
  const { piece } = parts
  const rig = spa(fields),
    { physics, pail, trough, fruit } = rig
  const bucket = action(piece('Bucket'), 'bucket', 'Cedar bucket')
  const stalk = action(piece('Rocker'), 'rocker', 'Tipping bamboo')
  action(piece('Bamboo'), 'rocker', 'Bamboo fountain')
  action(piece('Wharf'), 'grove', 'Landing')
  const oranges = fruit.map((_, i) => action(piece('Yuzu'), 'fruit-' + i, 'Floating yuzu'))
  const f = {
    lip: vec().fromArray(rocker.source),
    direction: vec(0, 0, 1),
    width: 0.039,
    speed: rocker.speed,
    end: bathLevel(3),
    round: true,
    target: 3,
  }
  const jet = stream(f)
  // The fixed supply terminates at the hollow trough. The lower lip
  // moves as it empties, so the outflow is released in world coordinates.
  root.add(jet)
  jet.raycast = () => {}
  const droplets = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.021, 0),
    new T.MeshBasicMaterial({ color: 0xb2ebed }),
    47,
  )
  droplets.name = 'Water spray'
  droplets.raycast = () => {}
  droplets.frustumCulled = false
  root.add(droplets)
  const rand = sequence(1217)
  const drops = Array.from({ length: 47 }, () => ({ p: vec(), v: vec(), age: -1 }))
  const target = new T.Object3D()
  let grabbed = '',
    spray = 0
  function advance(dt: number) {
    rig.advance(knock)
    const wet = trough.emptying && trough.filled > 0.001
    const alpha = trough.pitch()
    if (wet) spray += dt * 173
    for (const d of drops) {
      if (d.age >= 0) {
        d.age += dt
        d.p.addScaledVector(d.v, dt)
        d.p.y -= 0.5 * g * dt * dt
        d.v.y -= g * dt
        if (d.p.y < bathLevel(3)) d.age = -1
      }
      if (spray >= 1 && d.age < 0) {
        d.p
          .set(rocker.length - rocker.tail, -rocker.radius + 0.029, 0.156 * (rand() - 0.5))
          .applyAxisAngle(zAxis, alpha)
          .add(position(trough.b))
        d.v.set(0.626 + rand() * 0.52, -0.041, 0.261 * (rand() - 0.5)).applyAxisAngle(zAxis, alpha)
        d.age = 0
        spray--
      }
    }
    if (!wet) spray = 0
  }
  function body(key: string) {
    return key === 'rocker'
      ? trough.b
      : key === 'bucket'
        ? pail
        : key.startsWith('fruit-')
          ? fruit[Number(key.slice(6))]?.b
          : undefined
  }
  let next = 0
  return {
    advance,
    reset() {
      rig.reset()
      fields.forEach((f) => f.reset())
      drops.forEach((d) => (d.age = -1))
      grabbed = ''
      next = spray = 0
    },
    hit(key: string, still: boolean) {
      const b = key === 'yuzu' ? fruit[next++ % fruit.length]!.b : body(key)
      if (!b) return false
      if (still) {
        if (b === trough.b) {
          const a = trough.pitch() > 0.01 ? rocker.low : rocker.pitch
          b.setRotation(new T.Quaternion().setFromAxisAngle(zAxis, a), true)
          knock()
        } else
          b.setRotation(
            new T.Quaternion()
              .copy(b.rotation())
              .premultiply(new T.Quaternion().setFromAxisAngle(yAxis, 0.904)),
            true,
          )
      } else rig.push(b)
      return true
    },
    drag(hit: Hit, still: boolean) {
      const b = body(hit.key)
      if (!b || still) return false
      if (!hit.target) return true
      const pivot = b === trough.b
      if (!grabbed) {
        physics.take(
          b,
          pivot ? hit.point : position(b),
          pivot ? 16.322 : 4.514,
          pivot ? zAxis : yAxis,
          pivot ? 3.71 : undefined,
        )
        grabbed = hit.key
      }
      physics.move(hit.target)
      return true
    },
    release() {
      physics.release()
      grabbed = ''
    },
    draw(t: number) {
      copyPose(pail, bucket)
      copyPose(trough.b, stalk)
      fruit.forEach(({ b }, i) => copyPose(b, oranges[i]!))
      const distance = rocker.source[1]! - rocker.at[1]! - 0.691 * Math.tan(trough.pitch()) + 0.034
      const duration = Math.sqrt((2 * distance) / g)
      jet.geometry.setDrawRange(
        0,
        144 * clamp(Math.round((35 * (duration + 0.173)) / (flight(f) + 0.201)), 1, 35),
      )
      jet.material.uniforms.time!.value = t
      let n = 0
      for (const d of drops) {
        if (d.age < 0) continue
        target.position.copy(d.p)
        target.scale.set(1, 1.854, 1)
        target.updateMatrix()
        droplets.setMatrixAt(n++, target.matrix)
      }
      droplets.count = n
      droplets.instanceMatrix.needsUpdate = true
    },
    dispose() {
      physics.dispose()
    },
  }
}

import * as T from 'three'
import { Craft, action, mat, PI, sin, cos, tau, sequence } from '../../world/craft'
import { gold, ink, cream, chestnut, rail, forest } from './design'
import { Pivot, g, step, fallTime, fallDistance, exitSpeed, Discharge } from './mechanics'

// Auxiliary outlet on the maintenance walk. The valve meters the aperture;
// the arc leaving the nozzle follows the head of water in the cistern.
export function spillway(root: T.Group) {
  const h = new Craft(root, 'Cast iron supply')
  const spindle = new Craft(h.root, 'Sluice wheel', [1.152, 1.796, 1.801])
  const enamel = 0xab3323
  spindle.ring([0, 0, 0], 0.254, 0.033, enamel, mat.gold)
  spindle.rod([0, 0, -0.105], [0, 0, 0.06], 0.081, gold)
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    spindle.rod([0, 0, 0], [0.241 * cos(a), 0.241 * sin(a), 0], 0.021, enamel)
  }
  spindle.rod([0, 0.232, 0], [0, 0.232, 0.112], 0.021, gold)
  spindle.ball([0, 0.232, 0.11], [0.039, 0.039, 0.057], chestnut, mat.wood)
  spindle.build()
  h.box([1.364, 1.792, 1.363], [0.431, 0.69, 0.35], 0x5b5653, mat.stone)
  h.rod([1.152, 1.796, 1.364], [1.152, 1.796, 1.809], 0.076, ink)
  h.line(
    [
      [1.462, 2.217, 0.06],
      [1.372, 2.17, 1.287],
      [1.263, 2.155, 1.648],
      [1.027, 2.078, 1.798],
      [0.65, 2.043, 1.972],
    ],
    0.074,
    forest,
    mat.copper,
  )
  const spout = new T.Vector3(0.621, 2.034, 1.982)
  h.rod([0.726, 2.049, 1.932], spout.toArray(), 0.101, gold)
  h.rod([0.674, 2.041, 1.951], [0.613, 2.033, 1.986], 0.083, ink)
  h.rod([1.46, 2.12, 1.277], [1.46, 1.911, 1.431], 0.067, ink)
  h.rod([1.454, 2.128, 1.317], [1.454, 2.128, 1.605], 0.154, rail)
  h.rod([1.454, 2.128, 1.594], [1.454, 2.128, 1.617], 0.128, cream, mat.paint)
  h.ring([1.454, 2.128, 1.621], 0.139, 0.018, gold)
  for (let i = 0; i < 13; i++) {
    const a = (i / 12 - 0.5) * 1.436 * PI
    h.rod(
      [1.454 + 0.085 * sin(a), 2.128 + 0.085 * cos(a), 1.63],
      [1.454 + 0.116 * sin(a), 2.128 + 0.116 * cos(a), 1.63],
      0.005,
      ink,
      mat.paint,
    )
  }
  const needle = new Craft(h.root, 'Pressure', [1.454, 2.128, 1.633])
  needle.rod([0, -0.026, 0], [0, 0.107, 0], 0.009, enamel, mat.paint, 0.003)
  needle.build()
  for (const side of [-1, 1]) {
    const z = 1.18 * side
    h.rod([-1.688, 2.047, z], [-1.684, 1.891, z], 0.013, gold)
  }
  // Insulated conduit passes over the walkway. Each saddle is pinned into the arch.
  for (let i = 0; i < 3; i++) {
    const x = -1.601 - 0.093 * i
    const y = 2.529 - 0.058 * i
    h.rod([x, y, -1.933], [x, y, 1.494], 0.024, i === 1 ? gold : ink)
    for (const z of [-1.3, -0.16, 1.119]) {
      h.rod([x, y, z], [x - 0.091, y + 0.154, z], 0.013, ink)
      h.ring([x, y, z], 0.031, 0.009, 0xcfcec6)
    }
  }
  action(h.build(), 'valve', 'Sluice wheel')
  const valve = new Pivot(0, 9, 25, 2.76, 0)
  const exit = exitSpeed(0.408, 0.925)
  const bed = 0.695,
    life = fallTime(spout.y - bed),
    sprayTime = 0.18
  const opening = new Discharge(life + sprayTime)
  const random = sequence(4644)
  const particles = Array.from({ length: 321 }, () => ({
    phase: random(),
    speed: exit * (0.94 + 0.12 * random()),
    jitter: random() - 0.5,
  }))
  const jet = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshBasicMaterial({
      color: 0xe0f8f9,
      blending: T.NormalBlending,
      transparent: true,
      opacity: 0.393,
      depthWrite: false,
    }),
    particles.length,
  )
  jet.raycast = () => {}
  jet.frustumCulled = false
  root.add(jet)
  const sprite = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0),
    velocity = new T.Vector3()
  let remaining = 0
  const aperture = () => sin((PI * 0.5 * valve.angle) / valve.limit)
  return {
    valve,
    reset() {
      valve.stop()
      remaining = 0
      opening.fill(0)
      jet.visible = false
    },
    emit() {
      const flow = aperture()
      opening.emit(flow)
      remaining = flow > 0.0001 ? life + sprayTime : remaining - step
    },
    turn(open = valve.target === 0) {
      valve.target = open ? 2.76 : 0
    },
    animate(time: number, still: boolean) {
      spindle.root.rotation.z = -valve.angle
      needle.root.rotation.z = 1.6 - valve.angle * 1.131
      if (still) {
        opening.fill(aperture())
        remaining = aperture() ? life + sprayTime : 0
      }
      jet.visible = remaining > 0
      if (!jet.visible) return
      for (const [i, p] of particles.entries()) {
        const t = (life + sprayTime) * ((p.phase + time / (life + sprayTime)) % 1)
        const portion = opening.sample(t)
        const travel = Math.min(t, life)
        const x = spout.x - p.speed * 0.91 * travel
        const y = spout.y - fallDistance(travel) + p.jitter * 0.054
        const z = spout.z + p.speed * 0.414 * travel + p.jitter * (0.14 + travel * 0.09)
        sprite.position.set(x, y, z)
        if (t < life) {
          velocity.set(-p.speed * 0.91, -g * t, p.speed * 0.414)
          // A continuous, incompressible stream thins as it accelerates.
          const r = 0.029 * Math.sqrt((portion * exit) / velocity.length())
          sprite.scale.set(r, r * (1.68 + 5.61 * t), r)
          sprite.quaternion.setFromUnitVectors(axis, velocity.normalize())
        } else {
          const u = t - life
          sprite.position.x += u * p.jitter * 2.57
          sprite.position.y += 0.5 * g * sprayTime * u - fallDistance(u)
          sprite.position.z += u * (0.43 + 0.98 * p.jitter)
          sprite.scale.setScalar(0.027 * portion * sin((PI * u) / sprayTime))
        }
        sprite.updateMatrix()
        jet.setMatrixAt(i, sprite.matrix)
      }
      jet.instanceMatrix.needsUpdate = true
    },
  }
}

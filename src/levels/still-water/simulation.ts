import type R from '@dimforge/rapier3d'
import { type Vector3, Quaternion } from 'three'
import {
  Physics,
  engine,
  box,
  cylinder,
  position,
  pointOn,
  turn,
  xAxis,
  yAxis,
  zAxis,
  vec,
  type Position,
} from '../../physics/world.ts'
import { WaveField, HullOpening } from '../../physics/waves.ts'
import { floatHull, hydrostatics, floatBall, paddleTorque } from '../../physics/water.ts'
import { Tether } from '../../physics/tether.ts'
import { clamp, step } from '../../world/motion.ts'
import dimensions from './dimensions.json' with { type: 'json' }
import { posts } from './rules.ts'

export const boatPull = 3.35
const { pier, boat, tray, porthole, window: bay, wheel } = dimensions
const { mass, probes } = hydrostatics(boat.stations)
const pi = Math.PI
const at = (values: number[]) => values as Position
const origin = vec(...at(tray.origin))
export const catchRadius = 0.134
export const buoyRadius = 0.251
export const glass = [-0.441, 0, 0.446].map((x, i) =>
  vec(x, catchRadius + tray.thickness + 0.008, (i - 1) * 0.077).add(origin),
)
export const anchors = boat.lines.map(({ z, length }, i) => ({
  pin: vec(boat.pinX, boat.pinY, z),
  hook: vec(boat.cleat[0]!, boat.cleat[1]!, boat.cleat[2]! * (i ? 1 : -1)),
  length,
}))
export const bayPositions = bay.bays.map(([x, z, theta]) =>
  [-1, 1].map((sign) => {
    const plane = turn(yAxis, theta!)
    const pos = vec(bay.hinge * sign, bay.y, bay.offset)
      .applyQuaternion(plane)
      .add(vec(x, 0, z))
    const center = vec(-sign * (bay.width / 2 + 0.009), 0, 0).applyQuaternion(plane)
    return { pos, sign, plane, center, open: 2.88 * sign }
  }),
)
const hullPoints = new Float32Array(
  boat.stations.flatMap((row) => {
    const [z, w, bottom, top] = atStation(row)
    return [-1, 1].flatMap((s) =>
      [0, 0.26, 0.5, 0.766, 1].flatMap((f) => [s * w * f, bottom + (top - bottom) * f ** 2.18, z]),
    )
  }),
)
function atStation(a: number[]) {
  return a as [number, number, number, number]
}
export function angle(body: R.RigidBody, axis: Vector3) {
  const q = body.rotation()
  const a = 2 * Math.atan2(q.x * axis.x + q.y * axis.y + q.z * axis.z, q.w)
  return Math.atan2(Math.sin(a), Math.cos(a))
}
function pierAndHouse(p: Physics) {
  const middle = (pier.near + pier.far) / 2
  p.solid('jetty', box(pier.right - pier.left, 0.44, pier.near - pier.far), [
    0,
    pier.floor - 0.22,
    middle,
  ])
  p.solid('rubbing strake', box(0.221, 0.203, 2.487, 0.031), [pier.right + 0.064, 0.098, middle])
  for (const x of [-5.23, -3.72, -1.86, 0, 1.86, 3.72, 5.23]) {
    p.solid('pile', cylinder(0.138, 1.222), [x, -0.226, 3.416])
  }
  for (const x of posts) p.solid('quay light', cylinder(0.342, 1.107), [x, pier.floor + 0.5535, 3.29])
  for (const a of anchors) {
    p.solid('post', cylinder(0.134, 1.981), [boat.postX, 0.225, a.pin.z])
    p.solid('fender', cylinder(0.161, 0.285), [5.57, 0.079, a.pin.z + Math.sign(a.pin.z - 2) * 0.185])
  }
  p.solid('floor', box(7.14, 0.37, 3.277), [0, 0.272, -0.0935])
  for (const s of [-1, 1]) {
    p.solid('side wall', box(0.173, 2.637, 3.65), [s * 3.497, 1.704, 0])
    p.solid('front wall', box(2.448, 2.536, 0.134), [s * 2.332, 1.737, 1.81])
  }
  p.solid('rear wall', box(7.102, 2.627, 0.14), [0, 1.714, -1.791])
  p.solid('lintel', box(2.211, 0.249, 0.215), [0, 2.816, 1.795])
  p.solid('bank', box(8.237, 0.89, 1.49), [-0.79, 0.11, -2.433])
  p.solid('root ball', cylinder(0.609, 3.248), [-5.841, 1.74, -0.175])
  // Raised edges around the old work tray. The three glass floats inside
  // are separate rigid bodies, free to hit and roll against one another.
  p.solid(
    'table',
    box(tray.width, tray.thickness, tray.depth),
    origin
      .clone()
      .add(vec(0, tray.thickness / 2, 0))
      .toArray(),
  )
  for (const s of [-1, 1]) {
    const center = origin.clone().add(vec(0, tray.wallHeight / 2, 0))
    p.solid(
      'tray side',
      box(tray.rail, tray.wallHeight, tray.depth),
      center
        .clone()
        .add(vec((s * (tray.width - tray.rail)) / 2, 0, 0))
        .toArray(),
    )
    p.solid(
      'tray side',
      box(tray.width, tray.wallHeight, tray.rail),
      center.add(vec(0, 0, (s * (tray.depth - tray.rail)) / 2)).toArray(),
    )
  }
}
function launch(p: Physics) {
  const boatBody = p.body('boat', at(boat.origin), turn(yAxis, boat.heading), 0.176, 1.02)
  // The hull has one convex envelope. Its ballast and inertia are independent
  // of the render tessellation and the small safety margin on the gunwales.
  const hull = engine.ColliderDesc.roundConvexHull(hullPoints, 0.038)!
  hull.setMassProperties(
    mass,
    vec(0, -0.052, 0),
    vec(0.674 * mass, 0.755 * mass, 0.179 * mass),
    new Quaternion(),
  )
  p.shape('hull', boatBody, hull.setFriction(0.338).setRestitution(0.183))
  for (const s of [-1, 1])
    p.shape('stem', boatBody, cylinder(0.069, 0.655).setDensity(0), [0, 0.51, s * 1.81])
  for (const { hook } of anchors) {
    p.shape('cleat', boatBody, engine.ColliderDesc.ball(0.067).setDensity(0), hook.toArray())
  }
  return boatBody
}

function fittings(p: Physics) {
  const rotor = p.body('wheel', at(wheel.at), undefined, 0, 0.164)
  p.shape(
    'wheel',
    rotor,
    cylinder(wheel.radius, wheel.width).setMass(115),
    [0, 0, 0],
    turn(zAxis, pi / 2),
  )
  p.hinge(rotor, xAxis)
  const fish = p.body('vane', at(dimensions.vane), undefined, 0, 1.541)
  p.shape('vane', fish, box(1.524, 0.563, 0.224).setMass(2.18), [0.056, -0.184, 0])
  p.hinge(fish, yAxis)
  const bell = p.body('bell', at(dimensions.bell), undefined, 0, 0.676)
  p.shape('bell', bell, cylinder(0.167, 0.336).setMass(1.791), [0, -0.499, 0])
  p.shape('bell tail', bell, box(0.095, 0.422, 0.034).setMass(0.041), [0, -0.962, 0])
  p.hinge(bell, zAxis, [-0.471, 0.471])
  const [x, y, z] = at(porthole.center)
  const door = p.body('door', [porthole.hinge, y, z], undefined, 0.16, 0.31, false)
  p.shape(
    'door',
    door,
    cylinder(porthole.radius, 0.159).setMass(63),
    [x - porthole.hinge, 0, 0],
    turn(xAxis, pi / 2),
  )
  const latch = p.hinge(door, yAxis, [0, 1.759])
  const handle = pointOn(door, vec(...at(porthole.knocker)))
  const knocker = p.body('knocker', handle.toArray(), undefined, 1.87, 2.41, false)
  p.shape(
    'brass ring',
    knocker,
    cylinder(0.151, 0.046).setMass(0.531),
    [0, -0.191, 0],
    turn(xAxis, pi / 2),
  )
  // The small striker is a second joint on a much heavier swinging door.
  knocker.setAdditionalSolverIterations(16)
  const hinge = p.hinge(knocker, xAxis, [-0.947, 0], vec(), door)
  hinge.configureMotorVelocity(0, 0.64)
  const shutters = bayPositions.map((pair, i) =>
    pair.map(({ pos, open, center, plane }, j) => {
      const body = p.body('shutter-' + i + '-' + j, pos.toArray())
      p.shape(
        'cedar',
        body,
        box(bay.width, bay.height, bay.depth, 0.011).setMass(4.265),
        center.toArray(),
        plane,
      )
      const joint = p.hinge(body, yAxis, [Math.min(open, 0), Math.max(open, 0)])
      body.setRotation(turn(yAxis, open), true)
      return { body, joint, open, plane }
    }),
  )
  return { rotor, fish, bell, door, knocker, latch, shutters }
}
function furnishings(p: Physics) {
  const { tea, cabinet } = dimensions
  const kettle = p.body('tea', at(tea.at), undefined, 0.66, 0.947)
  p.shape('teapot', kettle, cylinder(0.195, 0.239).setMass(1.683), [0, 0.126, 0])
  p.shape(
    'pot handle',
    kettle,
    cylinder(0.112, 0.043).setDensity(0),
    [-0.171, 0.132, 0],
    turn(xAxis, pi / 2),
  )
  p.shape(
    'spout',
    kettle,
    engine.ColliderDesc.capsule(0.061, 0.039).setDensity(0),
    [0.246, 0.156, 0.013],
    turn(zAxis, -0.558),
  )
  const saucer = p.hinge(kettle, yAxis, tea.limits as [number, number])
  p.solid('tea table', box(1.481, 0.116, 0.875), [-2.288, 0.953, 0.413])
  p.solid('tea mat', box(1.066, 0.04, 0.607), [-2.358, 1.031, 0.466])
  for (const x of tea.cups) p.solid('cup', cylinder(0.091, 0.151), [x, 1.128, 0.679])
  const drawers = cabinet.x.flatMap((x, side) => {
    const travel = cabinet.travel[side]!
    for (let j = 0; j < 3; j++)
      p.solid('shelf', box(1.721, 0.079, 0.612), [x, 0.554 + 0.268 * j, cabinet.z])
    return cabinet.rows.map((y, row) => {
      const key = 'drawer-' + (side * 2 + row)
      const body = p.body(key, [x, y, cabinet.z], undefined, 0.89, 0.48)
      p.shape('drawer', body, box(1.565, 0.161, 0.57, 0.007).setMass(2.317), [0, 0, 0.0095])
      for (const s of [-1, 1])
        p.shape('pull', body, box(0.121, 0.101, 0.065, 0.008).setDensity(0), [0.448 * s, -0.016, 0.326])
      const joint = p.slide(body, zAxis, travel)
      return { joint, body, travel, goal: 0 }
    })
  })
  return {
    kettle,
    drawers,
    pour(yaw: number) {
      saucer.configureMotorPosition(clamp(yaw, ...(tea.limits as [number, number])), 49, 13.337)
      kettle.wakeUp()
    },
    slide(i: number, amount: number) {
      const d = drawers[i]!
      d.goal = clamp(amount, 0, d.travel)
      d.joint.configureMotorPosition(d.goal, 117, 21.385)
      d.body.wakeUp()
    },
  }
}
// Five independently hinged bob weights. Impacts and angular response come
// from the contact solver; there is no scripted exchange of velocity.
function cradle(p: Physics) {
  const { pivot, radius, spacing, length, mass, tableY, half, depth } = dimensions.cradle
  const [x, y, z] = at(pivot)
  p.solid('bench', box(2 * half, 0.116, depth), [x, tableY - 0.058, z])
  for (const sign of [-1, 1])
    for (const edge of [-1, 1]) {
      p.solid('frame', cylinder(0.026, y - tableY), [
        x + sign * 1.133,
        (y + tableY) * 0.5,
        z + 0.305 * edge,
      ])
    }
  return Array.from({ length: 5 }, (_, i) => {
    const key = 'bob-' + i
    const b = p.body(key, [x + spacing * (i - 2), y, z], undefined, 0.022, 0.068, false)
    p.shape(
      key,
      b,
      engine.ColliderDesc.ball(radius).setMass(mass).setFriction(0.018).setRestitution(0.977),
      [0, -length, 0],
    )
    // A hard pull can swing several weights to one side at once. Their
    // collars and taut wire pairs can then contact a neighbouring ball.
    const eye = vec(0, -length + 0.136, 0)
    p.shape('collar', b, engine.ColliderDesc.capsule(0.028, 0.025).setDensity(0), [
      0,
      -length + 0.114,
      0,
    ])
    for (const side of [-1, 1]) {
      const pin = vec(0, 0, 0.305 * side)
      const axis = pin.clone().sub(eye)
      p.shape(
        'wire',
        b,
        engine.ColliderDesc.capsule(axis.length() / 2, 0.0058).setDensity(0),
        pin.lerp(eye, 0.5).toArray(),
        new Quaternion().setFromUnitVectors(yAxis, axis.normalize()),
      )
    }
    b.setAdditionalSolverIterations(12)
    p.hinge(b, zAxis, [-1.23, 1.23])
    return b
  })
}
export function harborWorld(lake = new WaveField()) {
  lake.reset()
  const physics = new Physics()
  pierAndHouse(physics)
  const boatBody = launch(physics)
  const opening = new HullOpening(boat.stations)
  lake.hull = opening
  const quayEdge = (point: Vector3, toWorld: Quaternion, toLocal: Quaternion, center: Vector3) => {
    // The hemp wraps the rounded edge of the eastern rubbing board.
    point.sub(center).applyQuaternion(toLocal)
    const u = point.z / (boat.length / 2)
    const beam = boat.maxWidth * 0.5 * (1 - 0.93 * Math.abs(u) ** 2.14)
    const top = 0.43 + 0.222 * u * u + 0.026 * u + 0.064
    // Route over the lee gunwale using the cursor-independent local
    // section, including the strake, line radius and top bead.
    point.x = Math.min(point.x, -beam - 0.081 + 1.29 * Math.max(0, point.y - top))
    point.applyQuaternion(toWorld).add(center)
    point.x = Math.max(point.x, pier.right + 0.047 - 2 * Math.max(0, point.y - pier.floor - 0.041))
  }
  const lines = anchors.map(
    ({ pin, hook, length }) => new Tether(physics, boatBody, pin, hook, length, quayEdge),
  )
  const active = fittings(physics)
  const pendulums = cradle(physics)
  const room = furnishings(physics)
  room.pour(0)
  room.drawers.forEach((_, i) => room.slide(i, 0))
  const floats = glass.map((pt, i) => {
    const key = 'float-' + i
    const ball = physics.body(key, pt.toArray(), undefined, 0.249, 0.863)
    physics.shape(
      key,
      ball,
      engine.ColliderDesc.ball(catchRadius).setMass(0.683).setRestitution(0.524).setFriction(0.276),
    )
    return ball
  })
  const buoy = physics.body('buoy', [6.35, 0.061, 4.883], undefined, 0.216, 1.18)
  physics.shape(
    'buoy',
    buoy,
    engine.ColliderDesc.ball(buoyRadius).setMass(24).setFriction(0.438).setRestitution(0.331),
  )
  physics.line(buoy, vec(6.35, -1.027, 4.883), vec(0, -0.215, 0), 1.178)

  function shutter(i: number, closed: boolean | number) {
    for (const { joint, open, body } of active.shutters[i]!) {
      joint.configureMotorPosition(open * (1 - clamp(Number(closed), 0, 1)), 54, 13.7)
      body.wakeUp()
    }
  }
  active.shutters.forEach((_, i) => shutter(i, false))
  function unlock(value: boolean) {
    active.latch.configureMotorPosition(value ? 1.654 : 0, 114, 43)
    active.door.wakeUp()
  }
  unlock(false)
  let shaft = 0
  const impulses = new Map<string, number>()
  function stepWorld(gust = 0) {
    for (const [key, amount] of impulses) strike(key, amount)
    impulses.clear()
    floatHull(boatBody, probes, lake)
    floatBall(buoy, buoyRadius, lake)
    for (const rope of lines) rope.pull()
    const before = angle(active.rotor, xAxis)
    // A slow local current passes under the mill. A fast paddle sees
    // opposing drag, while the same water can start a resting wheel.
    const torque = paddleTorque(
      lake,
      at(wheel.at),
      wheel.paddle,
      before,
      active.rotor.angvel().x,
      -0.094,
    )
    active.rotor.applyTorqueImpulse(vec(torque * step, 0, 0), true)
    const wind = 0.23 + 0.21 * Math.sin(physics.time * 0.879) + gust * 0.798
    active.fish.applyTorqueImpulse(
      vec(0, 0.362 * Math.sin(wind - angle(active.fish, yAxis)) * step, 0),
      true,
    )
    const v = Math.max(...pendulums.map((b) => Math.abs(b.angvel().z)))
    physics.advance(Math.max(1, Math.ceil((v * 0.727 * step) / 0.0038)))
    const travel = angle(active.rotor, xAxis) - before
    shaft += Math.atan2(Math.sin(travel), Math.cos(travel))
    lake.time = physics.time
  }

  // Collect pointer samples at the fixed rate. Bound the player's effort
  // before integration, leaving Rapier in control of all resulting velocities.
  function nudge(key: string, amount = 1) {
    if (Number.isFinite(amount)) impulses.set(key, clamp((impulses.get(key) ?? 0) + amount, -1, 1))
  }
  function swing(body: R.RigidBody, target: number, maxChange: number) {
    const arm = vec().copy(body.worldCom()).sub(position(body))
    const dv = clamp(target - body.angvel().z, -maxChange, maxChange)
    const tangent = vec().crossVectors(zAxis, arm)
    body.applyImpulse(tangent.multiplyScalar(dv * body.mass()), true)
  }
  function spin(body: R.RigidBody, axis: Vector3, impulse: number, inertia: number, limit: number) {
    const speed = axis.dot(body.angvel())
    const available = Math.max(0, limit - Math.sign(impulse) * speed)
    body.applyTorqueImpulse(
      axis.clone().multiplyScalar(clamp(impulse, -available * inertia, available * inertia)),
      true,
    )
  }
  function strike(key: string, amount: number) {
    switch (key) {
      case 'boat': {
        const push = vec(44 * amount, 0, 23 * amount)
        const point = position(boatBody).add(vec(0.3, 0.467, 0.51))
        const along = push.clone().normalize().dot(boatBody.velocityAtPoint(point))
        boatBody.applyImpulseAtPoint(push.multiplyScalar(clamp(1 - along / 0.798, 0, 1)), point, true)
        break
      }
      case 'buoy': {
        const free = clamp((buoy.translation().y + 0.04) / 0.078, 0, 1)
        const gain = clamp(1 + buoy.linvel().y / 0.697, 0, 1)
        buoy.applyImpulse(vec(0.552, -6.823, 0.115).multiplyScalar(free * gain * amount), true)
        break
      }
      case 'door':
        if (active.knocker.angvel().x > -3.48) {
          const lift = vec(0, 0, 0.592 * amount).applyQuaternion(active.door.rotation())
          active.knocker.applyImpulse(lift, true)
        }
        break
      case 'bell':
        swing(active.bell, 1.884 * Math.sign(amount), 1.81 * Math.abs(amount))
        break
      case 'wheel':
        spin(active.rotor, xAxis, 117 * amount, 0.5 * active.rotor.mass() * wheel.radius ** 2, 3.21)
        break
      case 'vane':
        spin(active.fish, yAxis, 0.855 * amount, 0.43, 5.79)
        break
      default:
        if (key.startsWith('bob-')) {
          const idx = Number(key.slice(4))
          swing(pendulums[idx]!, (idx < 2 ? -1 : 1) * 3.16 * amount, 3.46)
        }
        if (key.startsWith('float-')) {
          const ball = physics.bodies.get(key)!
          const impulse = vec(
            (origin.x - ball.translation().x >= 0 ? 1 : -1) * 0.371 * amount,
            0,
            0.139 * amount,
          )
          const along = impulse.clone().normalize().dot(ball.linvel())
          ball.applyImpulse(impulse.multiplyScalar(clamp(1 - along / 1.148, 0, 1)), true)
        }
    }
  }
  return {
    get shaft() {
      return shaft
    },
    physics,
    lake,
    pendulums,
    boat: boatBody,
    lines,
    buoy,
    floats,
    ...active,
    ...room,
    step: stepWorld,
    shutter,
    unlock,
    nudge,
    dispose: () => {
      if (lake.hull === opening) lake.hull = undefined
      physics.dispose()
    },
  }
}
export type Harbor = ReturnType<typeof harborWorld>

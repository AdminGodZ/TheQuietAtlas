import * as T from 'three'
import { glide } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import type { hummingbird } from './bird'

// The hummingbird as an actor: it hovers in clear air, darts to a stem, cuts and is gone.
const up = new T.Vector3(0, 1, 0)
const { sin, cos, PI, min } = Math
export function pilot(bird: ReturnType<typeof hummingbird>) {
  // Where the blades meet, seen from the bird.
  const edge = new T.Vector3(0, -0.156, 0.166)
  const { root } = bird
  root.rotation.order = 'YXZ'
  const home = new T.Vector3(),
    at = new T.Vector3(),
    was = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  let homeYaw = 0,
    yaw = 0,
    turn: [number, number] = [0, 0],
    size = 2.3,
    u = 1,
    span = 1,
    open = 0.75,
    wanted = 0.75,
    pitch = 0,
    roll = 0,
    trick = Infinity,
    shake = 0
  const near = (from: number, to: number) => from + Math.atan2(sin(to - from), cos(to - from))
  function fly(to: T.Vector3, face: number, seconds: number, lift: number) {
    a.copy(at)
    c.copy(to)
    b.copy(a).add(c).multiplyScalar(0.5).addScaledVector(up, lift)
    turn = [yaw, near(yaw, face)]
    u = 0
    span = seconds
  }
  return {
    root,
    stand(p: T.Vector3, face: number, scale: number) {
      home.copy(p)
      at.copy(p)
      was.copy(p)
      homeYaw = yaw = face
      size = scale
      u = 1
      open = wanted = 0.75
      pitch = roll = shake = 0
      trick = Infinity
    },
    move(p: T.Vector3, face: number, scale: number) {
      home.copy(p)
      homeYaw = face
      size = scale
    },
    // Fly there, so that the blades are around "target". It tells how long that takes.
    visit(target: T.Vector3) {
      const face = Math.atan2(target.x - home.x, target.z - home.z)
      const to = target.clone().sub(edge.clone().multiplyScalar(size).applyAxisAngle(up, face))
      const seconds = clamp(0.24 + 0.045 * at.distanceTo(to), 0.28, 0.52)
      wanted = 1
      trick = Infinity
      fly(to, face, seconds, 0.35)
      return seconds
    },
    snip() {
      open = min(open, 0.55)
      wanted = 0
    },
    // The blades slide off, and it is thrown back a little.
    slip() {
      wanted = 1.2
      shake = 1
      const away = new T.Vector3(sin(yaw), -0.25, cos(yaw)).multiplyScalar(-0.55)
      fly(at.clone().add(away), yaw, 0.2, 0.1)
    },
    home(seconds = 0.7) {
      wanted = 0.75
      fly(home, homeYaw, seconds, 0.45)
    },
    play() {
      if (u >= 1 && trick > 1) trick = 0
    },
    tick(dt: number) {
      if (u < 1) {
        u = min(1, u + dt / span)
        const f = glide(u) * 0.6 + (1 - (1 - u) ** 2) * 0.4
        at.set(0, 0, 0)
          .addScaledVector(a, (1 - f) ** 2)
          .addScaledVector(b, 2 * f * (1 - f))
          .addScaledVector(c, f * f)
        yaw = turn[0] + (turn[1] - turn[0]) * glide(min(1, u * 1.6))
      }
      trick += dt / 0.95
      const speed = was.distanceTo(at) / dt
      const ahead = ((at.x - was.x) * sin(yaw) + (at.z - was.z) * cos(yaw)) / dt
      was.copy(at)
      const k = 1 - Math.exp(-14 * dt)
      pitch += (clamp(ahead * 0.055, -0.5, 0.7) - pitch) * k
      roll += (clamp(speed * 0.02, 0, 0.35) * Math.sign(turn[1] - turn[0]) * (1 - u) - roll) * k
      open += (wanted - open) * (1 - Math.exp(-(wanted ? 16 : 60) * dt))
      shake *= Math.exp(-3.4 * dt)
    },
    draw(time: number, still: boolean) {
      root.position.copy(at)
      root.scale.setScalar(size)
      let spin = 0
      if (!still) {
        root.position.y += 0.05 * sin(time * 1.9) + 0.02 * sin(time * 5.3)
        root.position.x += 0.02 * sin(time * 2.7)
        if (trick < 1) {
          // Once round, for the joy of it.
          const t = 2 * PI * glide(trick)
          root.position.y += 0.75 * (1 - cos(t))
          root.position.x += 0.75 * sin(t) * sin(yaw)
          root.position.z += 0.75 * sin(t) * cos(yaw)
          spin = -t
        }
      }
      root.rotation.set(pitch + spin, yaw + shake * 0.7 * sin(time * 34), roll)
      bird.hover(time, open, still)
    },
  }
}
export type Pilot = ReturnType<typeof pilot>

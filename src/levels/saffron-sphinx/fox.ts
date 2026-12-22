import { coats } from '../../world/coats'
import * as T from 'three'
import { action, sin, cos } from '../../world/craft'
import { touch } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Pilgrimage } from './rules'
import { rest, route, stride, bone } from './gait'
import { Pivot } from '../../world/motion'

export function fennec(v: Visit) {
  const { piece } = v.parts
  const group = action(new T.Group(), 'fox', 'Fennec')
  group.name = 'Fox'
  v.world.root.add(group)
  const torso = piece('Fennec', group)
  const head = piece('Snout', torso)
  touch(head, new T.SphereGeometry(0.541, 10, 7), 'fox', 'Fennec', [0, 0, 0])
  const tail = piece('Tail', torso)
  tail.position.set(0, 0.063, -0.424)
  const coat = coats(v.parts)
  coat.fur(torso, 17200)
  coat.fur(head, 31600, 0.019)
  coat.fur(tail, 12200)
  const sides = [-1, 1].map((d) => {
    const eye = piece('FoxEye', head)
    eye.position.set(0.202 * d, -0.014, 0.264)
    eye.rotation.y = d * 0.401
    const ear = piece('Ear', head)
    ear.position.set(d * 0.201, 0.164, -0.11)
    coat.fur(ear, 9100, 0.016)
    const blink = coat.eye(eye, d, 0.096, 0xaa4e20, 0xf3d59b)
    const legs = [-1, 1].map((front) => {
      const thigh = piece('Haunch', group),
        shin = piece('Leg', group),
        foot = piece('Foot', group)
      return { thigh, shin, foot, front }
    })
    return { d, blink, ear, legs }
  })
  const look = new Pivot(0, 6, 23, 0.873)
  let face = rest(0)
  function place(part: T.Object3D, start: T.Vector3, end: T.Vector3) {
    const pose = bone(start, end)
    part.position.copy(start)
    part.quaternion.copy(pose.rotation)
    part.scale.y = pose.scale
  }
  return {
    reset(i: number) {
      face = rest(i)
      look.stop()
    },
    listen() {
      if (v.world.still) look.angle = look.angle > 0.1 ? -0.391 : 0.391
      else look.push(4.2)
    },
    tick(dt: number) {
      look.advance(dt)
    },
    land(a: Pilgrimage, b: Pilgrimage) {
      face = route(a.terrace, b.terrace).yaw
    },
    draw(a: Pilgrimage, b: Pilgrimage, elapsed: number, t: number) {
      const f = stride(a, b, elapsed, face)
      group.position.copy(f.anchor)
      group.rotation.y = f.angle
      torso.position.copy(f.pelvis)
      torso.rotation.set(f.pitch, 0, 0.027 * sin(2 * Math.PI * f.cycle) * f.wobble)
      head.position.set(0, 0.294 + 0.011 * sin(2.097 * t), 0.409)
      head.rotation.set(
        -0.056 - 0.61 * f.pitch - 0.137 * look.angle,
        0.196 * sin(0.891 * t) * (1 - f.wobble) + look.angle,
        0.087 * sin(1.53 * t) + 0.33 * look.angle,
      )
      tail.rotation.set(
        -0.182 + 0.113 * cos(t * 1.633),
        0.53 + 0.393 * sin(3.719 * t) + 0.121 * f.wobble,
        0,
      )
      for (const { d, blink, ear, legs } of sides) {
        ear.rotation.set(
          0.042 * cos(3.34 * t + d) - 0.277 * f.wobble,
          0.119 * d,
          -d * (0.426 + 0.074 * cos(t * 2.81 + 0.713 * d) - 0.194 * look.angle),
        )
        blink(v.world.still ? 1 : 1 - Math.max(0, cos(2.133 * t - 1.99)) ** 107)
        for (const { thigh, shin, foot, front } of legs) {
          const pose = f.leg(d, front)
          foot.position.copy(pose.foot)
          foot.rotation.x = -pose.tilt
          place(thigh, pose.knee, pose.hip)
          place(shin, pose.ankle, pose.knee)
        }
      }
      return f
    },
  }
}

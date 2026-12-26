import * as T from 'three'
import type { Models } from '../../world/models'
import { nested } from './nest'

type Joint = { node: T.Object3D; rest: T.Quaternion; at: T.Vector3 }
const joint = (root: T.Object3D, name: string): Joint => {
  const node = root.getObjectByName(name)!
  return { node, rest: node.quaternion.clone(), at: node.position.clone() }
}
const twist = new T.Quaternion(),
  bend = new T.Euler()
const turn = (j: Joint, x: number, y = 0, z = 0) =>
  j.node.quaternion.copy(j.rest).multiply(twist.setFromEuler(bend.set(x, y, z)))

const meshes = (root: T.Object3D) => {
  const list: T.Mesh[] = []
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name !== 'Far away') list.push(o)
  })
  return list
}
// Roof tiles lie close above one another. The plainest roof gets dark spots long
// before anything else shows a change, so it waits until it is a third as large.
const care = (mesh: T.Mesh) => ((mesh.material as T.Material).name === 'Tile' ? 3 : 1)
/**
 * A part of the model file, drawn at several levels. Its plainer versions are
 * trees of the same shape and hang on the joints of the full one.
 */
export function actor(
  parts: Models,
  name: string,
  levels: readonly number[],
  { host, casts = true, plain = true }: { host?: T.Object3D; casts?: boolean; plain?: boolean } = {},
) {
  const root = parts.piece(name, host)
  const versions = (plain ? ['Mid', 'Far'] : []).map((version) => {
    const twin = parts.piece(name + version, new T.Group())
    return { list: meshes(twin), error: twin.userData.error as number }
  })
  const list = meshes(root).map((mesh, i) =>
    nested(
      mesh,
      levels,
      casts && !(mesh.material as T.Material).transparent,
      versions.map((p, far) => ({ source: p.list[i]!, error: p.error * (far ? care(mesh) : 1) })),
    ),
  )
  return {
    root,
    list,
    levels(next: readonly number[], outer?: number, rise?: number) {
      for (const n of list) n.levels(next, outer, rise)
    },
  }
}
export type Actor = ReturnType<typeof actor>

const { sin, cos, atan2, hypot, exp, max, min, PI } = Math
const wrap = (a: number) => atan2(sin(a), cos(a))

// He has been at this for three hundred years and is in no hurry. His head
// follows whatever happens, on the table and outside.
export function maker(root: T.Object3D) {
  const head = joint(root, 'MakerHead'),
    body = joint(root, 'MakerBody'),
    shell = joint(root, 'MakerShell'),
    left = joint(root, 'MakerArmLeft'),
    lids = ['MakerLidRight', 'MakerLidLeft'].map((name) => joint(root, name)),
    eyes = ['MakerEyeRight', 'MakerEyeLeft'].map((name) => joint(root, name))
  // How the head stands in the model file: a little to the side, bent over the table.
  const rest = { yaw: 0.12, pitch: 0.3 }
  const goal = new T.Vector3(),
    local = new T.Vector3()
  let seeing = 0,
    yaw = 0,
    pitch = 0,
    wide = 0,
    glad = 0
  return {
    /** Look at a point of the island for some seconds. */
    look(p: T.Vector3, seconds = 1.6) {
      goal.copy(p)
      seeing = max(seconds, 0.2)
    },
    /** Something heavy came down outside: his eyes open wide. */
    startle(amount: number) {
      wide = max(wide, amount)
    },
    smile() {
      glad = 1
    },
    reset() {
      seeing = yaw = pitch = wide = glad = 0
    },
    tick(dt: number) {
      seeing = max(0, seeing - dt)
      wide *= exp(-dt * 1.3)
      glad *= exp(-dt * 0.5)
      let y = 0,
        x = 0
      if (seeing > 0) {
        local.copy(goal)
        root.worldToLocal(local).sub(head.at)
        y = T.MathUtils.clamp(wrap(atan2(local.x, local.z) - rest.yaw), -1.05, 1.05)
        x = T.MathUtils.clamp(-atan2(local.y, hypot(local.x, local.z)) - rest.pitch, -0.85, 0.32)
      }
      const f = 1 - exp(-dt * (wide > 0.3 ? 7 : 3.6))
      yaw += (y - yaw) * f
      pitch += (x - pitch) * f
    },
    animate(time: number) {
      const breath = sin(time * 0.9)
      body.node.scale.setScalar(1 + 0.003 * breath)
      shell.node.position.y = shell.at.y + 0.004 * breath
      const slow = (sin(time * 0.23) + 0.6 * sin(time * 0.137 + 1)) * (seeing > 0 ? 0.2 : 1)
      turn(head, 0.02 * breath + 0.03 * slow + pitch, 0.07 * slow + yaw)
      head.node.position.y = head.at.y + 0.02 * wide
      turn(left, 0.012 * sin(time * 1.3) - 0.05 * wide, 0.02 * sin(time * 0.7))
      const blink = max(0, 1 - Math.abs(((time + 2.2) % 6.4) - 0.32) / 0.3) * (1 - min(1, wide * 1.5))
      // Glad eyes are half closed, startled ones are round.
      const shut = max(blink * blink * (3 - 2 * blink), 0.3 * glad)
      for (const lid of lids) turn(lid, 0.95 * shut - 0.2 * wide)
      for (const eye of eyes) turn(eye, 0.05 + 0.25 * pitch, 0.05 * sin(time * 0.31) + 0.18 * yaw)
    },
  }
}

type Perch = { at: T.Vector3; turn: T.Quaternion }
export function seagull(parts: Models, levels: readonly number[]) {
  const body = actor(parts, 'Gull', levels)
  const head = actor(parts, 'GullHead', levels, { host: body.root })
  const wings = [
    actor(parts, 'GullWingRight', levels, { host: body.root }),
    actor(parts, 'GullWingLeft', levels, { host: body.root }),
  ] as const
  const neck = { node: head.root, rest: head.root.quaternion.clone(), at: head.root.position.clone() }
  const from: Perch = { at: new T.Vector3(), turn: new T.Quaternion() },
    to: Perch = { at: new T.Vector3(), turn: new T.Quaternion() }
  const way = new T.Vector3(),
    level = new T.Quaternion(),
    bank = new T.Quaternion(),
    axis = new T.Vector3(0, 1, 0)
  let t = 1,
    span = 1,
    spread = 0,
    cross = 0
  const fold = () => {
    for (const w of wings) w.root.visible = spread > 0.03
  }
  const all = {
    root: body.root,
    list: [...body.list, ...head.list, ...wings.flatMap((w) => w.list)],
    get flying() {
      return t < 1
    },
    sit(p: Perch) {
      body.root.position.copy(p.at)
      body.root.quaternion.copy(p.turn)
      to.at.copy(p.at)
      to.turn.copy(p.turn)
      t = 1
      spread = cross = 0
      fold()
    },
    /** Take off for another perch. Returns the seconds it takes. */
    fly(p: Perch) {
      if (to.at.distanceTo(p.at) < 0.01) return 0
      from.at.copy(body.root.position)
      from.turn.copy(body.root.quaternion)
      to.at.copy(p.at)
      to.turn.copy(p.turn)
      span = 1.1 + 0.085 * from.at.distanceTo(to.at)
      t = 0
      return span
    },
    /** It lets nothing onto its tower. */
    scold() {
      cross = 1
    },
    tick(dt: number) {
      t = min(1, t + dt / span)
      cross = max(0, cross - dt * 0.75)
      const open = t < 0.93 ? min(1, t * 9) : 0
      const goal = max(t < 1 ? open : 0, cross > 0.12 ? 1 : 0)
      spread += (goal - spread) * (1 - exp(-dt * 11))
      fold()
      if (t >= 1) return
      const f = T.MathUtils.smootherstep(t, 0, 1)
      const p = body.root.position.lerpVectors(from.at, to.at, f)
      p.y += sin(PI * f) * (1.1 + 0.07 * from.at.distanceTo(to.at))
      way.subVectors(to.at, from.at)
      level.setFromAxisAngle(axis, atan2(way.x, way.z))
      bank.setFromEuler(bend.set(-0.32 * cos(PI * f), 0, 0.22 * sin(2 * PI * f)))
      level.multiply(bank)
      body.root.quaternion.copy(from.turn).slerp(level, min(1, t * 5))
      if (t > 0.8) body.root.quaternion.slerp(to.turn, T.MathUtils.smoothstep(t, 0.8, 1))
    },
    animate(time: number, eating: boolean) {
      const beat = sin(time * (cross > 0.12 ? 21 : 13.5))
      wings.forEach((w, i) => {
        const s = i ? 1 : -1
        w.root.rotation.set(0, s * 1.25 * (1 - spread), s * (0.22 + 0.62 * beat) * spread)
        w.root.scale.setScalar(0.35 + 0.65 * spread)
      })
      if (t >= 1) {
        // An angry bird cannot sit still.
        body.root.position.y = to.at.y + min(1, cross * 1.7) * (0.3 + 0.07 * beat)
      }
      if (t < 1 || cross > 0.12) {
        turn(neck, -0.1 - 0.5 * cross * max(0, sin(time * 17)), 0)
        neck.node.position.y = neck.at.y
        return
      }
      if (eating) {
        const peck = max(0, sin(time * 3.1)) ** 3
        turn(neck, 0.35 + 0.95 * peck, 0.1 * sin(time * 0.6))
        neck.node.position.y = neck.at.y - 0.1 * peck
        return
      }
      // A bird looks about in jerks.
      const jerk = Math.floor(time * 0.55),
        f = min(1, ((time * 0.55) % 1) * 7)
      const look = (n: number) => sin(n * 12.9898) * 0.8
      turn(neck, 0.05 * sin(time), look(jerk - 1) + (look(jerk) - look(jerk - 1)) * f)
      neck.node.position.y = neck.at.y
    },
  }
  return all
}

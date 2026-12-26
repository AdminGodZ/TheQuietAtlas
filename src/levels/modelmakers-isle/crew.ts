import * as T from 'three'
import type { Models } from '../../world/models'
import { nested, type Nested } from './nest'

type Joint = { node: T.Object3D; rest: T.Quaternion; at: T.Vector3 }
const joint = (root: T.Object3D, name: string): Joint => {
  const node = root.getObjectByName(name)!
  return { node, rest: node.quaternion.clone(), at: node.position.clone() }
}
const twist = new T.Quaternion(),
  bend = new T.Euler()
const turn = (j: Joint, x: number, y = 0, z = 0) =>
  j.node.quaternion.copy(j.rest).multiply(twist.setFromEuler(bend.set(x, y, z)))

/** Draw every mesh below a root at the same levels. */
export function crowd(root: T.Object3D, levels: readonly number[], casts = true) {
  const list: Nested[] = []
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name !== 'Far away')
      list.push(nested(o, levels, casts && !o.material.transparent))
  })
  return {
    root,
    levels(next: readonly number[], outer?: number) {
      for (const n of list) n.levels(next, outer)
    },
  }
}

// He has been at this for three hundred years and is in no hurry.
export function maker(root: T.Object3D) {
  const head = joint(root, 'MakerHead'),
    body = joint(root, 'MakerBody'),
    shell = joint(root, 'MakerShell'),
    left = joint(root, 'MakerArmLeft'),
    lids = ['MakerLidRight', 'MakerLidLeft'].map((name) => joint(root, name)),
    eyes = ['MakerEyeRight', 'MakerEyeLeft'].map((name) => joint(root, name))
  return (time: number) => {
    const breath = Math.sin(time * 0.9)
    body.node.scale.setScalar(1 + 0.003 * breath)
    shell.node.position.y = shell.at.y + 0.004 * breath
    // From time to time he looks up from the model and out to the island.
    const slow = Math.sin(time * 0.23) + 0.6 * Math.sin(time * 0.137 + 1)
    turn(head, 0.02 * breath + 0.03 * slow, 0.07 * slow)
    turn(left, 0.012 * Math.sin(time * 1.3), 0.02 * Math.sin(time * 0.7))
    const blink = Math.max(0, 1 - Math.abs(((time + 2.2) % 6.4) - 0.32) / 0.3)
    for (const lid of lids) turn(lid, 0.95 * blink * blink * (3 - 2 * blink))
    for (const eye of eyes) turn(eye, 0.05, 0.05 * Math.sin(time * 0.31))
  }
}

export function seagull(parts: Models) {
  const body = parts.piece('Gull'),
    head = parts.piece('GullHead', body)
  const all = crowd(body, [0, 1, 2])
  const neck = { node: head, rest: head.quaternion.clone(), at: head.position.clone() }
  return {
    ...all,
    animate(time: number, eating: boolean) {
      if (eating) {
        const peck = Math.max(0, Math.sin(time * 3.1)) ** 3
        turn(neck, 0.35 + 0.95 * peck, 0.1 * Math.sin(time * 0.6))
        neck.node.position.y = neck.at.y - 0.1 * peck
        return
      }
      // A bird looks about in jerks.
      const beat = Math.floor(time * 0.55),
        f = Math.min(1, ((time * 0.55) % 1) * 7)
      const look = (n: number) => Math.sin(n * 12.9898) * 0.8
      turn(neck, 0.05 * Math.sin(time), look(beat - 1) + (look(beat) - look(beat - 1)) * f)
      neck.node.position.y = neck.at.y
    },
  }
}

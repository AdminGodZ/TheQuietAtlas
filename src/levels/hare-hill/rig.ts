import * as T from 'three'

// The bones of a hare in its three postures, in the space of art/hare-hill/hares.py.
// Each reaches from its joint to its end and moves the skin within its radius.
type Point = readonly [number, number, number]
export type Bone = {
  name: string
  parent?: string
  joint: Point
  end: Point
  size: number
  // -1 left, 1 right. Such a bone never pulls at the other half.
  side?: number
}
const pair = (name: string, parent: string, joint: Point, end: Point, size: number, own = true): Bone[] =>
  [-1, 1].map((side) => ({
    name: name + 'LR'[+(side > 0)],
    parent: own ? parent : parent + 'LR'[+(side > 0)],
    joint: [side * joint[0], joint[1], joint[2]],
    end: [side * end[0], end[1], end[2]],
    size,
    side,
  }))
export const postures = {
  Sit: [
    { name: 'hips', joint: [0, 0.2, -0.2], end: [0, 0.2, -0.02], size: 0.17 },
    { name: 'chest', parent: 'hips', joint: [0, 0.3, -0.1], end: [0, 0.5, 0.06], size: 0.13 },
    { name: 'neck', parent: 'chest', joint: [0, 0.56, 0.08], end: [0, 0.72, 0.13], size: 0.075 },
    ...pair('arm', 'chest', [0.082, 0.43, 0.09], [0.07, 0.2, 0.168], 0.045),
    ...pair('hand', 'arm', [0.07, 0.2, 0.168], [0.062, 0.03, 0.235], 0.028, false),
  ],
  Stand: [
    { name: 'loin', joint: [0, 0.55, -0.14], end: [0, 0.54, -0.02], size: 0.11 },
    { name: 'hips', parent: 'loin', joint: [0, 0.56, -0.17], end: [0, 0.53, -0.38], size: 0.12 },
    { name: 'chest', parent: 'loin', joint: [0, 0.55, 0], end: [0, 0.5, 0.23], size: 0.13 },
    { name: 'neck', parent: 'chest', joint: [0, 0.56, 0.23], end: [0, 0.7, 0.36], size: 0.075 },
    { name: 'scut', parent: 'hips', joint: [0, 0.57, -0.45], end: [0, 0.63, -0.51], size: 0.04 },
    ...pair('arm', 'chest', [0.075, 0.5, 0.19], [0.066, 0.25, 0.185], 0.045),
    ...pair('hand', 'arm', [0.066, 0.25, 0.185], [0.062, 0.03, 0.24], 0.025, false),
    ...pair('thigh', 'hips', [0.09, 0.5, -0.31], [0.102, 0.31, -0.18], 0.068),
    ...pair('shank', 'thigh', [0.102, 0.31, -0.18], [0.098, 0.2, -0.425], 0.036, false),
    ...pair('foot', 'shank', [0.098, 0.2, -0.425], [0.098, 0.03, -0.28], 0.025, false),
  ],
  Sleep: [
    { name: 'hips', joint: [0, 0.18, -0.2], end: [0, 0.18, -0.05], size: 0.18 },
    { name: 'chest', parent: 'hips', joint: [0, 0.2, 0], end: [0, 0.18, 0.18], size: 0.13 },
    { name: 'neck', parent: 'chest', joint: [0, 0.2, 0.2], end: [0, 0.235, 0.315], size: 0.075 },
  ],
} satisfies Record<string, Bone[]>
export type Posture = keyof typeof postures
// Where the skull sits on the end of the neck, and how it is held at rest.
export const headAt: Record<Posture, readonly [Point, Point]> = {
  Sit: [
    [0, 0.715, 0.135],
    [0.1, 0, 0],
  ],
  Stand: [
    [0, 0.705, 0.375],
    [0.16, 0, 0],
  ],
  Sleep: [
    [0, 0.215, 0.33],
    [0.3, 0, 0],
  ],
}
// The ears turn at their roots and bend halfway up, as set in hares.py.
const lean = new T.Quaternion()
  .setFromAxisAngle(new T.Vector3(0, 1, 0), 0.55)
  .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -0.17))
  .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.2))
const up = new T.Vector3(0, 1, 0).applyQuaternion(lean)
const earRoot = new T.Vector3(0.034, 0.108, -0.012)
const along = (f: number) => earRoot.clone().addScaledVector(up, f).toArray() as [number, number, number]
export const skull: Bone[] = [
  { name: 'skull', joint: [0, 0, 0], end: [0, 0.03, 0.16], size: 0.085 },
  ...pair('ear', 'skull', along(0), along(0.17), 0.035),
  ...pair('tip', 'ear', along(0.19), along(0.4), 0.035, false),
]

// Every corner follows the bones it is nearest to, in proportion to their girth.
export function weigher(bones: readonly Bone[]) {
  const a = new T.Vector3(),
    b = new T.Vector3(),
    p = new T.Vector3()
  return (x: number, y: number, z: number): [number, number][] => {
    p.set(x, y, z)
    const pull = bones.map((bone, i) => {
      a.fromArray(bone.joint)
      b.fromArray(bone.end).sub(a)
      const f = T.MathUtils.clamp((p.x - a.x) * b.x + (p.y - a.y) * b.y + (p.z - a.z) * b.z, 0, b.lengthSq())
      const away = a.addScaledVector(b, f / b.lengthSq()).distanceTo(p) / bone.size
      const mine = bone.side ? T.MathUtils.smoothstep(x * bone.side, -0.012, 0.03) : 1
      return [i, mine / (away + 0.12) ** 5] as [number, number]
    })
    pull.sort((m, n) => n[1] - m[1])
    const best = pull.slice(0, 4),
      sum = best.reduce((s, w) => s + w[1], 0)
    return best.map(([i, w]) => [i, w / sum])
  }
}
export function skeleton(bones: readonly Bone[], root: T.Object3D) {
  const made = new Map<string, T.Bone>()
  for (const { name, parent, joint } of bones) {
    const bone = new T.Bone()
    bone.name = name
    const from = parent ? bones.find((b) => b.name === parent)!.joint : [0, 0, 0]
    bone.position.set(joint[0] - from[0]!, joint[1] - from[1]!, joint[2] - from[2]!)
    ;(parent ? made.get(parent)! : root).add(bone)
    made.set(name, bone)
  }
  return made
}

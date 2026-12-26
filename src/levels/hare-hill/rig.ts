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
    { name: 'hips', joint: [0, 0.2, -0.22], end: [0, 0.22, -0.08], size: 0.15 },
    { name: 'chest', parent: 'hips', joint: [0, 0.35, -0.17], end: [0, 0.51, 0], size: 0.115 },
    { name: 'neck', parent: 'chest', joint: [0, 0.57, 0.03], end: [0, 0.715, 0.1], size: 0.072 },
    ...pair('arm', 'chest', [0.068, 0.42, 0.075], [0.062, 0.29, 0.082], 0.04),
    ...pair('hand', 'arm', [0.062, 0.29, 0.083], [0.052, 0.03, 0.17], 0.026, false),
  ],
  Stand: [
    { name: 'loin', joint: [0, 0.56, -0.14], end: [0, 0.55, -0.02], size: 0.1 },
    { name: 'hips', parent: 'loin', joint: [0, 0.56, -0.17], end: [0, 0.53, -0.36], size: 0.11 },
    { name: 'chest', parent: 'loin', joint: [0, 0.55, 0], end: [0, 0.5, 0.22], size: 0.12 },
    { name: 'neck', parent: 'chest', joint: [0, 0.56, 0.2], end: [0, 0.675, 0.335], size: 0.076 },
    { name: 'scut', parent: 'hips', joint: [0, 0.57, -0.43], end: [0, 0.61, -0.5], size: 0.036 },
    ...pair('arm', 'chest', [0.062, 0.5, 0.185], [0.058, 0.27, 0.185], 0.04),
    ...pair('hand', 'arm', [0.058, 0.27, 0.185], [0.054, 0.03, 0.235], 0.022, false),
    ...pair('thigh', 'hips', [0.077, 0.5, -0.31], [0.088, 0.315, -0.18], 0.064),
    ...pair('shank', 'thigh', [0.088, 0.31, -0.18], [0.086, 0.2, -0.422], 0.032, false),
    ...pair('foot', 'shank', [0.086, 0.2, -0.425], [0.086, 0.03, -0.28], 0.022, false),
  ],
  Sleep: [
    { name: 'hips', joint: [0, 0.17, -0.2], end: [0, 0.18, -0.05], size: 0.16 },
    { name: 'chest', parent: 'hips', joint: [0, 0.19, 0], end: [0, 0.15, 0.14], size: 0.12 },
    { name: 'neck', parent: 'chest', joint: [0, 0.17, 0.16], end: [0, 0.145, 0.3], size: 0.075 },
  ],
} satisfies Record<string, Bone[]>
export type Posture = keyof typeof postures
// Where the skull sits on the end of the neck, and how it is held at rest.
export const headAt: Record<Posture, readonly [Point, Point]> = {
  Sit: [
    [0, 0.715, 0.105],
    [0.08, 0, 0],
  ],
  Stand: [
    [0, 0.675, 0.34],
    [0.12, 0, 0],
  ],
  Sleep: [
    [0, 0.142, 0.3],
    [0.08, 0, 0],
  ],
}
// A hare of clay has a slightly small head for its body.
export const headSize = 1.08
// The ears turn at their roots and bend halfway up, as set in hares.py.
const lean = new T.Quaternion()
  .setFromAxisAngle(new T.Vector3(0, 1, 0), 0.5)
  .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -0.17))
  .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.16))
export const earWay = new T.Vector3(0, 1, 0).applyQuaternion(lean)
export const earRoot = new T.Vector3(0.027, 0.106, -0.018)
const along = (f: number) => earRoot.clone().addScaledVector(earWay, f).toArray() as [number, number, number]
export const skull: Bone[] = [
  { name: 'skull', joint: [0, 0, 0], end: [0, 0.03, 0.2], size: 0.075 },
  ...pair('ear', 'skull', along(0), along(0.2), 0.034),
  ...pair('tip', 'ear', along(0.23), along(0.5), 0.036, false),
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

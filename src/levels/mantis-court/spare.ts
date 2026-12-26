import * as T from 'three'
import { picture } from '../../world/detail'
import { plainer } from './plainer'

// Everything here is drawn as plainly as its size in the picture allows. The three
// drawings of a shape share their corners and lie one behind the other in its list of
// triangles, so changing from one to the other costs nothing. Shadows and the mirror
// of the pond always get the plainest.
type Parts = [start: number, count: number][]
export function graded(shape: T.BufferGeometry, shares: readonly [number, number] = [0.38, 0.12]) {
  if (shape.userData.parts) return shape
  const lists = [shape.index!, ...shares.map((share) => plainer(shape, share).index!)]
  const all = new Uint32Array(lists.reduce((n, l) => n + l.count, 0))
  const parts: Parts = []
  let start = 0
  for (const l of lists) {
    all.set(l.array, start)
    parts.push([start, l.count])
    start += l.count
  }
  shape.setIndex(new T.BufferAttribute(all, 1))
  shape.userData.parts = parts
  shape.setDrawRange(...parts[0]!)
  return shape
}
function pick(shape: T.BufferGeometry, level: number) {
  const parts = shape.userData.parts as Parts
  shape.setDrawRange(...parts[Math.min(level, parts.length - 1)]!)
}
// How far away something seems, measured against a laptop: a phone held upright sees
// wide and small, so what is near there still covers few of its pixels.
const wide = (eye: T.Camera) => (3.5 * 1000) / (eye.projectionMatrix.elements[5]! * picture.height)
const limits = (radius: number) => [3.5 + 5 * radius, 9 + 16 * radius] as const

// For something there is only one of, or that hangs together. "from" and "to" are the
// distances, in metres on a laptop, at which the second and the third drawing take over.
const probe = new T.Vector3(),
  eyeAt = new T.Vector3()
export function sized(mesh: T.Mesh, points: T.Vector3[], from: number, to: number) {
  mesh.onBeforeRender = (_r, _s, camera) => {
    if (camera !== picture.eye) return pick(mesh.geometry, 2)
    eyeAt.setFromMatrixPosition(camera.matrixWorld)
    let near = Infinity
    for (const p of points)
      near = Math.min(near, probe.copy(p).applyMatrix4(mesh.matrixWorld).distanceToSquared(eyeAt))
    const away = Math.sqrt(near) * wide(camera)
    pick(mesh.geometry, away < from ? 0 : away < to ? 1 : 2)
  }
  mesh.onBeforeShadow = () => pick(mesh.geometry, 2)
  return mesh
}
// A few of its own corners tell how near a large piece comes.
export function single(mesh: T.Mesh, from: number, to: number, shares?: readonly [number, number]) {
  const at = graded(mesh.geometry, shares).getAttribute('position')
  const step = Math.max(1, Math.floor(at.count / 90))
  const points = mesh instanceof T.SkinnedMesh ? [new T.Vector3()] : []
  if (!points.length)
    for (let i = 0; i < at.count; i += step) points.push(new T.Vector3().fromBufferAttribute(at, i))
  return sized(mesh, points, from, to)
}

// For whole beds of one plant. One mesh holds every copy for the shadows and the mirror.
// For the player only those in view are drawn, the near ones in full. "seen" is the share
// of them that throw a shadow or show in the water, where a thicket looks as dense with half.
export function flock(
  shape: T.BufferGeometry,
  material: T.Material,
  places: T.Matrix4[],
  tints?: T.Color[],
  seen: { shadow: number; mirror: number } = { shadow: 1, mirror: 1 },
) {
  graded(shape)
  shape.computeBoundingSphere()
  const { center, radius } = shape.boundingSphere!
  const all = new T.InstancedMesh(shape, material, places.length)
  places.forEach((m, i) => all.setMatrixAt(i, m))
  tints?.forEach((c, i) => all.setColorAt(i, c))
  all.computeBoundingSphere()
  const spheres = places.map((m) => new T.Sphere(center.clone(), radius).applyMatrix4(m))
  const chosen = [0, 1, 2].map((level) => {
    const m = new T.InstancedMesh(shape, material, places.length)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if (tints) {
      m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * places.length), 3)
      m.instanceColor.setUsage(T.DynamicDrawUsage)
    }
    m.receiveShadow = true
    m.frustumCulled = false
    m.count = 0
    m.onBeforeRender = (_r, _s, camera) => {
      m.count = camera === picture.eye ? (m.userData.ready as number) : 0
      pick(shape, level)
    }
    m.userData.ready = 0
    return m
  })
  const shadows = Math.ceil(places.length * seen.shadow),
    mirrored = Math.ceil(places.length * seen.mirror)
  all.castShadow = shadows > 0
  all.receiveShadow = true
  all.onBeforeRender = (_r, _s, camera) => {
    all.count = camera === picture.eye ? 0 : mirrored
    pick(shape, 2)
  }
  all.onBeforeShadow = () => {
    all.count = shadows
    pick(shape, 2)
  }
  function sort(eye: T.Camera, frustum: T.Frustum) {
    const scale = wide(eye)
    eyeAt.setFromMatrixPosition(eye.matrixWorld)
    const n = [0, 0, 0]
    spheres.forEach((s, i) => {
      if (!frustum.intersectsSphere(probeSphere.set(s.center, s.radius + 0.5))) return
      const away = (s.center.distanceTo(eyeAt) - s.radius) * scale,
        [from, to] = limits(s.radius)
      const level = away < from ? 0 : away < to ? 1 : 2,
        m = chosen[level]!,
        k = n[level]!++
      m.instanceMatrix.array.set(all.instanceMatrix.array.subarray(16 * i, 16 * i + 16), 16 * k)
      m.instanceColor?.array.set(all.instanceColor!.array.subarray(3 * i, 3 * i + 3), 3 * k)
    })
    chosen.forEach((m, level) => {
      m.userData.ready = m.count = n[level]!
      m.visible = n[level]! > 0
      for (const a of [m.instanceMatrix, m.instanceColor]) {
        if (!a || !m.visible) continue
        a.clearUpdateRanges()
        a.addUpdateRange(0, n[level]! * a.itemSize)
        a.needsUpdate = true
      }
    })
  }
  const meshes = [all, ...chosen]
  for (const m of meshes) m.raycast = () => {}
  return { meshes, all, sort }
}
const probeSphere = new T.Sphere()
export type Flock = ReturnType<typeof flock>

// Sort the beds again whenever the player's camera has moved far enough to matter.
export function shepherd() {
  const flocks: Flock[] = []
  const last = new T.Matrix4(),
    both = new T.Matrix4(),
    frustum = new T.Frustum()
  let stale = true
  return {
    add: (f: Flock) => void flocks.push(f),
    look() {
      const { eye } = picture
      if (!eye) return
      both.multiplyMatrices(eye.projectionMatrix, both.copy(eye.matrixWorld).invert())
      // Half a metre to every side is drawn beyond the edge, so small moves need no sorting.
      const e = both.elements,
        o = last.elements
      let moved = 0
      for (let i = 0; i < 16; i++) moved = Math.max(moved, Math.abs(e[i]! - o[i]!) * (i > 11 ? 0.12 : 1))
      if (moved < 0.03 && !stale) return
      stale = false
      last.copy(both)
      frustum.setFromProjectionMatrix(both)
      for (const f of flocks) f.sort(eye, frustum)
    },
  }
}

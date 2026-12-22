import * as T from 'three'
import { sequence } from './craft'
import { smooth } from './normals'

const { smoothstep, lerp } = T.MathUtils

// Two lids slide over the eyeball. Their inner edges are the black rims of the
// eye, and short hairs ride on them so a closed eye is as furry as the face.
const ball = 0.0382,
  brim = 0.0445
export interface Lids {
  side: number
  lining: T.Material
  // The colours of the fur above and below the eye.
  above: number
  below: number
  // How much higher the outer corner sits than the inner one.
  slant?: number
  // How far each eye turns towards the nose.
  converge?: number
  // Half the width of the eye, and how far its lids open up and down.
  width?: number
  gape?: [number, number]
  // Height of the surrounding skin, and its slope outwards and upwards.
  face?: [number, number, number]
  // How far the eyeball settles into its socket in sleep.
  sink?: number
}
export function lids(eye: T.Object3D, look: Lids) {
  const { side, lining, slant: tilt = 0.09, converge = 0.26, width = 0.0335, sink = 0.004 } = look
  const [high, low] = look.gape ?? [0.0158, 0.0145],
    [level, out, up] = look.face ?? [0.0245, -0.0095, -0.005]
  const columns = 36,
    rows = 10,
    wide = columns + 1
  const at = new T.BufferAttribute(new Float32Array(wide * 2 * rows * 3), 3).setUsage(T.DynamicDrawUsage)
  const colors: number[] = [],
    faces: number[] = []
  const random = sequence(12424 + side)
  const rim = new T.Color(0x150a08),
    above = new T.Color(look.above),
    below = new T.Color(look.below),
    c = new T.Color()
  for (let j = 0; j < rows * 2; j++) {
    const upper = j >= rows,
      k = upper ? j - rows : rows - 1 - j
    for (let i = 0; i < wide; i++) {
      c.copy(upper ? above : below)
        .lerp(rim, k < 3 ? 1 : k === 3 ? 0.6 : 0)
        .multiplyScalar(0.85 + 0.3 * random())
        .toArray(colors, colors.length)
      const a = j * wide + i
      if (j && j !== rows && i) faces.push(a - wide - 1, a - wide, a, a - wide - 1, a, a - 1)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', at)
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setIndex(faces)
  const surface = new T.Mesh(shape, lining)
  const hairs = Array.from({ length: 1500 }, () => {
    const upper = random() > 0.3
    const k = 2 + Math.floor(random() * (rows - 3))
    return {
      id: (upper ? rows + k : rows - 1 - k) * wide + Math.floor(random() * columns),
      u: random(),
      v: random(),
      s: upper ? 1 : -1,
      l: 0.006 + 0.008 * random(),
      tone: 0.75 + 0.6 * random(),
    }
  })
  const blades = new T.BufferAttribute(new Float32Array(hairs.length * 9), 3).setUsage(T.DynamicDrawUsage)
  const tint = new Float32Array(hairs.length * 9),
    normals = new Float32Array(hairs.length * 9)
  hairs.forEach((h, j) => {
    for (let i = 0; i < 3; i++) {
      c.fromArray(colors, h.id * 3)
        .multiplyScalar(h.tone * (i === 2 ? 1.2 : 0.8))
        .toArray(tint, 9 * j + 3 * i)
      normals.set([0.1 * side, 0.3 * h.s, 0.95], 9 * j + 3 * i)
    }
  })
  const fur = new T.BufferGeometry()
  fur.setAttribute('position', blades)
  fur.setAttribute('normal', new T.BufferAttribute(normals, 3))
  fur.setAttribute('color', new T.BufferAttribute(tint, 3))
  const lashes = new T.Mesh(fur, lining)
  const globe = new T.Group()
  globe.add(...eye.children)
  // Both eyes look at the same thing in front of the nose.
  globe.rotation.y = -converge * side
  eye.add(globe)
  for (const mesh of [surface, lashes]) {
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    mesh.receiveShadow = true
    eye.add(mesh)
  }
  let last = -1
  return (awake: number) => {
    if (Math.abs(awake - last) < 0.0004) return
    last = awake
    const lid = ball + 0.0022
    globe.scale.setScalar(lerp(0.9, 1, awake))
    globe.position.z = -(sink + 0.0025) * (1 - awake)
    for (let i = 0; i < wide; i++) {
      const x = ((i * 2) / columns - 1) * brim * 0.985,
        q = Math.sqrt(Math.max(0, 1 - (x / width) ** 2))
      const slant = tilt * x * side,
        edge = Math.sqrt(brim ** 2 - x * x)
      for (let j = 0; j < rows * 2; j++) {
        const s = j >= rows ? 1 : -1,
          k = s > 0 ? j - rows : rows - 1 - j
        const open = s > 0 ? lerp(-0.0125, high, awake) * q ** 0.75 : lerp(-0.0135, -low, awake) * q
        const f = Math.max(0, k - 1) / (rows - 2)
        const y = T.MathUtils.clamp(lerp(slant + open, s * edge, f), -edge, edge)
        // Against the eyeball the lid is part of a sphere. Further out it
        // flattens into the skin of the face, which slopes back at the temple.
        const r = Math.hypot(x, y),
          over = k === 0 ? ball - 0.001 : lid
        const dome = Math.sqrt(Math.max(0, over * over - r * r)) - sink * (1 - awake)
        const face = level + (out * x * side + up * y) / brim
        at.setXYZ(j * wide + i, x, y, k === 0 ? dome : lerp(dome, face, smoothstep(r, 0.02, 0.042)))
      }
    }
    at.needsUpdate = true
    smooth(shape)
    hairs.forEach(({ id, u, v, s, l }, j) => {
      const next = id + s * wide
      const mix = (n: number) =>
        lerp(lerp(at.array[id * 3 + n]!, at.array[id * 3 + 3 + n]!, u), at.array[next * 3 + n]!, v)
      const [x, y, z] = [mix(0), mix(1), mix(2)]
      blades.setXYZ(3 * j, x - 0.0007, y, z)
      blades.setXYZ(3 * j + 1, x + 0.0007, y, z)
      blades.setXYZ(3 * j + 2, x + 0.4 * l * side, y + 0.75 * l * s, z + 0.35 * l)
    })
    blades.needsUpdate = true
  }
}

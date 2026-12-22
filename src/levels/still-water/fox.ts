import * as T from 'three'
import { smooth } from '../../world/normals'
import { grow, skinOf } from '../../world/pelt'
import { action, cos, sin, sequence } from '../../world/craft'
import { moss } from './garden'
import type { Models } from './assets'

const { smoothstep, lerp } = T.MathUtils

// The belly stays planted while the ribs rise. The end of the neck is bound to
// the skull itself, so the ruff always meets the head wherever it turns.
function rig(flank: T.Object3D, head: T.Object3D) {
  const [pelvis, chest, neck] = [new T.Bone(), new T.Bone(), new T.Bone()]
  chest.position.set(0.06, 0.092, -0.147)
  neck.position.copy(head.position)
  neck.quaternion.copy(head.quaternion)
  flank.add(pelvis, chest, neck)
  flank.updateWorldMatrix(true, true)
  const bones = new T.Skeleton([pelvis, chest, neck])
  return {
    // Hairs take the weights of the skin at their root, so none are stretched.
    bind(shape: T.BufferGeometry, material: T.Material, skin = shape, roots?: Uint32Array) {
      const at = skin.getAttribute('position')
      const count = shape.getAttribute('position').count
      const ids = new Uint8Array(count * 4),
        weights = new Uint8Array(count * 4)
      for (let i = 0; i < count; i++) {
        const j = roots?.[i] ?? i
        const x = at.getX(j),
          y = at.getY(j),
          z = at.getZ(j)
        const free = smoothstep(y, 0.09, 0.25)
        const nape =
          smoothstep(z, -0.215, 0.015) * smoothstep(-x, 0.02, 0.17) * smoothstep(y, 0.1, 0.24)
        const raise = Math.round(nape * 255),
          breath = Math.round(free * (1 - nape) * 255)
        ids.set([0, 1, 2, 0], i * 4)
        weights.set([255 - raise - breath, breath, raise, 0], i * 4)
      }
      shape.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
      shape.setAttribute('skinWeight', new T.BufferAttribute(weights, 4, true))
      const mesh = new T.SkinnedMesh(shape, material)
      flank.add(mesh)
      mesh.updateWorldMatrix(true, false)
      mesh.bind(bones, mesh.matrixWorld)
      return mesh
    },
    move(breath: number) {
      chest.scale.set(1 + breath * 0.008, 1 + breath * 0.032, 1 + breath * 0.016)
      neck.position.copy(head.position)
      neck.quaternion.copy(head.quaternion)
    },
    dispose() {
      bones.dispose()
    },
  }
}

// Two lids slide over the eyeball. Their inner edges are the black rims of the
// eye, and short hairs ride on them so a closed eye is as furry as the face.
const ball = 0.0382,
  brim = 0.0445
function lids(eye: T.Object3D, side: number, lining: T.Material) {
  const columns = 36,
    rows = 10,
    wide = columns + 1
  const at = new T.BufferAttribute(new Float32Array(wide * 2 * rows * 3), 3).setUsage(T.DynamicDrawUsage)
  const colors: number[] = [],
    faces: number[] = []
  const random = sequence(12424 + side)
  const rim = new T.Color(0x150a08),
    above = new T.Color(0xcf6620),
    below = new T.Color(0xc06c30),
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
  globe.rotation.y = -0.26 * side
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
    globe.position.z = -0.0065 * (1 - awake)
    for (let i = 0; i < wide; i++) {
      const x = ((i * 2) / columns - 1) * brim * 0.985,
        q = Math.sqrt(Math.max(0, 1 - (x / 0.0335) ** 2))
      // The outer corner sits higher than the inner one.
      const slant = 0.09 * x * side,
        edge = Math.sqrt(brim ** 2 - x * x)
      for (let j = 0; j < rows * 2; j++) {
        const s = j >= rows ? 1 : -1,
          k = s > 0 ? j - rows : rows - 1 - j
        const open = s > 0 ? lerp(-0.0125, 0.0158, awake) * q ** 0.75 : lerp(-0.0135, -0.0145, awake) * q
        const f = Math.max(0, k - 1) / (rows - 2)
        const y = T.MathUtils.clamp(lerp(slant + open, s * edge, f), -edge, edge)
        // Against the eyeball the lid is part of a sphere. Further out it
        // flattens into the skin of the face, which slopes back at the temple.
        const r = Math.hypot(x, y),
          over = k === 0 ? ball - 0.001 : lid
        const dome = Math.sqrt(Math.max(0, over * over - r * r)) - 0.004 * (1 - awake)
        const face = 0.0245 - (0.0095 * x * side + 0.005 * y) / brim
        at.setXYZ(j * wide + i, x, y, k === 0 ? dome : lerp(dome, face, smoothstep(r, 0.02, 0.042)))
      }
    }
    at.needsUpdate = true
    smooth(shape)
    hairs.forEach(({ id, u, v, s, l }, j) => {
      const up = id + s * wide
      const mix = (n: number) =>
        lerp(lerp(at.array[id * 3 + n]!, at.array[id * 3 + 3 + n]!, u), at.array[up * 3 + n]!, v)
      const [x, y, z] = [mix(0), mix(1), mix(2)]
      blades.setXYZ(3 * j, x - 0.0007, y, z)
      blades.setXYZ(3 * j + 1, x + 0.0007, y, z)
      blades.setXYZ(3 * j + 2, x + 0.4 * l * side, y + 0.75 * l * s, z + 0.35 * l)
    })
    blades.needsUpdate = true
  }
}

export function fox(parts: Models, software = false) {
  const root = action(parts.piece('Fox'), 'fox', 'Sleeping fox')
  const find = (name: string) => root.getObjectByName(name)!
  const head = find('Mask'),
    tail = find('Brush'),
    flank = find('Flank')
  root.updateWorldMatrix(true, true)
  const skeleton = rig(flank, head)
  const hair = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 })
  let under: T.MeshStandardMaterial | undefined
  for (const [name, hairs, locks] of [
    ['Flank', 16000, 0.034],
    ['Brush', 8500, 0.042],
    ['Mask', 21000, 0.02],
    ['EarL', 3000, 0.014],
    ['EarR', 3000, 0.014],
  ] as const) {
    const part = find(name)
    let base: T.Mesh | undefined
    find(name + 'Surface').traverse((n) => {
      if (n instanceof T.Mesh) base = n
    })
    if (!base) throw new Error('Missing pelt on ' + name)
    // The skin only shows between the hairs, where little light arrives.
    under ??= Object.assign((base.material as T.MeshStandardMaterial).clone(), {
      color: new T.Color().setScalar(0.72),
    })
    base.material = under
    const skin = skinOf(base, part)
    const { coat, roots } = grow(skin, {
      hairs: software ? Math.ceil(hairs / 3) : hairs,
      seed: hairs + name.length,
      locks,
    })
    let fur: T.Mesh
    if (part === flank) {
      base.visible = false
      const body = skeleton.bind(skin, under)
      body.castShadow = body.receiveShadow = true
      fur = skeleton.bind(coat, hair, skin, roots)
    } else {
      skin.dispose()
      part.add((fur = new T.Mesh(coat, hair)))
    }
    fur.raycast = () => {}
    fur.receiveShadow = true
  }
  const lining = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 })
  const ears = [find('EarL'), find('EarR')],
    eyes = [lids(find('EyeL'), -1, lining), lids(find('EyeR'), 1, lining)]
  const nest = head.position.clone(),
    rest = new T.Euler().setFromQuaternion(head.quaternion, 'YXZ')
  const perk = ears.map((e) => new T.Euler().setFromQuaternion(e.quaternion, 'YXZ'))
  const wag = tail.quaternion.clone(),
    sway = new T.Quaternion(),
    vertical = new T.Vector3(0, 1, 0)
  moss(root, [0.031, -0.026, 0.07], 0.66, 0.58, software)
  let remaining = 0,
    lift = 0
  return {
    root,
    dispose: skeleton.dispose,
    reset() {
      remaining = lift = 0
    },
    wake(still: boolean) {
      remaining = still && remaining > 0 ? 0 : 5.393
    },
    step(t: number, dt: number, still: boolean) {
      remaining = Math.max(0, remaining - dt)
      const goal = Math.min(1, remaining / 1.053)
      lift += (goal - lift) * (still ? 1 : 1 - Math.exp(-dt * (goal > lift ? 3.978 : 4.119)))
      const breath = still ? 0 : sin(t * 2.568 + 0.221 * sin(t * 0.52))
      const look = still ? 0 : sin(0.963 * t)
      head.position.set(nest.x + 0.005 * lift, nest.y + 0.185 * lift + 0.003 * breath, nest.z + 0.012 * lift)
      head.rotation.set(
        lerp(rest.x, -0.5, lift),
        lerp(rest.y, 0.2, lift) + 0.24 * lift * look,
        lerp(rest.z, -0.11, lift) + 0.012 * breath + 0.09 * lift * (still ? 0 : cos(0.97 * t)),
        'YXZ',
      )
      skeleton.move(breath)
      const blink = still ? 1 : 1 - Math.max(0, cos(t * 2.389)) ** 72
      eyes.forEach((f) => f(lift * blink))
      ears.forEach((e, i) => {
        const flick = still ? 0 : Math.max(0, cos(t * 1.495 + 2.71 * i)) ** 37
        const side = i ? 1 : -1,
          { x, y, z } = perk[i]!
        // Laid back and out in sleep, upright and forward when listening.
        e.rotation.set(
          x - 0.2 * (1 - lift) + 0.2 * flick,
          y + side * 0.25 * (1 - lift),
          z - side * (0.12 * (1 - lift) + 0.14 * flick),
          'YXZ',
        )
      })
      tail.quaternion.copy(wag).premultiply(
        sway.setFromAxisAngle(vertical, 0.012 * breath + (still ? 0 : 0.05 * sin(3 * t) * lift)),
      )
    },
  }
}

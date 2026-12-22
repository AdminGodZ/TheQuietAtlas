import * as T from 'three'
import { smooth } from '../../world/normals'
import { action, cos, sin, sequence, v } from '../../world/craft'
import { moss } from './garden'
import type { Models } from './assets'

// Author the volume once in Blender. Grow the shorter guard hairs directly
// on the exported skin so they move with it, without shipping every fibre.
function groom(surface: T.BufferGeometry, style: string, count: number, seed: number) {
  const random = sequence(seed),
    index = surface.index!
  const pos = surface.getAttribute('position'),
    norm = surface.getAttribute('normal'),
    tint = surface.getAttribute('color')
  const p = v(),
    q = v(),
    r = v(),
    base = v(),
    n = v(),
    flow = v(),
    side = v(),
    tip = v(),
    temp = v()
  const distribution = new Float64Array(index.count / 3)
  let area = 0
  for (let j = 0; j < index.count; j += 3) {
    p.fromBufferAttribute(pos, index.getX(j))
    q.fromBufferAttribute(pos, index.getX(j + 1)).sub(p)
    r.fromBufferAttribute(pos, index.getX(j + 2)).sub(p)
    area += q.cross(r).length()
    distribution[j / 3] = area
  }
  const position = new Float32Array(count * 9),
    normal = new Float32Array(count * 9),
    color = new Float32Array(count * 9)
  let tri = 0
  const shade = new T.Color(),
    mix = new T.Color()
  for (let i = 0; i < count; i++) {
    const d = ((i + random()) * area) / count
    while (tri + 1 < distribution.length && distribution[tri]! < d) tri++
    const u = Math.sqrt(random()),
      s = u * random()
    base.setScalar(0)
    n.setScalar(0)
    shade.setRGB(0, 0, 0)
    for (let k = 0; k < 3; k++) {
      const id = index.getX(tri * 3 + k),
        w = k === 0 ? 1 - u : k === 1 ? u - s : s
      base.addScaledVector(temp.fromBufferAttribute(pos, id), w)
      n.addScaledVector(temp.fromBufferAttribute(norm, id), w)
      shade.add(mix.fromBufferAttribute(tint, id).multiplyScalar(w))
    }
    n.normalize()
    const { x, y, z } = base
    const tufts = sin(53 * x + 13 * z + 21 * y)
    let length = 0.046
    if (style === 'Flank') {
      flow.set(0.71, -0.45 - 0.27 * cos(9 * z), 0.55 * sin(x * 6 + 0.51))
      length = 0.036 + 0.026 * T.MathUtils.smoothstep(y, 0.1, 0.49)
    } else if (style === 'Brush') {
      flow.set(-0.569 * z - 0.636 * x, -0.15, x + 0.35)
      if (z > 0.55) flow.set(-1, -0.3, 0.16)
      length = 0.067
    } else if (style === 'Paws') {
      flow.set(0.21 * sin(17 * x), -0.425, 0.773)
      length = 0.017
    } else if (style === 'Mask') {
      flow.set(2.86 * x, 0.78 * y - 0.289, -0.781)
      length = 0.016 + 0.029 * T.MathUtils.smoothstep(Math.abs(x), 0.142, 0.251)
      if (z > 0.197) length = 0.006
      const mask = Math.hypot((Math.abs(x) - 0.134) / 0.071, (y - 0.041) / 0.064)
      if (z > 0.12 && mask < 1.31) length *= 0.229 + 0.771 * T.MathUtils.smoothstep(mask, 0.66, 1.31)
    } else {
      flow.set(-x * 3.417, 1, -0.016)
      length = z > 0.03 ? 0.038 : 0.026
    }
    length *= (0.47 + 0.74 * random()) * (0.974 + 0.164 * tufts)
    flow.addScaledVector(n, 0.438 - flow.dot(n)).normalize()
    flow.add(temp.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.372)).normalize()
    side
      .crossVectors(flow, n)
      .normalize()
      .multiplyScalar(0.0013 + 0.00291 * random())
    tip.copy(base).addScaledVector(flow, length)
    const brightness = 0.62 + 0.723 * random() + 0.108 * tufts
    for (let j = 0; j < 3; j++) {
      if (j === 2) temp.copy(tip)
      else temp.copy(base).addScaledVector(side, j ? 1 : -1)
      temp.toArray(position, 9 * i + 3 * j)
      n.toArray(normal, 9 * i + 3 * j)
      mix
        .copy(shade)
        .multiplyScalar(brightness * (j === 2 ? 1.321 : 0.791))
        .toArray(color, 9 * i + 3 * j)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(position, 3))
  geo.setAttribute('normal', new T.BufferAttribute(normal, 3))
  geo.setAttribute('color', new T.BufferAttribute(color, 3))
  return geo
}

// The belly remains planted as the chest expands and the neck lifts.
function rig(root: T.Object3D) {
  const pelvis = new T.Bone(),
    chest = new T.Bone(),
    neck = new T.Bone()
  pelvis.name = 'Pelvis'
  chest.name = 'Ribcage'
  neck.name = 'Cervical'
  chest.position.set(0.06, 0.092, -0.147)
  neck.position.set(-0.31, 0.201, 0.02)
  pelvis.add(chest)
  chest.add(neck)
  root.add(pelvis)
  root.updateWorldMatrix(true, true)
  const bones = new T.Skeleton([pelvis, chest, neck])
  return {
    bind(g: T.BufferGeometry, material: T.Material) {
      const skin = new T.SkinnedMesh(g, material)
      const position = g.getAttribute('position')
      const ids = new Uint16Array(position.count * 4),
        weights = new Float32Array(position.count * 4)
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i)
        const free = T.MathUtils.smoothstep(y, 0.073, 0.314)
        const raise =
          free * T.MathUtils.smoothstep(-x, 0.067, 0.347) * T.MathUtils.smoothstep(z, -0.348, -0.008)
        const breath = free * (1 - raise)
        ids.set([0, 1, 2, 0], i * 4)
        weights.set([1 - raise - breath, breath, raise, 0], i * 4)
      }
      g.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
      g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
      root.add(skin)
      skin.updateWorldMatrix(true, false)
      skin.bind(bones, skin.matrixWorld)
      return skin
    },
    move(lift: number, breath: number) {
      chest.scale.set(1, 0.999 + breath * 0.029, 1 + breath * 0.016)
      neck.position.y = 0.201 + lift * 0.112
      neck.rotation.x = -0.18 * lift
    },
    dispose() {
      bones.dispose()
    },
  }
}

function lids(eye: T.Object3D, side: number) {
  const lining = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.96 })
  const geo = new T.BufferGeometry(),
    n = 32,
    rows = 12
  const p = new T.BufferAttribute(new Float32Array((n + 1) * 2 * rows * 3), 3)
  const colors: number[] = [],
    indices: number[] = []
  const random = sequence(12424 + side)
  const edge = new T.Color(0x24100c),
    bridge = new T.Color(0x622518)
  for (let j = 0; j < rows * 2; j++) {
    const upper = j >= rows
    const k = upper ? j - rows : rows - 1 - j
    for (let i = 0; i <= n; i++) {
      const margin = Math.abs((i * 2) / n - 1)
      const c = new T.Color(upper ? 0xbd521f : 0xffcd98)
      c.lerp(bridge, upper ? 0.17 + 0.43 * margin : 0.07 + 0.51 * margin)
      c.lerp(edge, k < 2 ? 1 : k === 2 ? 0.54 : k === 3 ? 0.24 : 0).multiplyScalar(
        0.788 + 0.42 * random(),
      )
      c.toArray(colors, colors.length)
      const a = j * (n + 1) + i
      if (j > 0 && j !== rows && i) indices.push(a - n - 2, a - n - 1, a, a - n - 2, a, a - 1)
    }
  }
  geo.setAttribute('position', p)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const surface = new T.Mesh(geo, lining)
  surface.raycast = () => {}
  surface.frustumCulled = false
  // The lashes use the same parametric surface as the blink. Their bases
  // follow the soft skin instead of sliding over the cornea when it closes.
  const cornea = new T.Group()
  for (const child of [...eye.children]) cornea.add(child)
  eye.add(cornea, surface)
  const fur = new T.BufferGeometry()
  const hairs = Array.from({ length: 1140 }, () => {
    const upper = random() > 0.389
    const k = Math.floor(1.46 + random() * (rows - 2.46))
    const j = upper ? rows + k : rows - 1 - k
    const i = Math.floor(random() * n)
    const id = j * (n + 1) + i
    const d = (i / n - 0.5) * 0.024 + side * 0.006
    const s = upper ? 1 : -1
    return {
      id,
      u: random(),
      v: random(),
      dx: d + 0.009 * (random() - 0.5),
      dy: s * (0.003 + 0.01 * random()),
      dz: 0.001 + 0.004 * random(),
      s,
    }
  })
  const fibers = new T.BufferAttribute(new Float32Array(hairs.length * 9), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const hairsColor = new Float32Array(hairs.length * 9),
    normals = new Float32Array(hairs.length * 9)
  for (const [j, h] of hairs.entries()) {
    const color = new T.Color().fromArray(colors, h.id * 3).multiplyScalar(0.67 + 0.623 * random())
    for (let i = 0; i < 3; i++) {
      color.toArray(hairsColor, 9 * j + i * 3)
      v(0.08 * side, 0.2 * h.s, 0.971).toArray(normals, 9 * j + i * 3)
    }
  }
  fur.setAttribute('position', fibers)
  fur.setAttribute('normal', new T.BufferAttribute(normals, 3))
  fur.setAttribute('color', new T.BufferAttribute(hairsColor, 3))
  const lashes = new T.Mesh(fur, lining)
  lashes.frustumCulled = false
  lashes.raycast = () => {}
  eye.add(lashes)
  let last = -1
  return (awake: number) => {
    if (Math.abs(awake - last) < 0.00036) return
    last = awake
    cornea.scale.z = 0.763 + 0.237 * awake
    for (let i = 0; i <= n; i++) {
      const u = (i * 2) / n - 1,
        q = Math.sqrt(Math.max(0, 1 - u * u))
      const center = -0.0061 * q + 0.0051 * u * side
      for (let j = 0; j < rows * 2; j++) {
        const s = j >= rows ? 1 : -1
        const f = (s > 0 ? j - rows : rows - 1 - j) / (rows - 1)
        const y = T.MathUtils.lerp(center + s * q * (0.0263 * awake - 0.0006), s * 0.058 * q, f)
        const z =
          0.023 +
          (0.014 + 0.009 * awake) * Math.sqrt(Math.max(0, 1 - u * u - (y / 0.058) ** 2)) -
          0.012 * f ** 3 +
          0.003 * u * side
        p.setXYZ(j * (n + 1) + i, u * 0.07, y, z)
      }
    }
    p.needsUpdate = true
    smooth(geo)
    for (let k = 0; k < hairs.length; k++) {
      const { id, u, v: mix, dx, dy, dz, s } = hairs[k]!,
        other = id + s * (n + 1)
      const x = p.getX(id) * (1 - u) + p.getX(id + 1) * u
      const y = p.getY(id) * (1 - mix) + p.getY(other) * mix
      const z = p.getZ(id) * (1 - mix) + p.getZ(other) * mix
      const width = 0.00121
      fibers.setXYZ(3 * k, x - width, y, z)
      fibers.setXYZ(3 * k + 1, x + width, y, z)
      fibers.setXYZ(3 * k + 2, x + dx, y + dy, z + dz)
    }
    fibers.needsUpdate = true
  }
}

export function fox(parts: Models, software = false) {
  const root = action(parts.piece('Fox'), 'fox', 'Sleeping fox')
  const head = root.getObjectByName('Mask')!,
    tail = root.getObjectByName('Brush')!
  const shoulders = root.getObjectByName('Flank')!
  const skeleton = rig(shoulders)
  const fibers = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.941 })
  root.updateWorldMatrix(true, true)
  for (const [name, count] of [
    ['Flank', 19783],
    ['Brush', 13271],
    ['Mask', 18939],
    ['Paws', 5121],
    ['EarL', 3187],
    ['EarR', 3187],
  ] as const) {
    const part = root.getObjectByName(name)!
    let base: T.Mesh | undefined
    part.getObjectByName(name + 'Surface')!.traverse((n) => {
      if (n instanceof T.Mesh && n.material.name === 'Fur') base = n
    })
    if (!base || Array.isArray(base.material)) throw new Error('Missing pelt on ' + name)
    // Meshopt stores quantized positions. Convert to floating point before
    // applying the node's decode transform or sub-metre coordinates round off.
    const skin = base.geometry.clone()
    for (const name of ['position', 'normal']) {
      const attr = skin.getAttribute(name)
      const f = new T.BufferAttribute(new Float32Array(attr.count * 3), 3)
      for (let j = 0; j < attr.count; j++) f.setXYZ(j, attr.getX(j), attr.getY(j), attr.getZ(j))
      skin.setAttribute(name, f)
    }
    skin.applyMatrix4(new T.Matrix4().copy(part.matrixWorld).invert().multiply(base.matrixWorld))
    const fur = groom(skin, name, software ? Math.ceil(count / 3) : count, count + name.length)
    let fuzz: T.Mesh
    if (name === 'Flank') {
      base.visible = false
      const m = skeleton.bind(skin, base.material)
      m.castShadow = m.receiveShadow = true
      fuzz = skeleton.bind(fur, fibers)
    } else {
      skin.dispose()
      fuzz = new T.Mesh(fur, fibers)
      part.add(fuzz)
    }
    fuzz.raycast = () => {}
    fuzz.receiveShadow = true
  }
  const ears = ['L', 'R'].map((s) => head.getObjectByName('Ear' + s)!)
  const eyes = ['L', 'R'].map((s, i) => lids(head.getObjectByName('Eye' + s)!, i ? 1 : -1))
  moss(root, [0.031, -0.026, 0.046], 0.699, 0.615, software)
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
      skeleton.move(lift, breath)
      head.position.y = 0.264 + lift * 0.228 + 0.003 * breath
      head.rotation.set(
        -0.025 - 0.526 * lift,
        -0.227 + lift * (0.289 + 0.242 * sin(0.963 * t)),
        0.026 * breath + 0.108 * lift * cos(0.97 * t),
        'YXZ',
      )
      const blink = still ? 1 : 1 - Math.max(0, cos(t * 2.389)) ** 72
      eyes.forEach((f) => f(lift * blink))
      ears.forEach((e, i) => {
        const flick = still ? 0 : Math.max(0, cos(t * 1.495 + 2.71 * i)) ** 37
        e.rotation.set(
          -0.171 + 0.092 * lift + 0.227 * flick,
          0,
          (i ? -1 : 1) * (0.463 - 0.166 * lift + 0.139 * flick),
          'ZXY',
        )
      })
      tail.rotation.y = 0.026 * breath + 0.066 * sin(3 * t) * lift
    },
  }
}

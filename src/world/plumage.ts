import * as T from 'three'
import { sequence } from './craft'
import { combed } from './pelt'

// One small, mipmapped strip for the whole flock. Across it are a plain
// feather, a dusky spot for the breast and a cream one for the wings.
// Paint the markings and fine barbs here instead of adding faces to every tip.
export function plumage() {
  const width = 256,
    height = 128
  const pixels = new Uint8Array(width * height * 4)
  const { smoothstep } = T.MathUtils
  const random = sequence(443)
  for (let j = 0; j < height; j++) {
    const t = j / height
    for (let i = 0; i < width; i++) {
      const tile = Math.floor(i / 64)
      const x = Math.abs(((i % 64) - 32) / 29)
      const r = Math.hypot(x * (1.1 - t * 0.65), t - 0.803)
      const spot = 1 - smoothstep(r, 0.082, 0.125)
      const bar = t - x * 0.18 + x * x * 0.05
      const shaft = 1 - smoothstep(x, 0.007, 0.065)
      const fringe = smoothstep(t + x * x * 0.22, 0.89, 0.98)
      const grain = Math.sin(122 * bar + Math.sin(bar * 40) * 2 + random()) * 0.13
      const tone = 1 + grain + 0.18 * shaft + 0.21 * fringe - 0.12 * x
      const index = (j * width + i) * 4
      pixels[index] = Math.min(255, Math.round(tone * 164))
      pixels[index + 1] = tile === 1 ? Math.round(spot * 255) : 0
      pixels[index + 2] = tile === 2 ? Math.round(spot * 255) : 0
      pixels[index + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, width, height)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
    map,
  })
  cloth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '').replace(
      '#include <color_fragment>',
      `
        #include <color_fragment>
        vec3 pigment = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= pigment.r * 1.55;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.063,.027), pigment.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.85,.60), pigment.b);
      `,
    )
  }
  cloth.addEventListener('dispose', () => map.dispose())
  return cloth
}

export interface Plumage {
  seed: number
  // Distance between two feathers, and half their width, as shares of the length.
  gap?: number
  width?: number
  // How much each feather stands out from the next: shade at its root and fringe.
  relief?: number
  // The share of feathers with a drop of this colour at the tip.
  spots?: number
  drop?: 'dark' | 'light'
}

// Lay contour feathers over a combed skin like shingles. Each one is a cupped
// blade with a raised shaft, a dark root and a pale fringe.
export function fledge(
  skin: T.BufferGeometry,
  { seed, gap = 0.42, width = 0.33, relief = 1, spots = 0, drop = 'dark' }: Plumage,
) {
  const random = sequence(seed)
  const { index, at, up, tint, comb } = combed(skin)
  const reach = new Float64Array(index.length / 3)
  let total = 0
  for (let j = 0; j < index.length; j += 3) {
    const [a, b, c] = [index[j]! * 3, index[j + 1]! * 3, index[j + 2]! * 3]
    const u = [0, 1, 2].map((k) => at[b + k]! - at[a + k]!),
      v = [0, 1, 2].map((k) => at[c + k]! - at[a + k]!)
    const length = (tint[(a / 3) * 4 + 3]! + tint[(b / 3) * 4 + 3]! + tint[(c / 3) * 4 + 3]!) / 3
    if (length > 0.008)
      total +=
        Math.hypot(
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        ) /
        length ** 2
    reach[j / 3] = total
  }
  const position: number[] = [],
    normal: number[] = [],
    color: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    roots: number[] = []
  // Even spacing: a feather is dropped where another one already sits.
  const cell = 0.03,
    taken = new Map<string, number[][]>()
  const key = (x: number, y: number, z: number) => x + ',' + y + ',' + z
  const free = (p: number[], space: number) => {
    const [i, j, k] = p.map((x) => Math.floor(x / cell)) as [number, number, number]
    const far = Math.ceil(space / cell)
    for (let a = -far; a <= far; a++)
      for (let b = -far; b <= far; b++)
        for (let c = -far; c <= far; c++)
          for (const q of taken.get(key(i + a, j + b, k + c)) ?? [])
            if ((q[0]! - p[0]!) ** 2 + (q[1]! - p[1]!) ** 2 + (q[2]! - p[2]!) ** 2 < space * space)
              return false
    const home = key(i, j, k)
    if (!taken.has(home)) taken.set(home, [])
    taken.get(home)!.push(p)
    return true
  }
  const tries = Math.ceil((total / 2 / (0.7 * gap * gap)) * 9)
  // The outline along the shaft: distance from the root, breadth and shade.
  const rows = [
    [0, 0.4, 0.5],
    [0.41, 0.97, 0.64],
    [0.72, 1, 0.88],
    [0.92, 0.61, 1.06],
  ] as const
  for (let i = 0; i < tries; i++) {
    const want = random() * total
    let low = 0,
      high = reach.length - 1
    while (low < high) {
      const mid = (low + high) >> 1
      if (reach[mid]! < want) low = mid + 1
      else high = mid
    }
    const u = Math.sqrt(random()),
      v = u * random(),
      weights = [1 - u, u - v, v]
    const p = [0, 0, 0],
      n = [0, 0, 0],
      d = [0, 0, 0],
      c = [0, 0, 0]
    let length = 0
    for (let k = 0; k < 3; k++) {
      const id = index[low * 3 + k]!,
        w = weights[k]!
      for (let m = 0; m < 3; m++) {
        p[m]! += at[id * 3 + m]! * w
        n[m]! += up[id * 3 + m]! * w
        d[m]! += comb[id * 3 + m]! * w
        c[m]! += tint[id * 4 + m]! * w
      }
      length += tint[id * 4 + 3]! * w
    }
    if (length < 0.008 || !free(p, gap * length)) continue
    const side = [
      d[1]! * n[2]! - d[2]! * n[1]!,
      d[2]! * n[0]! - d[0]! * n[2]!,
      d[0]! * n[1]! - d[1]! * n[0]!,
    ]
    const twist = (random() - 0.5) * 0.3
    for (let k = 0; k < 3; k++) d[k]! += side[k]! * twist
    const l = Math.hypot(...side) || 1
    for (let k = 0; k < 3; k++) side[k] = side[k]! / l - twist * d[k]!
    length *= 0.9 + 0.25 * random()
    const half = length * width * (0.9 + 0.2 * random())
    const shade = 1 + (0.44 * random() - 0.22) * relief,
      tile = random() >= spots ? 0 : drop === 'dark' ? 1 : 2
    const root = index[low * 3]!,
      first = position.length / 3
    const place = (t: number, x: number, tone: number) => {
      // The tip stands off the skin, so it covers the root of the next one.
      const out = length * (0.008 + 0.245 * t - 0.125 * t * t) - Math.abs(x) * half * 0.22
      for (let k = 0; k < 3; k++) {
        position.push(p[k]! + d[k]! * length * t + side[k]! * half * x + n[k]! * out)
        normal.push(
          Math.max(-127, Math.min(127, 122 * (n[k]! + side[k]! * x * 0.42 + d[k]! * 0.25 * t))),
        )
        const own = c[k]! * (1 + (tone - 1) * relief) * shade
        color.push(Math.min(255, own * 255))
      }
      uv.push((tile + 0.5 + 0.45 * x) / 4, Math.max(0, t))
      normal.push(0)
      color.push(255)
      roots.push(root)
    }
    rows.forEach(([t, w, tone], j) => {
      const slip = (random() - 0.5) * 0.05
      place(t + slip - 0.03, -w, tone * 1.08)
      place(t, 0, tone * 0.97)
      place(t - slip - 0.03, w, tone * 1.08)
      if (j) {
        const b = first + j * 3
        faces.push(b - 3, b - 2, b, b - 2, b + 1, b, b - 2, b - 1, b + 1, b - 1, b + 2, b + 1)
      }
    })
    place(1, 0, 1.16)
    const b = first + 9
    faces.push(b, b + 1, b + 3, b + 1, b + 2, b + 3)
  }
  const coat = new T.BufferGeometry()
  coat.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  coat.setAttribute('normal', new T.BufferAttribute(Int8Array.from(normal), 4, true))
  coat.setAttribute('color', new T.BufferAttribute(Uint8Array.from(color), 4, true))
  coat.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  coat.setIndex(faces)
  return { coat, roots: Uint32Array.from(roots) }
}

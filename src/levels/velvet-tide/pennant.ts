import * as T from 'three'
import { smooth } from '../../world/normals.ts'
import { step, g } from '../../world/motion.ts'
const { sin } = Math
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
// A loose silk pennant. Fixed edge at the staff, distance constraints along
// warp, weft and bias. Forces are evaluated in seconds at the physics rate.
export function pennant(pattern: number) {
  const N = 22,
    M = 6,
    points: T.Vector3[] = [],
    past: T.Vector3[] = [],
    pins: T.Vector3[] = []
  const triangles: number[] = [],
    colors: number[] = [],
    uv: number[] = []
  const links: { a: number; b: number; rest: number; weight: number }[] = []
  const phase = pattern * 0.967
  const addLink = (a: number, b: number, weight: number) => {
    if (a % (N + 1) === 0 && b % (N + 1) === 0) return
    links.push({ a, b, rest: pins[a]!.distanceTo(pins[b]!), weight })
  }
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const u = i / N,
        y = j / M
      const length = pattern === 2 ? 1.537 : 2.271
      const cut = 0.238 * Math.pow(sin(y * Math.PI), 2) * Math.max(0, 2 * u - 1)
      const p = v(-0.062 - length * (u - cut), -0.632 * y, 0)
      const k = points.length
      pins.push(p)
      points.push(p.clone())
      past.push(p.clone())
      colors.push(...new T.Color(pattern === 2 ? 0x0c5962 : 0xb22227).toArray())
      uv.push(u, y)
      if (i) addLink(k - 1, k, 1)
      if (j) addLink(k - N - 1, k, 1)
      if (i > 1) addLink(k - 2, k, 0.587)
      if (i > 3) addLink(k - 4, k, 0.271)
      if (j > 1) addLink(k - (N + 1) * 2, k, 0.247)
      if (i * j) {
        triangles.push(k - N - 2, k - 1, k, k, k - N - 1, k - N - 2)
        addLink(k - N - 2, k, 0.558)
        addLink(k - N - 1, k - 1, 0.558)
      }
    }
  const inverse = points.map((_, i) => (i % (N + 1) ? 1 : 0))
  const attr = new T.BufferAttribute(new Float32Array(points.length * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', attr)
  geo.setIndex(triangles)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  function reset() {
    points.forEach((p, i) => {
      p.copy(pins[i]!)
      const s = (i % (N + 1)) / N
      p.y -= s * 0.194
      p.z += s * 0.093 * sin(5.111 * s + phase)
      past[i]!.copy(p)
    })
  }
  const delta = v()
  function tick(t: number, gust: number) {
    for (let i = 1; i < points.length; i++) {
      if (!inverse[i]) continue
      const p = points[i]!,
        q = past[i]!,
        d = (i % (N + 1)) / N
      const cross =
        sin(4.363 * t - 7.42 * d + 0.677 * p.y + phase) +
        0.33 * sin(6.781 * t - 10 * d + 0.563 * phase)
      delta.subVectors(p, q).multiplyScalar(0.963)
      q.copy(p)
      const pressure = 0.839 + gust * 0.381 + 0.219 * sin(2.119 * t - 3.351 * d + phase)
      p.add(delta)
      p.x -= 19.36 * pressure * step * step
      p.y += (6.862 * pressure - g + 3.11 * cross) * step * step
      p.z += 13.774 * cross * pressure * step * step
    }
    for (let k = 0; k < 8; k++) {
      for (let j = 0; j < links.length; j++) {
        const { a, b, rest, weight } = links[k % 2 ? j : links.length - 1 - j]!
        const va = points[a]!,
          vb = points[b]!,
          ma = inverse[a]!,
          mb = inverse[b]!
        delta.subVectors(vb, va)
        const d = delta.length()
        if (d < 0.000001) continue
        delta.multiplyScalar((weight * (1 - rest / d)) / (ma + mb))
        va.addScaledVector(delta, ma)
        vb.addScaledVector(delta, -mb)
      }
    }
  }
  reset()
  return {
    geometry: geo,
    points,
    pins,
    reset,
    tick,
    draw() {
      for (let i = 0; i < points.length; i++) attr.setXYZ(i, points[i]!.x, points[i]!.y, points[i]!.z)
      attr.needsUpdate = true
      smooth(geo)
      geo.computeBoundingBox()
      geo.computeBoundingSphere()
    },
  }
}

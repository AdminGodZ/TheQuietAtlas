import * as T from 'three'

// A round cord that can be laid anew along any path.
export function cord(steps: number, sides: number, radius: number, length: number, tint: number) {
  const g = new T.BufferGeometry()
  const count = (steps + 1) * (sides + 1)
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3),
    normal = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const uv = new Float32Array(count * 2),
    colour = new Float32Array(count * 3),
    index: number[] = []
  const paint = new T.Color(tint)
  for (let k = 0; k <= steps; k++)
    for (let j = 0; j <= sides; j++) {
      const n = k * (sides + 1) + j
      uv[2 * n] = ((length * k) / steps / 0.36) * 2
      uv[2 * n + 1] = j / sides
      paint.toArray(colour, 3 * n)
      if (k < steps && j < sides) index.push(n, n + sides + 1, n + 1, n + 1, n + sides + 1, n + sides + 2)
    }
  g.setAttribute('position', position)
  g.setAttribute('normal', normal)
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setAttribute('color', new T.BufferAttribute(colour, 3))
  g.setIndex(index)
  const path = Array.from({ length: steps + 1 }, () => new T.Vector3())
  const way = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3()
  return {
    geometry: g,
    path,
    // Call this after the path has changed.
    lay() {
      side.set(1, 0, 0)
      for (let k = 0; k <= steps; k++) {
        way.subVectors(path[Math.min(steps, k + 1)]!, path[Math.max(0, k - 1)]!).normalize()
        side.addScaledVector(way, -side.dot(way)).normalize()
        up.crossVectors(side, way)
        const p = path[k]!
        for (let j = 0; j <= sides; j++) {
          const a = (j / sides) * 2 * Math.PI,
            c = Math.cos(a),
            d = Math.sin(a),
            n = k * (sides + 1) + j
          const x = c * side.x + d * up.x,
            y = c * side.y + d * up.y,
            z = c * side.z + d * up.z
          normal.setXYZ(n, x, y, z)
          position.setXYZ(n, p.x + radius * x, p.y + radius * y, p.z + radius * z)
        }
      }
      normal.needsUpdate = position.needsUpdate = true
      g.computeBoundingSphere()
      g.computeBoundingBox()
    },
  }
}

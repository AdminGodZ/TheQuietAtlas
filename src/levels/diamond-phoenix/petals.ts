import * as T from 'three'
import { groundHeight } from '../../world/botany'
import { sequence, sin, cos } from '../../world/craft'
// Pre-sample a curving descent down to the uppermost stone at each
// location. Wind spins the petals, and the last part of the arc fades.
export function petals(root: T.Group, surfaces: T.Object3D[]) {
  const terrain = groundHeight(surfaces, 23, 16)
  const rand = sequence(94813)
  const count = 184
  const leaf = new T.SphereGeometry(1, 6, 3)
  const film = new T.InstancedMesh(
    leaf,
    new T.MeshStandardMaterial({
      metalness: 0.139,
      roughness: 0.381,
      emissive: 0x8f365c,
      emissiveIntensity: 0.29,
    }),
    count,
  )
  film.name = 'Loose leaves'
  film.frustumCulled = false
  film.raycast = () => {}
  root.add(film)
  const p = new T.Object3D()
  const drops = Array.from({ length: count }, (_, i) => {
    const s = i % 2 ? 1 : -1
    const height = 6.317 + rand() * 2.764
    const x = 14.57 + rand() * 3.314
    const z = 6.331 + rand() * 2.281
    const phase = rand() * 6.28
    const speed = 0.114 + rand() * 0.161
    const size = 0.047 + rand() * 0.086
    const position = (u: number) =>
      p.position.set(
        s * (x + 0.631 * sin(u * 11 + phase) + u * 0.44),
        height * (1 - u),
        z + u * 4.727 + 0.463 * cos(6.767 * u + phase),
      )
    let end = 0
    while (end < 1) {
      const a = position(end)
      if (a.y < Math.max(0, terrain(a.x, a.z)) + 0.153) break
      end += 0.013
    }
    film.setColorAt(i, new T.Color([0xff85af, 0xffe0a8, 0xf3b5ec, 0xffb9d6][i % 4]))
    return { position, phase, speed, end, size }
  })
  return (t: number, wind: number) => {
    drops.forEach(({ position, phase, speed, end, size }, i) => {
      const u = (t * speed + phase) % 1
      position(end * u)
      const w = Math.min(1, 11 * u, 9 * (1 - u)) * size
      p.scale.set(w, w * 0.241, w * 0.637)
      p.rotation.set(t * 2.319 + phase + wind, t * 3.463 - phase, sin(t * 5.12 + phase) + wind)
      p.updateMatrix()
      film.setMatrixAt(i, p.matrix)
    })
    film.instanceMatrix.needsUpdate = true
  }
}

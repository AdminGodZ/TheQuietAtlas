import { keepOutside, volume } from '../../world/clearance'
import { gates, squares } from './gates'
import site from './layout.json' with { type: 'json' }

// Where the camera may not go: into the squares, the arcades and the houses.
export function guard() {
  const between = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) =>
    volume((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)
  const [px, pz0, pz1, py] = site.palace as [number, number, number, number]
  const [sx0, sx1, sz, sy] = site.station as [number, number, number, number]
  const [vx0, vx1, vz, vy] = site.viaduct as [number, number, number, number]
  const [tx, ty, tz] = site.tower as [number, number, number]
  return keepOutside(
    [
      ...squares.map(({ box: [x0, x1, z0, z1], y }) => between(x0, x1, z0, z1, -1, y)),
      ...gates.map(({ at: [x, y, z], axis, bays, pitch, top }) => {
        const long = bays * pitch + 0.3
        return axis === 'x'
          ? volume(x, y + top / 2, z, site.thick, top, long)
          : volume(x, y + top / 2, z, long, top, site.thick)
      }),
      between(px - 1.4, px + 1.4, pz0, pz1, 0, py + 4.6),
      between(sx0, sx1, sz - 1.6, sz, 0, sy + 3.2),
      between(vx0, vx1, vz - 0.8, vz + 0.8, 0, vy + 0.2),
      between(tx - 1.6, tx + 1.6, tz - 1.6, tz + 1.6, 0, ty + 8.8),
    ],
    0.35,
  )
}

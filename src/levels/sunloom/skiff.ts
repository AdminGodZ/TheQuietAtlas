import * as T from 'three'
import { action, cos, panel, PI, sin, v } from '../../world/craft'
import { smooth } from '../../world/normals'
import { clamp } from '../../world/motion'
import type { Visit } from '../../world/isles/stage'
import { silk } from './fabric'
import site from './layout.json' with { type: 'json' }

const { skiff: s } = site

// The boat waits below the sewing bed. Its worn sail shows what to sew.
export function skiff(visit: Visit) {
  const { parts } = visit
  const boat = action(parts.piece('Skiff'), 'sail', 'Old sail')
  boat.position.fromArray(s.at)
  boat.rotation.y = s.yaw
  const n = 26
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      pos.push(0, 0, 0)
      uv.push(i / n, j / n)
      const k = j * (n + 1) + i
      if (i && j) index.push(k - n - 2, k - 1, k, k, k - n - 1, k - n - 2)
    }
  const geometry = panel(pos, index, uv)
  const place = geometry.getAttribute('position') as T.BufferAttribute
  place.setUsage(T.DynamicDrawUsage)
  const sheet = action(new T.Mesh(geometry, silk(true).material), 'sail', 'Old sail')
  sheet.name = 'Old sail'
  sheet.castShadow = sheet.receiveShadow = true
  sheet.frustumCulled = false
  boat.add(sheet)
  // The surface of a sail that hangs from the yard and is tied to the boom.
  function surface(x: number, y: number, t: number, drop: number, out: T.Vector3) {
    const wind = 0.44 + 0.3 * Math.min(1, visit.wind)
    const full = Math.sqrt(Math.max(0, sin(PI * x))) * sin(PI * (0.08 + 0.84 * y))
    const flutter = sin(2.3 * t - 5.2 * y + 3.1 * x) + 0.5 * sin(3.7 * t + 4.4 * x - 2 * y)
    const lift = 0.16 * sin(PI * x) * y ** 3
    const top = s.yard - 0.1,
      low = s.boom + 0.09
    const h = low + (top - low) * (1 - y) * (1 - drop) + lift * (1 - drop)
    // A lowered sail falls into folds along the boom.
    const crumple = drop * (0.13 * sin(y * 31 + 2 * sin(5 * x)) + 0.05 * sin(17 * x))
    return out.set(
      (x - 0.5) * s.sail * (1 - 0.05 * sin(PI * y) * (1 - drop)),
      h + 0.1 * drop * cos(23 * y) + 0.06 * drop,
      s.front + (1 - drop) * (wind * full * 0.62 + 0.022 * flutter * sin(PI * y)) + crumple,
    )
  }
  const p = v()
  return {
    boat,
    surface,
    sheet,
    // How far the old sail has come down, from 0 to 1.
    draw(t: number, drop: number, away: number) {
      boat.position.y = s.at[1]! + 0.035 * sin(1.31 * t) + 0.02 * sin(2.17 * t + 1)
      boat.position.x = s.at[0]! - 0.5 * away
      boat.rotation.set(0.018 * sin(1.13 * t + 0.6), s.yaw, 0.014 * sin(0.93 * t) - 0.02 * away)
      boat.updateMatrixWorld(true)
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          surface(i / n, j / n, t, clamp(drop * (1 + 0.2 * sin((PI * i) / n)), 0, 1), p)
          place.setXYZ(j * (n + 1) + i, p.x, p.y, p.z)
        }
      place.needsUpdate = true
      smooth(geometry)
      geometry.computeBoundingSphere()
    },
  }
}

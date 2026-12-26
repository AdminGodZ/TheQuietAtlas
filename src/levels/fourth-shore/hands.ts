import * as T from 'three'
import { drop } from './frame'
import * as rules from './rules'
import { shown } from './play'
import { cell } from './space'

// What a finger finds in the court. Nothing here is drawn. The places follow from
// the rules and the visible slice, so a tap always means what one sees.
const half = (rules.size * cell) / 2
const tall = { planter: 1.02, lantern: 1.95, traveller: 1.7 }
type Way = readonly [0 | 1, 1 | -1]
export const ways: Record<string, Way> = {
  'go-right': [0, 1],
  'go-left': [0, -1],
  'go-away': [1, 1],
  'go-near': [1, -1],
}

export function hands(root: T.Object3D) {
  let s = shown(rules.initial())
  let open = true
  const unseen = new T.MeshBasicMaterial({ visible: false })
  const small = new T.BoxGeometry(0.1, 0.1, 0.1)
  // One small mark for each thing, where the keyboard shows its ring.
  const marks = new Map<string, T.Mesh>()
  function mark(id: string, label: string) {
    let m = marks.get(id)
    if (!m) {
      m = new T.Mesh(small, unseen)
      m.userData.action = id
      m.userData.label = label
      m.name = 'Pick volume'
      m.raycast = () => {}
      root.add(m)
      marks.set(id, m)
    }
    return m
  }
  const axes = () => rules.views[s.view]!
  // Where a cell of the visible court lies in the picture.
  const place = (c: number, high: number, to = new T.Vector3()) => {
    const [x, y] = axes()
    return to.set(
      (rules.along(c, x) + 0.5) * cell - half,
      drop + high,
      half - (rules.along(c, y) + 0.5) * cell,
    )
  }
  const visible = (c: number) => rules.along(c, axes()[2]) === rules.along(s.at, axes()[2])
  // The cell under a point of the picture, or -1 beside the court.
  function cellAt(x: number, z: number) {
    const i = Math.floor((x + half) / cell),
      j = Math.floor((half - z) / cell)
    if (i < 0 || j < 0 || i >= rules.size || j >= rules.size) return -1
    const p = [0, 1, 2].map((axis) => rules.along(s.at, axis))
    p[axes()[0]] = i
    p[axes()[1]] = j
    return rules.cellAt(p)
  }

  const court = new T.Mesh(small, unseen)
  court.name = 'Pick volume'
  const box = new T.Box3(),
    ball = new T.Sphere(new T.Vector3(), 1),
    egg = new T.Matrix4(),
    round = new T.Matrix4(),
    seen = new T.Ray(),
    found = new T.Vector3(),
    best = new T.Vector3(),
    flat = new T.Plane(new T.Vector3(0, 1, 0), -drop)
  court.raycast = (caster, hits) => {
    if (!open) return
    let near = Infinity,
      what: T.Object3D | undefined
    const meet = (c: number, wide: number, high: number, id: string, label: string) => {
      if (id === 'planter') {
        place(c, 0, box.min)
        box.max.copy(box.min)
        box.min.x -= wide
        box.min.z -= wide
        box.max.x += wide
        box.max.z += wide
        box.max.y += high
        if (!caster.ray.intersectBox(box, found)) return
      } else {
        // Whatever stands free is as round as an egg. The corners of a box would cover
        // the cell behind it.
        place(c, high / 2, found)
        egg.makeScale(wide, high / 2, wide).setPosition(found)
        seen.copy(caster.ray).applyMatrix4(round.copy(egg).invert())
        if (!seen.intersectSphere(ball, found)) return
        found.applyMatrix4(egg)
      }
      const d = caster.ray.origin.distanceTo(found)
      if (d >= near) return
      near = d
      best.copy(found)
      what = mark(id, label)
    }
    const { walls } = rules.acts[s.act]!
    walls.forEach((wall, c) => {
      if (wall && visible(c)) meet(c, 0.97, tall.planter, 'planter', '')
    })
    s.lanterns.forEach((c, i) => {
      if (visible(c)) meet(c, 0.72, tall.lantern, 'lantern-' + i, 'Stone lantern')
    })
    meet(s.at, 0.66, tall.traveller, 'pangolin', 'Pangolin')
    if (caster.ray.intersectPlane(flat, found) && Math.max(Math.abs(found.x), Math.abs(found.z)) < half) {
      const d = caster.ray.origin.distanceTo(found)
      if (d < near) {
        near = d
        best.copy(found)
        what = mark('gravel', '')
      }
    }
    if (what) hits.push({ distance: near, point: best.clone(), object: what })
  }
  root.add(court)
  return {
    cellAt,
    visible,
    // Nothing in the court can be touched while it turns.
    shut(closed: boolean) {
      open = !closed
    },
    fit(next: rules.Shore) {
      s = shown(next)
      const [x, y] = axes()
      place(s.at, 1.1, mark('back', 'One step back').position)
      for (const [id, [across, way]] of Object.entries(ways)) {
        const to = rules.beside(s.at, across ? y : x, way)
        const m = mark(id, '')
        place(s.at, 0.5, m.position)
        const far = to < 0 ? cell * 0.55 : cell
        if (across) m.position.z -= way * far
        else m.position.x += way * far
      }
      const { seals } = rules.acts[s.act]!
      for (let i = 0; i < 9; i++)
        for (const [name, list, high] of [
          ['lantern-', s.lanterns, 1.2],
          ['seal-', seals, 0.1],
        ] as const) {
          const c = list[i]
          if (c === undefined && !marks.has(name + i)) continue
          const m = mark(name + i, name === 'seal-' ? 'Seal' : 'Stone lantern')
          m.visible = c !== undefined
          // What lies in another slice is marked where it would come out.
          if (c !== undefined) place(c, high, m.position)
        }
    },
    dispose() {
      small.dispose()
      unseen.dispose()
    },
  }
}

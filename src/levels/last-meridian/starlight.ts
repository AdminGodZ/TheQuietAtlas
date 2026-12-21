import * as T from 'three'
import { sin, cos, tau, radiance } from '../../world/craft'
import { phase } from '../../world/isles/travel'
import { aspects, stations, connections, echo, type Almanac } from './rules'

function thread(i: number, j: number) {
  const a = new T.Vector3(...stations[i]!),
    b = new T.Vector3(...stations[j]!)
  const h = Math.min(2.671, a.distanceTo(b) * 0.099)
  const mid = a.clone().lerp(b, 0.5)
  mid.y += h * 1.87
  return new T.QuadraticBezierCurve3(a, mid, b)
}

function spark() {
  const s = new T.Shape()
  for (let k = 0; k < 8; k++) {
    const a = (tau * k) / 8
    const w = k % 2 ? 0.154 : 0.51
    if (!k) s.moveTo(0, w)
    else s.lineTo(sin(a) * w, cos(a) * w)
  }
  s.closePath()
  return new T.ShapeGeometry(s)
}
export function starlight(root: T.Group) {
  const star = spark()
  const lines = aspects.map(({ hue, links }, channel) => {
    const group = new T.Group()
    group.name = 'Constellation ' + channel
    root.add(group)
    const bright = new T.Color(hue)
    const rows = links.map(([x, y], i) => {
      const arc = thread(x!, y!)
      // Stop at the bezel instead of drawing through the face of a seal.
      const margin = 1.124 / arc.getLength()
      const cropped = new T.CatmullRomCurve3(
        Array.from({ length: 23 }, (_, j) => arc.getPointAt(margin + ((1 - 2 * margin) * j) / 22)),
      )
      const curve = new T.TubeGeometry(cropped, 39, 0.072, 6, false)
      const mat = new T.MeshBasicMaterial({ color: hue, transparent: true, depthWrite: false })
      const wire = new T.Mesh(curve, mat)
      const outline = new T.Mesh(
        new T.TubeGeometry(cropped, 39, 0.136, 5, false),
        new T.MeshBasicMaterial({
          color: 0x160f2b,
          transparent: true,
          depthWrite: false,
          side: T.BackSide,
        }),
      )
      outline.renderOrder = 1
      wire.renderOrder = 2
      group.add(outline)
      group.add(wire)
      const jewel = new T.Group()
      jewel.position.copy(arc.getPoint(0.5))
      group.add(jewel)
      const rim = new T.Mesh(new T.TorusGeometry(0.479, 0.064, 6, 22), mat)
      const back = new T.Mesh(
        new T.CircleGeometry(0.428, 23),
        new T.MeshBasicMaterial({ color: 0x141d3a, transparent: true, depthWrite: false }),
      )
      back.position.z = -0.04
      back.renderOrder = 3
      rim.renderOrder = 4
      const gem = new T.Mesh(star, mat)
      gem.position.z = 0.043
      gem.renderOrder = 5
      const halo = radiance(jewel, [0, 0, 0.084], 2.927, hue, 0)
      jewel.add(rim, gem, back)
      return { outline, jewel, mat, rim, back, gem, halo, i }
    })
    group.traverse((o) => (o.raycast = () => {}))
    const dot = new T.Mesh(
      new T.IcosahedronGeometry(0.214, 1),
      new T.MeshBasicMaterial({ color: hue }),
    )
    dot.material.color.multiplyScalar(3.37)
    dot.name = 'Passing light'
    dot.raycast = () => {}
    root.add(dot)
    const lamp = radiance(dot, [0, 0, 0], 1.771, hue, 0.868)
    return { group, channel, rows, dot, lamp, bright }
  })
  let before: Almanac | undefined, after: Almanac | undefined
  let old: boolean[][] = [],
    next: boolean[][] = [],
    paths: (T.QuadraticBezierCurve3 | undefined)[] = []
  return (
    t: number,
    a: Almanac,
    b: Almanac,
    u: number,
    dusk: number,
    eye: T.Vector3,
    target: T.Vector3,
    end: number,
  ) => {
    if (a !== before || b !== after) {
      before = a
      after = b
      old = aspects.map((_, k) => connections(a, k))
      next = aspects.map((_, k) => connections(b, k))
      paths = aspects.map((_, k) => {
        const m = echo(a, k)
        return b.score.length <= a.score.length || m < 0 ? undefined : thread(m, b.score.at(-1)!)
      })
    }
    const yaw = Math.atan2(eye.x - target.x, eye.z - target.z)
    const pitch = -Math.atan2(eye.y - target.y, Math.hypot(eye.x - target.x, eye.z - target.z))
    for (const { group, rows, channel: k, dot, lamp, bright } of lines) {
      const amount = k ? dusk : 1 - dusk
      const fade = Math.max(0, Math.min(1, (amount - 0.317) * 1.77))
      const path = paths[k]
      dot.visible = !!path && fade > 0.1 && u < 0.923
      if (dot.visible && path) {
        path.getPoint(phase(u, 0.029, 0.901), dot.position)
        lamp.material.opacity = 0.8 * sin(u * Math.PI)
      }
      group.visible = fade > 0.001
      if (!group.visible) continue
      for (const { mat, outline, jewel, rim, back, gem, halo, i } of rows) {
        const lit = next[k]![i],
          was = old[k]![i]
        const power =
          lit === was ? Number(lit) : lit ? phase(u, 0.269, 0.691) : 1 - phase(u, 0.16, 0.641)
        jewel.rotation.set(pitch, yaw, 0, 'YXZ')
        mat.color.copy(bright).multiplyScalar(1.144 + 2.715 * power + end * 0.491)
        mat.opacity = fade * (0.797 + 0.201 * power)
        outline.material.opacity = fade * (0.71 - 0.26 * power)
        back.material.opacity = 0.953 * fade
        rim.scale.setScalar(1 - 0.126 * power)
        gem.scale.setScalar(0.561 + power * (0.716 + 0.107 * sin(3.37 * t + 0.31 * i)))
        halo.material.opacity = power * 0.921 * fade
      }
    }
  }
}

import { PointLight, Mesh, MeshStandardMaterial, type Group } from 'three'
import type { Models } from '../../world/models'
import { action } from '../../world/craft'
import { Pivot, clamp } from '../../world/motion'
import site from './layout.json' with { type: 'json' }

export function house(parts: Models, root: Group) {
  const { piece } = parts
  // Everything here that stands still, for whoever paints on it.
  const walls = [
    action(piece('Bathhouse'), 'veranda', 'Front porch'),
    action(piece('Pavilion'), 'roof', 'Upper tea gallery'),
    action(piece('Eaves'), 'roof', 'Curved roof'),
    action(piece('Porch'), 'rooms', 'Teahouse'),
    action(piece('Tower'), 'lid', 'Gilt finial'),
    action(piece('Stack'), 'lid', 'Chimney'),
  ]
  const lights = action(piece('Lights'), 'lamp', 'Eave lanterns')
  const shades = new Set<MeshStandardMaterial>()
  const warm = new PointLight(0xff9b41, 5.1, 5.71, 1.68)
  warm.position.set(0.264, 5.697, 0.49)
  root.add(warm)
  const lamps = new Map<string, MeshStandardMaterial>()
  lights.traverse((o) => {
    if (o instanceof Mesh && ['Silk', 'Washi'].includes(o.material.name)) {
      const id = o.material.name
      if (!lamps.has(id)) lamps.set(id, o.material.clone())
      o.material = lamps.get(id)!
      shades.add(o.material)
    }
  })
  const doors = [-1, 1].map((d) => {
    const side = d > 0 ? 'R' : 'L'
    const inner = action(piece('Shutter' + side + 'Inner'), 'shoji', 'Sliding door')
    const outer = action(piece('Shutter' + side + 'Outer'), 'shoji', 'Sliding door')
    return { inner, outer, start: inner.position.x, d }
  })
  action(piece('TeaRoom'), 'rooms', 'Tea room')
  const lid = action(piece('Cover'), 'pot', 'Teapot')
  walls.push(action(piece('BellCrane'), 'bell', 'Porch bell'))
  const bell = action(piece('Bell'), 'bell', 'Porch bell')
  const drawer = action(piece('Drawer'), 'drawer', 'Drawer')
  const silk = action(piece('Scroll'), 'fan', 'Painted hanging')
  const lidY = lid.position.y,
    home = drawer.position.z
  const door = new Pivot(0, 17, 79, 1, 0)
  const tray = new Pivot(0, 13, 72, 1, 0)
  const scroll = new Pivot(0, 12, 54, 1, 0)
  const kettle = new Pivot(0, 8, 73, 0.179, 0)
  const clapper = new Pivot(0.59, 0.83, 0, 0.384)
  const all = [door, tray, kettle, clapper, scroll]
  let dim = false
  let inside = false
  function hit(key: string, still: boolean) {
    if (key === 'shoji') door.target = door.target > 0.5 ? 0 : 1
    if (key === 'lamp') dim = !dim
    if (key === 'drawer') tray.target = tray.target > 0.5 ? 0 : 1
    if (key === 'fan') scroll.target = scroll.target > 0.5 ? 0 : 1
    if (key === 'pot') still ? kettle.stop(kettle.angle ? 0 : 0.148) : kettle.push(2.422)
    if (key === 'bell' || key === 'flute')
      still ? clapper.stop(clapper.angle ? 0 : 0.28) : clapper.push(2.437)
  }
  return {
    walls,
    get dim() {
      return dim
    },
    place(id: string) {
      inside = id === 'rooms'
      doors.forEach(({ inner, outer }) => {
        inner.visible = outer.visible = !inside
      })
    },
    reset() {
      dim = false
      for (const a of all) a.stop()
    },
    hit,
    step(dt: number) {
      all.forEach((k) => k.advance(dt))
    },
    drag(key: string, x: number, dx: number, dy: number, still: boolean) {
      if (key === 'drawer') tray.target = clamp(tray.target + 0.011 * (dy + dx), 0, 1)
      else if (key === 'shoji')
        door.target = clamp(door.target + 0.012 * dx * (x > 0 ? 1 : -1), 0, 1)
      else if (key === 'fan') scroll.target = clamp(scroll.target - 0.012 * dy, 0, 1)
      else if (key === 'bell') {
        if (still) clapper.stop(clamp(clapper.angle + 0.009 * dx, -0.384, 0.384))
        else clapper.push(dx * 0.049)
      } else return false
      return true
    },
    draw(t: number, still: boolean) {
      if (still) all.forEach((k) => k.stop(k.target))
      for (const { inner, start, d } of doors)
        inner.position.x = start + site.suites.doors * door.angle * d
      drawer.position.z = home + site.suites.drawer * tray.angle
      lid.position.y = lidY + kettle.angle
      bell.rotation.z = clapper.angle
      silk.scale.y = 1 - 0.87 * scroll.angle
      for (const m of shades) m.emissiveIntensity = dim ? 0.07 : 0.813 + 0.059 * Math.sin(t * 4.17)
      warm.intensity = inside ? 5.442 : 2.549
    },
  }
}

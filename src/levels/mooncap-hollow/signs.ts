import * as T from 'three'
import type { Models } from '../../world/models'
import { opening } from './tour'
import { audience, minds, type Trouble } from './rules'

const icons: Record<Exclude<Trouble, 'crowd'>, string> = {
  height: 'SignTall',
  lamp: 'SignLamp',
  glare: 'SignLamp',
  water: 'SignDrop',
  song: 'SignNote',
  noise: 'SignNote',
  earth: 'SignEarth',
  mole: 'SignMole',
  moth: 'SignMoth',
}
// How wide a sign has to be to stay legible on this screen, for each metre
// between it and the camera.
function legible() {
  const w = globalThis.innerWidth || 1232,
    h = globalThis.innerHeight || 792
  const framed = Math.max(opening.height, (opening.width * h) / w)
  return ((16.4 + 0.026 * Math.min(w, h)) * framed) / (h * opening.distance!)
}
// A soft cloud holds what a lodger longs for, a jagged one what bothers it.
export function bubbles(parts: Models, root: T.Group) {
  const made = new Map<string, T.Group>()
  function sign(owner: number, trouble: Trouble) {
    const key = owner + trouble
    const known = made.get(key)
    if (known) return known
    const o = new T.Group()
    o.name = 'Sign'
    parts.piece(minds(trouble) ? 'Fret' : 'Thought', o)
    if (trouble === 'crowd')
      for (let i = 0; i < audience; i++)
        for (const name of ['SignPaneLit', 'SignPaneDark']) {
          const pane = parts.piece(name, o)
          pane.position.set((i - 1) * 0.3, i === 1 ? 0.09 : -0.09, 0.01)
          pane.userData.seat = i
        }
    else parts.piece(icons[trouble], o)
    o.traverse((m) => {
      m.castShadow = false
      m.raycast = () => {}
    })
    o.visible = false
    root.add(o)
    made.set(key, o)
    return o
  }
  const right = new T.Vector3(),
    spot = new T.Vector3()
  return {
    hide() {
      for (const o of made.values()) o.visible = false
    },
    // Show the troubles of a lodger on both sides of its head.
    show(
      owner: number,
      list: readonly Trouble[],
      head: T.Vector3,
      size: number,
      listeners: number,
      t: number,
      face: (o: T.Object3D) => void,
      camera: T.Vector3,
    ) {
      if (size < 0.02) return
      right.subVectors(camera, head).setY(0).normalize()
      right.set(right.z, 0, -right.x)
      const reach = T.MathUtils.clamp(camera.distanceTo(head) * legible(), 0.44, 1.9)
      list.forEach((trouble, i) => {
        const o = sign(owner, trouble)
        const side = i ? -1 : 1
        o.visible = true
        spot
          .copy(head)
          .addScaledVector(right, side * (0.33 + 0.55 * reach))
          .addScaledVector(
            T.Object3D.DEFAULT_UP,
            0.12 + 0.6 * reach + 0.035 * Math.sin(1.7 * t + owner * 2 + i),
          )
        o.position.copy(spot).lerp(camera, 0.55 / camera.distanceTo(spot))
        face(o)
        o.scale.set(side * reach * size, reach * size, reach * size)
        for (const child of o.children) {
          // Keep the drawing readable when the cloud leans to the other side.
          if (child.name.startsWith('Sign')) child.scale.x = side
          if (child.userData.seat !== undefined)
            child.visible = (child.name === 'SignPaneLit') === child.userData.seat < listeners
        }
      })
    },
  }
}

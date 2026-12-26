import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { action } from '../../world/craft'
import { clamp } from '../../world/motion'
import { weather } from './air'
import site from './layout.json' with { type: 'json' }

const { at, turn, doors, in: home, out } = site.weatherHouse
// In the order of the rules: sun, rain, snow and fog.
const lodgers = [
  ['Lady', 'Lady with the parasol'],
  ['Gent', 'Man with the umbrella'],
  ['Child', 'Child with the sledge'],
  ['Granny', 'Old woman in the shawl'],
] as const

// Whoever stands outside the weather house decides the morning.
export function clockwork(v: Visit) {
  const house = new T.Group()
  house.name = 'Lodgers'
  house.position.fromArray(at)
  house.rotation.y = turn
  v.world.root.add(house)
  const room = new T.BoxGeometry(0.86, 1.16, 0.7)
  const nothing = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const figures = lodgers.map(([name, label], i) => {
    const figure = action(v.parts.piece(name, house), 'sky-' + i, label)
    const [x, y] = doors[i] as [number, number]
    // Too small to throw a shadow anybody would miss.
    figure.traverse((o) => (o.castShadow = false))
    figure.position.set(x, y, home)
    // The whole doorway answers, not only the small person in it.
    const door = action(new T.Mesh(room, nothing), 'sky-' + i, label)
    door.position.set(x, y + 0.5, 0.42)
    door.renderOrder = -10
    house.add(door)
    return figure
  })
  // At the feast they all come out at once, and dance in their doors.
  const move = (feast = 0) =>
    figures.forEach((figure, i) => {
      const out_ = clamp(feast - 3.4 - 0.25 * i, 0, 1)
      const k = Math.max(weather.value.getComponent(i), out_ * (0.86 + 0.14 * Math.sin(feast * 5 + i * 1.6)))
      figure.position.z = home + (out - home) * k
      // The arm underneath has a little play.
      figure.rotation.z = 0.035 * Math.sin(k * 19) * k * (1 - k)
      figure.rotation.y = out_ * 0.45 * Math.sin(feast * 2.5 + i * 1.6)
    })
  return { house, move }
}

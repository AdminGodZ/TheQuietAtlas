import { action, PI, cos } from '../../world/craft'
import { lamp } from '../../world/isles/shapes'
import { hinge } from '../../world/isles/motion'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import layout from './layout.json' with { type: 'json' }

export function survey(v: Visit, sound: Song) {
  const { piece } = v.parts
  const s = layout.study
  const home = action(piece('Bay'), 'studio', 'Study')
  const facade = action(piece('LanternBay'), 'studio', 'Study')
  const roof = action(piece('BayRoof'), 'studio', 'Copper cupola')
  action(piece('Salon'), 'studio', 'Navigator’s room')
  action(piece('Folio'), 'book', 'Logbook')
  const moving = (name: string, at: number[], k: string, label: string) => {
    const part = action(piece(name), k, label)
    part.position.fromArray(s.at)
    part.position.x += at[0]!
    part.position.y += at[1]!
    part.position.z += at[2]!
    return part
  }
  const globe = moving('Globe', s.globe, 'globe', 'Celestial globe')
  const vane = moving('Vane', s.vane, 'wind', 'Weather vane')
  const page = moving('Book', s.folio, 'book', 'Chart page')
  page.position.y += 0.016
  globe.scale.setScalar(0.978)
  const desk = moving('DeskDrawer', s.drawer, 'drawer', 'Desk drawer')
  const star = lamp(home, [0.644, 2.241, 0.466], 0xffb452, 3.343, 3.669)
  const drawer = hinge(0, 0.284),
    leaf = hinge(0, PI - 0.127, 0.127, 13, 76)
  const spin = hinge(0, 2 * PI, 0, 8, 27),
    wind = hinge(0, PI, 0, 8, 39)
  const all = [drawer, leaf, spin, wind]
  return {
    place(inside: boolean) {
      roof.visible = facade.visible = vane.visible = !inside
    },
    reset() {
      all.forEach((o) => o.reset())
    },
    settle() {
      all.forEach((o) => o.settle())
    },
    tick(dt: number) {
      all.forEach((o) => o.tick(dt))
    },
    hit(k: string) {
      if (['drawer', 'globe', 'book'].includes(k)) v.move('studio')
      if (k === 'globe') {
        spin.toggle()
        sound.play('turn')
      }
      if (k === 'drawer') {
        drawer.toggle()
        sound.play('wood')
      }
      if (k === 'book') {
        leaf.toggle()
        sound.play('cloth')
      }
      if (k === 'wind') {
        v.gust()
        wind.toggle()
        sound.play('leaf')
      }
    },
    drag({ key }: Hit, dx: number, dy: number) {
      if (key === 'book') leaf.shift(-dx * 0.031)
      else if (key === 'globe') spin.shift(dx * 0.022)
      else if (key === 'drawer') drawer.shift(dy * 0.009)
      else if (key === 'wind') wind.shift(dx * 0.027)
      else return false
      return true
    },
    draw(t: number) {
      star.intensity = v.view === 'studio' ? 3.858 : 1.227
      desk.position.z = s.at[2]! + s.drawer[2]! + drawer.value
      page.rotation.z = leaf.value
      globe.rotation.set(-0.131, spin.value + 0.027 * t, 0.437, 'ZXY')
      vane.rotation.y = wind.value + 0.286 * cos(t * 1.147) + 0.439 * v.wind
    },
  }
}

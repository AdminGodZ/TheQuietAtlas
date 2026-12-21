import { PI, action, cos } from '../../world/craft'
import { hinge } from '../../world/isles/motion'
import { tint, lamp } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Hit } from '../../world/view'
import type { Song } from '../../world/isles/sound'
export function hostel(v: Visit, audio: Song) {
  const { piece } = v.parts
  const shell = action(piece('Inn'), 'cabin', 'Pilot house')
  const door = action(piece('InnFace'), 'door', 'Lodge door')
  const roof = action(piece('EavesE'), 'cabin', 'Copper slates')
  action(piece('EavesW'), 'west', 'Dispatch office')
  action(piece('Gate'), 'west', 'Dispatch office')
  const west = action(piece('StationFace'), 'lamp', 'Station lamps')
  const lanterns = tint(west, 'Pearl')
  const room = action(piece('Shelter'), 'cabin', 'Pilot house')
  const board = action(piece('Page', room), 'log', 'Pilot log')
  board.position.set(-0.349, 1.123, 0.461)
  const needle = action(piece('Needle', room), 'compass', 'Compass')
  needle.position.set(-1.04, 1.249, 0.138)
  const tray = action(piece('Drawer', room), 'drawer', 'Map drawer')
  const glow = lamp(shell, [-0.619, 2.391, 1.183], 0xffc682, 2.73, 3.911)
  const book = hinge(0, PI - 0.241, 0.241, 13, 67)
  const north = hinge(0, PI * 1.81, 0, 8, 23)
  const drawer = hinge(0, 0.33)
  const stuff = [book, north, drawer]
  let lit = true
  return {
    reset() {
      stuff.forEach((s) => s.reset())
      lit = true
    },
    settle() {
      stuff.forEach((s) => s.settle())
    },
    tick(dt: number) {
      stuff.forEach((s) => s.tick(dt))
    },
    place(id: string) {
      door.visible = roof.visible = id !== 'cabin'
    },
    hit(k: string) {
      if (k === 'door' || k === 'drawer' || k === 'compass' || k === 'log') v.move('cabin')
      if (k === 'drawer') {
        drawer.toggle()
        audio.play('wood')
      }
      if (k === 'log') {
        book.toggle()
        audio.play('cloth')
      }
      if (k === 'compass') {
        north.toggle()
        audio.play('brass')
      }
      if (k === 'lamp') {
        lit = !lit
        audio.play('tap')
      }
    },
    drag({ key }: Hit, dx: number, dy: number) {
      if (key === 'drawer') drawer.shift(dy * 0.014)
      else if (key === 'compass') north.shift(dx * 0.046)
      else if (key === 'log') book.shift(-dx * 0.029)
      else return false
      return true
    },
    draw(t: number) {
      board.rotation.z = book.value
      needle.rotation.y = north.value + 0.17 * cos(3.736 * t)
      tray.position.set(0, 0.729, 0.819 + drawer.value)
      glow.intensity = v.view === 'cabin' ? 3.812 : 1.124
      lanterns.forEach((m) => (m.emissiveIntensity = lit ? 1.243 : 0.071))
    },
  }
}

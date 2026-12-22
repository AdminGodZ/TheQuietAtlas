import * as T from 'three'
import { action, tau, cos } from '../../world/craft'
import { hinge } from '../../world/isles/motion'
import { lamp, tint } from '../../world/isles/shapes'
import type { Visit } from '../../world/isles/stage'
import type { Song } from '../../world/isles/sound'
import type { Hit } from '../../world/view'
import { body, painted } from './stained'
import { vapour } from './air'
import site from './layout.json' with { type: 'json' }

export function artisan(v: Visit, sound: Song) {
  const { piece } = v.parts,
    { root } = v.world
  const s = site.hut
  const home = action(piece('Studio'), 'workshop', 'Glass studio')
  const front = action(piece('WorkshopDoor'), 'workshop', 'Glass studio')
  const roof = action(piece('WorkshopRoof'), 'workshop', 'Tiled roof')
  const quay = action(piece('Path'), 'lamp', 'Porch lanterns')
  const lights = tint(quay, 'Pearl')
  action(piece('Table'), 'glass', 'Sample tiles')
  action(piece('Showcase'), 'cabinet', 'Cabinet')
  action(piece('Shelf'), 'book', 'Pattern book')
  const globe = action(piece('Vase', home), 'cabinet', 'Display case')
  globe.position.fromArray(s.case)
  const pipe = action(piece('Rod', home), 'tool', 'Glass blower’s pipe')
  pipe.position.fromArray(s.rod)
  const pair = [0, 1].map((i) => {
    const hand = action(piece('Tool' + i, home), 'tongs', 'Tongs')
    hand.position.fromArray(s.tongs)
    hand.position.y += i * 0.058
    return hand
  })
  const pages = [-1, 1].map((d) => {
    const cover = action(piece(d < 0 ? 'WingLeft' : 'WingRight', home), 'book', 'Pattern book')
    cover.position.fromArray(s.book)
    cover.scale.x = 0.919
    cover.position.x += d * s.door
    cover.position.z += 0.211
    return cover
  })
  const picture = action(new T.Group(), 'book', 'Glass study')
  picture.position.fromArray(s.book)
  picture.scale.setScalar(0.364)
  picture.position.z += 0.051
  home.add(picture)
  for (let i = 0; i < 4; i++) picture.add(painted(i, true).mesh)
  body(picture)
  const reading = lamp(home, [-0.811, 2.293, 1.571], 0xffab52, 3.534, 4.276)
  const bulbs = lamp(home, [0.151, 1.482, 0.314], 0xff6633, 0.771, 2.64)
  const steam = s.at
  const plume = vapour(root, [steam[0]! + 1.577, steam[1]! + 5.681, steam[2]! - 0.783], 24, true)
  const mandrel = hinge(0, tau, 0, 7, 21),
    vase = hinge(0, tau, 0, 8, 27),
    book = hinge(0, 1.527, 0, 11, 47),
    snip = hinge(0, 0.673)
  const moving = [mandrel, vase, book, snip]
  let lit = true
  return {
    place(id: string) {
      front.visible = roof.visible = quay.visible = id !== 'workshop'
    },
    reset() {
      lit = true
      moving.forEach((o) => o.reset())
    },
    tick(dt: number) {
      moving.forEach((o) => o.tick(dt))
    },
    settle() {
      moving.forEach((o) => o.settle())
    },
    hit(k: string) {
      if (['book', 'cabinet', 'glass', 'tool', 'tongs'].includes(k)) v.move('workshop')
      if (k === 'cabinet' || k === 'glass') {
        vase.toggle()
        sound.play('glass')
      }
      if (k === 'tool') {
        mandrel.toggle()
        sound.play('steam')
      }
      if (k === 'book') {
        book.toggle()
        sound.play('page')
      }
      if (k === 'tongs') {
        snip.toggle()
        sound.play('snip')
      }
      if (k === 'lamp') {
        lit = !lit
        sound.play('brass')
      }
    },
    drag(h: Hit, dx: number, dy: number) {
      if (h.key === 'book') book.shift((h.point.x < s.at[0]! + s.book[0]! ? -1 : 1) * dx * 0.019)
      else if (h.key === 'cabinet') vase.shift(dx * 0.026)
      else if (h.key === 'tool') mandrel.shift(dy * 0.023)
      else if (h.key === 'tongs') snip.shift(dy * 0.013)
      else return false
      return true
    },
    draw(t: number) {
      plume(v.wind)
      pipe.rotation.x = mandrel.value
      globe.rotation.y = vase.value + 0.064 * t
      pages.forEach((m, i) => (m.rotation.y = (i ? 1 : -1) * book.value))
      pair.forEach((m, i) => (m.rotation.y = (i ? 1 : -1) * (0.094 + 0.313 * snip.value)))
      lights.forEach((m) => (m.emissiveIntensity = lit ? 1.293 : 0.071))
      reading.intensity = v.view === 'workshop' ? 3.858 : 0.884
      bulbs.intensity = 0.911 + 0.119 * cos(7.169 * t)
    },
  }
}

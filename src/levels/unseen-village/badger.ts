import * as T from 'three'
import type { Visit } from '../../world/isles/stage'
import { coats } from '../../world/coats'

const { sin, cos, max } = Math
// The lamplighter. Two short legs, a ladder on the left shoulder and the
// pole in the right hand, held upright like a crozier.
export function lamplighter(v: Visit) {
  const { piece } = v.parts
  const group = new T.Group()
  group.name = 'Lamplighter'
  group.scale.setScalar(1.18)
  v.world.root.add(group)
  const body = piece('Badger', group)
  const head = piece('BadgerHead', body)
  piece('BadgerHat', head)
  const right = piece('BadgerArmR', body)
  const left = piece('BadgerArmL', body)
  const feet = ['BadgerFootL', 'BadgerFootR'].map((name) => piece(name, group))
  const pole = piece('Pole', right)
  pole.position.set(-0.088, -0.05, 0.235)
  const ladder = piece('Ladder', body)
  ladder.position.set(0.222, 0.795, 0.02)
  ladder.rotation.set(0.11, 0, Math.PI / 2, 'ZXY')
  const coat = coats(v.parts)
  coat.fur(head, 26000, 0.02)
  for (const paw of [left, right, ...feet]) coat.fur(paw, 2600, 0.014)
  const blinks = [-1, 1].map((d) => {
    const eye = piece('BadgerEye', head)
    eye.position.set(0.0655 * d, 0.1, 0.128)
    eye.rotation.set(-0.06, d * 0.5, 0)
    return coat.eye(eye, d, 0.0245, 0x19161c, 0x19161c)
  })
  const ankles = feet.map((f) => f.position.clone())
  const tip = new T.Vector3()
  return {
    group,
    // Where the small flame at the end of the pole is now.
    tip: () => pole.localToWorld(tip.set(-0.003, 0.935, 0)),
    // How far it has walked, how fast it is going from 0 to 1, and the time.
    pose(way: number, going: number, t: number) {
      const beat = (way / 0.62) * Math.PI * 2
      feet.forEach((foot, i) => {
        const p = beat + i * Math.PI
        const home = ankles[i]!
        foot.position.set(home.x, home.y + going * 0.075 * max(0, sin(p)), home.z - going * 0.15 * cos(p))
        foot.rotation.x = going * 0.42 * sin(p + 0.5)
      })
      const breath = sin(t * 1.7)
      body.position.y = 0.003 * breath + going * 0.014 * cos(beat * 2)
      body.rotation.set(going * 0.045, going * 0.05 * sin(beat), going * 0.045 * cos(beat))
      head.rotation.set(
        -0.03 + 0.02 * sin(t * 0.9) - going * 0.03 * cos(beat * 2),
        0.16 * sin(t * 0.37) * (1 - going),
        0.03 * sin(t * 0.53) - going * 0.04 * cos(beat),
      )
      right.rotation.set(going * 0.1 * sin(beat), 0, 0)
      pole.rotation.set(0.05 - going * 0.1 * sin(beat), 0, 0.045 + 0.012 * sin(t * 0.8))
      left.rotation.x = 0.012 * breath
      for (const blink of blinks) blink(v.world.still ? 1 : 1 - max(0, sin(t * 0.83 + 1)) ** 260)
    },
  }
}

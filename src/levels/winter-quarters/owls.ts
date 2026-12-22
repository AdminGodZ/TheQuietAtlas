import * as T from 'three'
import { action, sin, cos, type Point } from '../../world/craft'
import { lids } from '../../world/lids'
import type { Models } from '../../world/models'
import { grow } from '../../world/pelt'
import { fledge, type Plumage } from '../../world/plumage'
import { tailor, type Tailor } from '../../world/tailor'

const { lerp } = T.MathUtils
const down = (hairs: number, locks: number) => (skin: T.BufferGeometry) =>
  grow(skin, { hairs, locks, seed: hairs })
const feathers = (look: Plumage) => (skin: T.BufferGeometry) => fledge(skin, look)

interface Seat {
  at: Point
  size: number
  yaw: number
  phase: number
  // How far the eyes are open while nothing happens.
  open: number
}

function owl(root: T.Group, models: Models, { dress, lining }: Tailor, seat: Seat, adult = false) {
  const name = adult ? 'Owl' : 'Owlet'
  const bird = action(models.piece(name, root), adult ? 'owl' : 'owlet', name)
  const node = (suffix: string) => bird.getObjectByName(name + suffix)!
  const head = node('Head'),
    body = node('Body')
  if (adult) {
    dress(body, feathers({ seed: 11, spots: 0.14, drop: 0x5a3a2a, relief: 0.6 }))
    dress(node('Crown'), feathers({ seed: 12, spots: 0.22, gap: 0.4 }))
    dress(node('Face'), down(9000, 0.012))
    for (const side of ['L', 'R']) dress(node('Coverts' + side), feathers({ seed: 13, spots: 0.4 }))
  } else {
    dress(body, down(9000, 0.03))
    dress(node('Face'), down(13000, 0.02))
    for (const side of ['L', 'R']) dress(node('Paddle' + side), down(1600, 0.024))
  }
  dress(node('Feet'), down(1800, 0.014))
  const eyes = [-1, 1].map((side) =>
    lids(node(side < 0 ? 'EyeL' : 'EyeR'), {
      side,
      lining,
      above: adult ? 0x8a6048 : 0xe6d8c6,
      below: adult ? 0x8a6048 : 0xeadfd0,
      slant: 0,
      converge: 0.12,
      width: 0.0362,
      gape: [adult ? 0.0305 : 0.0352, 0.034],
      face: [0.0145, 0.004, 0.002],
      sink: 0.01,
    }),
  )
  bird.position.set(...seat.at)
  bird.scale.setScalar(seat.size)
  bird.rotation.y = seat.yaw
  const rest = head.position.clone()
  const wings = ['L', 'R'].map((s) => node('Wing' + s))
  let focus = 0,
    response = 0
  return {
    reset() {
      focus = response = 0
    },
    notice(still: boolean) {
      response = still && response > 0 ? 0 : 3.87
    },
    animate(time: number, dt: number, still: boolean, concert: number) {
      if (!still) response = Math.max(0, response - dt)
      const awake = Math.min(1, response + concert)
      focus += (awake - focus) * (still ? 1 : 1 - Math.exp(-dt * 5))
      const t = still ? seat.phase : time + seat.phase
      const breath = sin(2.737 * t)
      body.scale.set(1 + 0.006 * breath, 1 + 0.008 * breath, 1 + 0.012 * breath)
      const drowsy = (1 - seat.open) * (1 - focus)
      head.position.y = rest.y + 0.006 * breath + 0.022 * focus - 0.025 * drowsy
      head.position.z = rest.z + 0.012 * drowsy
      const look = still ? 0.057 * sin(t) : 0.261 * sin(t * 0.62) + 0.105 * Math.tanh(5 * cos(1.148 * t))
      head.rotation.set(
        0.02 + 0.05 * cos(t * 0.89) - focus * 0.12 + 0.2 * drowsy,
        (1 - focus) * look * seat.open + focus * 0.131 * sin(t * 1.365),
        0.076 * sin(0.928 * t) + focus * 0.216 * sin(t * 1.63),
        'YXZ',
      )
      const blink = still ? 0 : Math.max(0, cos(t * 1.453)) ** 101
      eyes.forEach((open) => open(lerp(seat.open, 1, focus) * (1 - blink)))
      wings.forEach((wing, i) => {
        const flap = Math.max(0, sin(t * (adult ? 4.32 : 13))) ** (adult ? 5 : 1)
        wing.rotation.z = (i ? 1 : -1) * (0.01 + focus * (0.03 + (adult ? 0.12 : 0.5) * flap))
        wing.rotation.x = 0.02 * cos(t * 0.94 + 2 * i)
      })
    },
  }
}

export function brood(root: T.Group, parts: Models) {
  const coats = tailor()
  const birds = [
    owl(
      root,
      parts,
      coats,
      { at: [1.338, 0.086, 1.958], size: 1.124, yaw: -0.217, phase: 1.72, open: 1 },
      true,
    ),
    owl(root, parts, coats, { at: [0.455, 0.081, 2.222], size: 0.92, yaw: 0.193, phase: 5.52, open: 1 }),
    owl(root, parts, coats, { at: [-0.254, 0.086, 2.174], size: 0.79, yaw: -0.038, phase: 3.19, open: 0.12 }),
    owl(root, parts, coats, { at: [-0.957, 0.091, 1.968], size: 0.87, yaw: 0.19, phase: 7.68, open: 1 }),
  ]
  return {
    reset() {
      for (const b of birds) b.reset()
    },
    notice(adult: boolean, still: boolean) {
      birds.forEach((bird, i) => {
        if (adult === (i === 0)) bird.notice(still)
      })
    },
    animate(t: number, dt: number, still: boolean, concert: number) {
      for (const bird of birds) bird.animate(t, dt, still, concert)
    },
  }
}

import * as T from 'three'
import { action, Craft, mat, PI, sin, cos, v, type Point } from './craft'

// The bird leans towards the stream, keeping its feet fixed on the parapet.
export function kingfisher(spring: T.Group) {
  const bird = new Craft(spring, 'Kingfisher', [-0.383, 1.27, 4.07])
  bird.root.rotation.y = -0.56
  const teal = 0x137789,
    blue = 0x186586,
    black = 0x10171c,
    cream = 0xffedc7,
    rust = 0xde6319
  const chest = new Craft(bird.root, 'Breast', [0, 0.077, 0])
  chest.ball([0, 0.128, -0.034], [0.126, 0.129, 0.211], rust, mat.paint, [0.58, 0, 0])
  chest.ball([0, 0.177, -0.06], [0.119, 0.113, 0.214], teal, mat.paint, [0.58, 0, 0])
  const head = new Craft(chest.root, 'Crown', [0, 0.26, 0.086])
  head.ball([0, 0, 0.008], [0.14, 0.121, 0.143], teal)
  head.ball([0, -0.063, 0.072], [0.101, 0.058, 0.075], cream)
  head.rod([0, -0.008, 0.114], [0, -0.021, 0.388], 0.044, black, mat.paint, 0.001, 10)
  head.rod([0, -0.032, 0.122], [0, -0.023, 0.327], 0.024, 0x84391c, mat.paint, 0.002, 8)
  for (const s of [-1, 1]) {
    const foot: Point = [s * 0.054, 0.018, 0.015]
    bird.rod(foot, [s * 0.048, 0.151, 0.007], 0.014, 0xab4e21, mat.paint)
    for (let i = -1; i <= 1; i++)
      bird.rod(foot, [s * 0.054 + i * 0.022, 0.007, 0.059], 0.005, 0xbd7025, mat.paint, 0.002)
    chest.ball([s * 0.094, 0.154, -0.082], [0.053, 0.087, 0.191], blue, mat.paint, [0.56, 0, 0])
    for (let i = 0; i < 7; i++) {
      chest.ball(
        [s * (0.114 + 0.019 * sin(i * 0.47)), 0.091 + 0.012 * i, -0.135],
        [0.015, 0.023, 0.154 - i * 0.008],
        i % 2 ? 0x274862 : 0x1c5368,
        mat.paint,
        [0.48 + i * 0.031, 0, 0],
      )
      head.ball([s * 0.103, 0.065, -0.09 + i * 0.022], [0.012, 0.014, 0.022], 0x51cbda, mat.paint)
    }
    head.ball([s * 0.122, -0.026, -0.013], [0.024, 0.045, 0.097], rust, mat.paint, [-0.22, 0, 0])
    head.ball([s * 0.113, -0.023, -0.077], [0.018, 0.048, 0.037], cream, mat.paint, [0.49, 0, 0])
    head.ball([s * 0.115, 0.008, 0.066], [0.026, 0.026, 0.024], black)
    head.ball([s * 0.129, 0.012, 0.079], [0.007, 0.007, 0.007], 0xffecd0, mat.glow)
  }
  for (let i = -2; i <= 2; i++)
    chest.ball([i * 0.019, 0.024, -0.274], [0.023, 0.027, 0.084], blue, mat.paint, [0.32, -i * 0.065, 0])
  head.build()
  chest.build()
  action(bird.build(), 'kingfisher', 'Kingfisher')
  const origin = bird.root.position.clone()
  const out = v(0.38, 1.27, 3.01)
  let motion = 0
  return {
    hop(still: boolean) {
      motion = still && motion ? 0 : 1
    },
    step(t: number, dt: number, still: boolean) {
      motion = Math.max(0, motion - dt * 0.33)
      const jump = still ? motion : Math.min(1, Math.min(motion, 1 - motion) * 4.6)
      bird.root.position.copy(origin).lerp(out, 0.5 - 0.5 * cos(jump * PI))
      bird.root.position.y += 0.385 * sin(jump * PI)
      bird.root.rotation.y = -0.56 + 1.82 * jump
      chest.root.rotation.x = 0.09 + 0.018 * sin(t * 3.15) + 0.43 * Math.max(0, sin(t * 0.78)) ** 18
      head.root.rotation.y = 0.35 * sin(t * 1.66) + 0.43 * Math.tanh(sin(t * 1.17) * 4)
      head.root.rotation.x = 0.11 + 0.25 * Math.max(0, sin(t * 2.18)) ** 7
    },
  }
}

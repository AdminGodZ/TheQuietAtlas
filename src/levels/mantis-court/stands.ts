import { dome, halls } from './house.ts'

// Three ways to look at a court: a wide screen, a phone lying down, a phone held upright.
export type Shape = 'wide' | 'low' | 'tall'
export function screen(): Shape {
  const { innerWidth: w = 1200, innerHeight: h = 800 } = globalThis
  return w < h * 1.15 ? 'tall' : h < 520 ? 'low' : 'wide'
}

const [first, second] = halls as [(typeof halls)[0], (typeof halls)[0]]
export interface Stand {
  u: number
  s: number
  size: number
}
// The mantis stands on a giant pad in front of the court that is being played. A wide
// screen shows it far out on the open water. The nearer the eye, the nearer it has to be
// to the house to stay in the picture. The pads keep clear of the sill and the broken columns.
export const stands: ({ room: (typeof halls)[0] | typeof dome } & Record<Shape, Stand>)[] = [
  {
    room: first,
    wide: { u: -1.45, s: 6, size: 1.36 },
    low: { u: -1.4, s: 4.3, size: 1.3 },
    tall: { u: 0.5, s: 3.95, size: 1 },
  },
  {
    room: second,
    wide: { u: 0.1, s: 5.6, size: 1.32 },
    low: { u: -0.2, s: 0.8, size: 1.3 },
    tall: { u: 0.5, s: 4.15, size: 1 },
  },
  {
    room: dome,
    wide: { u: -1.25, s: 3.2, size: 1.36 },
    low: { u: -1.35, s: 0.4, size: 1.35 },
    tall: { u: -0.6, s: 2.5, size: 1 },
  },
]
export const shapes: Shape[] = ['wide', 'low', 'tall']
// How large a pad has to be for four feet.
export const pad = 1.1

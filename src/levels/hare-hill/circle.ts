import type { Spot } from './ground'

const { sin, cos, PI } = Math
// The tall stone throws the shadow that tells the hour. The others stand behind it,
// against the sky, each a little out of plumb.
export const needle = [0, -3.2] as const
export const around = (bearing: number, r: number): Spot => {
  const a = (bearing * PI) / 180
  return [needle[0] + r * sin(a), needle[1] + r * cos(a)]
}
// Model, bearing from the tall stone, distance, turn, and how it leans to the side and back.
export const elders = [
  ['Elder0', -102, 3.8, 0.7, 0.07, -0.04],
  ['Elder1', -128, 3.9, 0.45, -0.09, 0.05],
  ['Elder2', -156, 3.6, 0.2, 0.05, 0.03],
  ['Elder3', 84, 3.9, -0.8, -0.06, 0.08],
  ['Elder4', 154, 3.5, -0.1, 0.04, -0.05],
  ['Gate', 117, 3.9, -0.42, 0, 0],
] as const
// Where feet and hooves have worn the turf away: two ends of a foot, and how far it reaches.
export const feet: (readonly [Spot, Spot, number])[] = [
  [needle, needle, 0.56],
  ...elders.flatMap(([name, bearing, r, turn]): (readonly [Spot, Spot, number])[] => {
    const [x, z] = around(bearing, r)
    if (name !== 'Gate') return [[[x, z], [x + 0.01, z], 0.47]]
    return [-0.73, 0.73].map((d) => {
      const p: Spot = [x + d * cos(turn), z - d * sin(turn)]
      return [p, p, 0.36] as const
    })
  }),
]

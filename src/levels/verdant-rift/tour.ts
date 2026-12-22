import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'

export const opening: Framing = {
  target: [0, 10.662, 1.944],
  width: 42.291,
  height: 35.063,
  yaw: 0.139,
  pitch: 0.247,
  distance: 54.7,
  flyover: 18,
  panBounds: [
    [-16, 0.227, -13.912],
    [16, 24.743, 14.951],
  ],
}
export const views: Record<string, Framing> = {
  keep: { target: [0.11, 15.171, -0.277], width: 24.581, height: 16.764, yaw: -0.291, pitch: 0.128 },
  vortex: { target: [0, 5.473, 7.847], width: 19.638, height: 16.483, yaw: 0.041, pitch: 0.971 },
  hart: { target: [0, 13.36, 0.771], width: 13.58, height: 11.974, yaw: 0.159, pitch: 0.068 },
  lookout: { target: [11.36, 14.93, 3.38], width: 3.43, height: 2.84, yaw: -0.956, pitch: 0.117 },
  crypt: { target: [-0.62, 3.745, -8.761], width: 13.154, height: 9.124, yaw: 3.047, pitch: 0.233 },
  claws: { target: [5.24, 5.321, 6.379], width: 9.31, height: 7.578, yaw: 0.426, pitch: 0.479 },
  tower: {
    target: [-10.811, 13.917, -3.672],
    width: 12.637,
    height: 15.463,
    yaw: -1.217,
    pitch: 0.336,
  },
  chapel: { target: [0.521, 8.113, -7.138], width: 20.137, height: 14.376, yaw: 3.742, pitch: 0.291 },
}
export const light: Lighting = {
  extent: 24.7,
  key: [13.79, 25.011, 17.964, 4.715, 0xdde5ff],
  edge: [-9.61, 17.67, -10.416, 4.24, 0x58ffae],
  fill: [1.173, 0xffb979],
  sky: [0xb6f2f4, 0x725688, 1.351],
  fog: [0x09463d, 0.007871],
  sea: [0x092225, 0x081023, 0x195445],
  shafts: 0x58b591,
  shadows: 0x9da4bf,
  saturation: 1.047,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [0.0, 14.411, 0.09, 28.312, 18.542, -0.31, 0.144],
    [-2.482, 17.623, 0.318, 19.427, 12.023, -0.722, 0.263],
    [0.342, 14.751, 1.098, 12.197, 8.468, -0.344, 0.059],
    [1.066, 12.977, 0.976, 11.867, 7.791, 0.291, 0.09],
    [7.187, 10.47, 1.755, 18.912, 12.316, 0.887, 0.397],
    [11.017, 14.14, -1.792, 13.394, 9.763, 1.964, 0.338],
    [1.016, 8.944, -7.154, 17.387, 11.513, 2.923, 0.191],
    [-9.356, 13.387, -4.193, 25.73, 15.716, 4.376, 0.391],
    [-8.871, 9.261, 4.26, 21.63, 14.142, 5.473, 0.331],
    [-3.612, 5.691, 6.317, 11.738, 8.16, 5.985, 0.386],
    [1.36, 9.17, 4.286, 23.738, 15.021, 6.607, 0.45],
  ],
  0.69,
  0.196,
)

import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [-0.3, 5.1, 1.7],
  width: 32.4,
  height: 23,
  yaw: 0.324,
  pitch: 0.292,
  distance: 39,
  flyover: 14,
  panBounds: [
    [-13.626, 0.224, -8.22],
    [11.976, 13.381, 11.6],
  ],
}
export const views: Record<string, Framing> = {
  tide: { target: [0.9, 1.35, 8.9], width: 16.2, height: 10.6, pitch: 0.62, yaw: 0.02 },
  hall: { target: [5.298, 3.946, 1.018], width: 7.714, height: 4.985, pitch: 0.317, yaw: 0.079 },
  jetty: { target: [7.678, 1.294, 5.687], width: 9.566, height: 5.826, pitch: 0.401, yaw: 0.917 },
  bellows: {
    target: [0.265, 3.5, -6.4],
    width: 12.2,
    height: 6.7,
    pitch: 0.1,
    yaw: Math.PI,
  },
  choir: { target: [-3.192, 8.237, 0.71], width: 9.53, height: 6.817, pitch: 0.167, yaw: -0.236 },
  studio: {
    target: [-3.587, 3.124, 3.873],
    width: 5.638,
    height: 3.836,
    pitch: 0.239,
    yaw: -0.118,
  },
  arch: {
    target: [-10.635, 4.297, 0.651],
    width: 8.863,
    height: 10.517,
    pitch: 0.172,
    yaw: -0.221,
  },
}
export const light: Lighting = {
  key: [-12, 16, 7.34, 3.784, 0x86ccff],
  edge: [8.217, 11.641, -9.361, 3.618, 0x74e4ed],
  fill: [0.681, 0x9bd0ff],
  sky: [0xa1ccff, 0x395486, 1.087],
  fog: [0x43829a, 0.00891],
  sea: [0x0b444a, 0x113858, 0x648997],
  shadows: 0x83b7ef,
  shafts: 0x427192,
  saturation: 1.176,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-0.693, 5.84, 0.39, 29, 20, 0.559, 0.317],
    [3.277, 7.382, 0.58, 16.218, 11.431, 0.774, 0.284],
    [5.623, 6.176, 0.421, 9.841, 6.791, 0.551, 0.244],
    [4.911, 3.626, 1.898, 7.91, 5.441, 0.117, 0.191],
    [3.658, 1.777, 4.179, 9.682, 6.617, 0.051, 0.273],
    [0.566, 1.968, 5.172, 4.622, 3.676, 0.361, 0.221],
    [0.7, 1.52, 8.1, 14.2, 9.4, -0.139, 0.431],
    [-5.073, 3.217, 3.827, 10.031, 7.23, -0.54, 0.211],
    [-9.841, 5.31, 0.917, 8.416, 6.937, -0.741, 0.178],
    [-4.38, 8.691, 0.397, 11.229, 8.078, -0.38, 0.263],
    [-2.574, 6.652, 0.614, 19.734, 13.646, 0.019, 0.287],
  ],
  0.393,
  0.094,
)

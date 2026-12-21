import type { Framing, Lighting } from '../../game/types'
import { cameras } from '../../world/isles/camera.ts'
export const opening: Framing = {
  target: [-0.366, 5.953, 0.831],
  width: 34.12,
  height: 23.739,
  yaw: 0.397,
  pitch: 0.287,
  distance: 42,
  flyover: 14,
  panBounds: [
    [-12.646, 0.271, -11.346],
    [12.215, 15.867, 9.491],
  ],
}
export const views: Record<string, Framing> = {
  crater: { target: [-5.319, 9.481, 3.953], width: 10.541, height: 8.051, yaw: 0.687, pitch: 0.118 },
  ledge: { target: [3.476, 1.926, 6.27], width: 11.716, height: 6.991, yaw: 0.42, pitch: 0.336 },
  archive: {
    target: [0.126, 4.883, -8.47],
    width: 16.956,
    height: 10.577,
    yaw: Math.PI,
    pitch: 0.042,
  },
  crystal: { target: [-8.584, 2.686, 4.02], width: 7.339, height: 4.967, yaw: -0.194, pitch: 0.237 },
  workshop: { target: [7.253, 3.879, 2.628], width: 5.913, height: 4.446, yaw: 0.049, pitch: 0.168 },
  stream: { target: [-3.899, 2.317, 7.596], width: 8.344, height: 7.481, yaw: -0.686, pitch: 0.274 },
  lookout: { target: [0.488, 12.709, -1.347], width: 10.84, height: 8.942, yaw: 0.789, pitch: 0.253 },
}
export const light: Lighting = {
  key: [-9.782, 19.539, 10.767, 3.187, 0xbfcdfc],
  edge: [9.331, 12.818, -12.63, 3.717, 0xff9667],
  fill: [0.771, 0xffc279],
  sky: [0x9faeff, 0x835165, 1.041],
  fog: [0x744b73, 0.00837],
  sea: [0x221c39, 0x342341, 0xb56d74],
  shadows: 0x898ce4,
  shafts: 0x8e5b64,
  saturation: 1.172,
}
export const { tour, orbit } = cameras(
  opening,
  [
    [-0.06, 6.786, 0.311, 31.326, 21.385, 0.721, 0.334],
    [0.618, 11.979, -0.776, 14.97, 10.991, 0.831, 0.274],
    [-3.516, 10.471, 0.647, 13.171, 9.468, 0.788, 0.227],
    [-5.391, 9.467, 3.692, 10.476, 7.876, 0.724, 0.157],
    [-4.408, 6.221, 4.791, 10.71, 7.841, 0.374, 0.197],
    [-3.771, 3.057, 7.079, 9.515, 7.764, -0.373, 0.312],
    [-6.503, 2.287, 4.632, 10.487, 6.861, -0.482, 0.171],
    [-8.419, 2.499, 4.64, 5.817, 3.839, 0.013, 0.243],
    [-2.683, 1.581, 6.23, 12.781, 9.116, 0.351, 0.241],
    [4.332, 2.871, 4.481, 14.238, 9.979, 0.786, 0.314],
    [3.167, 5.737, 0.892, 26.367, 16.412, 0.639, 0.331],
  ],
  0.314,
  0.073,
)

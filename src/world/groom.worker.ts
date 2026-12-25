import { cutting, type Order } from './strands'

self.onmessage = ({ data: { id, skin, cuts } }: MessageEvent<Order>) => {
  const layers = cuts.map((cut) => cutting(skin, cut))
  const buffers = layers.flatMap((layer) => Object.values(layer).map((a) => a.buffer as ArrayBuffer))
  self.postMessage({ id, layers }, { transfer: buffers })
}

import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('rain-bell', 'rain-bell/rain.glb', visit, still, checkpoint)

import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('ivory-fjord', 'ivory-fjord/fjord.glb', visit, still, checkpoint)

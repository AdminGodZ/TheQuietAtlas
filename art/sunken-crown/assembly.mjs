import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('sunken-crown', 'sunken-crown/coral.glb', visit, still, checkpoint)

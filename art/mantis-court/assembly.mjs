import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('mantis-court', 'mantis-court/mantis.glb', visit, still, checkpoint)

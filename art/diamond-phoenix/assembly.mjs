import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('diamond-phoenix', 'diamond-phoenix/phoenix.glb', visit, still, checkpoint)

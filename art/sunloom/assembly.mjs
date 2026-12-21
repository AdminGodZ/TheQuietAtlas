import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('sunloom', 'sunloom/sunloom.glb', visit, still, checkpoint)

import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('paper-harbour', 'paper-harbour/paper.glb', visit, still, checkpoint)

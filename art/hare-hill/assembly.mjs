import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('hare-hill', 'hare-hill/hill.glb', visit, still, checkpoint)

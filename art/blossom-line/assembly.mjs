import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('blossom-line', 'blossom-line/railway.glb', visit, still, checkpoint)

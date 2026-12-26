import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('unseen-village', 'unseen-village/village.glb', visit, still, checkpoint)

import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('verdant-rift', 'verdant-rift/rift.glb', visit, still, checkpoint)

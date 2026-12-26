import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('modelmakers-isle', 'modelmakers-isle/isle.glb', visit, still, checkpoint)

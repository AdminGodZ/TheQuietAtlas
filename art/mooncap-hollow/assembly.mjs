import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('mooncap-hollow', 'mooncap-hollow/mooncap.glb', visit, still, checkpoint)

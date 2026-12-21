import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('saffron-sphinx', 'saffron-sphinx/sphinx.glb', visit, still, checkpoint)

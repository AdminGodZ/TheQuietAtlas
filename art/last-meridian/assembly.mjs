import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('last-meridian', 'last-meridian/meridian.glb', visit, still, checkpoint)

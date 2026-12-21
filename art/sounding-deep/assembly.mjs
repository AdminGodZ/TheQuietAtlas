import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('sounding-deep', 'sounding-deep/shell.glb', visit, still, checkpoint)

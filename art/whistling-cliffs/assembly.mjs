import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('whistling-cliffs', 'whistling-cliffs/cliffs.glb', visit, still, checkpoint)

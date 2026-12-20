import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true) =>
  assemble('still-water', 'still-water/boathouse.glb', visit, still)

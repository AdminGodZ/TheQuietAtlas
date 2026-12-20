import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true) =>
  assemble('winter-quarters', 'winter-quarters/north.glb', visit, still)

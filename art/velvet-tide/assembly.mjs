import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true) =>
  assemble('velvet-tide', 'velvet-tide/theatre.glb', visit, still)

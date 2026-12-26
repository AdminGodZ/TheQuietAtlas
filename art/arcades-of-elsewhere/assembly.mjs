import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('arcades-of-elsewhere', 'arcades-of-elsewhere/arcades.glb', visit, still, checkpoint)

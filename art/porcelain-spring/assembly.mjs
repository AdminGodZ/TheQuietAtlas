import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true) =>
  assemble('porcelain-spring', 'porcelain-spring/spring.glb', visit, still)

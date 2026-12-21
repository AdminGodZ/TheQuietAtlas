import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('ember-archive', 'ember-archive/ember.glb', visit, still, checkpoint)

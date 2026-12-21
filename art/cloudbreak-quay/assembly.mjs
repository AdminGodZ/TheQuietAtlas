import { assemble } from '../common/assembly.mjs'
export const withIsland = (visit, still = true, checkpoint) =>
  assemble('cloudbreak-quay', 'cloudbreak-quay/cloud.glb', visit, still, checkpoint)

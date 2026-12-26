import { assemble } from '../common/assembly.mjs'

// The print on the flags is drawn on a canvas. Nobody looks at it here, so a
// canvas on which every stroke leads nowhere will do.
const pen = new Proxy({}, { get: () => () => {}, set: () => true })
globalThis.document ??= { createElement: () => ({ getContext: () => pen }) }

export const withIsland = (visit, still = true, checkpoint) =>
  assemble('thousand-lamps', 'thousand-lamps/monastery.glb', visit, still, checkpoint)

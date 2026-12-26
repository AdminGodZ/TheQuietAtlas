import { assemble } from '../common/assembly.mjs'

// The island asks for the size of the window, and draws the chart of the stars on a
// canvas. Here nobody looks at either.
const pen = new Proxy(() => pen, { get: () => pen, set: () => true, apply: () => pen })
globalThis.window ??= globalThis
globalThis.innerWidth ??= 1440
globalThis.innerHeight ??= 900
globalThis.document ??= { createElement: () => ({ getContext: () => pen }) }

export const withIsland = (visit, still = true, checkpoint) =>
  assemble('fourth-shore', 'fourth-shore/shore.glb', visit, still, checkpoint)

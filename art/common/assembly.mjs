// Assemble the live island in Node for the editable pose and motion tests.
// Middleware mode only loads the TypeScript modules. No port is opened.
import { createServer } from 'vite'
import * as T from 'three'
import { geometry } from './geometry.mjs'

// Some islands need more than their model. "more" gets it, with the same module loader.
export async function assemble(level, model, visit, still = true, checkpoint, more = () => []) {
  const vite = await createServer({
    configFile: false,
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })

  try {
    const { makeIsland } = await vite.ssrLoadModule(`/src/levels/${level}/island.ts`)
    const { ready } = await vite.ssrLoadModule('/src/physics/world.ts')
    const { WaveField } = await vite.ssrLoadModule('/src/physics/waves.ts')
    const source = await geometry(model)
    source.traverse((o) => (o.userData.authored = true))
    await ready()
    const root = new T.Group()
    const library = (host) => ({
      piece(name, parent = host) {
        const model = source.getObjectByName(name).clone(true)
        model.userData.prefab = true
        parent.add(model)
        return model
      },
      release() {},
    })
    const build = makeIsland(library, ...(await more(vite)))
    const plan = build({
      root,
      lake: new WaveField(),
      camera: new T.Vector3(8, 10, 25),
      target: new T.Vector3(),
      still,
      software: false,
      invalidate() {},
      shake() {},
      ripple() {},
      inspect() {},
      sound: { cue() {} },
      checkpoint:
        checkpoint ??
        (() => {
          throw new Error('An ambient preview attempted to change the puzzle')
        }),
    })
    // Builders pause between their larger parts. Run them straight through.
    let step = plan.next()
    while (!step.done) step = plan.next()
    const stage = step.value
    try {
      stage.open('')
      stage.animate(0, 0)
      root.updateMatrixWorld(true)

      return await visit(root, stage)
    } finally {
      stage.dispose()
    }
  } finally {
    await vite.close()
  }
}

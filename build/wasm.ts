// Few static hosts compress WebAssembly. Pack the physics engine with gzip at
// build time, as with the models, and unpack it in the browser.
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { normalizePath, type Plugin } from 'vite'

const squeeze = promisify(gzip)
export function compactWasm(): Plugin {
  return {
    name: 'compact-wasm',
    apply: 'build',
    enforce: 'pre',
    // vite-plugin-wasm starts every module through this helper.
    load(id) {
      if (id !== '/__vite-plugin-wasm-helper') return
      const path = normalizePath(join(process.cwd(), 'src/physics/instantiate.ts'))
      return `export { default } from ${JSON.stringify(path)}`
    },
    async generateBundle(_, bundle) {
      for (const file of Object.values(bundle))
        if (file.type === 'asset' && file.fileName.endsWith('.wasm'))
          file.source = await squeeze(file.source, { level: 9 })
    },
  }
}

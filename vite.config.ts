import { defineConfig, type Plugin } from 'vite'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import wasm from 'vite-plugin-wasm'
import vue from '@vitejs/plugin-vue'

// Half of each model still compresses, but static hosts rarely do it for .glb.
// See download() in src/world/models.ts for the other end.
const squeeze = promisify(gzip)
const compactModels = (): Plugin => ({
  name: 'compact-models',
  apply: 'build',
  async generateBundle(_, bundle) {
    await Promise.all(
      Object.values(bundle).map(async (file) => {
        if (file.type === 'asset' && file.fileName.endsWith('.glb'))
          file.source = await squeeze(file.source, { level: 9 })
      }),
    )
  },
})

export default defineConfig({
  // Relative URLs let the same build run at / or under a host's project path.
  base: './',
  plugins: [vue(), wasm(), compactModels()],
  optimizeDeps: { exclude: ['@dimforge/rapier3d'] },
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        // Keep stable framework and renderer code cacheable when an island changes.
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /[\\/]three[\\/]build[\\/]three\.core\.js$/, priority: 2 },
            { name: 'three-webgl', test: /[\\/]three[\\/]build[\\/]three\.module\.js$/ },
            { name: 'vue', test: /[\\/]node_modules[\\/](?:@vue|vue|vue-router)[\\/]/ },
          ],
        },
      },
    },
  },
})

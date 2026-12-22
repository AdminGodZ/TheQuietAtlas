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

// Every page shows an island, so the renderer and the two fonts are always wanted.
// Name them in the page. Otherwise the browser learns of them a round trip later.
const earlyRenderer = (): Plugin => ({
  name: 'early-renderer',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const files = Object.values(bundle ?? {})
      const wanted = new Set<string>()
      const add = (name: string) => {
        if (wanted.has(name)) return
        const chunk = bundle![name]
        if (chunk?.type !== 'chunk') return
        wanted.add(name)
        chunk.imports.forEach(add)
      }
      for (const file of files)
        if (file.type === 'chunk' && file.facadeModuleId?.endsWith('/src/world/scene.ts')) add(file.fileName)
      const link = (attrs: Record<string, string | boolean>) => ({
        tag: 'link',
        attrs: { ...attrs, crossorigin: true },
        injectTo: 'head' as const,
      })
      return [
        ...[...wanted]
          .filter((name) => !html.includes(name))
          .map((name) => link({ rel: 'modulepreload', href: './' + name })),
        ...files
          .filter((file) => file.fileName.endsWith('.woff2'))
          .map((file) => link({ rel: 'preload', as: 'font', type: 'font/woff2', href: './' + file.fileName })),
      ]
    },
  },
})

export default defineConfig({
  // Relative URLs let the same build run at / or under a host's project path.
  base: './',
  plugins: [vue(), wasm(), compactModels(), earlyRenderer()],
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
            // The atlas reads the rules of every level. One file beats seventeen.
            { name: 'rules', test: /[\\/]src[\\/]levels[\\/][^\\/]+[\\/]rules\.ts$/ },
            { name: 'vue', test: /[\\/]node_modules[\\/](?:@vue|vue|vue-router)[\\/]/ },
          ],
        },
      },
    },
  },
})

import { defineConfig } from 'vite'
import wasm from 'vite-plugin-wasm'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Relative URLs let the same build run at / or under a host's project path.
  base: './',
  plugins: [vue(), wasm()],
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

import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep a portable build that can be opened from disk without a running server.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
})

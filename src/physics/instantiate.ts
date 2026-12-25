import { unpacked } from '../world/modelFiles'

// Stands in for the loader of vite-plugin-wasm in a build. See build/wasm.ts.
export default async function (imports: WebAssembly.Imports, url: string) {
  const { instance } = await WebAssembly.instantiate(await unpacked(url), imports)
  return instance.exports
}

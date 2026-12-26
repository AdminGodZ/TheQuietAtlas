import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { assemble } from '../common/assembly.mjs'

const table = new URL('../../src/assets/silent-violin/plate.bin', import.meta.url)
// The arch of the belly and the figures in the sand come from their own file.
export async function belly(vite) {
  const { makePlate } = await vite.ssrLoadModule('/src/levels/silent-violin/plate.ts')
  const file = new Uint8Array(gunzipSync(await readFile(table)))
  return makePlate(file.buffer)
}
export const withIsland = (visit, still = true, checkpoint) => {
  let plate
  return assemble(
    'silent-violin',
    'silent-violin/violin.glb',
    (root, scene) => visit(root, scene, plate),
    still,
    checkpoint,
    async (vite) => [(plate = await belly(vite))],
  )
}

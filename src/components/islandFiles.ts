import { packed, textureBuffer } from '../world/modelFiles'
import { ready } from '../physics/world'

// Only the URLs are eager. In development every GLB is self-contained.
const assets = import.meta.glob<{ default: string; buffers?: string[] }>('../assets/*/*.glb', {
  query: '?url',
  eager: true,
})
const models = new Map(Object.entries(assets).map(([path, file]) => [path.split('/')[2], file]))

export function startIsland(id: string) {
  const file = models.get(id)
  if (!file) return
  // The normal loaders consume these promises and handle failures on screen.
  void ready().catch(() => {})
  void packed(file.default).catch(() => {})
  for (const buffer of file.buffers ?? [])
    void textureBuffer(new URL(buffer, file.default).href).catch(() => {})
}

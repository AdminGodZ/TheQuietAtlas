import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { extname } from 'node:path'
import { once } from 'node:events'

// A static host with no route rewrites. A broken path must fail here, not silently
// return the main HTML shell in place of JavaScript or a font.
export async function serve(t, base = '/games/quiet-atlas/') {
  const folder = new URL('../dist/', import.meta.url)
  const files = new Map()
  const mime = {
    '.mp3': 'audio/mpeg',
    '.wasm': 'application/wasm',
    '.bin': 'application/octet-stream',
    '.glb': 'model/gltf-binary',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
  }
  for (const name of await readdir(folder, { recursive: true })) {
    const type = mime[extname(name)]
    if (type)
      files.set(base + name.replaceAll('\\', '/'), { type, data: await readFile(new URL(name, folder)) })
  }
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0]
    const file = files.get(path === base ? base + 'index.html' : path)
    if (!file) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': file.type })
    res.end(file.data)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.closeAllConnections()
    server.close()
  })
  return 'http://127.0.0.1:' + server.address().port + base
}

// GLTFLoader gives embedded WebP images temporary, same-origin object URLs.
// Every actual network request must still respect the static site's base path.
export function isLocalAsset(path, base) {
  const resource = new URL(path)
  if (resource.protocol === 'blob:') return resource.origin === new URL(base).origin
  return path.startsWith(base)
}

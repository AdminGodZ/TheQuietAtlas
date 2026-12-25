// The viewport can start a download while the island module is loading.
// Its loader then joins that request, including on a host with no HTTP cache.
function cached<T>(read: (response: Response) => Promise<T>) {
  const files = new Map<string, Promise<T>>()
  return (url: string) => {
    const pending = files.get(url)
    if (pending) return pending
    const request = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Could not download ${url}: ${response.status}`)
        return read(response)
      })
      .catch((error) => {
        files.delete(url)
        throw error
      })
    files.set(url, request)
    return request
  }
}

// The browser can move large compressed models to disk. Shared image buffers
// are small and need the same random access as the GLB's own binary chunk.
export const packed = cached((response) => response.blob())
export const textureBuffer = cached((response) => response.arrayBuffer())

// The build gzips the models, because few static hosts do. Some of them say so
// in a header, and then the browser has already unpacked the file.
export async function unpacked(url: string) {
  const file = await packed(url)
  const [first, second] = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  if (first !== 0x1f || second !== 0x8b) return file.arrayBuffer()
  return new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

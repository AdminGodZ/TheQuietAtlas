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

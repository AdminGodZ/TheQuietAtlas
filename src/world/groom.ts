import * as T from 'three'
import { combed } from './pelt'
import { cutting, type Cut, type Order, type Strands } from './strands'

// Tens of thousands of hairs take a while to place. A worker does it while the
// rest of the island is built, so that the page never stops for them. Builders
// get the empty shape of a coat at once and can hang it where it belongs. The
// stage waits for groomed() before it shows the island.
type Fit = (shape: T.BufferGeometry, roots: Uint32Array, layer: number) => void
interface Job extends Order {
  finish: (layers: Strands[]) => void
}
const jobs = new Map<number, Job>()
let count = 0
// Two share the work where the processor has cores to spare.
const crew = typeof Worker === 'undefined' ? 0 : navigator.hardwareConcurrency >= 6 ? 2 : 1
let workers: Worker[] | undefined
let waiting: (() => void)[] = []

function settle(id: number, layers?: Strands[]) {
  const job = jobs.get(id)
  if (!job) return
  jobs.delete(id)
  job.finish(layers ?? job.cuts.map((cut) => cutting(job.skin, cut)))
  if (jobs.size) return
  for (const resume of waiting) resume()
  waiting = []
}
// Without a worker, or if it fails, the coats grow right here.
function dismiss() {
  workers?.forEach((worker) => worker.terminate())
  workers = []
  for (const id of [...jobs.keys()]) settle(id)
}
function hire() {
  if (workers) return workers
  workers = []
  try {
    while (workers.length < crew) {
      const worker = new Worker(new URL('./groom.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<{ id: number; layers: Strands[] }>) =>
        settle(data.id, data.layers)
      worker.onerror = (e) => {
        e.preventDefault()
        dismiss()
      }
      workers.push(worker)
    }
  } catch {
    dismiss()
  }
  return workers
}

function fill(shape: T.BufferGeometry, { position, normal, color, uv, index }: Strands) {
  shape.setAttribute('position', new T.BufferAttribute(position, 3))
  shape.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  shape.setAttribute('color', new T.BufferAttribute(color, 4, true))
  if (uv) shape.setAttribute('uv', new T.BufferAttribute(uv, 2))
  const short = position.length / 3 <= 65535
  shape.setIndex(new T.BufferAttribute(short ? Uint16Array.from(index) : index, 1))
  shape.boundingBox = shape.boundingSphere = null
}

// Grow several coats on the same skin, for instance one for each distance.
export function groom(skin: T.BufferGeometry, cuts: Cut[], fit?: Fit) {
  const shapes = cuts.map(() => new T.BufferGeometry())
  const id = count++
  const job: Job = {
    id,
    skin: combed(skin),
    // Only plain numbers travel to the worker. A material could not.
    cuts: cuts.map((cut) => ('fur' in cut ? { fur: cut.fur } : { feathers: cut.feathers })),
    finish(layers) {
      layers.forEach((layer, i) => {
        fill(shapes[i]!, layer)
        fit?.(shapes[i]!, layer.roots, i)
      })
    },
  }
  jobs.set(id, job)
  const helpers = hire(),
    helper = helpers[id % helpers.length]
  if (helper) helper.postMessage({ id, skin: job.skin, cuts: job.cuts } satisfies Order)
  else settle(id)
  return shapes
}

export const groomed = () =>
  jobs.size ? new Promise<void>((resume) => waiting.push(resume)) : Promise.resolve()

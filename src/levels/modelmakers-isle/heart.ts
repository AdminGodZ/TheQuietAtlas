import { Vector3 } from 'three'
import layout from './layout.json' with { type: 'json' }

// The model on the table is the island itself, drawn again. A point of the
// island and its place in the model differ by one similarity: a scaling by a
// seventh around a single fixed point. Doing it twice leads into the model in
// the model, and doing it backwards turns a teapot on the table into a giant.
export const times = layout.model.times
const [tx, ty, tz] = layout.model.table as [number, number, number]
const [cx, cy, cz] = layout.model.island as [number, number, number]
export const heart = new Vector3(
  (times * tx - cx) / (times - 1),
  (times * ty - cy) / (times - 1),
  (times * tz - cz) / (times - 1),
)
/** Where a point of the island lies "levels" deeper in the nest. */
export function deeper(p: Vector3, levels = 1) {
  return p
    .sub(heart)
    .multiplyScalar(times ** -levels)
    .add(heart)
}

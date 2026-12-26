// Prints how every piece of card stands at the given half angles, for Blender.
import { poses, open } from '../../src/levels/paper-harbour/folding.ts'
const angles = process.argv.slice(2).map(Number)
const list = (angles.length ? angles : [open]).map((half) =>
  Object.fromEntries(Object.entries(poses(half)).map(([name, m]) => [name, m.elements])),
)
console.log(JSON.stringify(list))

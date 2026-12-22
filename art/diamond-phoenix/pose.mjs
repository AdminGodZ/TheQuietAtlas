import { withIsland } from './assembly.mjs'
import { savePose } from '../common/pose.mjs'
await withIsland((root) => {
  // Keep the raw feather weights for the Blender material to colour.
  root.traverse((obj) => {
    if (obj.name === 'ChickDown') obj.material.color.set(0xffffff)
  })
  savePose(root, process.argv[2], { linked: true })
})

import { withIsland } from './assembly.mjs'
import { savePose } from '../common/pose.mjs'
await withIsland((root) => {
  root.getObjectByName('Workshop furnishings').visible = true
  savePose(root, process.argv[2])
})

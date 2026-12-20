import { withIsland } from './assembly.mjs'
import { savePose } from '../common/pose.mjs'
await withIsland((root) => {
  savePose(root, process.argv[2], { winter: true })
})

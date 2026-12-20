import { MeshStandardMaterial } from 'three'
import { withIsland } from './assembly.mjs'
import { savePose } from '../common/pose.mjs'

// Give ray-traced Blender stills the same water surfaces in their resting
// pose. Steam, glints and the flowing caustic patterns run in the browser.
await withIsland((root) => {
  const pool = new MeshStandardMaterial({ color: 0x43b9b3 })
  const waterfall = new MeshStandardMaterial({ color: 0xb7eee3 })
  root.traverse((node) => {
    if (!node.isMesh) return
    if (node.name.startsWith('Mineral pool')) node.material = pool
    if (node.name === 'Waterfall') {
      node.material = waterfall
      if (node.geometry.drawRange.count !== Infinity)
        node.geometry.setIndex(
          Array.from(node.geometry.index.array.slice(0, node.geometry.drawRange.count)),
        )
    }
  })
  savePose(root, process.argv[2], { linked: true })
})

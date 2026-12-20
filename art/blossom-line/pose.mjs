import { MeshStandardMaterial } from 'three'
import { withIsland } from './assembly.mjs'
import { savePose } from '../common/pose.mjs'

await withIsland((root) => {
  const water = new MeshStandardMaterial({ color: 0x438893, roughness: 0.21 })
  root.traverse((node) => {
    if (node.userData.horizon) node.visible = false
    if (!node.isMesh) return
    if (node.userData.action === 'stream' && node.material.isShaderMaterial) node.material = water
    if (node.name === 'Head race') {
      const pos = node.geometry.attributes.position
      const uv = node.geometry.attributes.uv
      for (let i = 0; i < pos.count; i++) {
        const t = node.material.uniforms.flow.value * uv.getY(i)
        pos.setY(i, 3.144 - node.position.y - 4.905 * t * t)
        pos.setZ(i, 0.16 - 0.391 * t)
      }
      node.material = water
    }
  })
  savePose(root, process.argv[2], { linked: true })
})

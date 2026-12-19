// Use Vite's module loader in-process. No browser, listening socket, DOM
// or second implementation of the procedural modelling code is needed.
import { createServer } from 'vite'
import * as T from 'three'
import { geometry } from './geometry.mjs'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
const folder = process.argv[2]
const vite = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})

try {
  const { makeIsland } = await vite.ssrLoadModule('/src/levels/still-water/island.ts')
  const { ready } = await vite.ssrLoadModule('/src/physics/world.ts')
  const { WaveField } = await vite.ssrLoadModule('/src/physics/waves.ts')
  const source = await geometry()
  source.traverse((o) => (o.userData.authored = true))
  await ready()
  const root = new T.Group()
  const build = makeIsland((host) => ({
    piece(name) {
      const model = source.getObjectByName(name).clone(true)
      host.add(model)
      return model
    },
    release() {},
  }))
  const stage = build({
    root,
    lake: new WaveField(),
    camera: new T.Vector3(8, 10, 25),
    target: new T.Vector3(),
    still: true,
  })
  stage.open('')
  stage.animate(0, 0)
  root.updateMatrixWorld(true)
  save(root)
  stage.dispose()
} finally {
  await vite.close()
}

function save(root) {
  const pose = {},
    surfaces = []
  const v = new T.Vector3(),
    color = new T.Color(),
    tint = new T.Color()
  const model = new T.Matrix4()
  root.traverseVisible((node) => {
    if (node.userData.authored && !node.isMesh && /^(Mask|Ear[LR]|Brush|Eye[LR])$/.test(node.name)) {
      pose[node.name] = node.matrix.toArray()
    }
    if (!node.isMesh || node.userData.authored || node.material.colorWrite === false) return
    if (node.material.isShaderMaterial || node.material.name === 'Fur') return
    if (node.name === 'Loose leaves' || node.name === 'Water spray') return
    const label = node.name || node.parent.name
    let attach = node.parent
    while (attach && !attach.userData.authored) attach = attach.parent
    const geo = node.geometry
    const pos = geo.attributes.position,
      col = geo.attributes.color,
      index = geo.index
    const copies = node.isInstancedMesh ? node.count : 1
    const size = pos.count * copies
    const stride = index?.count ?? pos.count
    const coords = new Float32Array(size * 3),
      rgb = new Float32Array(size * 3)
    const polygons = new Uint32Array(copies * stride)
    for (let c = 0; c < copies; c++) {
      tint.copy(node.material.color)
      if (node.isInstancedMesh) {
        node.getMatrixAt(c, model)
        model.premultiply(node.matrixWorld)
        if (node.instanceColor) node.getColorAt(c, tint)
      } else model.copy(node.matrixWorld)
      for (let k = 0; k < pos.count; k++) {
        const j = (c * pos.count + k) * 3
        v.fromBufferAttribute(pos, k).applyMatrix4(model)
        coords[j] = v.x
        coords[j + 1] = -v.z
        coords[j + 2] = v.y
        if (col) color.fromBufferAttribute(col, k).multiply(tint)
        else color.copy(tint)
        color.toArray(rgb, j)
      }
      for (let j = 0; j < stride; j++)
        polygons[c * stride + j] = c * pos.count + (index ? index.getX(j) : j)
    }
    const file = surfaces.length + '.bin'
    writeFileSync(
      join(folder, file),
      Buffer.concat([coords, rgb, polygons].map((b) => Buffer.from(b.buffer))),
    )
    surfaces.push({
      label,
      file,
      vertices: size,
      owner: attach?.name,
      glow: node.material.isMeshBasicMaterial ?? false,
    })
  })
  writeFileSync(join(folder, 'pose.json'), JSON.stringify({ pose, surfaces }))
  console.log('Saved', surfaces.length, 'resting meshes for the Blender assembly')
}

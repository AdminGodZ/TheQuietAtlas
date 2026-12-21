import * as T from 'three'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
export function savePose(root, folder, { winter = false, linked = winter } = {}) {
  const pose = {},
    actors = [],
    surfaces = [],
    lights = []
  const v = new T.Vector3(),
    color = new T.Color(),
    tint = new T.Color()
  const model = new T.Matrix4()
  const instances = new Map(),
    ownerNames = new Map()
  root.traverseVisible((node) => {
    if (linked && node.isPointLight && node.intensity > 0) {
      lights.push({
        label: node.parent.name,
        position: node.getWorldPosition(v).toArray(),
        color: node.color.toArray(),
        power: node.intensity,
      })
    }
    if (linked && node.userData.prefab) {
      const transforms = {}
      // Assets can be instanced under another authored part. The assembly
      // must retain each instance, including those nested keys and levers.
      const count = (instances.get(node.name) ?? 0) + 1
      instances.set(node.name, count)
      function record(o) {
        if (!o.userData.authored || (o !== node && o.userData.prefab)) return
        if (o.name && !o.isMesh && !o.name.endsWith('Surface') && !o.name.startsWith('_instance_')) {
          transforms[o.name] = (o === node ? o.matrixWorld : o.matrix).toArray()
          ownerNames.set(o, count > 1 ? o.name + ' ' + count : o.name)
        }
        for (const c of o.children) record(c)
      }
      record(node)
      actors.push({ name: node.name, transforms })
    }
    if (
      !linked &&
      node.userData.authored &&
      !node.isMesh &&
      /^(Mask|Ear[LR]|Brush|Eye[LR])$/.test(node.name)
    ) {
      pose[node.name] = node.matrix.toArray()
    }
    if (!node.isMesh || node.userData.authored || node.material.colorWrite === false) return
    const ice = winter && node.parent.name === 'River ice' && node.material.isShaderMaterial
    if (
      (!ice && !node.userData.studioWater && node.material.isShaderMaterial) ||
      node.material.name === 'Fur'
    )
      return
    if (node.name === 'Loose leaves' || node.name === 'Water spray' || node.name === 'Hissing sparks')
      return
    const label = node.name || node.parent.name
    let attach = node.parent
    while (attach && !attach.userData.authored) attach = attach.parent
    const geo = node.geometry
    const pos = geo.attributes.position,
      col = geo.attributes.color,
      index = geo.index
    const copies = node.isInstancedMesh ? node.count : 1
    const size = pos.count * copies
    if (!size) return
    const stride = index?.count ?? pos.count
    const coords = new Float32Array(size * 3),
      rgb = new Float32Array(size * 3)
    const polygons = new Uint32Array(copies * stride)
    for (let c = 0; c < copies; c++) {
      if (ice) tint.set(0x7ba2c5)
      else if (node.userData.studioWater) tint.set(node.userData.studioWater)
      else tint.copy(node.material.color)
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
      owner: ownerNames.get(attach) ?? attach?.name,
      glow: node.userData.studioGlow ?? node.material.isMeshBasicMaterial ?? false,
    })
  })
  writeFileSync(join(folder, 'pose.json'), JSON.stringify({ pose, actors, surfaces, lights }))
  console.log('Saved', surfaces.length, 'resting meshes for the Blender assembly')
}

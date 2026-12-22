import * as T from 'three'

// Thousands of copies of one small shape, each with its own pose and tint. The
// graphics card moves every copy into place before the rest of the vertex shader
// runs, so a surface looks exactly as if the copies were baked into one mesh. An
// ordinary InstancedMesh would hand the shader the position inside the copy.
// A software renderer draws one baked mesh several times faster than its copies.
export const copying = { allowed: true }
export interface Copies {
  poses: number[]
  tints: number[]
}

const placement = `
attribute mat4 pose;
attribute vec3 tint;
vec3 placedPosition, placedNormal;
void place() {
  mat3 turn = mat3(pose);
  placedPosition = (pose * vec4(position, 1.)).xyz;
  placedNormal = normalize(turn * (normal / vec3(dot(turn[0], turn[0]), dot(turn[1], turn[1]), dot(turn[2], turn[2]))));
}
#define position placedPosition
#define normal placedNormal
`
function place(material: T.Material, tinted: boolean) {
  const { onBeforeCompile } = material
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => 'repeated ' + key
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('void main() {', placement + 'void main() {\n  place();')
    if (tinted)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n  vColor.rgb *= tint;',
      )
  }
}
const variants = new Map<T.Material, T.Material>()
function repeating(material: T.Material) {
  let variant = variants.get(material)
  if (!variant) {
    variant = material.clone()
    variant.onBeforeCompile = material.onBeforeCompile
    variant.customProgramCacheKey = material.customProgramCacheKey
    place(variant, true)
    variants.set(material, variant)
  }
  return variant
}
const shadow = new T.MeshDepthMaterial()
place(shadow, false)

// The poses of the copies in a mesh, for code that reads the shape of the scene.
export const posesOf = (mesh: T.Mesh) =>
  (mesh.geometry as T.BufferGeometry).getAttribute('pose') as T.InstancedBufferAttribute | undefined

export function repeated(shape: T.BufferGeometry, material: T.Material, { poses, tints }: Copies) {
  const g = new T.InstancedBufferGeometry()
  const position = shape.getAttribute('position')
  // Baked meshes always have an index, and the code that reads scenery counts on it.
  g.setIndex(shape.index?.clone() ?? Array.from({ length: position.count }, (_, i) => i))
  for (const name of ['position', 'normal'])
    g.setAttribute(name, (shape.getAttribute(name) as T.BufferAttribute).clone())
  const color = shape.getAttribute('color') as T.BufferAttribute | undefined
  g.setAttribute(
    'color',
    color?.clone() ?? new T.Float32BufferAttribute(new Float32Array(position.count * 3).fill(1), 3),
  )
  g.setAttribute('pose', new T.InstancedBufferAttribute(new Float32Array(poses), 16))
  g.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(tints), 3))
  g.instanceCount = poses.length / 16
  shape.computeBoundingSphere()
  const { center, radius } = shape.boundingSphere!
  const bounds = new T.Box3(),
    pose = new T.Matrix4(),
    ball = new T.Sphere(),
    corner = new T.Vector3()
  for (let i = 0; i < poses.length; i += 16) {
    pose.fromArray(poses, i)
    for (let j = 0; j < position.count; j++)
      bounds.expandByPoint(corner.fromBufferAttribute(position, j).applyMatrix4(pose))
  }
  g.boundingBox = bounds
  g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
  const mesh = new T.Mesh(g, repeating(material))
  mesh.customDepthMaterial = shadow
  // Point at one copy after another, passing over all that the ray does not come near.
  const one = new T.Mesh(shape, material),
    inverse = new T.Matrix4(),
    ray = new T.Ray()
  mesh.raycast = (caster, hits) => {
    ray.copy(caster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
    if (!ray.intersectsBox(bounds)) return
    const start = hits.length
    for (let i = 0; i < poses.length; i += 16) {
      ball.set(center, radius).applyMatrix4(pose.fromArray(poses, i))
      if (!ray.intersectsSphere(ball)) continue
      one.matrixWorld.multiplyMatrices(mesh.matrixWorld, pose)
      one.raycast(caster, hits)
    }
    for (let i = start; i < hits.length; i++) hits[i]!.object = mesh
  }
  return mesh
}

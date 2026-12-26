import * as T from 'three'
import site from './layout.json' with { type: 'json' }

// The shadows of five suns. The town never moves, so each world's shadows are
// drawn once, side by side on one sheet. The last tile belongs to whatever does
// move, and follows it closely, which keeps small shadows sharp.
const columns = 3,
  rows = 2
export const shadeCode = `
uniform highp sampler2DShadow shades;
uniform mat4 sunward[6];
uniform vec4 moving;
float tile(int k,vec3 p,float soft){
  vec3 c=(sunward[k]*vec4(p,1.)).xyz;
  vec2 at=c.xy*vec2(${columns}.,${rows}.);
  vec2 cell=vec2(float(k%${columns}),float(k/${columns}));
  vec2 q=at-cell;
  if(q.x<.004||q.y<.004||q.x>.996||q.y>.996)return 1.;
  vec2 texel=soft/vec2(textureSize(shades,0));
  float z=min(c.z,.9999),sum=0.;
  sum+=texture(shades,vec3(c.xy,z))*2.;
  sum+=texture(shades,vec3(c.xy+texel*vec2(.94,.34),z));
  sum+=texture(shades,vec3(c.xy+texel*vec2(-.34,.94),z));
  sum+=texture(shades,vec3(c.xy+texel*vec2(-.94,-.34),z));
  sum+=texture(shades,vec3(c.xy+texel*vec2(.34,-.94),z));
  sum+=texture(shades,vec3(c.xy+texel*vec2(1.31,-1.44),z))*.5;
  sum+=texture(shades,vec3(c.xy+texel*vec2(1.44,1.31),z))*.5;
  sum+=texture(shades,vec3(c.xy+texel*vec2(-1.31,1.44),z))*.5;
  sum+=texture(shades,vec3(c.xy+texel*vec2(-1.44,-1.31),z))*.5;
  return sum/8.;
}
`

export interface Caster {
  geometry: T.BufferGeometry
  matrix: T.Matrix4
  worlds: number
  material?: T.Material
}
export function shades(size: number) {
  const depth = new T.DepthTexture(size * columns, size * rows, T.UnsignedShortType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const sheet = new T.WebGLRenderTarget(size * columns, size * rows, {
    depthTexture: depth,
    generateMipmaps: false,
    // Only the depth is ever read.
    format: T.RedFormat,
  })
  const plain = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
  const cast = Array.from({ length: columns * rows }, () => new T.Matrix4())
  const suns = site.suns.map((s) => new T.Vector3(...s).normalize())
  const still = new T.Scene(),
    lively = new T.Scene()
  still.matrixWorldAutoUpdate = false
  const kept: { mesh: T.Mesh; worlds: number }[] = []
  // The viaduct runs far out over the sea. Its shadows end where nobody looks.
  const bounds = new T.Box3(),
    all = new T.Box3(new T.Vector3(-12.6, -1, -13.4), new T.Vector3(12.5, 14, 10.4))
  const cameras = cast.map(() => new T.OrthographicCamera())
  let stale = true,
    moved = true
  // Look along a sun and take in a box. The texture coordinates of the tile
  // are part of the matrix.
  function aim(k: number, sun: T.Vector3, box: T.Box3) {
    const eye = cameras[k]!
    box.getCenter(eye.position).addScaledVector(sun, 60)
    eye.up.set(0, 1, 0)
    eye.lookAt(box.getCenter(new T.Vector3()))
    eye.updateMatrixWorld()
    const inside = new T.Box3(),
      p = new T.Vector3()
    for (let i = 0; i < 8; i++)
      inside.expandByPoint(
        p
          .set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
          .applyMatrix4(eye.matrixWorldInverse),
      )
    Object.assign(eye, {
      left: inside.min.x - 0.2,
      right: inside.max.x + 0.2,
      bottom: inside.min.y - 0.2,
      top: inside.max.y + 0.2,
      near: -inside.max.z - 0.2,
      far: -inside.min.z + 0.2,
    })
    eye.updateProjectionMatrix()
    const x = k % columns,
      y = Math.floor(k / columns)
    cast[k]!.makeTranslation((x + 0.5) / columns, (y + 0.5) / rows, 0.5)
      .scale(new T.Vector3(0.5 / columns, 0.5 / rows, 0.5))
      .multiply(eye.projectionMatrix)
      .multiply(eye.matrixWorldInverse)
  }
  function render(renderer: T.WebGLRenderer, scene: T.Scene, k: number) {
    const x = (k % columns) * size,
      y = Math.floor(k / columns) * size
    sheet.viewport.set(x, y, size, size)
    sheet.scissor.set(x, y, size, size)
    sheet.scissorTest = true
    renderer.setRenderTarget(sheet)
    renderer.clear(true, true, false)
    renderer.render(scene, cameras[k]!)
  }
  return {
    lively,
    uniforms: {
      shades: { value: depth },
      sunward: { value: cast },
      // Where the moving things are, and how far around them their tile reaches.
      moving: { value: new T.Vector4(0, 0, 0, 0) },
    },
    add({ geometry, matrix, worlds, material }: Caster) {
      const mesh = new T.Mesh(geometry, material ?? plain)
      mesh.matrixAutoUpdate = false
      mesh.matrix.copy(matrix)
      mesh.matrixWorld.copy(matrix)
      mesh.frustumCulled = false
      still.add(mesh)
      kept.push({ mesh, worlds })
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      bounds.union(geometry.boundingBox!.clone().applyMatrix4(matrix).intersect(all))
      stale = true
    },
    // Something that moves is about to stand here, in this world.
    follow(world: number, at: T.Vector3, radius: number) {
      const box = new T.Box3().setFromCenterAndSize(at, new T.Vector3().setScalar(radius * 2))
      aim(columns * rows - 1, suns[world]!, box)
      moved = true
    },
    // Call this while the frame is being drawn. It leaves everything as it was.
    draw(renderer: T.WebGLRenderer) {
      if (!stale && !moved) return
      const target = renderer.getRenderTarget(),
        auto = renderer.shadowMap.autoUpdate,
        due = renderer.shadowMap.needsUpdate
      renderer.shadowMap.autoUpdate = false
      renderer.shadowMap.needsUpdate = false
      if (stale) {
        stale = false
        suns.forEach((sun, w) => {
          aim(w, sun, bounds)
          for (const { mesh, worlds } of kept) mesh.visible = ((worlds >> w) & 1) === 1
          for (const { mesh } of kept)
            if (mesh.material instanceof T.ShaderMaterial && mesh.material.uniforms.world)
              mesh.material.uniforms.world.value = w
          render(renderer, still, w)
        })
      }
      if (moved) {
        moved = false
        if (lively.children.length) render(renderer, lively, columns * rows - 1)
      }
      renderer.shadowMap.autoUpdate = auto
      renderer.shadowMap.needsUpdate = due
      renderer.setRenderTarget(target)
    },
    dispose() {
      sheet.dispose()
      depth.dispose()
      plain.dispose()
    },
  }
}
export type Shades = ReturnType<typeof shades>

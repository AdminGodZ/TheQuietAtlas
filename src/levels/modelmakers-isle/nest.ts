import * as T from 'three'
import { picture } from '../../world/detail'
import layout from './layout.json'

// The model on the table is the island itself, drawn again. A point of the
// island and its place in the model differ by one similarity: a scaling by a
// seventh around a single fixed point. Doing it twice leads into the model in
// the model, and doing it backwards turns a teapot on the table into a giant.
export const times = layout.model.times
const [tx, ty, tz] = layout.model.table as [number, number, number]
const [cx, cy, cz] = layout.model.island as [number, number, number]
export const heart = new T.Vector3(
  (times * tx - cx) / (times - 1),
  (times * ty - cy) / (times - 1),
  (times * tz - cz) / (times - 1),
)
/** Where a point of the island lies "levels" deeper in the nest. */
export function deeper(p: T.Vector3, levels = 1) {
  return p
    .sub(heart)
    .multiplyScalar(times ** -levels)
    .add(heart)
}

// Every mesh is one draw call for all its levels. Each copy knows its own
// level and the outermost one, whose place decides which shadows fall on it.
const spots = (kind: string) => `
${kind} vec2 nest;
varying vec3 vSpot;
varying float vInner;
const vec3 nestHeart=vec3(${[heart.x, heart.y, heart.z].map((x) => x.toFixed(6)).join(',')});
vec3 nestAt(vec3 p,float level){return nestHeart+(p-nestHeart)*pow(${times.toFixed(1)},-level);}
`
const place = `
vec4 nestBase=vec4(transformed,1.);
nestBase=modelMatrix*nestBase;
vec4 mvPosition=viewMatrix*vec4(nestAt(nestBase.xyz,nest.x),1.);
gl_Position=projectionMatrix*mvPosition;
vSpot=nestAt(nestBase.xyz,nest.y);
vInner=nest.x-nest.y;
`
const shaded = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
varying vec4 vOuterShadow;
#endif
`
const slack = '.034'
type Shader = Parameters<T.Material['onBeforeCompile']>[0]

/**
 * Teach a lit shader to draw the levels, with the shadows of both worlds. A
 * material may also belong to a single level, such as the grass.
 */
export function nesting(shader: Shader, level?: { value: T.Vector2 }) {
  if (level) shader.uniforms.nest = level
  shader.vertexShader = (spots(level ? 'uniform' : 'attribute') + shaded + shader.vertexShader)
    .replace('#include <project_vertex>', place)
    .replace(
      '#include <worldpos_vertex>',
      `
#if defined( USE_ENVMAP ) || defined( USE_SHADOWMAP )
 vec4 worldPosition=vec4(vSpot,1.);
#endif`,
    )
    .replace(
      '#include <shadowmap_vertex>',
      `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 // The shadow map spans the whole island, so its dots are large. Look a little
 // off the surface, or every pale stone is hatched by its own shadow.
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(vSpot+shadowWorldNormal*${slack},1.);
#endif
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 vOuterShadow=directionalShadowMatrix[0]*vec4(nestAt(nestBase.xyz,nest.x)+shadowWorldNormal*${slack},1.);
#endif`,
    )
  // A model stands in the shade of the roof and of the tortoise as well as in
  // the shadows that fall on the island.
  const lights = T.ShaderChunk.lights_fragment_begin.replace(
    /(directLight\.color \*= [^;]*?getShadow\(\s*directionalShadowMap\[ i \][^;]*;)/,
    `$1
     #if UNROLLED_LOOP_INDEX == 0
      if(vInner>.5)directLight.color*=nestShade;
     #endif`,
  )
  shader.fragmentShader =
    'varying vec3 vSpot;varying float vInner;\n' +
    shaded +
    shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 float nestShade=1.;
 if(vInner>.5){
  DirectionalLightShadow d=directionalLightShadows[0];
  nestShade=getShadow(directionalShadowMap[0],d.shadowMapSize,d.shadowIntensity,d.shadowBias,d.shadowRadius,vOuterShadow);
 }
#endif
${lights}`,
    )
}

// Things that become giants cast their shadow at the size of the giant.
export const giantShadow = new T.MeshDepthMaterial({ side: T.DoubleSide })
giantShadow.onBeforeCompile = (shader) => {
  shader.vertexShader = spots('attribute') + shader.vertexShader.replace('#include <project_vertex>', place)
}
giantShadow.customProgramCacheKey = () => 'nest-shadow'

export type Nested = { mesh: T.Mesh; levels: (levels: readonly number[], outer?: number) => void }

/**
 * Draw a mesh at several levels at once. The first level in the list is the
 * outermost and the only one that casts a shadow.
 */
export function nested(mesh: T.Mesh, first: readonly number[], casts = true): Nested {
  const source = mesh.geometry as T.BufferGeometry
  const geometry = new T.InstancedBufferGeometry()
  geometry.index = source.index
  for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
  const data = new T.InstancedBufferAttribute(new Float32Array(2 * 6), 2)
  geometry.setAttribute('nest', data)
  if (!source.boundingSphere) source.computeBoundingSphere()
  geometry.boundingSphere = source.boundingSphere
  mesh.geometry = geometry
  // The bounds belong to one level only, and the others are elsewhere.
  mesh.frustumCulled = false
  mesh.castShadow = casts
  let count = 0
  const levels = (list: readonly number[], outer = list[0] ?? 0) => {
    if (list.length === count && list.every((level, i) => data.getX(i) === level && data.getY(i) === outer))
      return
    count = list.length
    list.forEach((level, i) => data.setXY(i, level, outer))
    data.needsUpdate = true
    geometry.instanceCount = count
  }
  levels(first)
  if (casts) mesh.customDepthMaterial = giantShadow
  mesh.onBeforeShadow = () => {
    geometry.instanceCount = Math.min(1, count)
  }
  mesh.onAfterShadow = () => {
    geometry.instanceCount = count
  }
  // Only the player looks closely enough to see a model. The reflection probe does not.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    geometry.instanceCount = camera === picture.eye ? count : Math.min(1, count)
  }
  return { mesh, levels }
}

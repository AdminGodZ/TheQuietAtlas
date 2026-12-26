import * as T from 'three'
import { picture } from '../../world/detail'
import { heart, times } from './heart'
import { stir, tremor, touched } from './stir'

// Every mesh is one draw call for all its levels. Each copy knows its own
// level, the outermost one, whose place decides which shadows fall on it, how
// far above its place it hangs, for giants that come down from the sky, and how
// far its corners may be from where the full version has them.
export const nestAt = `
const vec3 nestHeart=vec3(${[heart.x, heart.y, heart.z].map((x) => x.toFixed(6)).join(',')});
vec3 nestAt(vec3 p,float level){return nestHeart+(p-nestHeart)*pow(${times.toFixed(1)},-level);}
`
const spots = (kind: string) => `
${kind} vec4 nest;
varying vec3 vSpot;
varying float vInner;
${nestAt}
${tremor}
// The ground that shakes carries the table, and the ground of the model on it
// shakes as well, seven times less.
float nestJolt(vec3 p,float level,float outer){
 float sum=0.,size=1.;
 for(int i=0;i<4;i++){
  if(float(i)>level-outer+.5)break;
  sum+=size*jolt(nestAt(p,level-float(i)));
  size/=${times.toFixed(1)};
 }
 return sum;
}
`
const place = (leafy = 0) => `
vec4 nestBase=vec4(transformed,1.);
nestBase=modelMatrix*nestBase;
${leafy ? `nestBase.xyz+=${leafy.toFixed(2)}*sway(nestAt(nestBase.xyz,nest.y));` : ''}
vec3 nestHere=nestAt(nestBase.xyz,nest.x);
if(force>0.)nestHere.y+=nestJolt(nestBase.xyz,nest.x,nest.y);
if(nest.x==nest.y)nestHere.y+=nest.z;
vec4 mvPosition=viewMatrix*vec4(nestHere,1.);
gl_Position=projectionMatrix*mvPosition;
vSpot=nestAt(nestBase.xyz,nest.y);
if(nest.x==nest.y)vSpot.y+=nest.z;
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
 * material may also belong to a single level, such as the grass. Leaves are
 * "leafy" by how far a gust moves them. "faint" weakens the shadows.
 */
export function nesting(shader: Shader, level?: { value: T.Vector4 }, leafy = 0, faint = 1) {
  if (level) shader.uniforms.nest = level
  Object.assign(shader.uniforms, stir)
  shader.vertexShader = (spots(level ? 'uniform' : 'attribute') + shaded + shader.vertexShader)
    .replace('#include <project_vertex>', place(leafy))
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
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(vSpot+shadowWorldNormal*(${slack}+nest.w),1.);
 vOuterShadow=directionalShadowMatrix[0]*vec4(nestHere+shadowWorldNormal*${slack},1.);
#endif`,
    )
  // A model stands in the shade of the roof and of the tortoise as well as in
  // the shadows that fall on the island.
  const chunk =
    faint < 1
      ? T.ShaderChunk.lights_fragment_begin.replace(/directionalLightShadow\.shadowRadius/, '$&*2.6')
      : T.ShaderChunk.lights_fragment_begin
  const lights = chunk.replace(
    /(directLight\.color \*= [^;]*?getShadow\(\s*directionalShadowMap\[ i \][^;]*;)/,
    `${faint < 1 ? 'vec3 nestFull=directLight.color;' : ''}$1
     ${faint < 1 ? `directLight.color=mix(nestFull,directLight.color,${faint.toFixed(2)});` : ''}
     #if UNROLLED_LOOP_INDEX == 0
      if(vInner>.5)directLight.color*=nestShade;
      directLight.color*=1.-nestLoom;
     #endif`,
  )
  shader.fragmentShader =
    'varying vec3 vSpot;varying float vInner;\n' +
    touched +
    shaded +
    shader.fragmentShader
      .replace(
        '#include <lights_fragment_begin>',
        `
float nestLoom=loom.w>0.?looming(vSpot):0.;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 float nestShade=1.;
 if(vInner>.5){
  DirectionalLightShadow d=directionalLightShadows[0];
  nestShade=getShadow(directionalShadowMap[0],d.shadowMapSize,d.shadowIntensity,d.shadowBias,d.shadowRadius,vOuterShadow);
 }
#endif
${lights}
#if defined( RE_IndirectDiffuse )
 irradiance*=1.-.5*nestLoom;
#endif`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
// What a thing mirrors is the noon it was made in. In the evening there is less of it.
#if defined( RE_IndirectDiffuse )
 iblIrradiance*=mix(vec3(1.),vec3(.2,.24,.42),dusk);
#endif
#if defined( RE_IndirectSpecular )
 radiance*=mix(vec3(1.),vec3(.2,.23,.38),dusk);
#endif`,
      )
      .replace(
        '#include <opaque_fragment>',
        `if(marking>0.)outgoingLight=marks(vSpot,outgoingLight);
#ifdef STANDARD
 if(dusk>0.)outgoingLight+=diffuseColor.rgb*lamplight(vSpot,normalize((vec4(normal,0.)*viewMatrix).xyz));
#endif
#include <opaque_fragment>`,
      )
}

// Things that become giants cast their shadow at the size of the giant. What
// throws the shadow is a plainer version, so it steps back a little from the sun
// and does not darken the full one.
const back = 0.05
export const giantShadow = new T.MeshDepthMaterial({ side: T.DoubleSide })
export function shadowing(shader: Shader) {
  Object.assign(shader.uniforms, stir)
  shader.vertexShader =
    spots('attribute') +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      place() + `gl_Position.z-=${back.toFixed(3)}*projectionMatrix[2][2]*gl_Position.w;`,
    )
}
giantShadow.onBeforeCompile = shadowing
giantShadow.customProgramCacheKey = () => 'nest-shadow'

const deepest = 7
const middle = new T.Vector3(),
  copy = new T.Vector3()

/** The levels at which a mesh is drawn, as one instance each. */
function slots(source: T.BufferGeometry, error = 0) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.index = source.index
  for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
  const data = new T.InstancedBufferAttribute(new Float32Array(4 * deepest), 4)
  data.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('nest', data)
  if (!source.boundingSphere) source.computeBoundingSphere()
  geometry.boundingSphere = source.boundingSphere
  let count = 0
  return {
    geometry,
    get count() {
      return count
    },
    fill(levels: readonly number[], outer: number, rise: number) {
      const same =
        levels.length === count &&
        levels.every((l, i) => data.getX(i) === l && data.getY(i) === outer && data.getZ(i) === rise)
      if (same) return
      count = levels.length
      levels.forEach((level, i) => data.setXYZW(i, level, outer, rise, error))
      data.needsUpdate = true
      geometry.instanceCount = count
    },
  }
}

export type Nested = {
  mesh: T.Mesh
  /** Which levels there are, the outermost first. The outermost may hang "rise" above its place. */
  levels: (levels: readonly number[], outer?: number, rise?: number) => void
  /** Plainer versions for the levels at which nobody could tell the difference. */
  sharpen: (eye: T.Vector3, lens: number) => void
}
export type Plain = { source: T.Mesh; error: number }
// How far a plainer version may stray on the screen, in pixels.
const stray = 1.35
// Every version is a draw call of its own. For this many triangles it is not worth one.
const worth = 900

/**
 * Draw a mesh at several levels at once. The first level in the list is the
 * outermost and the only one that casts a shadow.
 */
export function nested(
  mesh: T.Mesh,
  first: readonly number[],
  casts = true,
  plainer: readonly Plain[] = [],
): Nested {
  const source = mesh.geometry as T.BufferGeometry
  const versions = [{ mesh, error: 0, draws: slots(source) }]
  mesh.geometry = versions[0]!.draws.geometry
  for (const { source: from, error } of plainer) {
    const draws = slots(from.geometry, error)
    const twin = new T.Mesh(draws.geometry, mesh.material)
    twin.position.copy(mesh.position)
    twin.quaternion.copy(mesh.quaternion)
    twin.scale.copy(mesh.scale)
    twin.receiveShadow = mesh.receiveShadow
    twin.raycast = () => {}
    mesh.parent!.add(twin)
    versions.push({ mesh: twin, error, draws })
  }
  for (const { mesh, draws } of versions) {
    // The bounds belong to one level only, and the others are elsewhere.
    mesh.frustumCulled = false
    mesh.castShadow = false
    // Only the player looks closely enough to see a model. The reflection probe does not.
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      draws.geometry.instanceCount = camera === picture.eye ? draws.count : Math.min(1, draws.count)
    }
  }
  // Shadows are soft, and a plainer version throws the same ones.
  const caster = casts ? slots((plainer[0]?.source.geometry ?? source) as T.BufferGeometry) : undefined
  if (caster) {
    const { geometry } = caster
    const shade = new T.Mesh(geometry, mesh.material)
    shade.name = 'Shade'
    shade.position.copy(mesh.position)
    shade.quaternion.copy(mesh.quaternion)
    shade.scale.copy(mesh.scale)
    shade.raycast = () => {}
    shade.frustumCulled = false
    shade.customDepthMaterial = giantShadow
    shade.castShadow = true
    shade.onBeforeShadow = () => {
      geometry.instanceCount = 1
    }
    shade.onAfterShadow = () => {
      geometry.instanceCount = 0
    }
    // It is only there for the sun. The pictures skip it.
    shade.onBeforeRender = () => {
      geometry.instanceCount = 0
    }
    mesh.parent!.add(shade)
    mesh.userData.shade = shade
  }
  let list: readonly number[] = first,
    outer = first[0] ?? 0,
    rise = 0
  // The version that is good enough for every level, from level -1 on.
  const picks: number[] = Array(deepest + 1).fill(0)
  const lots: number[][] = versions.map(() => [])
  const cost = versions.map(({ mesh }) => (mesh.geometry.index?.count ?? 0) / 3)
  function deal() {
    for (const lot of lots) lot.length = 0
    for (const level of list) lots[picks[level + 1]!]!.push(level)
    // Something small is drawn once for several levels, with the finer version.
    for (let i = versions.length - 1; i > 0; i--)
      for (let j = i - 1; j >= 0 && lots[i]!.length; j--)
        if (lots[j]!.length && (cost[j]! - cost[i]!) * lots[i]!.length < worth)
          lots[j]!.push(...lots[i]!.splice(0))
    versions.forEach(({ mesh, draws }, i) => {
      draws.fill(lots[i]!, outer, rise)
      // The full version stays, because it is the one that can be touched.
      if (i) mesh.visible = draws.count > 0
    })
    caster?.fill([outer], outer, rise)
  }
  deal()
  return {
    mesh,
    levels(next, top = next[0] ?? 0, high = 0) {
      if (
        top === outer &&
        high === rise &&
        next.length === list.length &&
        next.every((l, i) => l === list[i])
      )
        return
      list = next
      outer = top
      rise = high
      deal()
    },
    sharpen(eye, lens) {
      if (versions.length < 2) return
      const ball = source.boundingSphere!
      let changed = false
      middle.copy(ball.center).applyMatrix4(mesh.matrixWorld)
      const wide = ball.radius * mesh.matrixWorld.getMaxScaleOnAxis()
      for (const level of list) {
        const size = times ** -level
        const away = copy.copy(middle).sub(heart).multiplyScalar(size).add(heart).distanceTo(eye)
        const pixels = (lens * size) / Math.max(0.05, away - wide * size)
        let pick = 0
        versions.forEach(({ error }, i) => {
          if (i && error * pixels < stray) pick = i
        })
        if (picks[level + 1] === pick) continue
        picks[level + 1] = pick
        changed = true
      }
      if (changed) deal()
    },
  }
}

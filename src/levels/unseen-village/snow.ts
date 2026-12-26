import * as T from 'three'
import { shared, weather, heavens } from './air'

// Snow that has settled on the village. It grows out of the roof it lies on
// and sinks back into it, and it is there whether the roof can be seen or not.
const powder = new T.MeshStandardMaterial({ color: 0xf4f6ff, roughness: 0.86, vertexColors: true })
powder.name = 'Settled snow'
powder.envMapIntensity = 0.7
powder.customProgramCacheKey = () => 'unseen-powder'
powder.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, shared)
  s.vertexShader = `uniform vec4 weather;varying vec3 site;varying float deep;
${s.vertexShader
  .replace(
    '#include <color_vertex>',
    `vColor=vec4(1.);
  deep=color.r;`,
  )
  .replace(
    '#include <project_vertex>',
    `float grown=smoothstep(.12+.3*color.g,.62+.38*color.g,weather.z);
  transformed.y-=(1.-grown)*(color.r*.35+.05);
  site=(modelMatrix*vec4(transformed,1.)).xyz;
  #include <project_vertex>`,
  )}`
  s.fragmentShader = `varying vec3 site;varying float deep;
uniform sampler2D grain;uniform float clock;
${heavens}
${s.fragmentShader
  .replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
  vec3 speck=texture2D(grain,site.xz*1.3+site.y*.9).rgb;
  normal=normalize(normal+(viewMatrix*vec4(speck.r-.5,0.,speck.g-.5,0.)).xyz*.16);
  vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);`,
  )
  .replace(
    '#include <opaque_fragment>',
    `vec3 eye=normalize(cameraPosition-site);
  // Light sinks in and comes out blue on the shaded side, rosy at the rim.
  float wrap=clamp(dot(face,towardsSun)*.5+.5,0.,1.);
  outgoingLight+=mix(vec3(.05,.09,.22),vec3(.13,.09,.07),wrap)*.55;
  outgoingLight+=pow(1.-abs(dot(eye,face)),3.)*vec3(.16,.17,.24);
  outgoingLight+=pow(texture2D(grain,site.xz*3.7+site.y*2.3+eye.xz*.9).b,34.)*2.2*wrap;
  #include <opaque_fragment>`,
  )}`
}
const ice = new T.MeshStandardMaterial({
  color: 0xc9e2ff,
  roughness: 0.08,
  metalness: 0.1,
  transparent: true,
  opacity: 0.78,
})
ice.name = 'Icicle'
ice.envMapIntensity = 2.2
export function settled(
  root: T.Group,
  names: string[],
  piece: (name: string, host?: T.Object3D) => T.Object3D,
) {
  const all = new T.Group()
  all.name = 'Snow on nothing'
  root.add(all)
  for (const name of names) {
    piece(name, all).traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const frozen = o.material.name === 'Ice'
      o.material = frozen ? ice : powder
      o.castShadow = !frozen
      o.receiveShadow = !frozen
      o.raycast = () => {}
    })
  }
  return () => {
    all.visible = weather.value.z > 0.05
    ice.opacity = 0.78 * T.MathUtils.smoothstep(weather.value.z, 0.7, 1)
  }
}

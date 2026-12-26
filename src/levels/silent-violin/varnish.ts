import * as T from 'three'
import { noiseMap } from '../../world/materials'
import { figures, heave, type Voices } from './belly'

const world = `#include <begin_vertex>
abroad=(modelMatrix*vec4(transformed,1.)).xyz;site=position;`

// Flamed maple under old spirit varnish. The fibres of the wood rise and fall in
// waves, so the light bands turn dark and the dark ones light as one walks past.
export function flamed(source: T.MeshStandardMaterial) {
  const m = new T.MeshPhysicalMaterial({
    map: source.map,
    normalMap: source.normalMap,
    normalScale: source.normalScale.clone().multiplyScalar(0.6),
    roughnessMap: source.roughnessMap,
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.17,
    specularIntensity: 0.45,
    envMapIntensity: 1.2,
    side: source.side,
    shadowSide: source.shadowSide,
  })
  m.name = source.name
  m.customProgramCacheKey = () => 'violin-maple'
  m.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: noiseMap }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 abroad,site;')
      .replace('#include <begin_vertex>', world)
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 abroad,site;uniform sampler2D grain;float sea;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
        {
          vec3 look=normalize(vViewPosition);
          float lean=dot(look,tbn[0]/max(1e-4,length(tbn[0])));
          float flame=texture2D(roughnessMap,vRoughnessMapUv).b*2.-1.;
          float over=flame*(.62+.9*abs(lean))*sign(lean+.35);
          vec4 cloud=texture2D(grain,site.xz*.21+site.y*vec2(.13,.31));
          float worn=smoothstep(.09,.34,diffuseColor.g);
          over=clamp(over,-1.,1.)*mix(1.,.62,worn);
          diffuseColor.rgb*=1.+mix(.36,.2,worn)*over;
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.74,.5),.75*max(0.,-over));
          diffuseColor.rgb*=.86+.3*cloud.r;
          // Up to where the swell reaches, salt has eaten the varnish away.
          sea=1.-smoothstep(.1,.42,abroad.y+.16*cloud.g);
          roughnessFactor=mix(roughnessFactor,.86,sea*.8);
        }
        #include <normal_fragment_maps>`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
        material.clearcoat*=1.-.92*sea;`,
      )
  }
  return m
}

// Moves small things that are fixed to the belly together with it.
export function riding(m: T.Material, voice: Voices, name: string) {
  const { onBeforeCompile } = m
  const key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => key + name
  m.onBeforeCompile = (s, r) => {
    onBeforeCompile.call(m, s, r)
    Object.assign(s.uniforms, voice)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + figures)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n{${heave}\ntransformed.y+=lift*floorAt(position.xz).g;}`,
      )
  }
  return m
}

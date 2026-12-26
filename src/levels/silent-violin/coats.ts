import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { grit, tile } from './grit'

type Source = T.MeshStandardMaterial

// Where a hand went into the leaves, when, and how hard. World coordinates.
export const brushed = { value: new T.Vector4(0, 0, -100, 0) }

// Leaves and petals. They let the low sun through, and the breeze takes them by
// the tips. The second texture coordinate says how far up a point is.
function growing(m: Source, bend: number) {
  m.side = m.shadowSide = T.DoubleSide
  m.customProgramCacheKey = () => 'violin-growing-' + bend
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = skyTime
    s.uniforms.brushed = brushed
    s.uniforms.grain = { value: noiseMap }
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float clock;uniform sampler2D grain;uniform vec4 brushed;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec3 w=(modelMatrix*vec4(position,1.)).xyz;
          vec2 gust=textureLod(grain,w.xz*.035+vec2(-.031,.012)*clock,0.).rg-.5;
          float flutter=sin(clock*3.1+w.x*5.+w.z*7.)*.12;
          transformed.xz+=(gust*.5+flutter*gust.yx)*${bend.toFixed(3)}*uv.y*uv.y;
          float since=clock-brushed.z;
          if(since>0.&&since<3.){
            vec2 off=w.xz-brushed.xy;
            float hand=brushed.w*exp(-dot(off,off)*.22-1.7*since)*sin(since*15.-length(off)*2.);
            transformed+=vec3(hand,.35*hand*sin(w.x*9.),.7*hand)*(.03+${(bend * 0.6).toFixed(3)}*uv.y);
          }
        }`,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      `#include <lights_fragment_begin>
      #if NUM_DIR_LIGHTS > 0
        // Light from behind shines through the blade.
        reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.05,1.,.55)*.16*max(0.,dot(-normal,directionalLights[0].direction));
      #endif`,
    )
  }
  return m
}

// The little beach has the same sand as the belly. Its foot is always wet.
function shore(m: Source) {
  m.customProgramCacheKey = () => 'violin-shore'
  m.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: grit() }
    s.uniforms.grain = { value: noiseMap }
    s.uniforms.clock = skyTime
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 abroad;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nabroad=(modelMatrix*vec4(position,1.)).xyz;',
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 abroad;uniform sampler2D grit,grain;uniform float clock;',
      )
      .replace(
        '#include <color_fragment>',
        `vec4 stone=texture2D(grit,abroad.xz/${tile.toFixed(2)});
        vec4 cloud=texture2D(grain,abroad.xz*.21);
        float swash=.035+.03*sin(clock*.62+cloud.r*5.);
        float wet=1.-smoothstep(swash,swash+.075,abroad.y+.03*(cloud.g-.5));
        diffuseColor.rgb=mix(vec3(.40,.25,.115),vec3(.66,.47,.255),stone.b)*(.62+.5*stone.a)*(.8+.4*cloud.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.105,.06),step(.95,stone.b)*.7);
        diffuseColor.rgb*=mix(1.,.42,wet);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.97,.3,wet);')
      .replace(
        '#include <normal_fragment_maps>',
        `normal=normalize(normal+mat3(viewMatrix)*vec3(stone.r-.5,0.,stone.g-.5)*mix(1.1,.35,wet));`,
      )
  }
  return m
}

// Light that has gone through the cake of resin leaves it on the far side.
function resin(m: T.MeshPhysicalMaterial) {
  m.customProgramCacheKey = () => 'violin-resin'
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nvec3 amber=diffuseColor.rgb;diffuseColor.rgb*=.42;',
      )
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        {
          float through=.5-.5*dot(normal,directionalLights[0].direction);
          float thin=1.-abs(dot(normal,normalize(vViewPosition)));
          reflectedLight.directDiffuse+=directionalLights[0].color*amber*vec3(1.,.92,.8)*(.02+.15*through*through+.05*thin*thin);
        }
        #endif`,
      )
  }
  return m
}

// The crab is dark and small. Light that creeps round its edges lifts it from
// the varnish, and its ivory and its gold catch a little more of the sun.
function gleaming(m: T.MeshPhysicalMaterial, gold: number) {
  m.customProgramCacheKey = () => 'violin-gleaming-' + gold
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.4);
        #if NUM_DIR_LIGHTS > 0
          float lit=.3+.7*clamp(.5+dot(normal,directionalLights[0].direction),0.,1.);
          outgoingLight+=edge*lit*vec3(.42,.25,.11);
          float pale=smoothstep(.12,.45,min(diffuseColor.g,diffuseColor.r*.8));
          outgoingLight*=1.+.42*pale;
          outgoingLight+=diffuseColor.rgb*metalnessFactor*lit*${gold.toFixed(2)};
        #endif
      }
      #include <opaque_fragment>`,
    )
  }
  return m
}

function shiny(from: Source, more: Partial<T.MeshPhysicalMaterialParameters>) {
  const m = new T.MeshPhysicalMaterial({
    map: from.map,
    normalMap: from.normalMap,
    normalScale: from.normalScale.clone(),
    roughnessMap: from.roughnessMap,
    metalnessMap: from.metalnessMap,
    metalness: from.metalness,
    roughness: from.roughness,
    vertexColors: from.vertexColors,
    side: from.side,
    shadowSide: from.shadowSide,
    ...more,
  })
  m.name = from.name
  return m
}

// The materials that need more than what the model file can say.
export function coat(m: Source): T.Material {
  switch (m.name) {
    case 'Urushi':
      return gleaming(shiny(m, { clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.7 }), 0.9)
    case 'Chitin':
      return gleaming(
        shiny(m, { clearcoat: 0.85, clearcoatRoughness: 0.13, roughness: 0.42, envMapIntensity: 1.5 }),
        0,
      )
    case 'Cornea':
      return shiny(m, { clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2 })
    case 'Shell':
    case 'Nacre':
      return shiny(m, { clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: 1.3 })
    case 'Velvet':
      return shiny(m, {
        sheen: 1,
        sheenRoughness: 0.42,
        sheenColor: new T.Color(0x7fc4c0),
        side: T.DoubleSide,
      })
    case 'Rosin':
      // Resin glows from within when the sun stands low.
      return resin(shiny(m, { clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6 }))
    case 'Gilt':
      m.envMapIntensity = 1.9
      return m
    case 'Ebony':
      m.envMapIntensity = 1.5
      return m
    case 'Leaf':
      return growing(m, 0.16)
    case 'Reed':
    case 'Petal':
      return growing(m, 0.05)
    case 'Feather':
      return growing(m, 0)
    case 'Shore':
      return shore(m)
    default:
      return m
  }
}

import * as T from 'three'
import { skyTime, noiseMap } from '../materials'
import { loadModels } from '../models'
import { ready } from '../../physics/world'
import type { Builder } from '../../game/types'

export type Library = Awaited<ReturnType<typeof loadModels>>
export function prepare(
  asset: string,
  build: (parts: Library) => Builder,
  style?: (m: T.MeshStandardMaterial) => void,
) {
  let loading: Promise<Builder> | undefined
  return () =>
    (loading ??= Promise.all([
      loadModels(asset, (m) => {
        finish(m)
        style?.(m)
      }),
      ready(),
    ])
      .then(([library]) => build(library))
      .catch((e) => {
        loading = undefined
        throw e
      }))
}

export function finish(m: T.MeshStandardMaterial) {
  const key = m.name
  if (key === 'Glass') {
    m.transparent = true
    m.depthWrite = false
    m.roughness = 0.109
    m.envMapIntensity = 1.363
    m.opacity = 0.207
    return
  }
  const fur = key === 'Fur',
    rock = key === 'Stone' || key === 'OldBark',
    metal = ['Bronze', 'Iron', 'Copper', 'Inlay'].includes(key)
  if (fur || key === 'Reeds' || key === 'Wool') m.side = T.DoubleSide
  if (!rock && !fur && !metal && !['Enamel', 'Wool', 'Timber', 'Kawara', 'Reeds'].includes(key))
    return
  m.customProgramCacheKey = () => 'isle-' + key
  m.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: noiseMap }
    s.uniforms.clock = skyTime
    const vary = 'varying vec3 here,site;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       here=position;
       site=(modelMatrix*vec4(position,1.)).xyz;
    `,
      )
    s.fragmentShader =
      vary +
      'uniform sampler2D grain;uniform float clock;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
       #include <normal_fragment_maps>
       vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
       vec2 coord=here.xy+here.z*vec2(.478,.869);
       vec3 veins=texture2D(grain,coord*.326).rgb;
       vec3 chips=texture2D(grain,coord*2.141+veins.rb*.108).rgb;
       float wet=1.-smoothstep(.09,.967,site.y+.244*veins.g);
       float stain=smoothstep(.486,.832,.443*chips.g+.572*veins.r);
       ${
         fur
           ? `
         float wisps=texture2D(grain,coord*vec2(8.671,2.513)+chips.bb*.084).g;
         diffuseColor.rgb*=.521+.251*chips.g+.157*veins.b+.591*wisps;
       `
           : rock
             ? `
         vec2 q=site.xz*.601+site.y*vec2(.77,.366);
         vec3 layers=texture2D(grain,q*vec2(1.127,1.689)+.086*chips.rg).rgb;
         float moss=smoothstep(.379,.896,face.y+.267*(layers.g-.5)+.524*(chips.g-.51));
         vec3 shade=mix(vec3(.79,.939,.879),vec3(1.17,1.157,.897),moss);
         diffuseColor.rgb*=shade*(.642+.337*layers.g+.314*veins.g-.174*wet);
         roughnessFactor=clamp(roughnessFactor+.296*stain-wet*.511,.131,.969);
       `
             : `
         roughnessFactor=clamp(roughnessFactor*.878+.151*stain-.108*wet,.137,.93);
         diffuseColor.rgb*=.844+.113*veins.r+.221*chips.g-.191*stain-.244*wet;
       `
       }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       vec3 eye=normalize(cameraPosition-site);
       float fringe=pow(1.-clamp(abs(dot(eye,face)),0.,1.),2.841);
       ${
         fur
           ? `
         outgoingLight+=fringe*diffuseColor.rgb*vec3(.525,.377,.216)*(.41+.951*wisps);
       `
           : metal
             ? `
         float shine=pow(max(0.,dot(reflect(-eye,face),normalize(vec3(-.626,.422,.316)))),19.);
         outgoingLight+=vec3(.312,.162,.064)*(.148*fringe+shine*(.198+.304*chips.r));
       `
             : rock
               ? `
         vec3 spec=texture2D(grain,site.xz*.644+.821*site.y+.053*clock).rgb;
         outgoingLight+=vec3(.021,.073,.072)*wet*(.36+fringe)*pow(max(0.,1.-abs(.48-spec.r)*1.94),7.);
       `
               : `
         outgoingLight+=diffuseColor.rgb*fringe*.077;
       `
       }
       #include <opaque_fragment>
    `,
        )
  }
}

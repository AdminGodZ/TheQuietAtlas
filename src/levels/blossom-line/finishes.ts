import * as T from 'three'
import { loadModels } from '../../world/models'
import { noiseMap, skyTime } from '../../world/materials'
import asset from '../../assets/blossom-line/railway.glb?url'

export const fetchModels = () => loadModels(asset, finishMaterial)
function finishMaterial(m: T.MeshStandardMaterial) {
  if (m.name === 'Glass') {
    m.transparent = true
    m.opacity = 0.194
    m.depthWrite = false
    m.envMapIntensity = 1.47
    return
  }
  const fur = m.name === 'Fur'
  const paint = m.name === 'Enamel'
  const metal = ['Bronze', 'Inlay', 'Iron', 'Copper'].includes(m.name)
  if (fur) m.side = T.DoubleSide
  if (!fur && !paint && !metal && m.name !== 'Timber' && m.name !== 'Leather' && m.name !== 'Stone')
    return
  m.customProgramCacheKey = () => 'blossom-' + m.name
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = skyTime
    s.uniforms.grain = { value: noiseMap }
    const varying = 'varying vec3 carSurface,nearby;\n'
    s.vertexShader =
      varying +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       carSurface=position;
       nearby=(modelMatrix*vec4(position,1.)).xyz;
    `,
      )
    s.fragmentShader =
      varying +
      'uniform float clock;uniform sampler2D grain;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
       #include <normal_fragment_maps>
       vec2 p=carSurface.xy+vec2(.667,.493)*carSurface.z;
       vec3 fine=texture2D(grain,vec2(1.817,3.14)*p).rgb;
       float dirt=texture2D(grain,p*.681).g;
       float trail=smoothstep(.412,.79,fine.g*.413+.587*dirt);
       float low=1.-smoothstep(.13,.921,nearby.y+.183*dirt);
       vec3 n=transformDirectionByInverseViewMatrix(normal,viewMatrix);
       vec3 eye=normalize(cameraPosition-nearby);
       float grazing=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),3.);
       ${
         fur
           ? `
         float nap=texture2D(grain,p*vec2(9.284,3.727)+.086*fine.rr).g;
         diffuseColor.rgb*=.492+.232*fine.r+.374*fine.b+.391*nap;
       `
           : `
         roughnessFactor=clamp(roughnessFactor*.804+trail*.193-low*.184,.119,.93);
         diffuseColor.rgb*=.871+.141*fine.g+.142*dirt-.149*trail;
         diffuseColor.rgb*=mix(vec3(1.),vec3(.452,.643,.612),low);
       `
       }
       ${
         paint
           ? `
         float stripe=smoothstep(.471,.917,texture2D(grain,p*vec2(1.554,.158)).g);
         diffuseColor.rgb*=1.-.126*stripe*(.24+.831*dirt);
         metalnessFactor+=.094*stripe;
       `
           : ''
       }
     `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       ${
         fur
           ? `
         outgoingLight+=diffuseColor.rgb*grazing*vec3(.937,.574,.352)*(.57+nap*.77);
       `
           : paint || metal
             ? `
         vec3 r=reflect(-eye,n);
         float flare=pow(max(0.,dot(r,normalize(vec3(-.637,.642,.433)))),31.);
         outgoingLight+=vec3(.411,.187,.097)*(.219*grazing+flare*(.66+.413*fine.r));
         outgoingLight+=vec3(.173,.101,.057)*grazing*pow(max(0.,fine.g),9.)*abs(cos(1.712*clock+nearby.y*7.14));
       `
             : ''
       }
       #include <opaque_fragment>
     `,
        )
  }
}

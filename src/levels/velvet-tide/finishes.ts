import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { loadModels } from '../../world/models'
import asset from '../../assets/velvet-tide/theatre.glb?url'

export const fetchModels = () => loadModels(asset, finish)
function finish(m: T.MeshStandardMaterial) {
  const fur = m.name === 'Fur'
  const timber = m.name === 'Timber' || m.name === 'Paint'
  const metal = m.name === 'Bronze' || m.name === 'Copper' || m.name === 'Inlay'
  if (!metal && !timber && !fur) return
  m.customProgramCacheKey = () => 'theatre-' + m.name
  m.onBeforeCompile = (s) => {
    s.uniforms.fleck = { value: noiseMap }
    s.uniforms.clock = skyTime
    const vary = 'varying vec3 site,other;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      site=(modelMatrix*vec4(position,1.)).xyz;
      other=position;
   `,
      )
    s.fragmentShader =
      vary +
      'uniform sampler2D fleck;uniform float clock;\n' +
      s.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `
      #include <metalnessmap_fragment>
      vec2 q=${m.map ? 'vMapUv' : 'other.xy+other.z*vec2(.508,.463)'};
      float mottling=texture2D(fleck,q*.617).g;
      vec3 grain=texture2D(fleck,q*vec2(3.38,1.963)+.034*mottling).rgb;
      ${
        fur
          ? `
        float fibres=texture2D(fleck,q*vec2(6.,1.46)+grain.bb*.121).g;
        diffuseColor.rgb*=.459+.277*grain.r+.296*grain.b+.48*fibres;
        roughnessFactor=.931;
      `
          : `
        float wet=1.-smoothstep(.133,.937,site.y+.189*mottling+.06*grain.r);
        float tarnish=smoothstep(.462,.848,.671*mottling+.397*grain.g);
        roughnessFactor=clamp(roughnessFactor*.819+.14*tarnish-.189*wet,.129,.923);
        diffuseColor.rgb*=.878+.211*grain.g+.094*mottling;
        ${
          metal
            ? `
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.057,.164,.167),tarnish*wet*.613);
        `
            : `
          diffuseColor.rgb*=mix(vec3(1.),vec3(.254,.474,.347),.896*wet);
        `
        }
      `
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 n=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      vec3 eye=normalize(cameraPosition-site);
      float edge=pow(1.-clamp(abs(dot(eye,n)),0.,1.),3.);
      ${
        fur
          ? `
       outgoingLight+=edge*diffuseColor.rgb*vec3(.484,.31,.202)*(.59+grain.r*.663);
      `
          : metal
            ? `
       float sheen=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.386,.639,.386)))),8.);
       outgoingLight+=vec3(.232,.117,.053)*(.136*edge+sheen*(.039+.156*grain.g));
       outgoingLight+=vec3(.211,.096,.046)*pow(max(.0,grain.r),10.)*max(.0,sin(clock*1.659+q.y*13.81))*edge;
      `
            : `
       outgoingLight+=wet*vec3(.014,.037,.049)*(.238+.344*edge+.184*grain.r);
      `
      }
      #include <opaque_fragment>
    `,
        )
  }
}

import * as T from 'three'
import { loadModels } from '../../world/models'
import { noiseMap, skyTime } from '../../world/materials'
import asset from '../../assets/winter-quarters/north.glb?url'

export const fetchModels = () => loadModels(asset, winterFinish)
function winterFinish(m: T.MeshStandardMaterial) {
  if (m.name === 'Feathers') {
    // Keep the barbs attached to their moving tract while the head turns.
    m.customProgramCacheKey = () => 'owl-plumage'
    m.onBeforeCompile = (shader) => {
      shader.uniforms.pores = { value: noiseMap }
      const v = 'varying vec3 feather;\n'
      shader.vertexShader =
        v +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
         #include <begin_vertex>
         feather=position;
       `,
        )
      shader.fragmentShader =
        v +
        'uniform sampler2D pores;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
            #include <color_fragment>
            vec2 p=feather.xy+feather.z*vec2(.321,.46);
            float down=texture2D(pores,p*2.579).g;
            vec3 grain=texture2D(pores,p*vec2(7.311,1.963)+.042*down).rgb;
            diffuseColor.rgb*=.487+.28*down+.213*grain.r+.493*grain.g;
         `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
            float rim=pow(max(.0,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
            outgoingLight+=diffuseColor.rgb*vec3(.231,.141,.086)*rim;
            #include <opaque_fragment>
         `,
          )
    }
    return
  }
  const metal = m.name === 'Hull' || m.name === 'Bronze' || m.name === 'Iron'
  const powder = m.name === 'Powder'
  const cold = m.name === 'Crystal'
  if (!metal && !powder && !cold) return
  m.customProgramCacheKey = () => 'north-' + m.name
  m.onBeforeCompile = (s) => {
    s.uniforms.pores = { value: noiseMap }
    s.uniforms.winterTime = skyTime
    const vary = 'varying vec3 site,worldAxis;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    site=(modelMatrix*vec4(position,1.)).xyz;
    worldAxis=normalize(mat3(modelMatrix)*normal);
   `,
      )
    s.fragmentShader =
      vary +
      'uniform sampler2D pores;uniform float winterTime;\n' +
      s.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `
      #include <metalnessmap_fragment>
      vec2 polarUV=${m.map ? 'vMapUv' : 'site.xz+site.y*vec2(.645,.131)'};
      vec4 haze=texture2D(pores,polarUV*.462);
      vec4 flecks=texture2D(pores,polarUV*2.147+.148*haze.r);
      float skyward=worldAxis.y;
      ${
        metal
          ? `
       float deposit=smoothstep(.241,.826,skyward+.448*haze.r+.186*flecks.r-.341);
       float cracks=smoothstep(.377,.798,.514*flecks.g+.36*haze.g+.093*flecks.r+.157*flecks.b);
       float frost=deposit*cracks;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.381,.582,.631)*(.535+.8*flecks.g),frost*${m.name === 'Hull' ? '.493' : '.193'});
       roughnessFactor=mix(roughnessFactor,.758,frost);
       metalnessFactor*=1.-.945*frost;
       diffuseColor.rgb*=.692+.32*flecks.g+.285*haze.a;
      `
          : powder
            ? `
       diffuseColor.rgb*=mix(vec3(.352,.512,.746),vec3(.937,1.014,1.216),.384*flecks.g+.513*haze.r);
       roughnessFactor=.719+.211*flecks.g;
      `
            : `
       roughnessFactor=.167+.126*flecks.g;
       diffuseColor.rgb*=.57+.66*haze.r;
      `
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     vec3 wn=transformDirectionByInverseViewMatrix(normal,viewMatrix);
     vec3 eye=normalize(cameraPosition-site);
     float edge=pow(max(.0,1.-abs(dot(eye,wn))),3.);
     vec3 sky=vec3(.107,.243,.332);
     float reflection=pow(max(0.,dot(reflect(-eye,wn),normalize(vec3(-.42,.53,.51)))),9.);
     outgoingLight+=sky*(.274*edge+${powder ? '.248' : '.438'}*reflection);
     ${
       cold || powder
         ? `
       float scintillate=smoothstep(.781,.947,.62*flecks.b+.38*haze.g);
       outgoingLight+=vec3(.424,.662,.897)*scintillate*(.102+.35*reflection+.592*reflection*pow(.5+.5*cos(winterTime*2.655+flecks.b*59.),5.));
     `
         : ''
     }
     #include <opaque_fragment>
    `,
        )
  }
}

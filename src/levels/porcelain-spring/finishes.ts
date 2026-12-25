import * as T from 'three'
import { loadModels } from '../../world/models'
import { noiseMap, skyTime } from '../../world/materials'
import type { Easel } from './painting'
import asset from '../../assets/porcelain-spring/spring.glb?url'
export function fetchModels(easel: Easel) {
  // Meshes share their materials, and a second coat would cover the first.
  const ready = new Set<T.Material>()
  return loadModels(asset, (m) => {
    if (ready.has(m)) return
    ready.add(m)
    finish(m)
    if (!bare.has(m.name)) easel.paint(m)
  })
}
// Nobody paints on glass, animals or blankets.
const bare = new Set(['Crystal', 'Fur', 'Wool'])

function finish(m: T.MeshStandardMaterial) {
  if (m.name === 'Crystal') {
    m.transparent = true
    m.opacity = 0.139
    m.depthWrite = false
    m.roughness = 0.074
    m.envMapIntensity = 2.41
  }
  const stone = m.name === 'Stone',
    fur = m.name === 'Fur'
  const fired = ['Underglaze', 'Porcelain'].includes(m.name)
  const metal = ['Bronze', 'Inlay'].includes(m.name)
  if (m.name === 'Washi') m.emissiveIntensity = 0.991
  if (m.name === 'Vellum') m.emissiveIntensity = 0.2
  if (
    !stone &&
    !fur &&
    !fired &&
    !metal &&
    m.name !== 'Timber' &&
    m.name !== 'Kawara' &&
    m.name !== 'Bamboo'
  )
    return
  if (fired) m.envMapIntensity = 1.06
  if (fur) m.side = T.DoubleSide
  m.customProgramCacheKey = () => 'bath-' + m.name
  m.onBeforeCompile = (s) => {
    s.uniforms.cells = { value: noiseMap }
    s.uniforms.clock = skyTime
    const vary = 'varying vec3 pointWorld,localSite;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pointWorld=(modelMatrix*vec4(position,1.)).xyz;
      localSite=position;
   `,
      )
    s.fragmentShader =
      vary +
      'uniform float clock;uniform sampler2D cells;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec3 worldN=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      vec2 raw=localSite.xy+vec2(.463,.737)*localSite.z;
      vec2 coords=${fur ? 'raw' : 'pointWorld.xy+vec2(.718,.541)*pointWorld.z'};
      vec3 baseTone=texture2D(cells,coords*.234).rgb;
      vec3 fineTone=texture2D(cells,coords*2.763+baseTone.rg*.173).rgb;
      float wetting=1.-smoothstep(.106,.921,pointWorld.y+baseTone.r*.18);
      ${
        stone
          ? `
        vec2 uvStone=pointWorld.xz*.49+vec2(.117,.93)*pointWorld.y;
        vec3 chalk=texture2D(cells,uvStone+baseTone.gb*.197).rgb;
        vec3 pits=texture2D(cells,3.671*uvStone+.311*chalk.bb).rgb;
        float up=clamp(worldN.y+.624*(baseTone.g-.5)+.181*(pits.g-.5),0.,1.);
        float moss=smoothstep(.44,.926,up+.347*(chalk.r-.5));
        float seam=abs(.5-texture2D(cells,uvStone*vec2(.351,1.71)+.094*chalk.gb).r);
        float occlude=1.-.302*(1.-smoothstep(.0,.048,seam))-.183*smoothstep(.636,.88,pits.b);
        vec3 rockColor=diffuseColor.rgb*vec3(.87,.92,.964)*(.451+.458*chalk.g+.285*baseTone.b+.158*pits.g);
        vec3 leaf=mix(vec3(.013,.057,.016),vec3(.192,.299,.023),smoothstep(.26,.845,.362*chalk.r+.328*pits.r+.356*baseTone.g));
        diffuseColor.rgb=mix(rockColor,leaf,moss*.738)*occlude;
        diffuseColor.rgb*=vec3(.711,.828,.797)*(.663+.572*pits.b);
        roughnessFactor=.415+.249*chalk.g+.218*moss-.201*wetting;
      `
          : fur
            ? `
        vec2 along=vec2(raw.x+.13*baseTone.r,raw.y);
        float tips=texture2D(cells,along*vec2(5.241,1.196)+fineTone.bb*.048).g;
        diffuseColor.rgb*=.409+.317*fineTone.g+.194*baseTone.b+.634*tips;
        roughnessFactor=.939;
      `
            : fired
              ? `
        roughnessFactor=clamp(.157+.166*(baseTone.b-.371)+.047*fineTone.r,.129,.41);
        diffuseColor.rgb*=.911+.131*baseTone.g+.039*fineTone.r;
      `
              : `
        roughnessFactor=clamp(.031+roughnessFactor*.846+.132*baseTone.g-.159*wetting,.144,.881);
        diffuseColor.rgb*=.784+.238*fineTone.g+.175*baseTone.g-.341*wetting;
      `
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 viewDir=normalize(cameraPosition-pointWorld);
      float grazing=pow(1.-clamp(abs(dot(viewDir,worldN)),0.,1.),2.71);
      ${
        fur
          ? `
         outgoingLight+=diffuseColor.rgb*vec3(.657,.487,.289)*grazing*(.34+.641*fineTone.r);
      `
          : metal || fired
            ? `
         vec3 reflectedRay=reflect(-viewDir,worldN);
         float glint=pow(max(0.,dot(reflectedRay,normalize(vec3(-.619,.486,.403)))),27.);
         outgoingLight+=vec3(.371,.236,.132)*(.153*grazing+glint*(.122+.414*fineTone.g));
      `
            : stone
              ? `
         outgoingLight*=.931+.116*grazing;
         vec2 q=pointWorld.xz*.831+vec2(.284,1.776)*pointWorld.y;
         float caustic=texture2D(cells,q+vec2(clock*.079,.118*baseTone.r+.047*clock)).r;
         outgoingLight+=vec3(.038,.092,.073)*pow(max(0.,1.-2.*abs(caustic-.5)),11.)*(wetting+.367*(1.-moss));
      `
              : ''
      }
      #include <opaque_fragment>
    `,
        )
  }
}

import type * as T from 'three'
import { noiseMap } from '../../world/materials'

// How paper takes the light. A sheet that is lit from behind glows, with the
// shadows of whatever stands between it and the sun. Ink lies a little deeper
// than the paper around it and never covers it evenly.
const through: Record<string, number> = {
  Card: 0.85,
  Tissue: 1.35,
  Lens: 0.9,
  PageLeft: 0.04,
  PageRight: 0.04,
  Stock: 0.1,
  Silk: 0.5,
  Thread: 0.2,
}
const fibres = `
uniform sampler2D pulp;
varying vec3 vPaper;
varying vec3 vSide;
vec3 bent(vec3 n, float height, float facing) {
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 a = cross(sy, n), b = cross(n, sx);
  float det = dot(sx, a) * facing;
  vec3 slope = sign(det) * (dFdx(height) * a + dFdy(height) * b);
  vec3 m = abs(det) * n - slope;
  return dot(m, m) > 1e-14 ? normalize(m) : n;
}
`
const lit = (sheer: number) => `
#include <lights_fragment_begin>
{
  vec3 ink = max(vec3(0.), material.diffuseColor);
  vec3 sheer = ink * sqrt(ink) * ${sheer.toFixed(3)} * RECIPROCAL_PI;
  #if NUM_DIR_LIGHTS > 0
    getDirectionalLightInfo(directionalLights[0], directLight);
    float behind = -dot(geometryNormal, directLight.direction);
    if (behind > 0.) {
      float clear = 1.;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        // Look past the thickness of the sheet itself.
        vec4 beyond = vDirectionalShadowCoord[0];
        beyond.z -= .0026;
        clear = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity,
          directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, beyond);
      #endif
      reflectedLight.directDiffuse += directLight.color * clear * (.25 + .75 * behind) * sheer * vec3(1.04, .97, .84);
    }
  #endif
  #if NUM_POINT_LIGHTS > 0
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
      getPointLightInfo(pointLights[i], geometryPosition, directLight);
      reflectedLight.directDiffuse += directLight.color * max(0., .2 - dot(geometryNormal, directLight.direction)) * sheer;
    }
  #endif
}
`
const size = 'vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))'
// Beaten a little uneven, and duller where fingers never polish it.
function metal(m: T.MeshStandardMaterial) {
  const brass = m.name === 'Brass'
  m.customProgramCacheKey = () => 'paper-metal' + brass
  m.onBeforeCompile = (s) => {
    s.uniforms.pulp = { value: noiseMap }
    s.vertexShader =
      'varying vec3 vPaper;varying vec3 vSide;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvPaper=position*${size};vSide=normal;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        'void main() {',
        'uniform sampler2D pulp;varying vec3 vPaper;varying vec3 vSide;\nvoid main() {',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `vec2 q=vPaper.xz+vPaper.y*vec2(.71,1.3);
       float worn=texture2D(pulp,q*.11).r*.6+texture2D(pulp,q*.37).g*.4;
       diffuseColor.rgb*=mix(vec3(.78,.7,.6),vec3(1.05),smoothstep(.3,.62,worn));
       roughnessFactor=clamp(roughnessFactor+.3*(.5-worn),.12,1.);
       // Two slow swells instead of noise, which would glitter like sand.
       vec2 swell=vec2(sin(q.x*${brass ? '13' : '21'}.+3.*worn),sin(q.y*${brass ? '15' : '23'}.+4.*worn));
       normal=normalize(normal+${brass ? '.07' : '.045'}*vec3(swell,0.));`,
      )
  }
}
export function finish(m: T.MeshStandardMaterial) {
  const kind = m.name
  if (kind === 'Foil' || kind === 'Brass') {
    m.envMapIntensity = 1.5
    metal(m)
    return
  }
  if (kind === 'Enamel') return
  const cloth = kind === 'Linen',
    printed = !!m.map
  if (m.map) m.map.anisotropy = 8
  m.customProgramCacheKey = () => 'paper-' + (cloth ? 'cloth' : printed ? 'print' : 'plain') + through[kind]
  m.onBeforeCompile = (s) => {
    s.uniforms.pulp = { value: noiseMap }
    s.vertexShader =
      'varying vec3 vPaper;varying vec3 vSide;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n// Compressed models keep their size in the matrix of the mesh.\nvPaper=position*' +
          size +
          ';vSide=normal;',
      )
    let f = s.fragmentShader.replace('void main() {', fibres + 'void main() {')
    if (printed)
      f = f.replace(
        '#include <map_fragment>',
        `vec3 inked=texture2D(map,vMapUv).rgb;
         float load=texture2D(pulp,vMapUv*vec2(7.3,9.1)).g;
         inked=pow(mix(inked,vec3(1.),.075*smoothstep(.42,.78,load)),vec3(1.55));
         diffuseColor.rgb*=mix(vec3(1.),inked,clamp(vColor.a,0.,1.));`,
      )
    // On a sheet seen edge-on the tint can run past its ends, even below zero.
    f = f.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb=clamp(diffuseColor.rgb,0.,1.);',
    )
    f = f.replace(
      '#include <normal_fragment_maps>',
      cloth
        ? `vec3 way=abs(vSide);
         vec2 q=way.y>max(way.x,way.z)?vPaper.xz:way.x>way.z?vPaper.zy:vPaper.xy;
         vec2 t=q*34.;
         float far=smoothstep(.6,.18,max(fwidth(t.x),fwidth(t.y)));
         vec3 slub=texture2D(pulp,q*vec2(.83,.21)).rgb*.5+texture2D(pulp,q*vec2(.19,.97)).rgb*.5;
         float over=step(1.,mod(floor(t.x)+floor(t.y),2.));
         vec2 r=abs(fract(t)-.5);
         float yarn=mix(sqrt(max(0.,1.-3.6*r.x*r.x)),sqrt(max(0.,1.-3.6*r.y*r.y)),over);
         float weave=mix(.62,yarn,far);
         diffuseColor.rgb*=(.66+.44*weave)*(.86+.3*slub.g);
         normal=bent(normal,.011*yarn*far+.012*slub.r,faceDirection);`
        : `vec2 q=vec2(vPaper.x+.37*vPaper.z,vPaper.y+.71*vPaper.z);
         vec4 pulpA=texture2D(pulp,q*.83);
         vec4 pulpB=texture2D(pulp,q*4.7+pulpA.rg*.09);
         float hair=smoothstep(.71,.83,texture2D(pulp,q*vec2(2.1,.47)+pulpB.r*.03).g);
         diffuseColor.rgb*=.955+.06*pulpA.r+.045*(pulpB.g-.5);
         diffuseColor.rgb*=mix(vec3(1.),vec3(.95,.9,.8),hair*.42);
         // From far away the relief is finer than a pixel and would look like cloth.
         float near=smoothstep(.026,.007,max(fwidth(q.x),fwidth(q.y)));
         float level=.0042*pulpB.g+.004*pulpA.a+.002*hair${printed ? '-.006*vColor.a*(1.-dot(inked,vec3(.3,.5,.2)))' : ''};
         normal=bent(normal,level*near,faceDirection);`,
    )
    const sheer = through[kind]
    if (sheer) f = f.replace('#include <lights_fragment_begin>', lit(sheer))
    s.fragmentShader = f
  }
}

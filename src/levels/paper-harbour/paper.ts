import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { book, spot } from './folding'
import { page, paths, printed } from './rules'

// What happens to all sheets of one sort at once.
export const press = {
  // The paths of the facing page, left behind as wet ink when the book was shut.
  trace: { value: null as T.Texture | null },
  fresh: { value: 0 },
  // Evening, and the light on its way up the tower and out through the pages.
  dusk: { value: 0 },
  climb: { value: 0 },
  lens: { value: 0 },
  wave: { value: 0 },
  ember: { value: 1 },
  ruffle: { value: 0 },
}
// Distances to the printed ways, for both pages in one picture: the way itself
// in red and green, the places along it in blue and alpha.
const reach = 0.5
function chart() {
  const w = 188,
    h = 252
  const data = new Uint8Array(4 * w * h)
  const code = (d: number) => Math.round(255 * Math.min(1, Math.max(0, 0.5 - d / (2 * reach))))
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w) * book.wide,
        z = (0.5 - (j + 0.5) / h) * book.deep
      const way = [9, 9],
        stop = [9, 9]
      printed.forEach((there, k) => {
        if (!there) return
        const [a, , c] = spot(k),
          d = Math.hypot(x - Math.abs(a), z - c)
        stop[page(k)] = Math.min(stop[page(k)]!, d - 0.3)
        way[page(k)] = Math.min(way[page(k)]!, d - 0.53)
      })
      for (const [a, b] of paths) {
        const [ax, , az] = spot(a!),
          [bx, , bz] = spot(b!)
        const px = Math.abs(ax),
          ex = Math.abs(bx) - px,
          ez = bz - az
        const t = Math.min(1, Math.max(0, ((x - px) * ex + (z - az) * ez) / (ex * ex + ez * ez)))
        const d = Math.hypot(x - px - ex * t, z - az - ez * t) - 0.33
        way[page(a!)] = Math.min(way[page(a!)]!, d)
      }
      data.set([code(way[0]!), code(way[1]!), code(stop[0]!), code(stop[1]!)], 4 * (j * w + i))
    }
  const map = new T.DataTexture(data, w, h)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// How paper takes the light. A sheet that is lit from behind glows, with the
// shadows of whatever stands between it and the sun. Ink lies a little deeper
// than the paper around it and never covers it evenly.
const through: Record<string, number> = {
  Card: 0.85,
  Tissue: 1.35,
  Fire: 1.35,
  Pane: 0.3,
  Lens: 0.5,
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
// What shines by itself. A pane lights up when the light on the stairs has come
// as high as it is, and a page when the light behind it has come that far.
const glow: Record<string, string> = {
  Tissue: 'totalEmissiveRadiance+=ink*vec3(1.,.8,.5)*1.25*dusk;',
  Fire: 'totalEmissiveRadiance+=ink*vec3(1.,.62,.34)*(.42+.75*dusk)*ember;',
  Lens: 'totalEmissiveRadiance+=vec3(1.,.72,.36)*2.6*lens;',
  Pane: 'totalEmissiveRadiance+=vec3(1.,.62,.24)*1.7*smoothstep(0.,.45,climb-11.55-vPaper.y);',
}
const shining = (kind: string) => {
  const left = kind === 'PageLeft'
  if (!left && kind !== 'PageRight') return glow[kind] ?? ''
  return `
  if(wave>0.){
    vec2 far=vec2((vMapUv.x${left ? '-1.' : ''})*${book.wide.toFixed(2)}+7.15,(.5-vMapUv.y)*${book.deep.toFixed(2)}+4.);
    float d=length(far)+.35*pulpA.g;
    float gone=wave-d;
    vec4 own=texture2D(trace,vec2(${left ? '1.-' : ''}vMapUv.x,vMapUv.y));
    float road=smoothstep(.49,.56,own.${left ? 'r' : 'g'}),stop=smoothstep(.49,.56,own.${left ? 'b' : 'a'});
    float front=smoothstep(-.25,.25,gone)*exp(-.75*max(0.,gone));
    float after=smoothstep(0.,2.5,gone);
    totalEmissiveRadiance+=vColor.a*ink*vec3(1.,.66,.33)*(front*(1.3+1.6*road)+after*(.14+.85*road+.8*stop));
  }`
}
// The offset is blotted: it runs together at its edges and misses a few spots.
const offset = (left: boolean) => `
  if(fresh>0.){
    vec4 over=texture2D(trace,vec2(${left ? '1.-' : ''}vMapUv.x,vMapUv.y)+.0035*(load-.5));
    float d=over.${left ? 'g' : 'r'},spot=over.${left ? 'a' : 'b'};
    float body=smoothstep(.492,.512,d),rim=body*smoothstep(.62,.505,d);
    float stop=smoothstep(.49,.51,spot)*smoothstep(.72,.6,spot);
    float blot=smoothstep(.22,.55,load)*.75+.25;
    float wet=clamp(fresh,0.,1.)*step(.5,vColor.a);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.3,.42,.74),wet*blot*clamp(.36*body+.5*rim+.42*stop,0.,.9));
  }`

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
// A plate has only one colour, so one byte holds a pixel of it. They are cut
// for a large screen and a camera close by. On a phone half of that is still
// finer than its pixels.
function plate(map: T.Texture) {
  map.colorSpace = T.NoColorSpace
  map.format = T.RedFormat
  const full = map.image as ImageBitmap | undefined
  if (full?.width && Math.min(screen.width, screen.height) <= 600) {
    const small = document.createElement('canvas')
    small.width = full.width >> 1
    small.height = full.height >> 1
    const pen = small.getContext('2d')
    if (pen) {
      pen.imageSmoothingQuality = 'high'
      pen.drawImage(full, 0, 0, small.width, small.height)
      map.image = small
    }
  }
  map.needsUpdate = true
}
// How bright the print is, and its two colour differences side by side. The
// model carries the second picture where a lamp would have its glow.
const print = `
uniform sampler2D tints;
vec3 printed(vec2 uv){
  float ink=texture2D(map,uv).r;
  // From close by, the edges of the ink are drawn a little sharper than the picture has them.
  float grain=length(fwidth(uv*vec2(textureSize(map,0))));
  ink=clamp(ink+.85*smoothstep(1.1,.35,grain)*(ink-textureLod(map,uv,1.7).r),0.,1.);
  float light=pow(ink,.5682);
  float x=clamp(uv.x,.0008,.9992)*.5;
  float blue=texture2D(tints,vec2(x,uv.y)).r-.5,red=texture2D(tints,vec2(x+.5,uv.y)).r-.5;
  vec3 c=clamp(vec3(light+1.402*red,light-.344136*blue-.714136*red,light+1.772*blue),0.,1.);
  return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));
}
`
const finished = new WeakSet<T.Material>()
export function finish(m: T.MeshStandardMaterial) {
  if (finished.has(m)) return
  finished.add(m)
  const kind = m.name
  if (kind === 'Foil' || kind === 'Brass') {
    m.envMapIntensity = 1.5
    metal(m)
    return
  }
  if (kind === 'Enamel') return
  if (kind === 'Ink') {
    // Wet on the page. How much of it is left, the scene decides.
    m.transparent = true
    m.depthWrite = false
    m.polygonOffset = true
    m.polygonOffsetFactor = -2
    m.envMapIntensity = 1.3
    m.customProgramCacheKey = () => 'paper-ink'
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        'diffuseColor.rgb*=vColor.rgb;',
      )
    }
    return
  }
  const leaf = kind.startsWith('Page')
  if (leaf) press.trace.value ??= chart()
  const cloth = kind === 'Linen',
    printed = !!m.map
  const tints = m.emissiveMap
  if (m.map && tints) {
    plate(m.map)
    plate(tints)
    // They come and go together.
    m.map.addEventListener('dispose', () => tints.dispose())
    m.emissiveMap = null
    m.emissive.set(0)
  }
  m.customProgramCacheKey = () => 'paper-' + (cloth ? 'cloth' : printed ? 'print' : 'plain') + through[kind]
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, press, { pulp: { value: noiseMap }, tints: { value: tints }, clock: skyTime })
    s.vertexShader =
      'uniform float ruffle,clock;varying vec3 vPaper;varying vec3 vSide;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n// Compressed models keep their size in the matrix of the mesh.\nvPaper=position*' +
          size +
          ';vSide=normal;' +
          (kind === 'Silk'
            ? `transformed.y+=(.012+.075*ruffle)*sin(5.*vPaper.z-(1.4+7.*step(.01,ruffle))*clock)/${size}.y;`
            : ''),
      )
    let f = s.fragmentShader.replace(
      'void main() {',
      fibres +
        (printed ? print : '') +
        'uniform sampler2D trace;uniform float fresh,dusk,climb,lens,wave,ember;\nvoid main() {',
    )
    if (printed)
      f = f.replace(
        '#include <map_fragment>',
        `vec3 inked=printed(vMapUv);
         float load=texture2D(pulp,vMapUv*vec2(7.3,9.1)).g;
         inked=pow(mix(inked,vec3(1.),.075*smoothstep(.42,.78,load)),vec3(1.55));
         diffuseColor.rgb*=mix(vec3(1.),inked,clamp(vColor.a,0.,1.));${leaf ? offset(kind === 'PageLeft') : ''}`,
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
         normal=bent(normal,level*near,faceDirection);
         {vec3 ink=diffuseColor.rgb;${shining(kind)}}`,
    )
    const sheer = through[kind]
    if (sheer) f = f.replace('#include <lights_fragment_begin>', lit(sheer))
    s.fragmentShader = f
  }
}

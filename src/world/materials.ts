import * as T from 'three'

// Three.js evaluates the whole reflection model for lamps out of reach and for
// surfaces that face away from a light, and then multiplies it by zero. Test
// for those first. The picture is the same and every lamp costs far less.
// Clear coats have a normal of their own, so they only get the reach test.
// Call this before any shader compiles. Software renderers gain nothing by it.
let skipping = false
export function skipUnlit() {
  if (skipping) return
  skipping = true
  T.ShaderChunk.lights_fragment_begin =
    `
#ifdef USE_CLEARCOAT
  #define FACES_LIGHT true
#else
  #define FACES_LIGHT ( dot( geometryNormal, directLight.direction ) > 0.0 )
#endif
` +
    T.ShaderChunk.lights_fragment_begin
      .replaceAll('RE_Direct( directLight,', 'if ( directLight.visible && FACES_LIGHT ) RE_Direct( directLight,')
      .replaceAll('directLight.visible && receiveShadow', 'directLight.visible && FACES_LIGHT && receiveShadow')
}

// Each channel repeats over the same period. The octaves are shared by the
// surfaces, projected light and participating dust, including the reflection pass.
function makeNoise() {
  const size = 512
  const data = new Uint8Array(size * size * 4)
  let seed = 231
  const values = new Float32Array(size * size)
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    values[i] = seed / 4294967296
  }
  const broadWeights = Array.from({ length: 8 }, (_, j) => 2 ** (-j * 0.68))
  const detailWeights = Array.from({ length: 8 }, (_, j) => 2 ** ((3 - j) * 0.35))
  function sample(x: number, y: number, period: number) {
    const k = period - 1
    const a = x * period,
      b = y * period,
      i = Math.floor(a),
      j = Math.floor(b)
    const s = (a - i) ** 2 * (3 - 2 * (a - i)),
      t = (b - j) ** 2 * (3 - 2 * (b - j))
    const left = i & k,
      right = (i + 1) & k,
      top = (j & k) * size,
      bottom = ((j + 1) & k) * size
    return (
      (1 - t) * ((1 - s) * values[top + left]! + s * values[top + right]!) +
      t * ((1 - s) * values[bottom + left]! + s * values[bottom + right]!)
    )
  }
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size,
      y = Math.floor(i / size) / size
    let broad = 0,
      detail = 0
    for (let j = 0; j < 8; j++) {
      const weight = sample(x, y, 4 << j) - 0.5
      broad += weight * broadWeights[j]!
      if (j >= 3) detail += weight * detailWeights[j]!
    }
    const value = (v: number) => Math.max(0, Math.min(255, 128 + v * 187))
    data[i * 4] = value(broad)
    data[i * 4 + 1] = value(detail)
    data[i * 4 + 2] = values[i]! * 255
    data[i * 4 + 3] = value(0.7 * broad + 0.42 * detail)
  }
  const tex = new T.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export const noiseMap = makeNoise()
// One live stage switches these uniforms when the atlas changes islands.
export const animatedWater = { value: 0 }
// Height of the calm water, for mist and rain that end on its surface.
export const seaLevel = { value: 0 }
export const grading = {
  glassy: { value: 0 },
  terrain: { value: 0 },
  seaNear: { value: new T.Color() },
  seaFar: { value: new T.Color() },
  glitter: { value: new T.Color() },
  shafts: { value: new T.Color() },
  shade: { value: new T.Color() },
  vibrance: { value: 1 },
}
export const skyTime = { value: 0 }
export const autumn = { value: 0 }
export const afternoon = { value: 0 }
export const morning = { value: 0 }
export const sunset = { value: 0 }
export const twilight = { value: 0 }
export const polarLight = { value: 0 }
// World position and relative flux of the four principal warm lights.
export const hearths = { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)) }
export const firelight = {
  value: Array.from({ length: 6 }, () => new T.Vector4()),
}
export const cloudBreak = `
vec2 beamPlane(vec3 p){return p.xz+vec2(.88,-.31)*p.y;}
float canopyLight(vec2 p,sampler2D wind,float t) {
   vec2 q=(p+vec2(.067*sin(.19*t),.082*cos(.235*t)));
   vec2 sky=textureLod(wind,q*.055+vec2(.173,.66),1.).rg;
   float fine=textureLod(wind,q*vec2(.172,.114),.5).g;
   float slit=smoothstep(.348,.657,sky.r*.56+.242*sky.g+.242*fine);
   float clear=exp(-.088*dot(p-vec2(-.67,.63),p-vec2(-.67,.63)));
   return .282+.752*slit+clear*(.229+.251*slit);
}
`
export const skyPattern = `
${cloudBreak}
uniform float autumn;
uniform sampler2D weatherNoise;
uniform float afternoon;
uniform float skyTime;
float lightGap(vec3 p){
  if(autumn>.5)return canopyLight(beamPlane(p),weatherNoise,skyTime);
  // Coordinates in the plane normal to the key light.
  vec2 uv=vec2(p.x+.88*p.y, p.z-.31*p.y);
  vec2 q=uv*.088+vec2(.13,.52)+.006*vec2(sin(skyTime*.37),cos(skyTime*.32));
  vec2 n=textureLod(weatherNoise,q,0.).rg;
  float patches=smoothstep(.21,.74,n.r*.81+.28*n.g);
  float dappling=.18+1.05*smoothstep(.26,.80,n.r*.73+n.g*.31+.134);
  return mix(.14 + .86*patches,dappling,afternoon);
}`
export type SurfaceType =
  'timber' | 'slate' | 'masonry' | 'metal' | 'canopy' | 'blossom' | 'bark' | 'copper' | 'moss' | 'fur'
const finishes: Record<SurfaceType, string> = {
  timber: `
  vec2 flow=vMapUv;
  vec3 fibres=texture2D(weatherNoise,flow*vec2(.68,1.5)+.11*coarse.r).rgb;
  float fissure=smoothstep(.76,.94,fibres.g)*smoothstep(.26,.57,coarse.a);
  float silver=smoothstep(.60,.85,coarse.a+.15*fine.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.213,.168,.123),silver*.35);
  diffuseColor.rgb*=(.61+.69*fibres.g+.3*(fine.b-.5))*(1.-.65*fissure);
  diffuseColor.rgb*=mix(.56,1.,smoothstep(.10,.78,vSite.y+coarse.g*.14));
  roughnessFactor=clamp(.82-.38*silver-.23*fine.r,.3,.86);
 `,
  slate: `
  float tarnish=smoothstep(.56,.92,.47*coarse.r+.36*fine.r+.31*fine.g+.08*fine.b);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.108,.131,.077),tarnish*.72);
  diffuseColor.rgb*=.55+.60*coarse.g+.39*fine.g;
  roughnessFactor=.26+.36*fine.r;
 `,
  masonry: `
  float cover=smoothstep(.42,.69,.4*coarse.g+.4*coarse.r+.26*max(0.,vUp)+.28*fine.g-.15);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.125,.028)*(.42+fine.b),cover);
  diffuseColor.rgb*=(.41+.59*coarse.g+.76*fine.g)*mix(.38,1.,smoothstep(.07,.58,vSite.y+coarse.a*.16));
  roughnessFactor=.32+.51*smoothstep(.0,.6,vSite.y);
 `,
  metal: `
  float patina=smoothstep(.52,.88,coarse.a*.68+fine.r*.4+.18*fine.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.115,.088),patina*.51);
  diffuseColor.rgb*=.6+.57*fine.g+.26*coarse.r;
  roughnessFactor=.17+.38*patina+.11*fine.g;
 `,
  copper: `
  float verdigris=smoothstep(.34,.76,.56*coarse.r+.29*coarse.g+.31*fine.a);
  diffuseColor.rgb=mix(vec3(.108,.062,.029),vec3(.039,.176,.135),verdigris)*(.48+.46*coarse.g+.56*fine.g);
  metalnessFactor=.33;
  roughnessFactor=.22+.43*verdigris;
 `,
  canopy: `diffuseColor.rgb*=.58+.48*coarse.r+.41*fine.g;`,
  blossom: `diffuseColor.rgb*=(.64+.49*coarse.r+.29*fine.g)*(1.+.095*afternoon);`,
  bark: `
  float moss=smoothstep(.61,.83,coarse.a*.62+.3*fine.a+.17*fine.b+.21*max(vUp,0.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.139,.027),moss)*(.31+1.12*fine.g);
 `,
  moss: `diffuseColor.rgb*=(.44+coarse.g*.68+.5*fine.a)*mix(vec3(1.),vec3(1.12,1.32,.89),afternoon);`,
  fur: `diffuseColor.rgb*=.68+.56*fine.g;`,
}
const vegetation = new Set<SurfaceType>(['canopy', 'blossom', 'moss'])
export function weathered(kind: SurfaceType, options: T.MeshStandardMaterialParameters = {}) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81, ...options })
  const leaf = vegetation.has(kind)
  material.customProgramCacheKey = () => kind
  material.onBeforeCompile = (shader) => {
    shader.uniforms.weatherNoise = { value: noiseMap }
    shader.uniforms.firelight = firelight
    shader.uniforms.skyTime = skyTime
    shader.uniforms.afternoon = afternoon
    shader.uniforms.autumn = autumn
    const vary = 'varying vec3 vSite; varying vec3 vLocal; varying float vUp;\n'
    const catchesLight =
      kind === 'timber' || kind === 'masonry' || kind === 'metal' || kind === 'moss'
    const spill = catchesLight ? 'varying float candle;\n' : ''
    shader.vertexShader =
      spill +
      'uniform vec4 firelight[6];\n' +
      vary +
      'uniform float skyTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vLocal=position;
    vec4 anchor=vec4(position,1.);
    #ifdef USE_INSTANCING
      anchor=instanceMatrix*anchor;
    #endif
    vSite=(modelMatrix*anchor).xyz;
    ${
      catchesLight
        ? `
    candle=0.;
    if (vSite.y<10.) {
      for (int k=0;k<6;k++){
        vec3 delta=firelight[k].xyz-vSite;
        float d=dot(delta,delta);
        candle+=firelight[k].w*max(0.,1.-d*.47)/(.12+d);
      }
    }`
        : ''
    }
    vUp=normalize(mat3(modelMatrix)*normal).y;
    ${
      leaf
        ? `
    float breeze=sin(1.8*skyTime+vSite.x*.97+vSite.z*.54)+.55*sin(3.1*skyTime+1.6*vSite.z+vSite.y);
    #ifdef USE_INSTANCING
     // Wind is in object space, before the per-flower rotation and scale.
     // Convert a common wind displacement to each flower's coordinates.
     mat3 basis=mat3(instanceMatrix);
     vec3 offset=vec3(.029,.011,.007)*breeze;
     transformed+=offset*basis/max(.0001,dot(basis[0],basis[0]));
    #else
    transformed.x+=breeze*(.002+smoothstep(2.,6.,vSite.y)*.033);
    transformed.y+=breeze*.008*max(vUp,.2);
    #endif
    `
        : ''
    }`,
      )
    const lights = T.ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      `
       getDirectionalLightInfo( directionalLight, directLight );
       #if UNROLLED_LOOP_INDEX == 0
         directLight.color *= lightGap(vSite);
       #endif`,
    )
    shader.fragmentShader =
      spill +
      vary +
      skyPattern +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `
       #include <metalnessmap_fragment>
       vec2 plane=vLocal.xz+vec2(.347,.917)*vLocal.y;
       vec4 coarse=texture2D(weatherNoise,plane*.52);
       vec4 fine=texture2D(weatherNoise,plane*2.91+coarse.rr*.066);
       ${finishes[kind]}`,
        )
        .replace('#include <lights_fragment_begin>', lights)
        .replace(
          '#include <opaque_fragment>',
          `
       vec3 eye=normalize(cameraPosition-vSite);
       vec3 wn=transformDirectionByInverseViewMatrix(normal,viewMatrix);
       ${
         leaf
           ? `float fringe=1.-abs(dot(wn,eye));
         vec3 warm=vec3(1.,.91,.56);
         outgoingLight+=warm*diffuseColor.rgb*(.13+.14*fringe+.088*afternoon)*(.27+lightGap(vSite));
         `
           : `vec3 r=reflect(-eye,wn);
         float metalSky=pow(max(0.,dot(r,normalize(vec3(-.75,.5,-.36)))),14.)+
           .12*smoothstep(.14,.35,r.y)+.17*exp(-abs(r.y-.16)*27.);
         outgoingLight+=metalSky*mix(vec3(.47,.6,.73),vec3(1.,.82,.53),metalnessFactor)
           *(.028+metalnessFactor*.48+pow(1.-max(0.,dot(wn,eye)),4.)*.085)*(1.-roughnessFactor);
         `
       }
       ${catchesLight ? `outgoingLight+=candle*diffuseColor.rgb*vec3(1.75,.59,.102);` : ''}
       #include <opaque_fragment>`,
        )
  }
  return material
}

// Backlit paper, with darker edges and warm fibres between the slats.
export function paper() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.fibres = { value: noiseMap }
    shader.uniforms.phase = skyTime
    shader.vertexShader =
      'varying vec2 sheet;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   sheet=uv;`,
      )
    shader.fragmentShader =
      'varying vec2 sheet;uniform sampler2D fibres;uniform float phase;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   vec3 grain=texture2D(fibres,sheet*.75).rgb;
   vec2 offset=vec2(sheet.x*2.12+.045*sin(phase*2.1),sheet.y-.61);
   float cell=exp(-dot(offset,offset)*2.41);
   float light=.76+.06*sin(phase*4.)+.115*sin(phase*1.3)+.16*grain.r-.3*exp(-pow(abs(mod(phase,12.)-7.)*3.6,2.));
   outgoingLight=diffuseColor.rgb*mix(vec3(.74,.188,.034),vec3(3.9,1.82,.5),cell)*light*(.71+grain.b*.38+grain.g*.19);
   #include <opaque_fragment>`,
      )
  }
  return mat
}

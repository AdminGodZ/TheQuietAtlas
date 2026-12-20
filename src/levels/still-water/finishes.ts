import * as T from 'three'
import { cloudBreak, firelight, noiseMap, skyTime } from '../../world/materials'

// The UV maps are baked in Blender. The additional passes respond to
// moisture, sky exposure and reflected lantern light at runtime.
export function finishMaterial(m: T.MeshStandardMaterial) {
  const wood = m.name === 'Timber',
    tile = m.name === 'Kawara',
    bark = m.name === 'OldBark',
    metal = ['Iron', 'Inlay', 'Bronze'].includes(m.name)
  if (!wood && !tile && !bark && !metal) return
  m.customProgramCacheKey = () => 'still-water-' + m.name
  m.onBeforeCompile = (s) => {
    s.uniforms.glare = firelight
    s.uniforms.clock = skyTime
    s.uniforms.film = { value: noiseMap }
    const output = 'varying vec3 positionOnLake; varying float skyFacing;\n'
    s.vertexShader =
      output +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      positionOnLake=(modelMatrix*vec4(position,1.)).xyz;
      skyFacing=normalize(mat3(modelMatrix)*normal).y;`,
      )
    const rays = T.ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      `
       getDirectionalLightInfo( directionalLight, directLight );
       #if UNROLLED_LOOP_INDEX == 0
          directLight.color *= canopyLight(beamPlane(positionOnLake),film,clock);
       #endif`,
    )
    s.fragmentShader =
      'uniform sampler2D film;uniform vec4 glare[6];uniform float clock;\n' +
      cloudBreak +
      output +
      s.fragmentShader
        .replace('#include <lights_fragment_begin>', rays)
        .replace(
          '#include <metalnessmap_fragment>',
          `
    #include <metalnessmap_fragment>
    vec3 site=positionOnLake;
    vec2 surfaceUv=${(wood || metal) && m.map ? 'vMapUv' : 'site.xz+.724*site.y'};
    vec4 knots=texture2D(film,surfaceUv*.539);
    vec4 fine=texture2D(film,surfaceUv*3.193+knots.a*.044);
    ${
      tile
        ? `
      float seam=smoothstep(.63,.97,abs(cos(site.x*11.853)));
      float lip=smoothstep(.76,1.,cos(site.z*26.289));
      float collected=.67*knots.r+.283*fine.g+.087*lip+.084*seam+.153*max(0.,skyFacing);
      float moss=smoothstep(.639,.877,collected);
      diffuseColor.rgb*=.62+.61*fine.g+.169*knots.g;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.099,.136,.017)*(.436+fine.b),moss);
      roughnessFactor=mix(roughnessFactor,.936,moss);
    `
        : wood
          ? `
      float silver=smoothstep(.534,.822,knots.g*.472+fine.g*.219+knots.r*.47);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.143,.121,.102),silver*.334);
      diffuseColor.rgb*=.477+.476*knots.g+.425*fine.g+.176*fine.b;
      float wet=(1.-smoothstep(.009,.298,site.y+fine.r*.083))*(1.-.84*max(0.,skyFacing));
      diffuseColor.rgb*=1.-.585*wet;
      roughnessFactor*=1.-.657*wet;
    `
          : bark
            ? `
      float lichen=smoothstep(.47,.854,.31*knots.g+.621*knots.r+.119*fine.g+.209*max(0.,skyFacing));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.121,.189,.061),lichen)*(.51+.721*fine.g);
      roughnessFactor=.417+.376*knots.a;
    `
            : `
      roughnessFactor=clamp(roughnessFactor+.13*(fine.g-.52),.178,.855);
      diffuseColor.rgb*=.71+.456*fine.g+.096*knots.r;
    `
    }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      if(positionOnLake.y<2.45){
        vec3 bounce=vec3(0.);
        vec3 wn=transformDirectionByInverseViewMatrix(normal,viewMatrix);
        for(int i=0;i<6;i++){
           vec3 d=glare[i].xyz-positionOnLake;
           float q=dot(d,d);
           float att=max(0.,1.-q*.435)*glare[i].w/(q+.064);
           bounce+=vec3(1.78,.595,.116)*(.19+.81*max(0.,dot(wn,normalize(d))))*att;
        }
        outgoingLight+=diffuseColor.rgb*bounce;
      }
      #include <opaque_fragment>
    `,
        )
  }
}

// Work in metres rather than quantized GLB coordinates. The light flickers
// behind the lattice while the fibres stay attached to the actual paper.
export function ricePaper(center: T.Vector3, tangent: T.Vector3, seed: number) {
  return new T.ShaderMaterial({
    uniforms: {
      fiber: { value: noiseMap },
      clock: skyTime,
      seed: { value: seed },
      origin: { value: center },
      axis: { value: tangent },
    },
    side: T.DoubleSide,
    vertexShader: `uniform vec3 origin,axis;varying vec2 uvPanel;
    void main(){
      vec4 site=modelMatrix*vec4(position,1.);
      vec3 offset=site.xyz-origin;
      uvPanel=vec2(dot(offset,axis),offset.y);
      gl_Position=projectionMatrix*viewMatrix*site;
    }`,
    fragmentShader: `uniform sampler2D fiber;uniform float clock,seed;varying vec2 uvPanel;
    void main(){
      vec2 p=uvPanel;
      vec3 straw=texture2D(fiber,p*1.546).rgb;
      float pulse=.967+.037*sin(clock*3.71+seed)+.021*cos(clock*11.119-seed);
      vec2 d=p-vec2(.092*sin(seed*18.33+clock*.493),-.083);
      float glow=exp(-dot(d,d)*6.345);
      float trim=smoothstep(.317,.53,max(abs(p.x),abs(p.y)));
      vec3 paper=mix(vec3(.695,.139,.018),vec3(3.565,1.206,.227),glow);
      gl_FragColor=vec4(paper*pulse*(.623+.307*straw.g+.429*straw.r)*(1.-.423*trim),1.);
      #include <colorspace_fragment>
    }`,
  })
}

// The fallback keeps the authored maps, tints and local occlusion on
// machines rasterizing in software. Only opaque rigid surfaces use it.
export function lightByVertex(root: T.Group) {
  const variants = new Map<T.MeshStandardMaterial, T.MeshBasicMaterial>()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || o instanceof T.InstancedMesh) return
    const m = o.material
    if (
      !(m instanceof T.MeshStandardMaterial) ||
      !m.vertexColors ||
      m.transparent ||
      m.emissive.getHex() !== 0
    )
      return
    let simple = variants.get(m)
    if (!simple) {
      simple = new T.MeshBasicMaterial({ map: m.map, vertexColors: true, side: m.side, color: m.color })
      simple.name = m.name
      const metal = m.name === 'Bronze' || m.name === 'Inlay' || m.name === 'Iron'
      simple.customProgramCacheKey = () => (metal ? 'metal' : 'matte')
      simple.onBeforeCompile = (s) => {
        s.uniforms.glare = firelight
        s.vertexShader =
          'uniform vec4 glare[6];\n' +
          s.vertexShader.replace(
            '#include <color_vertex>',
            `
           #include <color_vertex>
           vec3 wn=normalize(transformDirectionByInverseViewMatrix(normalMatrix*normal,viewMatrix));
           vec3 p=(modelMatrix*vec4(position,1.)).xyz;
           vec3 key=normalize(vec3(-10.296,11.7,3.627));
           float sun=max(0.,dot(wn,key));
           float sky=clamp(wn.y*.32+.68,.32,1.);
           vec3 rim=normalize(vec3(5.,6.,-8.));
           vec3 light=vec3(.399,.481,.559)*sky+vec3(2.085,1.607,1.11)*sun
               +vec3(.267,.419,.572)*max(0.,dot(wn,rim));
           vec3 l=vec3(abs(p.x)-2.282,p.y-1.73,p.z-2.513);
           light+=vec3(.63,.215,.036)/(dot(l,l)+.195);
           ${metal ? `light+=vec3(.846,.537,.229)*pow(max(0.,dot(wn,normalize(key+normalize(cameraPosition-p)))),12.);` : ''}
           if(p.y<2.45){
              for(int i=0;i<6;i++){
                  vec3 d=glare[i].xyz-p;
                  light+=vec3(1.78,.595,.116)*glare[i].w/(dot(d,d)+.076);
              }
           }
           vColor.rgb*=light;
          `,
          )
      }
      variants.set(m, simple)
    }
    o.material = simple
  })
}

// Real flame geometry behind the smoked, ribbed glass. The diffuse halo on
// the panes follows the same fuel level as the flame and reflected light.
export function lanternGlass(root: T.Object3D, x: number, index: number) {
  const fire = { value: 0 },
    seed = { value: index * 5.773 }
  const glass = new T.MeshStandardMaterial({
    color: 0x6a8e92,
    roughness: 0.164,
    metalness: 0.245,
    transparent: true,
    opacity: 0.807,
    depthWrite: false,
  })
  glass.onBeforeCompile = (s) => {
    s.uniforms.origin = { value: new T.Vector3(x, 0.916, 3.29) }
    s.uniforms.burning = fire
    s.uniforms.stain = { value: noiseMap }
    s.vertexShader =
      'uniform vec3 origin;varying vec3 lens;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       lens=(modelMatrix*vec4(position,1.)).xyz-origin;`,
      )
    s.fragmentShader =
      'uniform float burning; uniform sampler2D stain; varying vec3 lens;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          float a=atan(lens.x,lens.z);
          vec2 uv=vec2(a/6.283185+.5,lens.y);
          float grain=texture2D(stain,vec2(uv.x*4.,uv.y*.893)).g;
          float rib=pow(abs(cos(a*6.)),15.);
          float edges=1.-smoothstep(.107,.234,abs(lens.y));
          float burn=exp(-28.*lens.y*lens.y);
          outgoingLight*=.789+.283*grain+.103*edges-.26*rib;
          vec3 color=mix(vec3(.954,.122,.005),vec3(3.78,1.284,.076),burn);
          outgoingLight+=burning*color*(.789+.411*grain-.153*rib);
          diffuseColor.a=clamp(.735+.132*grain+.057*rib-burning*.281*burn,.45,.955);
          #include <opaque_fragment>`,
      )
  }
  const flame = new T.Mesh(
    new T.LatheGeometry(
      [
        [0, 0],
        [0.018, 0.005],
        [0.032, 0.039],
        [0.035, 0.067],
        [0.026, 0.092],
        [0.019, 0.123],
        [0.008, 0.164],
        [0.002, 0.188],
        [0, 0.194],
      ].map(([r, h]) => new T.Vector2(r, h)),
      18,
    ),
    new T.ShaderMaterial({
      uniforms: { time: skyTime, seed, fire },
      vertexShader: `
    uniform float time,seed,fire;
    varying float height;
    void main(){
       vec3 p=position;
       float h=p.y/.194;
       height=h;
       p.x+=h*h*(.022*sin(7.11*time+seed+h*1.85)+.009*sin(17.2*time-seed));
       p.z+=h*h*.019*cos(6.7*time+h*3.5+seed);
       p.y*=fire+.06*cos(14.33*time+seed);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    varying float height;
    void main(){
       vec3 flame=mix(vec3(9.7,5.6,1.61),vec3(5.9,.837,.083),smoothstep(.31,.96,height));
       gl_FragColor=vec4(flame,1.);
       #include <colorspace_fragment>
    }`,
    }),
  )
  flame.position.y = 0.359
  flame.visible = false
  flame.raycast = () => {}
  root.add(flame)
  return {
    pane: glass,
    setBurn(value: number) {
      fire.value = value
      flame.visible = value > 0
    },
  }
}

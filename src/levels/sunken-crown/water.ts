import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { sequence, cos, sin } from '../../world/craft'
import { mist } from '../../world/isles/mist'
import type { Visit } from '../../world/isles/stage'

const sunlight = `
 uniform sampler2D ripples;
 uniform float tide;
 vec3 caustic(vec2 p){
    vec2 q=p+.21*vec2(sin(p.y*4.3+tide*.461),cos(p.x*3.176+tide*.427));
    vec3 a=texture2D(ripples,.17*q+.013*tide).rgb;
    vec3 b=texture2D(ripples,.232*q-.014*tide+a.gg*.061).rgb;
    vec3 v=abs(a+vec3(.47)*b-vec3(.73));
    return 1.-smoothstep(vec3(.0),vec3(.033,.047,.023),v);
 }
`
export function wet(m: T.MeshStandardMaterial) {
  const skin = m.name === 'Chromatophore',
    bone = m.name === 'Lustre',
    jelly = m.name === 'Jelly'
  if (jelly) {
    m.transparent = true
    m.depthWrite = false
    m.opacity = 0.431
    m.side = T.DoubleSide
  }
  if (
    [
      'Reeds',
      'ReefStone',
      'SeaGold',
      'Glaze',
      'Enamel',
      'Chromatophore',
      'Lustre',
      'Ballast',
    ].includes(m.name)
  ) {
    m.onBeforeCompile = (s) => {
      s.uniforms.ripples = { value: noiseMap }
      s.uniforms.tide = skyTime
      s.vertexShader =
        'varying vec3 floorPoint;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
           #include <project_vertex>
           floorPoint=(modelMatrix*vec4(transformed,1.)).xyz;
        `,
        )
      s.fragmentShader =
        sunlight +
        'varying vec3 floorPoint;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
           vec2 key=floorPoint.xz+floorPoint.y*vec2(.38,-.274);
           float rise=max(0.,dot(normal,normalize(mat3(viewMatrix)*vec3(-.38,1.,.274))));
           vec3 waves=caustic(key*.291);
           float warm=.281*waves.r+.357*waves.g+.362*waves.b;
           float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
           outgoingLight=(1.+.547*rise*warm)*outgoingLight;
           outgoingLight+=vec3(.014,.171,.283)*warm*rise;
           outgoingLight+=vec3(.048,.197,.434)*rim;
           ${skin ? 'outgoingLight+=diffuseColor.rgb*vec3(.537,.128,.17)*(.571+rim);' : ''}
           ${bone ? 'outgoingLight+=vec3(.14,.23,.26)*rim;' : ''}
           #include <opaque_fragment>
        `,
        )
    }
    m.customProgramCacheKey = () => 'submerged-' + m.name
  }
}

export function water(v: Visit) {
  const { root } = v.world
  const flux = { value: 0 },
    r = sequence(35)
  const uniforms = { tide: skyTime, ripples: { value: noiseMap }, flux }
  const vertex = `
   varying vec3 point;
   void main(){
      point=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }
 `
  const dome = new T.Mesh(
    new T.SphereGeometry(52, 84, 54),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      vertexShader: vertex,
      fragmentShader:
        sunlight +
        `
    varying vec3 point;
    uniform float flux;
    void main(){
       vec3 n=normalize(point);
       float y=n.y;
       vec2 p=n.xz/max(.16,y+.234);
       vec3 sky=caustic(p*3.161);
       float light=dot(n,normalize(vec3(-.371,.811,-.831)));
       vec3 deep=mix(vec3(.004,.041,.109),vec3(.014,.236,.378),smoothstep(-.053,.571,y));
       float bands=texture2D(ripples,vec2(n.x*.813+n.y*.217+tide*.013,n.z*.516-tide*.027)).g;
       deep+=vec3(.034,.331,.37)*bands*smoothstep(.113,.473,y);
       deep+=vec3(.381,.961,.99)*pow(clamp(light,0.,1.),11.)*(.317+.167*bands+flux*.083);
       deep+=vec3(.079,.403,.581)*(sky.g+.621*sky.r)*smoothstep(.217,.551,y);
       float pool=pow(clamp(light,0.,1.),38.);
       deep+=pool*vec3(.37,.644,.623)*(.571+sky.g);
       // Three passes of receding basalt columns and distant coral.
       float az=atan(n.x,-n.z)/6.2831853;
       for(int j=0;j<3;j++){
          float l=float(j);
          float u=az*6.0+13.7*l;
          float v=texture2D(ripples,vec2(u,.44)).g;
          float peak=.162+.211*texture2D(ripples,vec2(u*.31,.7)).r;
          float rock=peak+.053*v+.031*cos(u*51.)+.026*sin(117.*u+l)+.086*sin(u*4.61+l*1.3)-l*.096;
          float ridge=smoothstep(-.038,.057,rock-y);
          vec3 blue=mix(vec3(.037,.144,.211),vec3(.006,.024,.081),.239+l*.373);
          deep=mix(deep,blue*(.44+.371*v+.291*pow(max(0.,1.-abs(y-rock)*8.),2.)),ridge*.736);
       }
       gl_FragColor=vec4(deep,1.);
       #include <colorspace_fragment>
    }
   `,
    }),
  )
  dome.raycast = () => {}
  const bed = new T.Mesh(
    new T.PlaneGeometry(111, 111).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      vertexShader: vertex,
      uniforms,
      fragmentShader:
        sunlight +
        `
      varying vec3 point;
      void main(){
         vec2 p=point.xz;
         float d=length(p);
         vec3 a=texture2D(ripples,.021*p).rgb;
         vec3 b=texture2D(ripples,.143*p+.137*a.bg).rgb;
         float streaks=pow(abs(sin(p.y*9.476+p.x*.784+4.66*a.g+b.r*.674)),7.);
         float fade=1.-smoothstep(12.,38.,d);
         vec3 beam=caustic(p*.366+a.rr*.063);
         vec3 local=mix(vec3(.003,.014,.07),vec3(.04,.28,.31),.061+.341*a.r+.247*b.g+.134*streaks);
         local+=vec3(.05,.23,.31)*(.581*beam.g+.277*beam.r+.141*beam.b);
         gl_FragColor=vec4(mix(vec3(.004,.041,.109),local,fade*.691),1.);
         #include <colorspace_fragment>
      }`,
    }),
  )
  bed.userData.action = 'current'
  bed.userData.label = 'Water'
  root.add(dome, bed)
  // Silk-thin columns of light from a disturbed surface, seen through a
  // moving veil of suspended particles. Keep the edges soft at grazing angles.
  const shafts = new T.Group()
  shafts.name = 'Currents'
  for (let j = 0; j < 27; j++) {
    const x = r() * 49 - 25,
      z = -4 - r() * 23
    const a = r() * 0.217 + 0.331
    const shaft = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { ...uniforms, seed: { value: r() * 37.617 } },
        vertexShader: `
       varying vec2 st;
       uniform float seed,tide;
       void main(){
          st=uv;
          vec3 p=position;
          p.x*=1.6-st.y;
          p.x+=.083*sin(tide*.337+seed);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
        fragmentShader: `
        varying vec2 st;
        uniform float seed,tide,flux;
        uniform sampler2D ripples;
        void main(){
          float middle=1.-smoothstep(.036,.49,abs(st.x-.5));
          float shine=texture2D(ripples,vec2(st.x*.441+seed,.078*tide)).g;
          float k=.327+.299*sin(seed+.617*tide)+.66*shine;
          gl_FragColor=vec4(.129,.714,.964,.089*middle*k*smoothstep(.0,.83,st.y)*(1.+.336*flux));
          #include <colorspace_fragment>
        }`,
      }),
    )
    shaft.position.set(x, 15.251, z)
    shaft.scale.set(1.116 + 4.317 * r(), 45.773, 1)
    shaft.rotation.z = a
    shaft.raycast = () => {}
    shafts.add(shaft)
  }
  root.add(shafts)
  const specks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xc6fffe,
      opacity: 0.486,
      transparent: true,
      depthWrite: false,
    }),
    941,
  )
  specks.name = 'Loose leaves'
  specks.frustumCulled = false
  specks.raycast = () => {}
  root.add(specks)
  const sites = Array.from(
    { length: specks.count },
    () => [r() * 44 - 22, r() * 32 - 16, r(), 0.316 + r() * 0.877, 0.013 + r() * 0.019] as const,
  )
  const stub = new T.Object3D()
  const veil = mist(root, {
    seed: 418,
    origin: [0, 1.831, -7.431],
    spread: [18.614, 1.897, 7.416],
    height: 4.23,
    width: 7.387,
    speed: 0.093,
    amount: 0.137,
    count: 67,
    tint: 0x30ebe6,
    shade: 0x166898,
  })
  const steam = mist(root, {
    seed: 918,
    origin: [9.637, 6.103, -2.691],
    spread: [1.329, 1.479, 1.691],
    height: 3.012,
    width: 2.46,
    speed: 0.157,
    amount: 0.114,
    count: 23,
    tint: 0x84fef4,
    shade: 0x6776ad,
    lift: 1.426,
  })
  return (t: number) => {
    const end = Math.min(1, v.celebration * 0.347)
    flux.value = v.wind + end
    veil(v.wind, 0.83 + end * 0.401)
    steam(v.wind, 1 + v.wind * 0.749)
    for (let j = 0; j < sites.length; j++) {
      const [x, z, k, u, w] = sites[j]!,
        age = (k + (t * u) / 23) % 1
      stub.position.set(
        x + cos(k * 12 + t * 0.331) + age * 0.631,
        age * 23,
        z + sin(k * 17 + t * 0.346),
      )
      stub.scale.setScalar(w * Math.min(1, 13 * age, 10 * (1 - age)) * (1 + end))
      stub.updateMatrix()
      specks.setMatrixAt(j, stub.matrix)
    }
    specks.instanceMatrix.needsUpdate = true
  }
}

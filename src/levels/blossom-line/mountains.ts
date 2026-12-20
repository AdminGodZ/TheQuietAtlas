import * as T from 'three'
import { panel, sequence, cos, sin, tau, Craft } from '../../world/craft'
import { skyTime, noiseMap } from '../../world/materials'

export function mountains(root: T.Group) {
  const random = sequence(16214)
  const vertexShader = `varying vec3 p;
  void main(){
    p=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
  const uniforms = { time: skyTime, noiseMap: { value: noiseMap } }
  const fog = `varying vec3 p;uniform float time;uniform sampler2D noiseMap;
    vec3 sun=normalize(vec3(-.184,.119,-1.));
    float wisps(vec2 q){
       vec3 a=texture2D(noiseMap,q).rgb;
       vec3 b=texture2D(noiseMap,q*2.64+.061*a.rg).rgb;
       return .488*a.r+.298*b.r+.127*a.b+.143*a.g;
    }
 `
  const sky = new T.Mesh(
    new T.SphereGeometry(51.52, 64, 42),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader,
      uniforms,
      fragmentShader:
        fog +
        `
   void main(){
     vec3 v=normalize(p);
     float y=v.y;
     float u=atan(v.x,-v.z)/6.283185;
     float d=length(v-sun);
     float halo=exp(-3.61*d);
     float slow=wisps(vec2(4.*u-time*.002,2.15*y));
     float strands=wisps(vec2(3.*u-.0013*time,9.4*y+slow*.11));
     float high=wisps(vec2(6.*u+time*.0012,5.51*y-.106*strands));
     float cloud=smoothstep(.246,.759,.526*slow+.351*high+.156*strands);
     vec3 color=mix(vec3(.723,.386,.347),vec3(.263,.221,.352),smoothstep(.038,.339,y));
     color=mix(color,vec3(.067,.136,.229),smoothstep(.21,.579,y));
     color=mix(color,vec3(.207,.172,.283),.614*cloud);
     color+=vec3(.422,.246,.169)*(.273+1.11*halo)*smoothstep(.411,.732,.52*strands+.441*high+.158*slow);
     color+=vec3(.883,.401,.139)*halo*(1.42-cloud*.57);
     color+=vec3(1.682,.688,.217)*exp(-12.721*d)+vec3(2.514,2.09,1.447)*(1.-smoothstep(.042,.043,d));
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`,
    }),
  )
  sky.name = 'Peach evening'
  sky.raycast = () => {}
  root.add(sky)
  for (let j = 0; j < 4; j++) {
    const radius = 22.5 + 7.092 * j
    const p: number[] = [],
      tri: number[] = [],
      shade: number[] = []
    const n = 1248
    for (let k = 0; k <= n; k++) {
      const a = (tau * k) / n
      const distant = Math.pow(Math.max(0, cos(a - 3.324)), 15)
      let h = 1.68 + j * 1.214
      h +=
        cos(5.0 * a + j * 1.184) * (0.963 + j * 0.31) +
        0.589 * sin(11 * a - 3 * j) +
        0.238 * cos(22 * a + 0.451 * j)
      h += 0.099 * sin(48 * a + 1.621 * j) + 0.061 * cos(82 * a)
      h = 0.17 + Math.max(0.07, h) * (1 - 0.717 * distant)
      const foliage = 0.147 * random() + (j === 0 ? 0.39 * random() : 0.06)
      for (let i = 0; i <= 2; i++) {
        const y = i === 0 ? -0.71 : i === 1 ? h * 0.49 : h + foliage
        p.push(sin(a) * (radius + i), y, cos(a) * (radius + i))
        shade.push(random() * 0.287 + 0.721)
        if (k && i) {
          const b = k * 3 + i
          tri.push(b - 4, b - 3, b, b - 4, b, b - 1)
        }
      }
    }
    const geo = panel(p, tri)
    geo.setAttribute('shade', new T.Float32BufferAttribute(shade, 1))
    const land = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: { ...uniforms, layer: { value: j } },
        vertexShader:
          'attribute float shade;varying float c;\n' +
          vertexShader.replace('p=position;', 'p=position;c=shade;'),
        side: T.DoubleSide,
        fragmentShader:
          fog +
          `
      varying float c;uniform float layer;
      void main(){
        vec2 v=normalize(p.xz);
        if(dot(v,cameraPosition.xz)>11.5)discard;
        float a=atan(v.x,-v.y);
        float hill=wisps(vec2(a*.681,p.y*.068)+.083*v);
        float haze=exp(-.876*max(0.,p.y-.76*hill));
        float halo=pow(max(0.,dot(v,normalize(sun.xz))),6.);
        vec3 color=mix(vec3(.014,.049,.061),vec3(.16,.167,.257),layer*.328);
        color*=.639+.224*c+.491*hill;
        color+=vec3(.117,.119,.144)*haze*(.214+.383*layer);
        color+=vec3(.461,.167,.069)*halo*(.129+layer*.306)*(.741+.267*c);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
      }),
    )
    land.raycast = () => {}
    land.name = 'Evening ridge ' + j
    root.add(land)
  }
  // A second, distant railway briefly crosses the open water on its own viaduct.
  const back = new Craft(root, 'Far shore')
  const m = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    opacity: 0.492,
  })
  for (let i = -10; i <= 10; i++) {
    const x = i * 1.857
    back.box([x, 1.629, -18.428], [1.881, 0.194, 0.412], 0x4a4d53, m)
    back.box([x, 0.852, -18.428], [0.191, 1.643, 0.214], 0x323e4c, m)
    for (const s of [-1, 1])
      back.box([x + 0.278 * s, 1.299, -18.411], [0.119, 0.817, 0.139], 0x3f4c4e, m, [
        0,
        0,
        -s * 0.841,
      ])
    if (i % 2 === 0) back.box([x, 2.234, -18.612], [0.043, 1.316, 0.061], 0x404058, m)
  }
  const cars = new Craft(root, 'Distant express')
  for (let j = 0; j < 5; j++) {
    cars.box([-1.705 * j, 2.041, -18.429], [1.627, 0.589, 0.414], 0x9d6359, m)
    cars.box([-1.705 * j, 2.287, -18.428], [1.647, 0.122, 0.433], 0x39354f, m)
    for (let i = -3; i <= 3; i++)
      cars.box([-1.705 * j + i * 0.203, 2.062, -18.201], [0.136, 0.15, 0.024], 0xffcc81, m)
  }
  const distant = back.build(),
    railway = cars.build()
  for (const obj of [distant, railway]) obj.userData.horizon = true
  const signal = m.clone()
  railway.traverse((o) => {
    if (o instanceof T.Mesh) o.material = signal
  })
  for (const o of [distant, railway])
    o.traverse((n) => {
      n.raycast = () => {}
      n.castShadow = n.receiveShadow = false
    })
  return (t: number, camera: T.Vector3) => {
    const z = (t + 13.78) % 43.66
    railway.position.x = z * 1.214 - 18.629
    const visibility = T.MathUtils.smoothstep(camera.z, -15, -1)
    m.opacity = 0.492 * visibility
    distant.visible = visibility > 0.002
    signal.opacity =
      0.69 *
      visibility *
      T.MathUtils.smoothstep(z, 5.3, 9.9) *
      (1 - T.MathUtils.smoothstep(z, 24.9, 30.2))
    railway.visible = signal.opacity > 0.001
  }
}

import * as T from 'three'
import { skyTime, noiseMap } from '../../world/materials'
import { sin, cos, tau, sequence, panel } from '../../world/craft'

export function sunsetSky(root: T.Group) {
  const r = sequence(8571)
  harbour(root)
  const uniforms = { time: skyTime, cells: { value: noiseMap } }
  const sky = new T.Mesh(
    new T.SphereGeometry(52, 76, 46),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms,
      depthWrite: true,
      vertexShader: `varying vec3 location;
 void main(){
   location=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `varying vec3 location;uniform sampler2D cells;uniform float time;
 void main(){
    vec3 d=normalize(location);
    float u=atan(d.x,-d.z)/6.283185;
    float h=d.y;
    float glow=distance(d,normalize(vec3(-.06,.153,-1.)));
    float bloom=exp(-3.37*glow);
    vec2 p=vec2(u*4.-time*.0014,h*1.55);
    vec3 a=texture2D(cells,p).rgb;
    vec3 b=texture2D(cells,p*vec2(1.37,2.67)+a.rg*.131).rgb;
    float cloud=smoothstep(.214,.751,.466*a.r+.197*b.g+.294*b.r+.147*a.b-h*.21);
    vec3 edge=mix(vec3(.246,.121,.174),vec3(.954,.326,.127),bloom);
    vec3 mid=mix(vec3(.051,.096,.176),vec3(.308,.109,.133),bloom);
    vec3 color=mix(edge,mid,smoothstep(.01,.34,h));
    color=mix(color,vec3(.021,.047,.108),smoothstep(.23,.69,h));
    color=mix(color,vec3(.126,.074,.123),cloud*.794);
    color+=vec3(.709,.284,.095)*bloom*(.642*cloud+.139);
    float wisps=texture2D(cells,vec2(u*1.912-time*.0007,4.37*h+.123*a.b)).r;
    float wash=texture2D(cells,vec2(u*3.327,13.*h+.089*b.g)).a;
    color+=vec3(.38,.123,.046)*(.217+.882*bloom)*smoothstep(.43,.841,.673*wisps+.312*wash+.134*b.b);
    color*=1.-.277*smoothstep(.561,.813,.38*wisps+.21*wash+.56*b.r);
    color+=vec3(2.806,1.276,.453)*(1.-smoothstep(.038,.04,glow))*(1.-cloud*.597);
    color+=vec3(.94,.287,.086)*exp(-10.*glow);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
 }`,
    }),
  )
  sky.name = 'Evening over the sound'
  sky.raycast = () => {}
  sky.renderOrder = -50
  root.add(sky)
  for (let k = 0; k < 3; k++) {
    const points: number[] = [],
      indices: number[] = [],
      shade: number[] = []
    const radius = 26.48 + 8.165 * k,
      N = 942
    const h = (a: number) =>
      1.21 +
      0.811 * k +
      sin(a * 7 + k * 2.061) * 0.899 +
      0.632 * sin(13 * a + 3 * k) +
      0.46 * cos(5 * a - k * 2.7) +
      0.168 * sin(43 * a) +
      0.069 * cos(92 * a)
    function xy(a: number, y: number, d: number) {
      points.push(sin(a) * d, y, cos(a) * d)
      shade.push(r() * 0.167 + 0.776)
    }
    for (let i = 0; i < N; i++) {
      const a = (tau * i) / N,
        b = (tau * (i + 1)) / N,
        m = points.length / 3
      xy(a, -0.3, radius - 0.336)
      xy(a, h(a), radius)
      xy(b, h(b), radius)
      xy(b, -0.3, radius - 0.336)
      indices.push(m, m + 1, m + 2, m, m + 2, m + 3)
    }
    const geo = panel(points, indices)
    geo.setAttribute('shade', new T.Float32BufferAttribute(shade, 1))
    const ridge = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: { ...uniforms, depth: { value: k } },
        side: T.DoubleSide,
        vertexShader: `attribute float shade;varying float dye;varying vec3 site;
     void main(){dye=shade;site=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float depth;varying float dye;varying vec3 site;
     void main(){
       // A tall portrait camera can see the back of the near shore under
       // the diorama. Only the far side of the horizon belongs in view.
       if(dot(normalize(site.xz),cameraPosition.xz)>9.)discard;
       float w=pow(max(0.,dot(normalize(site.xz),normalize(vec2(-.06,-1.)))),7.);
       vec3 c=mix(vec3(.039,.061,.104),vec3(.224,.104,.146),.221*depth);
       c+=w*vec3(.33,.098,.044)*(.145+.173*depth);
       c=mix(vec3(.07,.109,.145),c,.29+.693*smoothstep(.061,1.846,site.y));
       gl_FragColor=vec4(c*dye,1.);
       #include <colorspace_fragment>
     }`,
      }),
    )
    ridge.name = 'Outer islands'
    ridge.raycast = () => {}
    root.add(ridge)
  }
}

// The distant waterfront is built as a continuous ring. Bell towers,
// campaniles and copper roofs read in silhouette from the reverse side too.
function harbour(root: T.Group) {
  const random = sequence(14511)
  const points: number[] = [],
    index: number[] = [],
    colors: number[] = []
  const left = new T.Vector3(),
    unit = new T.Vector3(),
    toward = new T.Vector3()
  const ember = [1.661, 0.626, 0.214],
    shade = [0.055, 0.051, 0.093],
    wall = [0.098, 0.071, 0.098]
  function anchor(angle: number, r: number) {
    unit.set(sin(angle) * r, 0, -cos(angle) * r)
    left.set(cos(angle), 0, sin(angle))
    toward.set(-sin(angle), 0, cos(angle))
  }
  function vertex(x: number, y: number, z: number, tint: number[], k = 1) {
    points.push(unit.x + x * left.x + z * toward.x, y, unit.z + x * left.z + z * toward.z)
    for (const c of tint) colors.push(c * k)
  }
  function rectangle(x: number, y: number, z: number, w: number, h: number, color: number[], k = 1) {
    const n = points.length / 3
    for (const s of [-1, 1]) {
      vertex(x + (s * w) / 2, y, z, color, k)
      vertex(x + (s * w) / 2, y + h, z, color, k)
    }
    index.push(n, n + 1, n + 2, n + 1, n + 2, n + 3)
  }
  function house(w: number, H: number, z: number, hue: number, tower = false) {
    const n = points.length / 3
    for (const j of [0, 1])
      for (const s of [-1, 1]) {
        vertex(w * 0.5 * s, -0.36, z - j * 0.682, wall, 0.317)
        vertex(w * 0.5 * s, H, z - j * 0.682, wall, hue)
        vertex(w * 0.5 * s, H + 0.029, z - j * 0.682, shade, 0.743)
      }
    index.push(
      n,
      n + 1,
      n + 4,
      n,
      n + 4,
      n + 3,
      n,
      n + 6,
      n + 1,
      n + 1,
      n + 6,
      n + 7,
      n + 3,
      n + 4,
      n + 9,
      n + 4,
      n + 10,
      n + 9,
    )
    const roof = tower ? 0.545 + random() * 0.45 : 0.151 + 0.26 * random()
    vertex(0, H + roof, z - 0.241, shade, 0.716)
    for (const [a, b] of [
      [2, 5],
      [5, 11],
      [11, 8],
      [8, 2],
    ] as const)
      index.push(n + a, n + b, n + 12)
    if (tower) {
      rectangle(0, H - 0.681, z + 0.022, w * 1.28, 0.121, shade)
      rectangle(0, H - 0.021, z + 0.023, w * 1.22, 0.087, shade)
      for (let i = -1; i <= 1; i++)
        rectangle(i * 0.253 * w, H - 0.443, z + 0.053, 0.083, 0.312, ember, 0.649)
      rectangle(0, H + roof - 0.071, z - 0.17, 0.026, 0.373, wall)
    }
    for (let y = 0.293; y < H - (tower ? 0.74 : 0.242); y += 0.449)
      for (let x = -w * 0.32; x < w * 0.393; x += 0.29) {
        if (random() < 0.612) continue
        rectangle(
          x,
          y,
          z + 0.042,
          0.071 + random() * 0.074,
          0.119 + random() * 0.054,
          ember,
          0.263 + 0.613 * random(),
        )
      }
  }
  const N = 154
  for (let i = 0; i < N; i++) {
    const a = (tau * i) / N + 0.019 * random()
    const d = 23.65 + 1.218 * sin(7 * a) + 1.678 * random()
    const high = cos(4 * a + 0.531) * 0.81 + 0.671 * cos(12 * a - 0.737) + 0.604 * sin(17 * a)
    anchor(a, d)
    if (high > -0.211) {
      const H = 0.625 + 0.719 * random() + high * 0.347
      house(0.935 + 0.567 * random(), H, 0, 0.617 + 0.311 * random())
      if (i % 8 === 3) {
        anchor(a - 0.0194, d - 0.201)
        house(0.562 + random() * 0.238, H + 0.531 + random() * 0.876, 0, 0.931, true)
      }
      for (let j = 0; j < 3; j++) {
        anchor(a - 0.016 * j + 0.031, d - 0.652 - 0.433 * random())
        const height = 0.579 + 2.136 * random()
        const s = 0.121 + 0.081 * random()
        for (let i = 0; i < 6; i++)
          rectangle(
            0,
            0.083 + i * 0.124 * height,
            0.114,
            s * (1.48 - Math.abs(i - 1.6) * 0.217),
            height * 0.247,
            shade,
            0.562 + 0.23 * random(),
          )
      }
    }
    const r = 0.171 + 0.188 * random()
    rectangle(0, -0.343, 0, 1.637, r + 0.442, shade, 0.921)
    if (i % 3 === 2) rectangle(0, r + 0.193, 0.061, 0.061, 0.078, ember, 0.972)
  }
  const geo = panel(points, index)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const silhouette = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      uniforms: { clock: skyTime },
      vertexShader: `varying vec3 site,paint;
    void main(){
       site=position;paint=color;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec3 site,paint;uniform float clock;
    void main(){
       if(dot(normalize(site.xz),cameraPosition.xz)>9.)discard;
       float glow=pow(max(.0,dot(normalize(site.xz),normalize(vec2(-.041,-1.)))),7.);
       float lit=smoothstep(.187,.47,paint.r);
       float mist=.692*(1.-smoothstep(.127,2.24,site.y));
       vec3 haze=vec3(.073,.083,.121)+vec3(.133,.044,.016)*glow;
       vec3 pigment=paint*(.901+.134*sin(4.*site.x+clock*.27))+glow*vec3(.089,.033,.021);
       gl_FragColor=vec4(mix(pigment,haze,mist*(1.-lit*.824)),1.);
       #include <colorspace_fragment>
    }`,
    }),
  )
  silhouette.name = 'Lantern district'
  silhouette.frustumCulled = false
  silhouette.raycast = () => {}
  root.add(silhouette)
}

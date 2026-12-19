import * as T from 'three'
import { action, Craft, mat, panel, sequence, sin, tau } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { g, fallTime, fallDistance } from './mechanics'

const water = (touch: T.Vector4) =>
  new T.ShaderMaterial({
    uniforms: { noiseField: { value: noiseMap }, t: skyTime, touch: { value: touch } },
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 flow;
    varying vec3 site;
    varying vec3 norm;
    uniform float t;
    uniform vec4 touch;
    varying float wake;
    void main(){
      flow=uv;
      site=position;
      norm=normal;
      float fall=1.-abs(normal.y);
      float angle=22.*site.x+5.*flow.y-3.*t;
      float wave=.009*sin(14.*site.x+8.*site.z-t*7.)+.006*cos(angle*1.27);
      float age=max(0.,t-touch.w);
      vec3 rel=site-touch.xyz;
      rel.z-=min(.6,age)*.87;
      float r=length(rel);
      float u=r-1.51*age;
      wake=age<1.8?exp(-39.*u*u-1.74*age)*cos(u*26.):0.;
      site+=normal*(wave+.043*wake+.024*fall*sin(angle));
      site.x+=fall*.011*sin(.7*angle);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(site,1.);
    }
  `,
    fragmentShader: `
    varying vec2 flow;
    varying vec3 site;
    varying vec3 norm;
    uniform sampler2D noiseField;
    varying float wake;
    uniform float t;
    void main(){
      float slope=1.-abs(norm.y);
      vec2 q=vec2(flow.x+.008*sin(13.*(flow.y-t)+17.*flow.x),flow.y-t);
      vec3 river=texture2D(noiseField,q*vec2(.56,.29)).rgb;
      vec3 streaks=texture2D(noiseField,q*vec2(2.23,.178)+vec2(.055*river.r,.029*river.g)).rgb;
      vec3 shine=texture2D(noiseField,vec2(.62*q.x+.13*sin(site.z*5.),.78*q.y+.14*site.x)).rgb;
      float turbulence=river.r*.53+streaks.g*.25+shine.g*.16+.09*shine.r;
      float banks=smoothstep(.68,1.,abs(flow.x));
      float bubbles=smoothstep(.54,.77,turbulence+slope*.091+.055*banks);
      vec3 pool=mix(vec3(.013,.073,.079),vec3(.11,.34,.34),pow(shine.r,2.));
      float cave=smoothstep(.4,2.5,abs(site.z+.24));
      pool*=.24+cave*.76;
      vec3 ribbons=texture2D(noiseField,vec2(q.x*5.8-.12*streaks.r,q.y*.38)).rgb;
      float film=.68*streaks.r+.18*streaks.g+.26*river.r+.14*ribbons.g;
      float streak=smoothstep(.47,.78,film);
      vec3 drop=mix(vec3(.027,.062,.069),vec3(.413,.618,.664),streak*(.49+.69*ribbons.r));
      drop+=smoothstep(.63,.884,.44*ribbons.g+.56*streaks.g)*vec3(.53,.73,.75);
      // Ripples tilt the normal under the same warm key light as the canopy.
      vec3 view=normalize(cameraPosition-site);
      vec3 n=normalize(norm+vec3(shine.g-.5,river.g-.5,ribbons.r-.5)*vec3(.74,.39,.77));
      if(dot(view,n)<0.)n=-n;
      vec3 halfVector=normalize(view+normalize(vec3(-.88,1.,.31)));
      float spec=pow(max(0.,dot(halfVector,n)),38.);
      float wet=pow(max(0.,1.-dot(view,n)),4.);
      float sparkle=pow(1.-abs(dot(normalize(cameraPosition-site),normalize(norm))),3.);
      vec3 result=mix(pool,drop,smoothstep(.025,.61,slope))*(1.-.28*banks);
      result+=bubbles*vec3(.51,.88,.89)*(.32+.62*cave)+vec3(.06,.124,.137)*sparkle;
      result+=vec3(1.,1.,.78)*smoothstep(.71,.893,turbulence)*cave;
      result+=vec3(1.,.88,.631)*spec*cave*1.87+vec3(.08,.163,.151)*wet;
      result+=vec3(.335,.563,.598)*max(0.,wake);
      gl_FragColor=vec4(result,1.);
      #include <colorspace_fragment>
    }
  `,
  })

const drops = [
  { z: -4.217, top: 2.115, bottom: 1.593, speed: 1.14, half: 0.73 },
  { z: 1.74, top: 1.371, bottom: 0.734, speed: 1.192, half: 0.877 },
  { z: 3.836, top: 0.637, bottom: -0.013, speed: 1.023, half: 0.731 },
]
const cx = (z: number) => -0.29 - 0.165 * sin(1.77 * z)
export function stream(parent: T.Group) {
  const rand = sequence(8435)
  const banks = new Craft(parent, 'Spring and pools')
  const touch = new T.Vector4(0, 0, 0, -30)
  const waterMat = water(touch)
  const white = new T.MeshBasicMaterial({
    color: 0xe5feff,
    transparent: true,
    depthWrite: false,
    opacity: 0.634,
  })
  const foam = new T.InstancedMesh(new T.IcosahedronGeometry(0.99, 0), white, 1110)
  foam.frustumCulled = false
  foam.raycast = () => {}
  const mossRock = new T.DodecahedronGeometry(1, 1)
  function stone(x: number, y: number, z: number, r: number) {
    banks.part(
      mossRock,
      [x, y, z],
      [r * (0.76 + rand() * 0.3), r * 0.76, r],
      rand() > 0.42 ? 0x626358 : 0x535141,
      mat.stone,
      [rand() * 0.3, rand() * tau, rand() * 0.31],
    )
  }
  // Surface longitudinal UV is travel time. A constant flux compresses the
  // sheet in proportion to the speed gained in free fall.
  let elapsed = 0,
    from = -5.948,
    source = 2.168
  for (const [index, lip] of drops.entries()) {
    const { z, top, bottom, speed, half } = lip
    const x0 = cx(z),
      length = z - from
    const p: number[] = [],
      tri: number[] = [],
      uv: number[] = []
    const lanes = 57
    const trajectory = fallTime(top - bottom)
    function row(distance: number, y: number, x: number, span: number, t: number, drop: number) {
      const base = p.length / 3
      for (let j = 0; j < lanes; j++) {
        const u = (2 * j) / (lanes - 1) - 1
        const wave =
          0.022 * sin(u * 21 + distance * 0.51) +
          0.013 * sin(35 * u - distance * 0.24) +
          0.011 * sin(66 * u - distance * 0.42)
        const dz = (drop * wave * speed) / Math.hypot(speed, g * drop)
        p.push(x + u * span, y + wave * (drop ? 0.52 : 1), distance + dz)
        uv.push(u, t)
        const a = base + j
        if (base && j) tri.push(a - lanes - 1, a - 1, a, a - lanes - 1, a, a - lanes)
      }
    }
    const slices = Math.ceil(length * 14)
    for (let j = 0; j <= slices; j++) {
      const f = j / slices,
        w = from + length * f
      const y = source + (top - source) * f
      const span = half + 0.26 * (1 - f) + 0.081 * sin(f * 7 * tau)
      row(w, y, cx(w), span, elapsed + (f * length) / speed, 0)
      if (j % 2 === 0) {
        for (const s of [-1, 1]) {
          const r = 0.23 + rand() * 0.39
          stone(cx(w) + s * (span + 0.18), y - r * 0.28, w, r)
          if (index === 2 || index === 0)
            stone(cx(w) + s * (span + 0.642), y - 0.37, w, 0.53 + rand() * 0.35)
        }
      }
    }
    elapsed += length / speed
    for (let j = 1; j <= 13; j++) {
      const t = (trajectory * j) / 13
      row(z + speed * t, top - fallDistance(t), x0, half * (1 - 0.05 * t), elapsed + t, t)
    }
    const geo = panel(p, tri, uv)
    banks.part(geo, [0, 0, 0], [1, 1, 1], 0xffffff, waterMat)
    for (let i = -6; i <= 6; i++) stone(x0 + i * 0.142, top - 0.273, z - 0.17, 0.287)
    // A dark continuous ledge under the falling sheet prevents seeing sky through the bank.
    const dh = top - bottom
    banks.box([x0, top - dh * 0.5 - 0.19, z - 0.32], [half * 1.92, dh + 0.1, 0.619], 0x39483f, mat.stone)
    const end = z + speed * trajectory
    for (const s of [-1, 1]) stone(x0 + s * (half + 0.18), bottom + dh * 0.26, end - 0.22, dh * 0.72)
    elapsed += trajectory
    source = bottom
    from = end - 0.192
  }
  for (let i = 0; i < 21; i++)
    stone(-1.71 + rand() * 2.55, 1.18 + rand() * 0.56, -5.73 - rand() * 0.26, 0.89 + rand() * 0.5)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 40; i++) {
      const z = 1.4 + rand() * 3.5
      const h = z < 2.13 ? 1.19 : 0.55
      stone(cx(z) + side * (1.31 + rand() * 0.461), h - 0.338, z, 0.29 + rand() * 0.349)
    }
  }
  banks.build().traverse((n) => {
    if (n instanceof T.Mesh && n.material === waterMat) {
      n.castShadow = false
      action(n, 'stream', 'Mountain stream')
    }
  })
  parent.add(foam)
  const particles = Array.from({ length: foam.count }, (_, i) => {
    const lip = drops[i % 3]!
    const { speed, top, bottom, z, half } = lip
    const x = cx(z) + (rand() * 2 - 1) * half
    const time = fallTime(top - bottom)
    const impact = Math.hypot(speed, time * g)
    const jump = impact * (0.14 + 0.46 * rand())
    const surface = i % 3 === 1
    return {
      x,
      y: bottom,
      z: z + speed * time,
      phase: rand(),
      jump,
      life: surface ? 0.59 : (2 * jump) / g,
      vx: (rand() - 0.5) * 1.22,
      vz: 0.04 + rand() * 0.68,
      scale: 0.006 + rand() ** 2 * 0.037,
      surface,
    }
  })
  const o = new T.Object3D()
  const tints = [0xabc7bf, 0xd6fcff, 0x84beba]
  particles.forEach((part, i) =>
    foam.setColorAt(i, new T.Color(tints[i % 3]!).multiplyScalar(part.surface ? 0.9 : 1)),
  )
  return {
    splash(point: T.Vector3) {
      touch.set(point.x, point.y, point.z, skyTime.value - 0.124)
    },
    draw(clock: number) {
      particles.forEach((p, i) => {
        const u = (clock / p.life + p.phase) % 1,
          t = u * p.life
        const y = p.surface ? 0.016 : p.jump * t - fallDistance(t)
        o.position.set(p.x + p.vx * t, p.y + 0.018 + y, p.z + p.vz * t)
        const r = p.scale * sin(Math.PI * u)
        if (p.surface) o.scale.set(2.84 * r, 0.22 * r, 1.36 * r)
        else o.scale.set(r * 0.59, r * (0.5 + Math.abs(p.jump - t * g) * 0.5), r * 0.59)
        o.updateMatrix()
        foam.setMatrixAt(i, o.matrix)
      })
      foam.instanceMatrix.needsUpdate = true
    },
  }
}

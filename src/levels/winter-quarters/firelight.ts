import * as T from 'three'
import {
  Craft,
  sequence,
  tau,
  PI,
  sin,
  cos,
  mat,
  radiance,
  action,
  v,
  type Point,
} from '../../world/craft'
import {
  clumps,
  debris,
  rock,
  cap,
  brass,
  walnut,
  wood,
  bronze,
  iron,
  light,
  oxblood,
  ivory,
} from './atelier'
import { noiseMap, skyTime } from '../../world/materials'
import { height, sledBed } from './terrain'
import { g } from '../../world/motion'

const base: Point = [-1.014, height(-1.014, 4.523), 4.523]

function sparks(parent: T.Group, rnd: () => number) {
  const count = 108
  const p = new Float32Array(count * 3)
  const params = Array.from({ length: count }, () => ({
    f: rnd(),
    dir: rnd() * tau,
    v: 0.277 + rnd() * 0.562,
    up: 1.85 + rnd() * 3.51,
    life: 1.357 + rnd() * 1.227,
  }))
  const geo = new T.BufferGeometry()
  const brightness = new Float32Array(count)
  geo.setAttribute('position', new T.BufferAttribute(p, 3))
  geo.setAttribute('heat', new T.BufferAttribute(brightness, 1))
  const material = new T.ShaderMaterial({
    vertexShader: `attribute float heat;varying float tint;
   void main(){
     tint=heat;
     vec4 p=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(93./(-p.z),.8,8.);
   }`,
    fragmentShader: `varying float tint;
   void main(){
     float r=length(gl_PointCoord-vec2(.5));
     gl_FragColor=vec4(4.79,1.24,.163,tint*max(0.,1.-2.*r));
   }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const spray = new T.Points(geo, material)
  spray.frustumCulled = false
  parent.add(spray)
  return (time: number, wind: number, heat: number) => {
    for (const [j, b] of params.entries()) {
      const t = ((b.f + time / b.life) % 1) * b.life
      // Tiny embers slow in the rising air. Above the plume, convection
      // dies away and they fall back onto the stone hearth.
      const drag = 2.26
      const tr = (1 - Math.exp(-drag * t)) / drag
      const fall = Math.max(0, t - 0.654)
      const y = 0.316 + b.up * tr - 0.5 * g * fall * fall
      p[3 * j] = (0.16 + tr * b.v) * cos(b.dir) + (0.211 + 0.74 * wind) * t
      p[3 * j + 1] = y
      p[3 * j + 2] = (0.171 + tr * b.v) * sin(b.dir) + 0.036 * cos(t * 7 + b.dir)
      brightness[j] = y <= 0.28 ? 0 : Math.max(0, heat - 0.612 * t)
    }
    geo.getAttribute('position').needsUpdate = true
    geo.getAttribute('heat').needsUpdate = true
  }
}

export function firelight(parent: T.Group) {
  const r = sequence(4563)
  const hearth = new Craft(parent, 'Watch fire', base)
  hearth.rod([0, -0.03, 0], [0, 0.056, 0], 0.633, 0x302423, rock, 0.516, 28)
  for (let j = 0; j < 19; j++) {
    const a = (tau * j) / 19
    const radius = 0.552 + 0.057 * r()
    hearth.part(
      debris[j % 3]!,
      [radius * cos(a), 0.117, radius * sin(a)],
      [0.151, 0.133 + 0.11 * r(), 0.185],
      0x57463c,
      rock,
      [0.19, a, 0],
    )
    if (j % 4 === 0) cap(hearth, [0.688 * cos(a), 0.166, 0.688 * sin(a)], [0.136, 0.081, 0.12])
  }
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4,
      x = 0.416 * cos(a),
      z = 0.416 * sin(a)
    hearth.rod([x, 0.181, z], [-x * 0.573, 0.311, -z * 0.573], 0.077, 0x43291c, wood, 0.052, 9)
    hearth.rod([x, 0.176, z], [x * 1.012, 0.176, z * 1.013], 0.061, 0x75381d, mat.paint, 0.056, 9)
  }
  const coals = new T.MeshBasicMaterial({ vertexColors: true })
  for (let j = 0; j < 32; j++) {
    const a = tau * r(),
      q = r() * 0.391
    hearth.part(
      clumps[3]!,
      [q * cos(a), 0.159 + 0.059 * r(), q * sin(a)],
      [0.079, 0.063, 0.073],
      j % 3 ? 0xff4c15 : 0xffad24,
      coals,
    )
  }
  const flame = new T.ShaderMaterial({
    uniforms: {
      clock: skyTime,
      noise: { value: noiseMap },
      heat: { value: 0.9 },
      gust: { value: 0 },
    },
    vertexShader: `
     uniform float clock,heat,gust;
     varying vec2 local;varying float seed;
     void main(){
       float phase=instanceMatrix[0].w;
       seed=phase;
       local=uv;
       float y=position.y;
       vec3 p=position;
       p.xz*=1.-.82*pow(y,.78);
       p.x+=.17*y*y*sin(7.2*clock+5.*y+phase);
       p.z+=.11*y*sin(6.51*clock-6.*y+phase*2.);
       p.y*=heat*(1.+.19*sin(5.33*clock+phase));
       vec3 pos=(instanceMatrix*vec4(p,1.)).xyz;
       pos.x+=(.068+.29*gust)*y*y;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
     }`,
    fragmentShader: `
     varying vec2 local;varying float seed;
     uniform float clock,heat;uniform sampler2D noise;
     void main(){
       float f=texture2D(noise,local*vec2(.641,.877)+vec2(seed,clock*-.56)).r;
       float y=local.y+.36*(.71-f);
       vec3 work=mix(vec3(4.64,1.86,.262),vec3(2.53,.188,.012),smoothstep(.121,.883,y));
       float alpha=heat*(1.-smoothstep(.13,.984,y))*(.44+.446*f);
       gl_FragColor=vec4(work,alpha);
     }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const volume = new T.CylinderGeometry(0.046, 0.317, 1, 11, 14, true)
  volume.translate(0, 0.5, 0)
  const tongues = new T.InstancedMesh(volume, flame, 15)
  for (let j = 0; j < 15; j++) {
    const f = r(),
      direction = j * 2.4,
      k = r() * 0.217
    const matrix = new T.Matrix4().makeScale(
      0.38 + 0.21 * f,
      0.556 + 0.284 * r() - 0.8 * k,
      0.31 + 0.236 * r(),
    )
    matrix.setPosition(k * cos(direction), 0.177 + 0.043 * r(), k * sin(direction))
    matrix.elements[3] = tau * r()
    tongues.setMatrixAt(j, matrix)
  }
  tongues.frustumCulled = false
  tongues.raycast = () => {}
  hearth.root.add(tongues)
  const spray = sparks(hearth.root, r)
  const flare = radiance(hearth.root, [0, 0.512, 0.131], 3.449, 0xff8626, 0.84)
  const lamp = light(hearth.root, [0, 0.712, 0], 6.96, 5.518, 0xff8024)
  action(hearth.build(), 'fire', 'Fire')
  let fuel = 0
  return {
    lamp,
    reset() {
      fuel = 0
    },
    poke() {
      fuel = 1
    },
    animate(t: number, dt: number, wind: number) {
      fuel *= Math.exp(-dt * 1.48)
      const heat =
        0.795 + 0.56 * fuel + 0.078 * cos(t * 6.99) + 0.047 * sin(11.36 * t) + 0.053 * cos(15.18 * t)
      coals.color.setScalar(2.4 * heat)
      lamp.intensity = heat * 10.784
      flare.material.opacity = heat * 0.883
      flame.uniforms.heat!.value = heat
      flame.uniforms.gust!.value = wind
      spray(t, wind, heat)
    },
  }
}

export function traces(root: T.Group) {
  const h = new Craft(root, 'Signs of the expedition')
  const r = sequence(7834)
  // The last tracks turn into the trees at the edge of the trail.
  function trail(points: Point[], steps: number, size: number) {
    const path = new T.CatmullRomCurve3(points.map((p) => v(...p)))
    for (let j = 0; j < steps; j++) {
      const u = j / steps,
        tangent = path.getTangentAt(u),
        center = path.getPointAt(u)
      const a = Math.atan2(tangent.x, tangent.z) + (r() - 0.5) * 0.261
      const off = size * (j % 2 ? 1 : -1) * (0.85 + 0.141 * r())
      const x = center.x + off * cos(a),
        z = center.z - off * sin(a),
        y = height(x, z)
      if (y < 0.678 || sledBed(x, z, 0.214) < 0) continue
      h.ball([x, y + 0.012, z], [0.641 * size, 0.021, 1.37 * size], 0x7392a4, rock, [0, a, 0])
      const s = Math.sin(a),
        c = Math.cos(a)
      for (let i = 0; i < 3; i++) {
        const q = (i - 1) * size * 0.461
        h.part(
          clumps[3]!,
          [x + q * c + size * s * 1.116, y + 0.021, z - q * s + size * c * 1.116],
          [size * 0.29, 0.013, size * 0.349],
          0x819eab,
          rock,
        )
      }
    }
  }
  trail(
    [
      [-5.763, 0, 6.946],
      [-3.441, 0, 6.666],
      [-1.422, 0, 6.104],
      [0.119, 0, 4.36],
      [0.133, 0, 3.038],
      [-0.278, 0, 2.333],
    ],
    22,
    0.132,
  )
  trail(
    [
      [4.663, 0, 6.122],
      [5.764, 0, 6.592],
      [7.659, 0, 6.221],
      [8.428, 0, 5.491],
    ],
    19,
    0.081,
  )
  // A bare rowan over the fire, with warm light reaching its lower twigs.
  const x = -2.036,
    z = 2.851,
    y = height(x, z)
  const base = v(x, y - 0.271, z),
    split = v(x - 0.164, y + 1.048, z - 0.106)
  h.rod(base.toArray(), split.toArray(), 0.119, 0x814323, wood, 0.066, 9)
  function twig(from: T.Vector3, angle: number, span: number, level: number) {
    const to = from
      .clone()
      .add(
        v(
          span * sin(angle),
          span * (0.34 + 0.727 * r()),
          span * cos(angle) * (cos(angle) > 0 ? 0.512 : 1),
        ),
      )
    const width = 0.009 * Math.pow(1.644, level)
    h.rod(from.toArray(), to.toArray(), width, 0x894928, wood, 0.79 * width, 5)
    if (level > 0) {
      twig(to, angle + 0.07 + r() * 0.727, span * 0.692, level - 1)
      twig(to, angle - 0.161 - r() * 1.572, span * 0.629, level - 1)
    } else if (r() > 0.66) {
      h.part(clumps[3]!, to.toArray(), [0.046, 0.049, 0.046], oxblood, mat.paint)
    }
  }
  for (let i = 0; i < 6; i++)
    twig(split.clone().lerp(base, i * 0.082), i * 2.153, 0.444 + 0.147 * r(), 3)
  // Two hickory skis and leather bindings lean against the west side.
  h.rod([-7.879, 1.03, 5.282], [-7.879, 2.929, 5.282], 0.052, walnut, wood)
  h.rod([-8.043, 2.697, 5.261], [-7.181, 2.697, 5.146], 0.042, walnut, wood)
  for (const s of [-1, 1]) {
    const ski = new Craft(h.root, 'Hickory ski', [-7.396 + 0.23 * s, height(-7.41, 5.619), 5.619])
    ski.root.rotation.set(-0.251, 0.302, 0.126 - 0.048 * s)
    ski.box([0, 0.95, 0], [0.153, 1.964, 0.047], pineColor)
    ski.rod([0, 0.756, 0.049], [0, 0.983, 0.039], 0.047, iron)
    ski.box([0, 0.804, 0.073], [0.154, 0.059, 0.055], bronze, mat.gold)
    for (const k of [1.437, 1.512, 1.574])
      ski.box([0, k, 0.029], [0.156, 0.034, 0.014], k < 1.5 ? ivory : oxblood)
    ski.line(
      [
        [0, 1.912, 0],
        [0, 2.071, 0.057],
        [0, 2.134, 0.126],
      ],
      0.069,
      pineColor,
      wood,
    )
    ski.ball([0, 1.037, 0.049], [0.063, 0.079, 0.053], brass, mat.gold)
    ski.build()
  }
  const log = [-0.816, height(-0.816, 3.17), 3.17] as Point
  h.rod(log, [log[0], log[1] + 0.496, log[2]], 0.256, walnut, wood, 0.236, 12)
  h.rod([log[0], log[1] + 0.497, log[2]], [log[0], log[1] + 0.506, log[2]], 0.201, pineColor)
  for (const size of [0.073, 0.133, 0.181])
    h.ring([log[0], log[1] + 0.507, log[2]], size, 0.004, walnut, wood, [PI / 2, 0, 0])
  h.box([log[0], log[1] + 0.543, log[2]], [0.353, 0.146, 0.071], iron, mat.gold, [0, 0, 0.224])
  h.rod(
    [log[0] + 0.117, log[1] + 0.522, log[2]],
    [log[0] + 0.424, log[1] + 1.221, log[2] - 0.018],
    0.027,
    pineColor,
    wood,
    0.032,
  )
  h.build().traverse((o) => (o.raycast = () => {}))
}
const pineColor = 0xb16d3d

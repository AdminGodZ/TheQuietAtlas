import { contour, radius } from './gearing'
import * as T from 'three'
import { smooth } from '../../world/normals'
import {
  Craft,
  PI,
  tau,
  cos,
  sin,
  v,
  mat,
  sequence,
  type Point,
  type Surface,
} from '../../world/craft'
import { noiseMap } from '../../world/materials'

export const brass = 0xcd9147,
  bronze = 0x865737,
  amber = 0xffba51,
  ivory = 0xfde3aa,
  iron = 0x242933,
  ink = 0x141a24,
  loden = 0x2d514e,
  jade = 0x417374,
  oxblood = 0x8a3023,
  walnut = 0x6b3926,
  pine = 0x975433,
  parchment = 0xead2a2
export const up: Point = [PI / 2, 0, 0],
  side: Point = [0, PI / 2, 0]
export const white = 0xd7e8f3
export const glow = new T.Color(0xff9830).multiplyScalar(3.45)
export const blaze = new T.Color(0xffbd5e).multiplyScalar(4.39)
type Paint = 'enamel' | 'rime' | 'snow' | 'crag' | 'cloth' | 'ice' | 'timber' | 'birch' | 'plumage'
const polish: Record<Paint, string> = {
  snow: `
    float drift=smoothstep(.24,.883,.36*coarse.r+.32*dust.r+.42*dust.g);
    diffuseColor.rgb*=mix(vec3( .361,.469,.584),vec3(.931,1.055,1.166),drift);
    diffuseColor.rgb*=.766+.148*dust.b+.125*grains.r+.125*grains.b;
    roughnessFactor=.634+.31*dust.g;
  `,
  rime: `
    diffuseColor.rgb*=vec3(.745,.935,1.26)*(.59+.59*coarse.a+.64*dust.g);
    roughnessFactor=.137+.312*dust.r;
  `,
  enamel: `
    float patina=smoothstep(.431,.676,.41*coarse.g+.25*coarse.r+.27*dust.r+.174*dust.g);
    float pits=smoothstep(.468,.752,.513*coarse.g+.34*dust.g+.15*grains.b);
    vec3 wear=mix(vec3(.257,.093,.026),vec3(.092,.049,.031),coarse.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,wear,pits*.69);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.064,.247,.193),.65*patina);
    diffuseColor.rgb*=.147+.951*coarse.r+.53*grains.g+.262*(dust.b-.5);
    float fringe=smoothstep(.636,.873,.55*dust.g+.41*grains.g+.381*max(0.,skyward)-.037);
    // Ice crystals collect on the rough, upward-facing parts of the hull.
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.623,.742),fringe*.562);
    metalnessFactor=clamp(.726-.39*patina-.31*pits,.07,.69);
    roughnessFactor=.226+.513*dust.a;
  `,
  crag: `
    float strata=cos(wpos.y*28.+coarse.r*9.+6.*dust.r);
    diffuseColor.rgb*=.561+.36*coarse.r+.325*dust.g+.14*strata+.18*grains.g;
    diffuseColor.rgb*=.61+.39*smoothstep(.08,.866,wpos.y);
  `,
  cloth: `
    vec2 weave=sin(vec2(uv2d.x*362.,uv2d.y*378.));
    diffuseColor.rgb*=.584+.487*coarse.r+.341*dust.g+.051*weave.x*weave.y;
  `,
  ice: `
    diffuseColor.rgb*=.41+.53*coarse.a+.52*dust.r+.27*grains.g;
    roughnessFactor=.12+.21*dust.r;
  `,
  timber: `
    float fib=texture2D(pores,uv2d*vec2(.577,5.321)+.037*coarse.g).g;
    diffuseColor.rgb*=.35+.66*fib+.35*coarse.g+.22*dust.a;
  `,
  birch: `
    float split=texture2D(pores,uv2d*vec2(.35,3.495)+.052*coarse.r).g;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.061,.047,.041),smoothstep(.628,.763,split+.123*coarse.r));
    diffuseColor.rgb*=.23+.65*coarse.r+.663*dust.g+.09*grains.b;
  `,
  plumage: `diffuseColor.rgb*=.586+.54*coarse.g+.433*grains.r;`,
}
function surface(kind: Paint) {
  const solid = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.862,
    side: T.DoubleSide,
  })
  solid.customProgramCacheKey = () => 'winter-' + kind
  solid.onBeforeCompile = (shader) => {
    shader.uniforms.pores = { value: noiseMap }
    const vary = 'varying vec3 wpos; varying vec3 localPos; varying float skyward;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    localPos=position;
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      localPos=p.xyz;
    #endif
    wpos=(modelMatrix*p).xyz;
    skyward=normalize(mat3(modelMatrix)*normal).y;
   `,
      )
    shader.fragmentShader =
      'uniform sampler2D pores;\n' +
      vary +
      shader.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `
    #include <metalnessmap_fragment>
    vec2 uv2d=vec2(localPos.x+localPos.z*.671,localPos.y+.381*localPos.z);
    vec2 across=vec2(localPos.z-localPos.y*.227,localPos.x*.374+localPos.y*.693);
    vec4 coarse=texture2D(pores,uv2d*.274);
    vec4 dust=texture2D(pores,uv2d*1.105+coarse.r*.089);
    vec4 grains=texture2D(pores,across*4.88);
    ${
      kind === 'enamel' || kind === 'snow' || kind === 'crag'
        ? `
      coarse=mix(coarse,texture2D(pores,across*.35+dust.g*.041),.42);
      dust=mix(dust,texture2D(pores,across*1.421),.332);
    `
        : ''
    }
    ${polish[kind]}
   `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     normal=normalize(normal+vec3(dust.g-.5,dust.b-.5,grains.g-.5)*${kind === 'enamel' ? '.295' : kind === 'snow' ? '.143' : '.113'});
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec3 wnormal=transformDirectionByInverseViewMatrix(normal,viewMatrix);
    vec3 toward=normalize(cameraPosition-wpos);
    float edge=pow(1.-abs(dot(wnormal,toward)),3.);
    ${
      kind === 'snow' || kind === 'rime' || kind === 'ice'
        ? `
      float glint=pow(max(0.,dot(reflect(-toward,wnormal),normalize(vec3(-.49,.84,.23)))),44.);
      float fleck=smoothstep(.735,.907,.47*dust.g+.53*grains.b);
      outgoingLight+=vec3(.095,.19,.31)*(.132+edge*.54+glint);
      outgoingLight+=vec3(.46,.741,.883)*fleck*(.13+glint*2.79);
    `
        : ''
    }
    ${
      kind === 'enamel'
        ? `
      float spec=pow(max(0.,dot(reflect(-toward,wnormal),normalize(vec3(.18,.92,-.41)))),7.);
      outgoingLight+=vec3(.133,.256,.358)*(.364*edge+spec*(.29+.55*dust.g));
      outgoingLight+=vec3(.13,.281,.385)*max(0.,skyward)*.084;
    `
        : ''
    }
    #include <opaque_fragment>
   `,
        )
  }
  return solid
}
export const snow = surface('snow'),
  ice = surface('ice'),
  rime = surface('rime'),
  rock = surface('crag'),
  shell = surface('enamel'),
  cloth = surface('cloth'),
  wood = surface('timber'),
  birch = surface('birch'),
  feather = surface('plumage')
const unit = new T.BoxGeometry()
export function strut(
  h: Craft,
  a: Point,
  b: Point,
  width: number,
  depth: number,
  color: T.ColorRepresentation,
  m: Surface = wood,
) {
  const u = v(...b).sub(v(...a))
  const dir = new T.Quaternion().setFromUnitVectors(v(1), u.clone().normalize())
  h.part(
    unit,
    v(...a)
      .lerp(v(...b), 0.5)
      .toArray(),
    [u.length(), width, depth],
    color,
    m,
    dir,
  )
}
function rough(seed: number, detail: number, amount: number) {
  const g = new T.IcosahedronGeometry(1, detail),
    p = g.getAttribute('position')
  const shade = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const k =
      1 +
      amount *
        (0.7 * cos(3 * x + z * 5 + seed) +
          0.465 * sin(3 * y + seed + 3 * z) +
          0.32 * cos(y * 7 + x * 3 + seed))
    p.setXYZ(i, x * k, y * k, z * k)
    const s = 0.94 + 0.13 * y + 0.05 * cos(7 * x + 4 * z + seed)
    shade.push(s, s, s)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  if (amount > 0.105) smooth(g)
  return g
}
export const clumps = [
  rough(8, 1, 0.097),
  rough(17, 1, 0.083),
  rough(4, 1, 0.093),
  rough(22, 0, 0.096),
]
export const debris = [rough(1, 1, 0.228), rough(3, 1, 0.175), rough(12, 1, 0.21)]
export function cap(c: Craft, p: Point, size: Point, tint = white, rotation: Point = [0, 0, 0]) {
  const i = Math.floor(Math.abs(p[0] * 85 + p[1] * 241 + p[2] * 104)) % 3
  c.part(clumps[i]!, p, size, tint, snow, rotation)
}
export function icicle(c: Craft, p: Point, length: number, r: number) {
  const [x, y, z] = p
  c.rod(p, [x + 0.004, y - length * 0.36, z], r, 0xa5cad5, rime, r * 0.721, 6)
  c.rod(
    [x + 0.004, y - length * 0.36, z],
    [x + 0.011, y - length, z + 0.005],
    r * 0.71,
    0x8cbfcd,
    rime,
    0.0023,
    6,
  )
}
export function rivet(c: Craft, p: Point, r = 0.034, tint = brass) {
  c.rod([p[0], p[1], p[2] - 0.019], [p[0], p[1], p[2] + r * 0.45], r, tint, mat.gold, r * 0.887, 6)
}
export function wheel(c: Craft, num: number) {
  const r = radius(num)
  const perimeter = new T.Shape(contour(num).map(([x, y]) => new T.Vector2(x, y)))
  const well = new T.Path()
  well.absarc(0, 0, r * 0.704, 0, tau, true)
  perimeter.holes.push(well)
  const g = new T.ExtrudeGeometry(perimeter, {
    depth: 0.087,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelThickness: 0.006,
    bevelSize: 0.0011,
    curveSegments: 36,
  })
  c.part(g, [0, 0, -0.044], [1, 1, 1], brass, mat.gold)
  const edge = r - 0.069
  c.ring([0, 0, 0.049], r * 0.724, 0.009, bronze)
  if (num > 12) c.ring([0, 0, 0.049], edge - 0.014, 0.006, 0xffc87b)
  for (let i = 0; i < num; i += 2) {
    const a = (tau * i) / num
    rivet(c, [r * 0.811 * cos(a), r * 0.811 * sin(a), 0.054], num > 12 ? 0.019 : 0.009, iron)
  }
  c.rod([0, 0, -0.066], [0, 0, 0.081], r * 0.276, bronze)
  c.ring([0, 0, 0.082], r * 0.239, r * 0.034, brass)
  c.ring([0, 0, 0.044], r * 0.271, r * 0.029, 0xe9b174)
  c.rod([0, 0, 0.073], [0, 0, 0.125], 0.047, iron, mat.gold, 0.044, 6)
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6
    c.rod(
      [0, 0, 0],
      [cos(a) * r * 0.762, sin(a) * r * 0.762, 0],
      r * 0.073,
      bronze,
      mat.gold,
      r * 0.055,
      8,
    )
    rivet(c, [0.753 * r * cos(a), 0.753 * r * sin(a), 0.051], r * 0.029)
    c.rod(
      [0.261 * r * cos(a), 0.261 * r * sin(a), 0.019],
      [0.701 * r * cos(a), 0.701 * r * sin(a), 0.016],
      r * 0.025,
      0xf6c181,
      mat.gold,
      r * 0.017,
      6,
    )
  }
}
export function coin(
  c: Craft,
  p: Point,
  r: number,
  tint: number | T.Color,
  m: Surface = mat.gold,
  depth = 0.02,
) {
  c.rod([p[0], p[1], p[2] - depth], p, r, tint, m, r, 36)
}
// The same die strikes the expedition's brass fittings and enamel inlays.
export function symbol(
  h: Craft,
  index: number,
  at: Point,
  r: number,
  tint: number | T.Color,
  m: Surface = mat.gold,
) {
  const [x, y, z] = at
  if (index === 0) {
    const p = new T.Shape()
    p.moveTo(0.54, 0.911)
    p.bezierCurveTo(-1.41, 1.003, -1.394, -1.076, 0.54, -0.905)
    p.bezierCurveTo(-0.566, -0.548, -0.501, 0.576, 0.54, 0.911)
    h.part(
      new T.ExtrudeGeometry(p, { depth: 0.038, bevelEnabled: false, curveSegments: 14 }),
      at,
      [r, r, r],
      tint,
      m,
    )
  } else if (index === 1) {
    coin(h, at, r * 0.518, tint, m, 0.01)
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8
      h.rod(
        [x + 0.674 * r * cos(a), y + 0.674 * r * sin(a), z],
        [x + 0.972 * r * cos(a), y + 0.972 * r * sin(a), z],
        0.099 * r,
        tint,
        m,
        0.078 * r,
        5,
      )
    }
  } else if (index === 2) {
    const pts: Point[] = [
      [-0.99, -0.57, 0],
      [-0.286, 0.735, 0],
      [0.459, -0.57, 0],
      [0.865, -0.57, 0],
      [0.469, 0.223, 0],
      [0.181, -0.079, 0],
    ]
    const w = pts.map(([a, b]) => [x + a * r, y + b * r, z] as Point)
    for (let i = 0; i < 5; i++) strut(h, w[i]!, w[i + 1]!, 0.196 * r, 0.016, tint, m)
    strut(h, w[0]!, w[2]!, 0.19 * r, 0.012, tint, m)
  } else {
    const p = new T.Shape()
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8,
        q = j % 2 ? 0.298 : 1
      if (!j) p.moveTo(q, 0)
      else p.lineTo(cos(a) * q, sin(a) * q)
    }
    p.closePath()
    h.part(new T.ExtrudeGeometry(p, { depth: 0.03, bevelEnabled: false }), at, [r, r, r], tint, m)
  }
}
export function light(parent: T.Object3D, at: Point, watts: number, reach: number, tint = 0xff9e44) {
  const bulb = new T.PointLight(tint, watts, reach)
  bulb.position.set(...at)
  parent.add(bulb)
  return bulb
}
export function slope(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
}
export const randColor = (values: number[], random: ReturnType<typeof sequence>) =>
  values[Math.floor(random() * values.length)]!

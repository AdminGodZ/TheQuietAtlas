import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { smooth } from '../../world/normals'
import { den, doorstep, edge, foot, ground, middleX, middleZ, tilt } from './ground'
import { low, reach, span, type Field } from './field'
import { dawn } from './day'

// The stream of ground.ts for the graphics card, and the gusts that run along it.
export const airCode = `
uniform sampler2D grain;
uniform float clock, gale, dawn;
vec2 stream(vec2 p) {
  vec2 q = p - vec2(${middleX.toFixed(3)}, ${middleZ.toFixed(3)});
  q = vec2(q.x * ${Math.cos(tilt).toFixed(5)} + q.y * ${Math.sin(tilt).toFixed(5)}, q.y * ${Math.cos(tilt).toFixed(5)} - q.x * ${Math.sin(tilt).toFixed(5)});
  float k = 20. / (dot(q, q) + 26.);
  return vec2(q.x * (1. + k) + .5 * sin(q.y * .6), q.y * (1. - k) + .42 * sin(q.x * .43 + 1.) + .16 * sin(q.x * 1.1));
}
// Bright bands of bent grass, long across the wind and moving with it.
float gust(vec2 s) {
  float a = textureLod(grain, vec2(s.x * .031 - clock * .021, s.y * .013 + .2), 0.).r;
  float b = textureLod(grain, vec2(s.x * .083 - clock * .047, s.y * .041), 0.).r;
  return smoothstep(.44, .82, .6 * a + .4 * b + .16 * gale);
}
`
export const air = { grain: { value: noiseMap }, clock: skyTime, gale: { value: 0 }, dawn }

// Colours of the grass, root to tip and calm to bent, for the turf and its blades.
export const grassCode = `
vec3 meadow(vec2 p, vec2 s, float wave) {
  float broad = texture2D(grain, p * .043 + .31).r;
  float strand = texture2D(grain, vec2(s.x * .05, s.y * .83)).g;
  float fine = texture2D(grain, vec2(s.x * .21, s.y * 2.9)).g;
  float comb = .55 * strand + .45 * fine;
  // Long strokes, broad enough to be read from the sea.
  float sweep = textureLod(grain, vec2(s.x * .019 + .3, s.y * .37), 1.).g * .62 + textureLod(grain, vec2(s.x * .034, s.y * .71 + .5), 1.).r * .38;
  vec3 c = mix(vec3(.017, .029, .028), vec3(.082, .115, .088), smoothstep(.29, .68, comb));
  c = mix(c, c * vec3(1.16, 1.04, .82), smoothstep(.46, .78, broad));
  c *= mix(.5, 1.35, smoothstep(.36, .62, sweep));
  // Combed like the lines of an engraving: thin, silver, and broken where the brush ran dry.
  float u = s.y * 5.2 + .9 * (strand - .5), thin = fwidth(s.y) * 5.2;
  float ink = smoothstep(.34, .62, texture2D(grain, vec2(s.x * .043, floor(u) * .137)).g + .3 * (sweep - .5));
  float line = smoothstep(.36 + thin, .36 - thin, abs(fract(u) - .5)) * ink;
  line = mix(line, .3 * ink, smoothstep(.25, .7, thin));
  c = mix(c, vec3(.27, .325, .30), line * (.34 + .5 * wave));
  c = mix(c, vec3(.33, .39, .37), wave * (.08 + .5 * smoothstep(.4, .8, comb)));
  // The moon had taken all its green away.
  vec3 fresh = c * mix(vec3(1.35, 1.5, .62), vec3(1.7, 1.5, .55), smoothstep(.4, .75, broad)) + vec3(.008, .016, 0.);
  return mix(c, fresh, dawn);
}
`

// The turf bends down over the mouth of the burrow.
function eaves(m: T.Material) {
  const n = 90,
    k = 9
  const at: number[] = [],
    faces: number[] = []
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1,
      x = den.x + u * (den.wide + 0.3)
    const lip = den.z - 0.16 * ((x - den.x) / 1.5) ** 2
    const rag = 0.6 + 0.4 * Math.sin(x * 19 + 2 * Math.sin(x * 7))
    for (let j = 0; j <= k; j++) {
      const f = j / k,
        over = Math.max(0, f - 0.5) * 2
      const z = lip - 0.34 + 0.4 * Math.min(1, f * 1.7) - 0.05 * over
      const back = Math.min(z, lip - 0.08)
      at.push(x, ground(x, back) + 0.012 - (0.05 + 0.16 * rag) * over ** 1.3 - 0.03 * (1 - f), z)
      if (i && j) {
        const c = i * (k + 1) + j
        faces.push(c - k - 2, c - 1, c, c - k - 2, c, c - k - 1)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  shape.setIndex(faces)
  smooth(shape)
  const mesh = new T.Mesh(shape, m)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function turf(root: T.Group, field: Field) {
  const around = 640,
    rings = 250,
    lip = 4
  const at = new Float32Array((around * (rings + lip) + 1) * 3)
  // How much longer the way down a column is than it looks from above. The strokes of the
  // grass follow it, or they would smear on the steps.
  const slip = new Float32Array(at.length / 3)
  const faces: number[] = []
  at.set([middleX, ground(middleX, middleZ), middleZ])
  const id = (i: number, j: number) => 1 + (i - 1) * around + (((j % around) + around) % around)
  const last = rings + lip - 1
  for (let i = 1; i <= last + 1; i++) {
    for (let j = 0; j < around; j++) {
      // More columns towards the player.
      const u = (j / around) * 2 * Math.PI,
        a = u - 0.4 * Math.sin(u)
      const far = edge(a)
      let r = (Math.min(i, rings) / rings) * far,
        drop = 0
      if (i > rings) {
        // The mat of roots hangs over the chalk where the cliff has gone.
        const f = (i - rings) / lip
        const rag = 0.6 + 0.4 * Math.sin(a * 61 + 2 * Math.sin(a * 23)) * Math.sin(a * 37)
        r += 0.17 * Math.sin(f * 2.2) * rag
        drop = (0.02 + 0.3 * f * f) * (0.5 + 0.7 * rag)
      }
      const x = middleX + r * Math.sin(a),
        z = middleZ + r * Math.cos(a)
      const cut = T.MathUtils.smoothstep(field.figure(x, z), -0.02, 0.1)
      const worn = T.MathUtils.smoothstep(field.path(x, z), -0.05, 0.08)
      const y = (i > rings ? foot + 0.02 : ground(x, z)) - drop - 0.1 * cut - 0.035 * worn
      at.set([x, y, z], id(i, j) * 3)
      if (i > 1) {
        const up = id(i - 1, j) * 3,
          flat = Math.hypot(x - at[up]!, z - at[up + 2]!)
        slip[id(i, j)] = slip[id(i - 1, j)]! + Math.max(0, Math.hypot(flat, y - at[up + 1]!) - 1.35 * flat)
      }
      if (i === 1) faces.push(0, id(1, j), id(1, j + 1))
      else faces.push(id(i - 1, j), id(i, j), id(i, j + 1), id(i - 1, j), id(i, j + 1), id(i - 1, j + 1))
    }
  }
  // Open the front of the burrow. Its chalk floor and its bank take over there.
  const mouth = (i: number) => {
    const x = at[i * 3]!,
      z = at[i * 3 + 2]!,
      d = doorstep(x, z)
    return Math.abs(x - den.x) < den.wide - 0.24 && d > -0.07 && d < 0.5
  }
  const kept: number[] = []
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [faces[i]!, faces[i + 1]!, faces[i + 2]!]
    if (!(mouth(a) || mouth(b) || mouth(c)) || at[a * 3 + 2]! < 9) kept.push(a, b, c)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(at, 3))
  shape.setAttribute('slip', new T.BufferAttribute(slip, 1))
  shape.setIndex(new T.BufferAttribute(Uint32Array.from(kept), 1))
  smooth(shape)
  const m = new T.MeshStandardMaterial({ roughness: 1 })
  m.name = 'Turf'
  const glow = { value: 1 },
    gone = { value: 0 }
  m.customProgramCacheKey = () => 'hare-turf'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air, { field: { value: field.map }, glow, gone })
    s.vertexShader =
      'attribute float slip;\nvarying vec3 here; varying float further;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  here = (modelMatrix * vec4(position, 1.)).xyz;\n  further = slip;',
      )
    s.fragmentShader =
      `varying vec3 here; varying float further;
uniform sampler2D field;
uniform float glow, gone;
${airCode}${grassCode}
float chalk, spark;
vec4 survey(vec2 p) { return texture2D(field, (p - vec2(${low.join(',')})) / vec2(${span.join(',')})); }
` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
  vec2 p = here.xz;
  vec4 plan = survey(p);
  vec3 mid = texture2D(grain, p * .71).rgb, small = texture2D(grain, p * 2.7 + .3 * mid.r).rgb;
  // Turf creeps over every edge a little.
  float rag = (small.g - .5) * .05 + (mid.g - .5) * .06;
  float figure = (plan.r - .5) * ${(2 * reach).toFixed(3)} + rag * .4;
  float path = (plan.g - .5) * ${(2 * reach).toFixed(3)} + rag * .7 + (mid.r - .5) * .05;
  float soft = .5 * fwidth(plan.r) * ${(2 * reach).toFixed(3)} + .006;
  float cut = smoothstep(-soft, soft, figure);
  // Where the hare has got up, only its form stays behind in the grass.
  float left = smoothstep(0., 1., gone * 1.7 - .7 * clamp(-(p.x + .5) / 11. + .5, 0., 1.)), print = cut * left;
  cut *= 1. - left;
  float worn = smoothstep(-soft - .006, soft + .006, path);
  // Every resting place is an old cup and ring mark, trodden smooth.
  float ragged = (mid.r - .5) * .1 + (small.g - .5) * .06, thin = fwidth(plan.b) + .01;
  float place = plan.b - .60 + ragged;
  float ring = .075 - abs(plan.b + ragged * .6 - .25);
  // The doorstep of the burrow has none.
  ring = min(ring, -.1 - (p.y - ${den.z.toFixed(3)} + .16 * pow((p.x - ${den.x.toFixed(3)}) / 1.5, 2.)) + 9. * step(2.6, abs(p.x - ${den.x.toFixed(3)})));
  float dust = max(smoothstep(-thin, thin, place), smoothstep(-thin, thin, ring));
  vec2 along = p + normalize(p - vec2(${middleX.toFixed(3)}, ${middleZ.toFixed(3)}) + 1e-4) * further;
  vec2 s = stream(along);
  float wave = gust(s);
  vec3 grass = meadow(along, s, wave);
  // Cropped by sheep, the steps on the flanks are paler than the long grass between them.
  float cropped_ = smoothstep(.86, .5, plan.a);
  grass = mix(grass * mix(1., .78, smoothstep(.9, 1., plan.a)), vec3(.135, .172, .142) * (.62 + .7 * small.g), .8 * cropped_);
  // Nibbled short around the clearings.
  vec3 lawn = mix(vec3(.026, .056, .06), vec3(.10, .165, .13), smoothstep(.3, .72, .5 * small.r + .5 * texture2D(grain, p * 5.3).g));
  grass = mix(grass, lawn, smoothstep(.04, .14, plan.b));
  // Rammed chalk: smooth and hollowed by rain, with lumps, hairline cracks and a few flints.
  vec3 wide_ = texture2D(grain, p * .23 + .4).rgb, close = texture2D(grain, p * 6.1).rgb;
  float lump = smoothstep(.55, .66, texture2D(grain, p * 1.9 + .2).g) * smoothstep(.02, .09, figure);
  float crack = smoothstep(.035, .0, abs(texture2D(grain, p * .47 + .12 * mid.rg).r - .5)) * smoothstep(.35, .6, mid.g);
  float flint = smoothstep(.72, .74, texture2D(grain, p * .52 + .5).g) * smoothstep(.6, .64, small.g) * smoothstep(.04, .1, figure);
  vec3 white = mix(vec3(.74, .77, .79), vec3(.93, .94, .91), smoothstep(.3, .66, wide_.r * .5 + mid.r * .5));
  white *= (.95 + .08 * lump) * (.95 + .1 * close.g) * (1. - .2 * crack);
  white = mix(white, vec3(.10, .11, .14), .85 * flint);
  // Feet have pressed the chalk of the paths into a grey, even floor.
  float tread = smoothstep(.004, .035, max(path, max(.5 * place, ring)));
  vec3 trail = mix(vec3(.20, .22, .225), vec3(.38, .405, .40), tread) * (.78 + .36 * mid.r + .1 * close.g);
  chalk = cut;
  spark = max(cut * (.8 + .22 * wide_.r) * (1. - flint) * (1. - .3 * crack), .1 * max(worn, dust) * tread);
  grass = mix(grass, vec3(.24, .275, .15) * (.7 + .5 * small.g) * (.5 + .5 * dawn), .62 * print);
  diffuseColor.rgb = mix(grass, trail, max(worn, dust));
  // The cut turf shows a dark line of soil above the chalk.
  diffuseColor.rgb *= 1. - .66 * smoothstep(-.07, -.01, figure) * (1. - cut) * (1. - left);
  diffuseColor.rgb = mix(diffuseColor.rgb, white, cut);
  // The mat of roots at the edge of the cliff.
  float torn = smoothstep(${(foot + 0.0).toFixed(3)}, ${(foot - 0.06).toFixed(3)}, here.y);
  vec3 root_ = texture2D(grain, vec2((p.x - p.y) * 2.3, here.y * .5)).rgb;
  vec3 soil = mix(vec3(.018, .02, .03), vec3(.085, .08, .075), smoothstep(.45, .7, root_.g));
  diffuseColor.rgb = mix(diffuseColor.rgb, soil, torn);
`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
  #include <normal_fragment_maps>
  // Slope of the little step from the turf down to the chalk, and of the lie of the grass.
  vec2 e = vec2(.02, 0.);
  float edgeX = survey(p + e.xy).r - survey(p - e.xy).r, edgeZ = survey(p + e.yx).r - survey(p - e.yx).r;
  float bank = exp(-pow((figure - .012) / .034, 2.)) * 3.4 * (1. - .8 * left);
  vec3 tip = vec3(edgeX, 0., edgeZ) * bank * ${(reach / 0.04).toFixed(2)} * .32;
  vec3 rough = vec3(small.r - .5, 0., small.g - .5) * mix(.5, .12, max(cut, max(worn, dust)));
  rough += vec3(mid.r - .5, 0., mid.g - .5) * .3 * max(cut, max(worn, dust));
  normal = normalize(normal + (viewMatrix * vec4(tip + rough, 0.)).xyz);
`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
  outgoingLight += spark * glow * mix(vec3(.19, .212, .226), vec3(.05, .045, .04), dawn);
  #include <opaque_fragment>`,
        )
  }
  const hill = new T.Mesh(shape, m)
  hill.add(eaves(m))
  hill.name = 'Turf'
  hill.receiveShadow = hill.castShadow = true
  root.add(hill)
  return { hill, glow, gone }
}

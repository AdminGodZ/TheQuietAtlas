import * as T from 'three'
import { sequence } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'
import { nesting } from './nest'

// Grass and flowers grow on the painted turf. The alpha of the paint says how
// bare the ground is. The model gets the same plants, one by one.
type Spot = { at: T.Vector3; tone: T.Color }

function sow(land: T.Object3D, count: number, seed: number) {
  const turf: T.Mesh[] = []
  land.updateWorldMatrix(true, true)
  land.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === 'Meadow') turf.push(o)
  })
  const rand = sequence(seed)
  const spots: Spot[] = []
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    n = new T.Vector3()
  const heap: { mesh: T.Mesh; i: number; sum: number }[] = []
  let total = 0
  for (const mesh of turf) {
    const g = mesh.geometry,
      p = g.getAttribute('position'),
      t = g.getAttribute('color'),
      index = g.index!
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(p, index.getX(i)).applyMatrix4(mesh.matrixWorld)
      b.fromBufferAttribute(p, index.getX(i + 1)).applyMatrix4(mesh.matrixWorld)
      c.fromBufferAttribute(p, index.getX(i + 2)).applyMatrix4(mesh.matrixWorld)
      n.crossVectors(b.sub(a), c.sub(a))
      if (n.y <= 0.3 * n.length()) continue
      const bare = (t.getW(index.getX(i)) + t.getW(index.getX(i + 1)) + t.getW(index.getX(i + 2))) / 3
      const grown = Math.max(0, 1 - bare * 1.5)
      total += (n.length() / 2) * grown * grown
      heap.push({ mesh, i, sum: total })
    }
  }
  let at = 0
  // The marks are in order, so one walk along the triangles finds them all.
  for (let k = 0; k < count; k++) {
    const mark = ((k + rand()) / count) * total
    while (at < heap.length - 1 && heap[at]!.sum < mark) at++
    const { mesh, i } = heap[at]!
    const g = mesh.geometry,
      p = g.getAttribute('position'),
      t = g.getAttribute('color'),
      index = g.index!
    let u = rand(),
      v = rand()
    if (u + v > 1) {
      u = 1 - u
      v = 1 - v
    }
    const spot = new T.Vector3(),
      tone = new T.Color(0)
    ;[1 - u - v, u, v].forEach((w, j) => {
      const id = index.getX(i + j)
      spot.addScaledVector(a.fromBufferAttribute(p, id), w)
      tone.r += t.getX(id) * w
      tone.g += t.getY(id) * w
      tone.b += t.getZ(id) * w
    })
    spots.push({ at: spot.applyMatrix4(mesh.matrixWorld), tone })
  }
  return spots
}

function blades() {
  const at: number[] = [],
    rise: number[] = [],
    index: number[] = []
  const rand = sequence(91)
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2 + rand(),
      lean = 0.25 + 0.5 * rand(),
      tall = 0.65 + 0.45 * rand(),
      out = 0.16 * rand()
    const x = Math.cos(turn),
      z = Math.sin(turn)
    const base = at.length / 3
    for (const [f, w] of [
      [0, 0.075],
      [0.55, 0.055],
      [1, 0],
    ] as const) {
      const r = out + lean * f * f
      for (const s of f === 1 ? [0] : [-1, 1]) {
        at.push(x * r - z * w * s, tall * f, z * r + x * w * s)
        rise.push(f)
      }
    }
    index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4)
  }
  return { at, rise, index }
}
function daisy() {
  const at: number[] = [],
    rise: number[] = [],
    index: number[] = []
  const petals = 9
  const dot = (angle: number, r: number, y: number, tone: number) => {
    at.push(Math.cos(angle) * r, y, Math.sin(angle) * r)
    rise.push(tone)
    return rise.length - 1
  }
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2
    const [base, left, tip, right] = [
      dot(a, 0.06, 0.98, 0.8),
      dot(a - 0.3, 0.27, 1, 1),
      dot(a, 0.4, 0.95, 1),
      dot(a + 0.3, 0.27, 1, 1),
    ] as [number, number, number, number]
    index.push(base, right, left, right, tip, left)
  }
  // The yellow heart sits a little higher than the petals.
  const heart = dot(0, 0, 1.06, 2)
  for (let i = 0; i < 6; i++) dot((i / 6) * Math.PI * 2, 0.12, 1.02, 2)
  for (let i = 0; i < 6; i++) index.push(heart, heart + 1 + ((i + 1) % 6), heart + 1 + i)
  return { at, rise, index }
}

const patch = (x: number, z: number) =>
  Math.sin(x * 0.9 + 1.3 * Math.sin(z * 0.7)) * Math.sin(z * 1.1 + 0.8 * Math.sin(x * 1.3 + 2))

export function lawn(root: T.Group, land: T.Object3D, count: number) {
  const make = (
    shape: ReturnType<typeof blades>,
    spots: Spot[],
    size: () => number,
    tone?: (spot: Spot) => number,
  ) => {
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(shape.at, 3))
    g.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        shape.at.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    )
    g.setAttribute('rise', new T.Float32BufferAttribute(shape.rise, 1))
    g.setIndex(shape.index)
    const spot = new Float32Array(spots.length * 4),
      paint = new Float32Array(spots.length * 4)
    const rand = sequence(17),
      c = new T.Color()
    spots.forEach((one, i) => {
      const { at, tone: ground } = one
      spot.set([at.x, at.y - 0.01, at.z, size()], i * 4)
      if (tone) c.set(tone(one))
      else c.copy(ground)
      paint.set([c.r, c.g, c.b, rand() * Math.PI * 2], i * 4)
    })
    g.setAttribute('spot', new T.InstancedBufferAttribute(spot, 4))
    g.setAttribute('paint', new T.InstancedBufferAttribute(paint, 4))
    g.instanceCount = spots.length
    return g
  }
  const surface = (level: number, flower: boolean) => {
    const m = new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      side: T.DoubleSide,
      envMapIntensity: 0.6,
    })
    m.name = 'Lawn'
    m.onBeforeCompile = (shader) => {
      shader.uniforms.clock = skyTime
      shader.uniforms.grain = { value: noiseMap }
      nesting(shader, { value: new T.Vector2(level, 0) })
      shader.vertexShader =
        `attribute vec4 spot,paint;attribute float rise;uniform float clock;uniform sampler2D grain;
    varying vec3 vTone;varying float vRise;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
     float co=cos(paint.w),si=sin(paint.w);
     vec3 transformed=position*spot.w;
     transformed.xz=mat2(co,-si,si,co)*transformed.xz;
     // Gusts run over the grass as slow bands.
     float gust=textureLod(grain,spot.xz*.028-clock*vec2(.021,.013),1.).r;
     float bend=position.y*position.y*spot.w*(.12+.75*smoothstep(.35,.75,gust))*(1.+.25*sin(clock*3.1+spot.x*2.7+spot.z*1.9));
     transformed.xz+=vec2(.8,.45)*bend*.5;
     transformed+=spot.xyz;
     vTone=paint.rgb;vRise=rise;`,
        )
      shader.fragmentShader =
        'varying vec3 vTone;varying float vRise;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            flower
              ? 'diffuseColor.rgb=vRise>1.5?vec3(.92,.56,.05):vTone*mix(.72,1.04,smoothstep(.8,1.,vRise));'
              : 'diffuseColor.rgb=vTone*mix(vec3(.62,.68,.6),vec3(1.32,1.3,.96),vRise);',
          )
          .replace(
            '#include <normal_fragment_begin>',
            // Blades take the light of the ground they stand on, or they glitter.
            'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
          )
          .replace(
            '#include <opaque_fragment>',
            'outgoingLight+=diffuseColor.rgb*vec3(.32,.4,.1)*vRise*.5;\n#include <opaque_fragment>',
          )
    }
    m.customProgramCacheKey = () => 'nest-lawn' + flower
    return m
  }
  const rand = sequence(5)
  const grass = make(blades(), sow(land, count, 3), () => 0.1 + 0.11 * rand() ** 1.6)
  // Flowers keep to their own kind: every patch of the meadow has its colour.
  const petals = [0xfffdf4, 0xf6c33a, 0xfffdf4, 0xe8452f, 0x5b7fe0, 0xfffaf0]
  const seeds = sow(land, Math.round(count / 6), 8).filter(({ at }) => patch(at.x, at.z) > 0.12)
  const flowers = make(
    daisy(),
    seeds,
    () => 0.13 + 0.07 * rand(),
    ({ at }) =>
      petals[Math.floor((patch(at.z * 0.6 + 40, at.x * 0.6 - 9) * 2.4 + 6 + 0.5 * rand()) % petals.length)]!,
  )
  const show: T.Mesh[] = []
  for (const level of [0, 1])
    for (const [g, flower] of [
      [grass, false],
      [flowers, true],
    ] as const) {
      const mesh = new T.Mesh(g, surface(level, flower))
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      mesh.raycast = () => {}
      root.add(mesh)
      show.push(mesh)
    }
  return {
    /** The grass of the model is only worth its triangles from close by. */
    model(on: boolean) {
      show.forEach((mesh, i) => (mesh.visible = i < 2 || on))
    },
  }
}
